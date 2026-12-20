"use client";

// RR-480 round 3 · text that carries the 48-hour offer. Shows the trial words only once /api/me says "signed out";
// signed in, or before the answer, the same text without the trial clause ("$12/month. Cancel anytime.").
import { useAuthState } from "./useAuthState";
import { trialTextFor } from "@/lib/trial-text";

export function TrialText({ children, signedIn }: { children: string; signedIn?: string }) {
  const state = useAuthState();
  return <>{trialTextFor(state, children, signedIn)}</>;
}
