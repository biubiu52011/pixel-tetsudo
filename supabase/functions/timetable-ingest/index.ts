import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

function reply(body: Record<string, unknown>, code = 200) {
  return new Response(JSON.stringify(body), {
    status: code, headers: { "content-type": "application/json; charset=utf-8" }
  });
}

// Only configured server credentials may be used. Do not recover keys
// from historical frontend resources or query operator-wide fallback feeds.
const ALLOWED_BASES = new Set([
  "https://api.odpt.org/api/v4/",
  "https://api-challenge.odpt.org/api/v4/",
]);
const ALLOWED_CALENDARS = new Set([
  "odpt.Calendar:Weekday", "odpt.Calendar:SaturdayHoliday",
  "odpt.Calendar:Saturday", "odpt.Calendar:Sunday", "odpt.Calendar:Holiday",
]);
Deno.serve(async (request) => {
  if (request.method !== "POST") return reply({ ok: false, error: "METHOD_NOT_ALLOWED" }, 405);
  // This import endpoint accepts only a high-entropy single-use job capability.
  // Jobs are provisioned by privileged SQL, expire after 30 minutes, and are
  // atomically claimed as running. Never disclose job nonces to clients.
  let jobId = "", nonce = "";
  try {
    const body = await request.json();
    jobId = String(body.job_id || "");
    nonce = String(body.nonce || "");
  } catch { return reply({ ok: false, error: "INVALID_REQUEST" }, 400); }
  const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
  if (!uuid.test(jobId) || !uuid.test(nonce)) {
    return reply({ ok: false, error: "INVALID_CREDENTIALS" }, 403);
  }
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !secretKey) return reply({ ok: false, error: "SERVER_CONFIG" }, 500);
  const db = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const now = new Date().toISOString();
  const { data: job, error: claimError } = await db.from("timetable_ingest_jobs")
    .update({ status: "running", updated_at: now })
    .eq("id", jobId).eq("secret_nonce", nonce)
    .eq("status", "pending").gt("expires_at", now)
    .select("line_id,calendar_urn").maybeSingle();
  if (claimError || !job) return reply({ ok: false, error: "JOB_NOT_AUTHORIZED" }, 403);

  try {
    const { data: line, error: lineError } = await db.from("railway_lines")
      .select("id,odpt_operator,odpt_railway,odpt_base_url,timetable_api_enabled")
      .eq("id", job.line_id).single();
    // Train position coverage is distinct from train-level timetable data.
    // Complete ODPT TrainTimetable rows may be stored for every coverage mode;
    // StationTimetable alone cannot establish one train itinerary.
    if (lineError) throw new Error("LINE_CAPABILITY_LOOKUP_FAILED");
    if (!line) throw new Error("LINE_NOT_REGISTERED");
    if (!line.timetable_api_enabled || !line.odpt_base_url ||
        !line.odpt_operator || !line.odpt_railway) throw new Error("TIMETABLE_API_NOT_CONFIGURED");
    if (!ALLOWED_BASES.has(line.odpt_base_url)) throw new Error("UPSTREAM_BASE_NOT_ALLOWED");
    if (!ALLOWED_CALENDARS.has(job.calendar_urn)) throw new Error("INVALID_CALENDAR");
    if (!/^[A-Za-z0-9_-]+$/.test(line.odpt_operator) ||
        !/^[A-Za-z0-9_.-]+$/.test(line.odpt_railway)) throw new Error("INVALID_RAILWAY_IDENTITY");
    const keyName = line.odpt_base_url.includes("api-challenge")
      ? "ODPT_CHALLENGE_CONSUMER_KEY" : "ODPT_CONSUMER_KEY";
    const upstreamKey = Deno.env.get(keyName);
    if (!upstreamKey) throw new Error("UPSTREAM_KEY_UNAVAILABLE");
    const url = new URL("./odpt:TrainTimetable", line.odpt_base_url);
    url.searchParams.set("odpt:operator", "odpt.Operator:" + line.odpt_operator);
    url.searchParams.set("odpt:railway", "odpt.Railway:" + line.odpt_operator + "." + line.odpt_railway);
    url.searchParams.set("odpt:calendar", job.calendar_urn);
    url.searchParams.set("acl:consumerKey", upstreamKey);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    let response: Response;
    try { response = await fetch(url.toString(), { signal: controller.signal, redirect: "error" }); }
    finally { clearTimeout(timer); }
    if (!response.ok) throw new Error("UPSTREAM_HTTP_" + response.status);
    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) throw new Error("UPSTREAM_NOT_ARRAY");
    // Some railways publish StationTimetable but not TrainTimetable.
    // The latter MUST contain a single train's ordered stop sequence; never
    // transform station board entries into a synthetic train number or route.
    if (rows.some((r: any) => !r || (r["@type"] &&
        r["@type"] !== "odpt:TrainTimetable"))) {
      throw new Error("UPSTREAM_NOT_TRAIN_TIMETABLE");
    }
    if (rows.length >= 1000) throw new Error("UPSTREAM_POSSIBLY_TRUNCATED");
    if (rows.some((r: any) => r["odpt:railway"] !== url.searchParams.get("odpt:railway") ||
        r["odpt:calendar"] !== job.calendar_urn ||
        r["odpt:operator"] !== url.searchParams.get("odpt:operator")))
      throw new Error("UPSTREAM_SCOPE_MISMATCH");
    if (!rows.length) {
      const evidence = "UPSTREAM_EMPTY";
      const { error } = await db.from("timetable_ingest_jobs").update({
        status: "empty", train_count: 0, stop_count: 0,
        error_code: evidence, updated_at: new Date().toISOString()
      }).eq("id", jobId);
      if (error) throw new Error("STATUS_WRITE_FAILED");
      return reply({ ok: true, status: "empty", line_id: job.line_id });
    }
    // Existing SQL tables are authoritative; the RPC replaces one validated
    // line/calendar snapshot atomically, keeping all raw source fields.
    const { data, error } = await db.rpc("persist_odpt_timetable_templates", {
      p_line_id: job.line_id, p_calendar_urn: job.calendar_urn, p_rows: rows
    });
    if (error) throw new Error("SQL_IMPORT_FAILED");
    const counts = Array.isArray(data) ? data[0] : data;
    if (!counts || Number(counts.train_count) < 1 ||
        Number(counts.train_count) > rows.length) {
      throw new Error("IMPORT_COUNT_MISMATCH");
    }
    // Incomplete upstream train rows remain excluded from movement estimates.
    // Record omissions explicitly so consumers never mistake this for a full timetable.
    const omitted = rows.length - Number(counts.train_count);
    const resultStatus = omitted ? "partial" : "complete";
    const { error: statusError } = await db.from("timetable_ingest_jobs").update({
      status: resultStatus, train_count: Number(counts.train_count),
      stop_count: Number(counts.stop_count), omitted_count: omitted,
      updated_at: new Date().toISOString()
    }).eq("id", jobId);
    if (statusError) throw new Error("STATUS_WRITE_FAILED");
    return reply({ ok: true, status: resultStatus, line_id: job.line_id,
      trains: counts.train_count, stops: counts.stop_count, omitted });
  } catch (e) {
    const message = String(e instanceof Error ? e.message : e);
    // Only known code-shaped diagnostics are persisted; never raw network errors.
    const safe = /^[A-Z][A-Z0-9_]{1,80}$/.test(message) ? message : "IMPORT_FAILED";
    await db.from("timetable_ingest_jobs").update({
      status: "failed", error_code: safe, updated_at: new Date().toISOString()
    }).eq("id", jobId);
    return reply({ ok: false, error: "IMPORT_FAILED", job_id: jobId }, 500);
  }
});
