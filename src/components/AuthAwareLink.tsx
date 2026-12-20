"use client";

// RR-480 round 3 · a "Try free for 48 hours" button (a link to /signup) that a signed-in learner never sees:
//   before /api/me answers → nothing (no flash of the offer);
//   signed out → the link as written;
//   signed in  → `signedIn` instead (e.g. "Go to practice →"), or nothing when `signedIn` is null.
// Same component as almi-celpip #32 (RR-480c).
import Link from "next/link";
import type { ReactNode } from "react";
import { useAuthState } from "./useAuthState";

export function AuthAwareLink({
  href,
  className,
  children,
  signedIn,
}: {
  href: string;
  className?: string;
  children: ReactNode;
  signedIn: { href: string; label: ReactNode } | null;
}) {
  const state = useAuthState();
  if (state === "unknown") return null;
  if (state === "in") {
    if (!signedIn) return null;
    return <Link href={signedIn.href} className={className}>{signedIn.label}</Link>;
  }
  return <Link href={href} className={className}>{children}</Link>;
}
