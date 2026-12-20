// RR-480 · How Writing answers are counted, in one client-safe place (composer, mock, grid, grader, gate).
//
// Owner decision (20 Dec 2026): characters are counted WITH spaces — the 원고지 convention, where a space
// takes a square. The counter, the 200–300 / 600–700자 target and the grid all use this one count, and the
// screen says so ("띄어쓰기 포함"). Line breaks are not counted (a new line is not a square).

export const BAND_COUNT_RULE = "with spaces" as const;
export const BAND_COUNT_LABEL_KO = "띄어쓰기 포함" as const;

/** characters with spaces (line breaks not counted): every space takes a 원고지 square */
export function charsWithSpaces(text: string): number {
  return Array.from(text.trim().replace(/\r?\n/g, "")).length;
}

/** the one count the band uses */
export const countForBand = charsWithSpaces;

/** "띄어쓰기 포함 600–700자 (spaces count)" — the label the grid, the counter and the mock header show */
export function bandLabel(min: number, max: number): string {
  return `${BAND_COUNT_LABEL_KO} ${min}–${max}자 (spaces count)`;
}

export type BandStatus = { count: number; inBand: boolean; message: string };

/** where a text stands against its band, on the with-spaces count */
export function bandStatus(text: string, min: number, max: number): BandStatus {
  const count = countForBand(text);
  const inBand = count >= min && count <= max;
  const message = inBand ? "within the target" : count < min ? `${min - count} more` : `${count - max} over`;
  return { count, inBand, message };
}

/** the 원고지 rows the grid draws: one character per square, a space takes a square, a line break starts a row */
export function gridRows(text: string, cols: number): string[][] {
  const rows: string[][] = [];
  for (const line of text.replace(/\r/g, "").split("\n")) {
    const cells = Array.from(line);
    if (cells.length === 0) { rows.push([]); continue; }
    for (let i = 0; i < cells.length; i += cols) rows.push(cells.slice(i, i + cols));
  }
  return rows;
}
