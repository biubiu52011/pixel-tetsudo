export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "public, max-age=30, stale-while-revalidate=120",
};

// Keep the legacy cache flag for old clients; it describes coverage, not a cache hit.
export function normalizeRunResponse(body: Record<string, unknown>) {
  const confirmedNoService = body.no_service_confirmed === true;
  const dataStatus = confirmedNoService ? "no_service_confirmed"
    : body.complete === true ? "complete"
    : body.partial === true ? "partial" : "unverified";
  return {
    ...body,
    revision: body.revision ?? null,
    selected_calendar: body.selected_calendar ?? null,
    audit_coverage_status: body.audit_coverage_status ?? "unverified",
    audit_issues: Array.isArray(body.audit_issues) ? body.audit_issues : [],
    no_service_confirmed: confirmedNoService,
    cancelled_runs: body.cancelled_runs ?? 0,
    data_status: dataStatus,
    cache_semantics: "legacy_data_coverage",
  };
}

export function json(body: unknown, status = 200) {
  const record = body as Record<string, unknown> | null;
  const output = status === 200 && record?.ok === true && Array.isArray(record.runs)
    ? normalizeRunResponse(record) : body;
  return new Response(JSON.stringify(output), {
    status,
    headers: { ...cors, "Cache-Control": status === 200 ? cors["Cache-Control"] : "no-store",
      "Content-Type": "application/json; charset=utf-8" },
  });
}
