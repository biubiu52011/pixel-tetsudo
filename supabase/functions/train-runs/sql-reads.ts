export async function pages(makeQuery: (first: number, last: number) => any) {
  const out: any[] = [];
  const size = 700;
  for (let first = 0; first < 35000; first += size) {
    const { data, error } = await makeQuery(first, first + size - 1);
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error("INVALID_SQL_PAGE");
    out.push(...data);
    if (data.length < size) return out;
  }
  throw new Error("SQL_RESULT_TOO_LARGE");
}
// Process independent SQL batches with at most three concurrent requests.
// Promise.all retains input batch order for canonical station and alias data.
export async function batchedRows<T>(
  items: T[], batchSize: number,
  fetchBatch: (batch: T[]) => Promise<any[]>,
): Promise<any[]> {
  const rows: any[] = [];
  const maxConcurrent = 3;
  for (let offset = 0; offset < items.length; offset += batchSize * maxConcurrent) {
    const reads: Promise<any[]>[] = [];
    for (let start = offset; start < Math.min(items.length, offset + batchSize * maxConcurrent); start += batchSize) {
      reads.push(fetchBatch(items.slice(start, start + batchSize)));
    }
    for (const batch of await Promise.all(reads)) rows.push(...batch);
  }
  return rows;
}
