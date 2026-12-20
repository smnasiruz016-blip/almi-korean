// RR-441: the Writing task picker, grouped by task.
//
// The bank lists Batch-1 Writing first (Tasks 51–54, five each) and the RR-439 items after it,
// so bank order read 51·1–5, 52·1–5, 53·1–5, 54·1–5, then 51·6–15 … — the same task in two
// places. The picker groups by task number (51, 52, 53, 54) and keeps bank order inside each
// task, so the numbering 51·1 … 51·15 runs in one block. A STABLE sort on the task number does
// exactly that and nothing else: items, text and numbering within a task are untouched.
//
// Client-safe: no imports.

export function orderWritingTasks<T extends { payload: { writing?: { taskNumber: number } } }>(items: readonly T[]): T[] {
  return items
    .filter((it) => it.payload.writing)
    .map((it, i) => ({ it, i }))
    .sort((a, b) => a.it.payload.writing!.taskNumber - b.it.payload.writing!.taskNumber || a.i - b.i)
    .map(({ it }) => it);
}
