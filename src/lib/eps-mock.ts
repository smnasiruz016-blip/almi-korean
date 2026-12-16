// RR-439 · EPS-TOPIK style mock: the numbers and the pure helpers, safe to import in the browser
// (no bank, no node modules). Which items go in each form lives in ./mock-forms.ts (server side).
export const EPS_FORMS = ["a", "b"] as const;
export type EpsForm = (typeof EPS_FORMS)[number];

/** Each form: Reading 20 + Listening 20, one 50-minute clock, scored out of 100. */
export const EPS_MOCK = { perSection: 20, minutes: 50, totalPoints: 100 } as const;

export function isEpsForm(v: unknown): v is EpsForm {
  return typeof v === "string" && (EPS_FORMS as readonly string[]).includes(v);
}

/** Points out of 100: every question carries the same share (40 questions → 2.5 each). */
export function epsPoints(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round(((correct * EPS_MOCK.totalPoints) / total) * 10) / 10;
}

/** mm:ss for a number of seconds (never negative). */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
