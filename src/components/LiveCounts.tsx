"use client";

// RR-480 · the home page's content counts, read live from the database through /api/counts. Nothing is
// typed into the page: while the numbers load, or if the database cannot answer, nothing is shown.
import { useEffect, useState } from "react";

type Count = { track: string; section: string; items: number; questions: number };
const TRACK: Record<string, string> = { TOPIK_I: "TOPIK I", TOPIK_II: "TOPIK II", EPS_TOPIK: "EPS-TOPIK style" };

export function LiveCounts() {
  const [counts, setCounts] = useState<Count[] | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/counts")
      .then((r) => r.json())
      .then((j: { ok?: boolean; counts?: Count[] }) => { if (live && j.ok && Array.isArray(j.counts)) setCounts(j.counts); })
      .catch(() => {});
    return () => { live = false; };
  }, []);
  if (!counts || counts.length === 0) return null;
  const sum = (t: string, s: string, k: "items" | "questions") => counts.filter((c) => c.track === t && c.section === s).reduce((n, c) => n + c[k], 0);
  const tracks = ["TOPIK_I", "TOPIK_II", "EPS_TOPIK"].filter((t) => counts.some((c) => c.track === t));
  return (
    <div className="mt-6 rounded-2xl border border-almi-line bg-almi-paper p-5" data-testid="live-counts">
      <p className="text-xs font-semibold uppercase tracking-wide text-almi-coral">In the question bank now (live count)</p>
      <ul className="mt-2 space-y-1 text-sm text-almi-text">
        {tracks.map((t) => (
          <li key={t}>
            <span className="font-semibold text-almi-ink">{TRACK[t]}:</span>{" "}
            {sum(t, "LISTENING", "questions")} listening questions · {sum(t, "READING", "questions")} reading questions
            {t === "TOPIK_II" ? ` · ${sum(t, "WRITING", "items")} writing tasks` : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
