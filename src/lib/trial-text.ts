// RR-480 round 3 · a signed-in learner never sees "Try free for 48 hours" (owner, 20 Dec; the CELPIP way, almi-celpip #32).
// The offer line stays the owner's own words (OFFER_LINE in offer.ts). For someone signed in, or before /api/me has
// answered, the trial clause is taken out and the price remains:
//   "Try free for 48 hours, no card. Then $12/month. Cancel anytime."  →  "$12/month. Cancel anytime."
export const TRIAL_PHRASE = "Try free for 48 hours";

export type AuthState = "unknown" | "in" | "out";

export function withoutTrial(text: string): string {
  return text
    .replace(/Try free for 48 hours, no card\.\s+Then\s+\$12\/month/g, "$12/month")
    .replace(/Try free for 48 hours, no card[.,]?\s*/g, "")
    .replace(/Try free for 48 hours[.,]?\s*/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** What a page shows for this auth state: the trial words only once /api/me has said "signed out". */
export function trialTextFor(state: AuthState, text: string): string {
  return state === "out" ? text : withoutTrial(text);
}
