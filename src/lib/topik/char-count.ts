// RR-480 · How Writing answers are counted, in one client-safe place (composer, mock, grid, grader).
//
// The official guide gives 53 as 200–300자 and 54 as 600–700자 but does NOT say whether spaces count
// (frozen spec §2a and §8 item 6: UNCONFIRMED). So both counts are always shown, and the one used for the
// band check is named on screen: WITH spaces — the 원고지 convention, where a space takes a square.
// Line breaks are never counted (a new line is not a square).

export const BAND_COUNT_RULE = "with spaces" as const;

/** characters with spaces (line breaks not counted) */
export function charsWithSpaces(text: string): number {
  return Array.from(text.trim().replace(/\r?\n/g, "")).length;
}

/** characters without any whitespace */
export function charsWithoutSpaces(text: string): number {
  return Array.from(text.replace(/\s+/g, "")).length;
}
