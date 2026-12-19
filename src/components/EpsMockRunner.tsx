"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ListeningAudio } from "@/components/ListeningAudio";
import { shuffledOptions } from "@/lib/topik/shuffle";
import { asGraded, errorFrom, type Graded } from "@/lib/topik/graded-response";
import { EPS_MOCK, epsPoints, clock, type EpsForm } from "@/lib/eps-mock";
import type { RunnerItem } from "@/lib/items";

// RR-439 · EPS-TOPIK style mock: Reading then Listening, one 50-minute clock, scored out of 100.
//
// The clock starts when the learner presses Start (not on page load) and runs from a fixed end
// time, so a slow tab or a background tab cannot stretch it. At 0:00 the run is submitted with
// whatever has been answered. Marking is the server's (/api/ko/submit), exactly as in the TOPIK
// mock: the browser holds no key. The points are plain arithmetic on the server's counts.
//
// No pass mark, no level and no official claim is shown: this is practice.

type Section = "READING" | "LISTENING";
const ORDER: Section[] = ["READING", "LISTENING"];
const LABEL: Record<Section, string> = { READING: "Reading", LISTENING: "Listening" };

export function EpsMockRunner({ form, bank }: { form: EpsForm; bank: Record<Section, RunnerItem[]> }) {
  const [started, setStarted] = useState(false);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState<Partial<Record<Section, Graded>>>({});
  const [done, setDone] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // the timed-out submit reads the latest answers through this ref
  const answersRef = useRef(answers);
  useEffect(() => { answersRef.current = answers; }, [answers]);

  const finish = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const collected: Partial<Record<Section, Graded>> = {};
    try {
      for (const s of ORDER) {
        const items = bank[s];
        const res = await fetch("/api/ko/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: items.map((it) => ({
              itemId: it.id,
              answers: Object.fromEntries(
                it.payload.questions
                  .map((q) => [q.id, answersRef.current[`${s}:${it.id}:${q.id}`]] as const)
                  .filter(([, v]) => typeof v === "string"),
              ) as Record<string, string>,
            })),
          }),
        });
        const raw: unknown = await res.json();
        const data = asGraded(raw);
        if (!res.ok || !data) {
          setError(errorFrom(raw, "Could not mark this mock right now."));
          setBusy(false);
          return;
        }
        collected[s] = data;
      }
    } catch {
      setError("Could not reach the marking service.");
      setBusy(false);
      return;
    }
    setGraded(collected);
    setDone(true);
    setBusy(false);
  }, [bank, busy]);

  // the clock: ticks once a second while the run is live
  useEffect(() => {
    if (!started || done || endsAt === null) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [started, done, endsAt]);

  const left = endsAt === null ? EPS_MOCK.minutes * 60 : (endsAt - now) / 1000;

  // time is up: submit once, with what has been answered
  useEffect(() => {
    if (started && !done && !busy && !timedOut && endsAt !== null && left <= 0) {
      setTimedOut(true);
      void finish();
    }
  }, [started, done, busy, timedOut, endsAt, left, finish]);

  const formLabel = `Form ${form.toUpperCase()}`;

  if (!started) {
    return (
      <div className="rounded-2xl border border-almi-line bg-almi-paper p-6">
        <p className="font-semibold text-almi-ink">EPS-TOPIK style mock · {formLabel}</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-almi-text">
          <li>Reading: {bank.READING.length} questions, then Listening: {bank.LISTENING.length} questions.</li>
          <li>One clock for the whole run: {EPS_MOCK.minutes} minutes. It starts when you press Start.</li>
          <li>Scored out of {EPS_MOCK.totalPoints}. Every question is worth the same.</li>
          <li>Each listening clip plays twice, with a short pause in between.</li>
        </ul>
        <button
          onClick={() => { const t = Date.now(); setNow(t); setEndsAt(t + EPS_MOCK.minutes * 60 * 1000); setStarted(true); }}
          className="mt-5 rounded-full bg-almi-coral px-7 py-3 font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark"
        >
          Start {formLabel}
        </button>
      </div>
    );
  }

  if (done) {
    const r = graded.READING;
    const l = graded.LISTENING;
    const correct = (r?.correct ?? 0) + (l?.correct ?? 0);
    const total = (r?.total ?? 0) + (l?.total ?? 0);
    const markOf = (s: Section, itemId: string, qid: string) => graded[s]?.marks.find((m) => m.itemId === itemId && m.questionId === qid) ?? null;
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-almi-line bg-almi-paper p-6 shadow-sm">
          <div className="flex items-baseline justify-between">
            <p className="font-semibold text-almi-ink">EPS-TOPIK style mock · {formLabel}</p>
            <span className="rounded-full bg-almi-bg-peach px-3 py-1 text-xs text-almi-text">practice score</span>
          </div>
          {timedOut && <p className="mt-2 text-sm text-almi-text-muted">Time was up, so the run was submitted with the answers you had given.</p>}
          <dl className="mt-4 space-y-2 text-sm">
            {ORDER.map((s) => (
              <div key={s} className="flex items-center justify-between">
                <dt className="text-almi-text">{LABEL[s]}</dt>
                <dd className="tabular-nums text-almi-text-muted">{graded[s]?.correct ?? 0}/{graded[s]?.total ?? 0}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 border-t border-almi-line pt-4 text-almi-text">
            Score <span className="font-semibold text-almi-ink">{epsPoints(correct, total)}/{EPS_MOCK.totalPoints}</span>
            <span className="text-almi-text-muted"> · {correct} of {total} correct</span>
          </p>
          <p className="mt-2 text-xs text-almi-text-muted">A practice score from AlmiKorean&apos;s own questions. It is not an official result.</p>
        </div>
        <div className="space-y-6">
          {ORDER.map((s) => (
            <div key={s} className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-almi-coral">{LABEL[s]} review</p>
              {bank[s].map((it) => (
                <div key={it.id} className="rounded-2xl border border-almi-line bg-almi-paper p-5">
                  {/* RR-441: the transcript arrives with the marks, after Finish. */}
                  {s === "LISTENING" && <ListeningAudio url={it.payload.audioUrl} transcript={graded[s]?.transcripts[it.id]} durationSec={it.payload.durationSec} playCount={it.payload.playCount} />}
                  {it.payload.passages?.map((p) => <p key={p.id} className="mb-3 whitespace-pre-line rounded-lg bg-almi-bg-peach/30 p-3 text-sm text-almi-text">{p.body}</p>)}
                  {it.payload.questions.map((q) => {
                    const key = `${s}:${it.id}:${q.id}`;
                    const mark = markOf(s, it.id, q.id);
                    return (
                      <fieldset key={q.id} className="mb-3">
                        <legend className="text-sm font-medium text-almi-ink">{q.stem}</legend>
                        <div className="mt-2 grid gap-1.5">
                          {shuffledOptions(it.title, q.id, q.options).map((o) => {
                            const chosen = answers[key] === o.id;
                            const isAnswer = mark !== null && o.id === mark.correctOptionId;
                            const wrongChosen = mark !== null && chosen && !isAnswer;
                            return (
                              <div key={o.id} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${isAnswer ? "border-almi-teal bg-almi-teal/10" : wrongChosen ? "border-almi-coral-deep bg-almi-coral/10" : "border-almi-line"}`}>
                                <span className="text-almi-text">{o.text}</span>
                                {isAnswer && <span className="ml-auto shrink-0 text-xs font-semibold text-almi-teal">correct</span>}
                                {wrongChosen && <span className="ml-auto shrink-0 text-xs font-semibold text-almi-coral-deep">your answer</span>}
                              </div>
                            );
                          })}
                        </div>
                        {/* RR-480: the coach note comes from the marked reply, not the page. */}
                        {graded[s]?.coach[it.id] && <p className="mt-1 text-xs text-almi-text-muted">Coach: {graded[s]?.coach[it.id]}</p>}
                      </fieldset>
                    );
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  const section = ORDER[step];
  const isLast = step === ORDER.length - 1;
  const lowTime = left <= 5 * 60;
  return (
    <div className="space-y-5">
      <div className="sticky top-0 z-10 flex items-center justify-between rounded-xl border border-almi-line bg-almi-paper/95 px-4 py-2 backdrop-blur">
        <p className="text-xs font-semibold uppercase tracking-widest text-almi-coral">{formLabel} · {LABEL[section]} <span className="text-almi-text-muted">({step + 1}/{ORDER.length})</span></p>
        <p role="timer" aria-label="Time left" className={`tabular-nums text-sm font-semibold ${lowTime ? "text-almi-coral-deep" : "text-almi-ink"}`}>{clock(left)}</p>
      </div>
      {bank[section].map((it, n) => (
        <div key={it.id} className="rounded-2xl border border-almi-line bg-almi-paper p-5">
          <p className="mb-2 text-xs font-semibold text-almi-text-muted">{n + 1 + (section === "LISTENING" ? bank.READING.length : 0)}.</p>
          {/* RR-441: no transcript while the mock runs. */}
          {section === "LISTENING" && <ListeningAudio url={it.payload.audioUrl} durationSec={it.payload.durationSec} playCount={it.payload.playCount} />}
          {it.payload.passages?.map((p) => <p key={p.id} className="mb-3 whitespace-pre-line rounded-lg bg-almi-bg-peach/30 p-3 text-sm text-almi-text">{p.body}</p>)}
          {it.payload.questions.map((q) => {
            const key = `${section}:${it.id}:${q.id}`;
            return (
              <fieldset key={q.id} className="mb-3">
                <legend className="text-sm font-medium text-almi-ink">{q.stem}</legend>
                <div className="mt-2 grid gap-1.5">
                  {shuffledOptions(it.title, q.id, q.options).map((o) => (
                    <label key={o.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${answers[key] === o.id ? "border-almi-coral" : "border-almi-line"}`}>
                      <input type="radio" name={key} value={o.id} checked={answers[key] === o.id} onChange={() => setAnswers((a) => ({ ...a, [key]: o.id }))} />
                      <span className="text-almi-text">{o.text}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          })}
        </div>
      ))}
      {error && <p role="alert" className="rounded-xl bg-almi-coral/10 px-4 py-3 text-sm text-almi-coral-deep">{error}</p>}
      <button
        onClick={() => { if (isLast) void finish(); else { setStep(step + 1); window.scrollTo({ top: 0 }); } }}
        disabled={busy}
        className="rounded-full bg-almi-coral px-7 py-3 font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark disabled:opacity-40"
      >
        {busy ? "Marking…" : isLast ? "Finish & see my score" : `Next: ${LABEL[ORDER[step + 1]]}`}
      </button>
    </div>
  );
}
