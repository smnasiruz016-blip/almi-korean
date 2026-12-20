"use client";

// Session-aware product nav for the family header. The header shell stays a
// static server component (keeps SEO pages static); this small client piece
// asks /api/me who's logged in and swaps the links:
//   logged out -> Practice · Log in · [Try free for 48 hours CTA]
//   logged in  -> Practice · Account
// RR-480: until /api/me answers, NEITHER set is shown (a fixed-width blank keeps the
// header from jumping), so a signed-in learner never sees "Log in" flash on first
// paint. SSR and the first client render both show the blank: no hydration mismatch.

import Link from "next/link";
import { useEffect, useState } from "react";

type Me = { loggedIn: boolean; email: string | null };

export function AuthNav() {
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: Me) => { if (alive) setMe(d); })
      .catch(() => { if (alive) setMe({ loggedIn: false, email: null }); });
    return () => { alive = false; };
  }, []);

  const loggedIn = me?.loggedIn ?? false;

  return (
    <nav aria-label="AlmiKorean" className="flex items-center gap-3 text-sm">
      <Link href="/practice" className="font-medium text-almi-ink hover:text-almi-coral">
        Practice
      </Link>
      {me === null ? (
        <span aria-hidden="true" className="inline-block min-h-[40px] w-40" />
      ) : loggedIn ? (
        <Link href="/account" className="font-medium text-almi-ink hover:text-almi-coral">
          Account
        </Link>
      ) : (
        <>
          <Link href="/login" className="font-medium text-almi-ink hover:text-almi-coral">
            Log in
          </Link>
          <Link
            href="/signup"
            className="ml-1 inline-flex min-h-[40px] items-center justify-center rounded-full bg-almi-coral px-5 py-2 text-sm font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark"
          >
            Try free for 48 hours
          </Link>
        </>
      )}
    </nav>
  );
}
