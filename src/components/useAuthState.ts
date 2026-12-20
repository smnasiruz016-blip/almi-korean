"use client";

// RR-480 round 3 · who is looking: the same /api/me probe the header (AuthNav) uses. Public pages stay static; this asks
// once per page load (one shared request for every caller) and answers "unknown" until /api/me replies, then "in"/"out".
// A failed probe counts as signed out, like AuthNav.
import { useEffect, useState } from "react";
import type { AuthState } from "@/lib/trial-text";

let probe: Promise<AuthState> | null = null;
function ask(): Promise<AuthState> {
  probe ??= fetch("/api/me", { cache: "no-store" })
    .then((r) => r.json())
    .then((d: { loggedIn?: boolean }) => (d.loggedIn ? "in" : "out") as AuthState)
    .catch(() => "out" as AuthState);
  return probe;
}

export function useAuthState(): AuthState {
  const [state, setState] = useState<AuthState>("unknown");
  useEffect(() => {
    let alive = true;
    ask().then((s) => { if (alive) setState(s); });
    return () => { alive = false; };
  }, []);
  return state;
}
