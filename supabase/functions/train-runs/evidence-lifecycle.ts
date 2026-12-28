// 证据有效期以请求的铁路运行日为准，而不是采集日或服务器当前日期。
// 空日期名单明确退役；NULL 只有在调用方已允许未定日来源时才可保留。
export function isEvidenceDate(day: any): day is string {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const timestamp = Date.parse(day + "T00:00:00Z");
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0,10) === day;
}

export function dateListStatus(dates: any, day: string) {
  if (!isEvidenceDate(day)) return "invalid";
  if (dates == null) return "undated";
  if (!Array.isArray(dates) || !dates.every(isEvidenceDate)) return "invalid";
  if (!dates.length) return "retired";
  if (dates.some(date => date === day)) return "active";
  if (dates.every(date => date < day)) return "expired";
  if (dates.every(date => date > day)) return "not_yet_effective";
  return "off_date";
}

// 起止日期均包含端点；无结束日并不等于允许缺少开始日。
// 仅来源候选等既有未定日规则可显式允许开放起点。
export function dateWindowStatus(from: any, to: any, day: string, allowOpenStart = false) {
  if (!isEvidenceDate(day) ||
      (from != null && !isEvidenceDate(from)) ||
      (to != null && !isEvidenceDate(to)) ||
      (from != null && to != null && from > to))
    return "invalid";
  if (from == null && !allowOpenStart) return "undated";
  if (to != null && day > to) return "expired";
  if (from != null && day < from) return "not_yet_effective";
  if (from == null && to == null) return "undated";
  return "active";
}
