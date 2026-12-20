"use client";

// RR-480 · Study tools: wrong-answer notebook, level forecast per section (an AlmiKorean estimate), spaced
// review of the 1,200 words and 240 patterns, and a study plan from an official exam date. Everything the
// learner does here is kept in this browser (lib/study-store.ts).
import { useEffect, useMemo, useState } from "react";
import { readNotebook, removeNote, readHistory, forecast, queue, grade, readReview, REVIEW_DAYS, type NoteEntry, type HistoryEntry } from "@/lib/study-store";
import type { Card } from "@/lib/review-deck";
import { optionDisplay } from "@/lib/option-display";

const CIRCLED = ["①", "②", "③", "④"];
const TRACK: Record<string, string> = { TOPIK_I: "TOPIK I", TOPIK_II: "TOPIK II", EPS_TOPIK: "EPS-TOPIK style" };
const SEC: Record<string, string> = { LISTENING: "Listening", READING: "Reading", WRITING: "Writing" };
type Tab = "notebook" | "forecast" | "review" | "plan";

function Notebook() {
  const [notes, setNotes] = useState<NoteEntry[] | null>(null);
  useEffect(() => setNotes(readNotebook()), []);
  if (!notes) return null;
  if (!notes.length) return <p className="text-sm text-almi-text">No wrong answers saved yet. When you mark a practice set or finish a mock, every question you missed lands here, with why the right answer is right.</p>;
  const label = (n: NoteEntry, id: string | null) => { const i = n.options.findIndex((o) => o.id === id); return i >= 0 ? CIRCLED[i] : "—"; };
  return (
    <ul className="space-y-3">
      {notes.map((n) => (
        <li key={n.key} className="rounded-xl border border-almi-line bg-almi-paper p-4">
          <p className="text-xs text-almi-text-muted">{TRACK[n.track] ?? n.track} · {SEC[n.section] ?? n.section}{n.number ? ` · Q${n.number}` : ""} · {n.title}</p>
          <p className="mt-1 text-almi-ink" lang="ko">{n.stem}</p>
          <ol className="mt-2 space-y-0.5 text-sm" lang="ko">
            {n.options.map((o, i) => (
              <li key={o.id} className={o.id === n.correct ? "font-semibold text-almi-teal" : o.id === n.chosen ? "text-almi-coral-deep line-through" : "text-almi-text"}>
                {CIRCLED[i]}{" "}
                {/* round 2: a picture option shows its drawing (its words are the alt text), as in the test */}
                {(() => { const d = optionDisplay(o); return d.scene && d.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={d.image} alt={d.alt} className="inline-block h-auto w-40 rounded border border-almi-line bg-white align-middle" loading="lazy" />
                ) : o.text; })()}
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs text-almi-text">Your answer {label(n, n.chosen)} · right answer {label(n, n.correct)}</p>
          {n.explain?.reason && <p className="mt-1 text-xs text-almi-text">{n.explain.reason}</p>}
          {n.chosen && n.explain?.whyWrong?.[n.chosen] && <p className="mt-1 text-xs text-almi-text">{label(n, n.chosen)} is wrong: {n.explain.whyWrong[n.chosen]}</p>}
          <button type="button" onClick={() => { removeNote(n.key); setNotes(readNotebook()); }} className="mt-2 text-xs underline text-almi-text-muted">I&apos;ve got this — remove</button>
        </li>
      ))}
    </ul>
  );
}

function Forecast() {
  const [hist, setHist] = useState<HistoryEntry[] | null>(null);
  useEffect(() => setHist(readHistory()), []);
  if (!hist) return null;
  const rows = forecast(hist);
  if (!rows.length) return <p className="text-sm text-almi-text">Mark a few TOPIK practice sets or a mock first. The forecast reads your last five marked sets in each section.</p>;
  return (
    <div>
      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs text-almi-text-muted"><th className="py-1">Section</th><th>Last sets</th><th>Accuracy</th><th>Level if every section went like this</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.track}${r.section}`} className="border-t border-almi-line">
              <td className="py-1.5">{TRACK[r.track]} {SEC[r.section] ?? r.section}</td>
              <td>{r.sets}</td>
              <td>{r.percent}%</td>
              <td>{r.level ? `Level ${r.level}` : "below Level " + (r.track === "TOPIK_I" ? 1 : 3)} <span className="text-xs text-almi-text-muted">(AlmiKorean estimate)</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-almi-text-muted">An AlmiKorean estimate, not an official result. TOPIK gives one level from the total score; there are no section levels or section minimums. Writing is not included (it is not auto-marked).</p>
    </div>
  );
}

function Review() {
  const [kind, setKind] = useState<"vocabulary" | "grammar">("vocabulary");
  const [level, setLevel] = useState(1);
  const [cards, setCards] = useState<Card[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const [shown, setShown] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setCards(null); setError(null);
    fetch(`/api/ko/review-deck?kind=${kind}&level=${level}`)
      .then((r) => r.json())
      .then((j: { ok?: boolean; cards?: Card[]; error?: string }) => {
        if (!live) return;
        if (j.ok && j.cards) { setCards(j.cards); setOrder(queue(j.cards.map((c) => c.id))); } else setError(j.error ?? "The deck could not be loaded.");
      })
      .catch(() => live && setError("The deck could not be loaded."));
    return () => { live = false; };
  }, [kind, level]);
  const byId = useMemo(() => new Map((cards ?? []).map((c) => [c.id, c])), [cards]);
  const boxes = useMemo(() => (cards ? readReview() : {}), [cards, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const learned = cards ? cards.filter((c) => (boxes[c.id]?.box ?? 0) >= 3).length : 0;
  const card = order.length ? byId.get(order[0]) : undefined;
  const answer = (knew: boolean) => {
    if (!card) return;
    grade(card.id, knew);
    setShown(false);
    setTick((t) => t + 1);
    setOrder((o) => (knew ? o.slice(1) : [...o.slice(1), card.id]));
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2 text-sm">
        {(["vocabulary", "grammar"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setKind(k)} className={`rounded-full px-3 py-1 ${kind === k ? "bg-almi-coral text-almi-ink" : "border border-almi-line"}`}>{k === "vocabulary" ? "Words (1,200)" : "Grammar (240)"}</button>
        ))}
        <span className="mx-1 text-almi-text-muted">·</span>
        {[1, 2, 3, 4, 5, 6].map((l) => (
          <button key={l} type="button" onClick={() => setLevel(l)} className={`rounded-full px-3 py-1 ${level === l ? "bg-almi-ink text-almi-on-dark" : "border border-almi-line"}`}>Level {l}</button>
        ))}
      </div>
      <p className="mt-2 text-xs text-almi-text-muted">Levels are an AlmiKorean estimate: there is no official TOPIK word or grammar list by level. Review gaps: {REVIEW_DAYS.slice(1).join(", ")} days.</p>
      {error && <p className="mt-3 text-sm text-almi-text">{error}</p>}
      {cards && (
        <p className="mt-2 text-sm text-almi-text">{cards.length} cards · {learned} learned (box 3+) · {order.length} to review now</p>
      )}
      {cards && !card && <p className="mt-4 rounded-xl bg-almi-bg-peach/30 p-4 text-sm text-almi-text">Nothing due at this level right now. Come back tomorrow, or pick another level.</p>}
      {card && (
        <div className="mt-4 rounded-2xl border border-almi-line bg-almi-paper p-6 text-center">
          <p className="text-xs text-almi-text-muted">{card.topic}</p>
          <p className="mt-2 text-3xl font-semibold text-almi-ink" lang="ko">{card.front}</p>
          {shown ? (
            <>
              <p className="mt-2 text-sm text-almi-text-muted">{card.romanisation}</p>
              <p className="mt-2 text-lg text-almi-ink">{card.back}</p>
              <p className="mt-3 text-sm text-almi-text" lang="ko">{card.example.ko}</p>
              <p className="text-xs text-almi-text-muted">{card.example.en}</p>
              <div className="mt-4 flex justify-center gap-3">
                <button type="button" onClick={() => answer(false)} className="rounded-full border border-almi-line px-5 py-2 text-sm hover:border-almi-coral">Again</button>
                <button type="button" onClick={() => answer(true)} className="rounded-full bg-almi-coral px-5 py-2 text-sm font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark">I knew it</button>
              </div>
            </>
          ) : (
            <button type="button" onClick={() => setShown(true)} className="mt-4 rounded-full bg-almi-ink px-5 py-2 text-sm text-almi-on-dark">Show the meaning</button>
          )}
        </div>
      )}
    </div>
  );
}

function Plan({ dates, asOf }: { dates: { kind: string; date: string }[]; asOf: string }) {
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = dates.filter((d) => d.date > today);
  const [pick, setPick] = useState<string>("");
  const chosen = upcoming.find((d) => `${d.kind}|${d.date}` === pick);
  if (!upcoming.length) {
    return (
      <p className="text-sm text-almi-text">
        No upcoming official TOPIK date is in AlmiKorean&apos;s official-dates list (checked {asOf}). NIIED has not published the 2027 dates
        we can confirm yet, so there is no plan to build from today. Check <a className="underline" href="https://www.topik.go.kr" rel="noopener">topik.go.kr</a>{" "}for new dates.
      </p>
    );
  }
  const weeks = chosen ? Math.max(1, Math.ceil((Date.parse(chosen.date) - Date.parse(today)) / (7 * 86_400_000))) : 0;
  const FOCUS = ["Listening practice set + 2 review sessions", "Reading practice set + 2 review sessions", "Writing task (51–54) + notebook", "A full mock on the official clock"];
  return (
    <div>
      <label className="text-sm text-almi-text">Official exam date{" "}
        <select value={pick} onChange={(e) => setPick(e.target.value)} className="ml-2 rounded border border-almi-line px-2 py-1">
          <option value="">Choose…</option>
          {upcoming.map((d) => <option key={`${d.kind}|${d.date}`} value={`${d.kind}|${d.date}`}>{d.kind} · {d.date}</option>)}
        </select>
      </label>
      {chosen && (
        <ol className="mt-4 space-y-1 text-sm text-almi-text">
          {Array.from({ length: weeks }, (_, w) => (
            <li key={w}>Week {w + 1}: {w === weeks - 1 ? "A full mock, then the notebook and a light review" : FOCUS[w % FOCUS.length]}</li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function StudyTools({ dates, asOf }: { dates: { kind: string; date: string }[]; asOf: string }) {
  const [tab, setTab] = useState<Tab>("notebook");
  const TABS: [Tab, string][] = [["notebook", "Wrong-answer notebook"], ["forecast", "Level forecast"], ["review", "Words & grammar review"], ["plan", "Study plan"]];
  return (
    <div className="mt-6">
      <nav aria-label="Study tools" className="flex flex-wrap gap-2 text-sm">
        {TABS.map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-full px-3 py-1 ${tab === k ? "bg-almi-coral text-almi-ink" : "border border-almi-line text-almi-text"}`}>{l}</button>
        ))}
      </nav>
      <div className="mt-5">
        {tab === "notebook" && <Notebook />}
        {tab === "forecast" && <Forecast />}
        {tab === "review" && <Review />}
        {tab === "plan" && <Plan dates={dates} asOf={asOf} />}
      </div>
      <p className="mt-6 text-xs text-almi-text-muted">Your notebook, forecast history and review progress are kept in this browser only.</p>
    </div>
  );
}
