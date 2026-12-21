"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { scoreTopik, TOPIK_CONFIG, TOPIK_IBT_CONFIG, type TopikTrack, type TopikSection, type TopikResult } from "@/lib/topik/scoring";
import { ListeningAudio } from "@/components/ListeningAudio";
import { ModelAnswers } from "@/components/ModelAnswers";
import { WritingGrid } from "@/components/WritingGrid";
import { recordMarked } from "@/lib/study-store";
import { ExplainBlock, OptionBody, PassageBody } from "@/components/QuestionReview";
import { shuffledOptions } from "@/lib/topik/shuffle";
import { asGraded, errorFrom, type Graded } from "@/lib/topik/graded-response";
import { PBT, IBT } from "@/lib/topik/exam-format";
import { bandLabel, charsWithSpaces } from "@/lib/topik/char-count";
import { clock } from "@/lib/eps-mock";
import type { ModelAnswer, RunnerItem } from "@/lib/items";

const SECTION_LABEL: Record<TopikSection, string> = { LISTENING: "Listening", READING: "Reading", WRITING: "Writing" };
const TRACK_LABEL: Record<TopikTrack, string> = { TOPIK_I: "TOPIK I", TOPIK_II: "TOPIK II" };

type Bank = Partial<Record<TopikSection, RunnerItem[]>>;

// A full TOPIK mock (RR-439 core form, or one of the 20 RR-480 pack mocks).
//
// MARKING: objective sections are marked BY THE SERVER (/api/ko/submit) when the run finishes — the
// browser holds no key and computes no mark; the reasons, transcripts and coach notes come back with the
// marks. Writing is self-estimated (the AI feedback lives in Writing practice); the model answers come
// from /api/ko/model after Finish. scoreTopik is plain arithmetic over those numbers.
//
// RR-480 · THE COUNTDOWN STANDARD
//  - Official order and minutes per section (lib/topik/exam-format.ts PBT, frozen spec §1–2).
//  - Each section has a DEADLINE (a wall-clock time), saved with the answers in localStorage, so a reload
//    keeps both: the clock is never reset by reloading.
//  - On return to a saved run: Resume or Start new.
//  - A section ENDS AT ZERO: the answers stay as they are and the next section starts (or the run finishes).
//  - If the time ran out while the learner was away, an ask-first screen says so before anything moves on.
type Saved = { v: 1; step: number; endsAt: number; answers: Record<string, string>; writing: Record<string, string>; estimate: number; estimated: boolean };

export function MockRunner({ track, form, bank, format = "PBT" }: { track: TopikTrack; form: string; bank: Bank; format?: "PBT" | "IBT" }) {
  // RR-480: format "IBT" = practice in the IBT format (frozen spec §3): IBT order, minutes and the 400/600 scale.
  const fmt = format === "IBT" ? IBT[track] : PBT[track];
  const scoreCfg = format === "IBT" ? TOPIK_IBT_CONFIG[track] : TOPIK_CONFIG[track];
  const formLabel = format === "IBT" ? ` · practice in the IBT format, form ${form.replace(/^ibt/, "")}` : form.startsWith("m") ? ` ${form.slice(1)}` : "";
  const sections = fmt.order.filter((s) => (bank[s]?.length ?? 0) > 0) as TopikSection[];
  const storeKey = `almikorean-mock:${track}:${form}`;
  const [phase, setPhase] = useState<"intro" | "resume" | "away" | "run" | "done">("intro");
  const [step, setStep] = useState(0);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [writingTexts, setWritingTexts] = useState<Record<string, string>>({});
  const [writingEstimate, setWritingEstimate] = useState<number>(0);
  const [writingEstimated, setWritingEstimated] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [graded, setGraded] = useState<Partial<Record<TopikSection, Graded>>>({});
  const [models, setModels] = useState<Record<string, ModelAnswer | null>>({});
  const [result, setResult] = useState<TopikResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const saved = useRef<Saved | null>(null);
  const latest = useRef({ answers, writingTexts });
  useEffect(() => { latest.current = { answers, writingTexts }; }, [answers, writingTexts]);

  const writingItems = bank.WRITING ?? [];
  const minutesOf = (s: TopikSection) => fmt.minutes[s] ?? 0;
  const markOf = (section: TopikSection, itemId: string, questionId: string) =>
    graded[section]?.marks.find((m) => m.itemId === itemId && m.questionId === questionId) ?? null;

  // ── persistence ──
  const persist = useCallback((patch: Partial<Saved>) => {
    try {
      const cur = saved.current ?? { v: 1 as const, step: 0, endsAt: 0, answers: {}, writing: {}, estimate: 0, estimated: false };
      const next = { ...cur, ...patch };
      saved.current = next;
      localStorage.setItem(storeKey, JSON.stringify(next));
    } catch { /* storage full or blocked: the run still works, it just will not survive a reload */ }
  }, [storeKey]);
  const clearSaved = useCallback(() => { saved.current = null; try { localStorage.removeItem(storeKey); } catch { /* ignore */ } }, [storeKey]);

  // on first render: is there a run to resume?
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storeKey);
      const s = raw ? (JSON.parse(raw) as Saved) : null;
      if (s && s.v === 1 && typeof s.endsAt === "number" && s.step >= 0 && s.step < sections.length) {
        saved.current = s;
        setPhase("resume");
      }
    } catch { /* unreadable save: ignore it */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeKey]);

  function startNew() {
    clearSaved();
    const t = Date.now();
    const end = t + minutesOf(sections[0]) * 60_000;
    setAnswers({}); setWritingTexts({}); setWritingEstimate(0); setWritingEstimated(false);
    setGraded({}); setModels({}); setResult(null); setShowReview(false); setError(null); setNotice(null);
    setStep(0); setNow(t); setEndsAt(end); setPhase("run");
    persist({ v: 1, step: 0, endsAt: end, answers: {}, writing: {}, estimate: 0, estimated: false });
  }

  function resume() {
    const s = saved.current;
    if (!s) return startNew();
    setAnswers(s.answers ?? {}); setWritingTexts(s.writing ?? {}); setWritingEstimate(s.estimate ?? 0); setWritingEstimated(!!s.estimated);
    setStep(s.step); setEndsAt(s.endsAt); setNow(Date.now());
    // ask first: the section's time ran out while the learner was away
    setPhase(Date.now() >= s.endsAt ? "away" : "run");
  }

  // ── finish: mark every objective section on the server, then aggregate ──
  const finish = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const collected: Partial<Record<TopikSection, Graded>> = {};
    const { answers: ans, writingTexts: wt } = latest.current;
    try {
      for (const s of sections) {
        if (s === "WRITING") continue;
        const items = bank[s] ?? [];
        if (items.length === 0) continue;
        const res = await fetch("/api/ko/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: items.map((it) => ({
              itemId: it.id,
              answers: Object.fromEntries(
                it.payload.questions.map((q) => [q.id, ans[`${s}:${it.id}:${q.id}`]] as const).filter(([, v]) => typeof v === "string"),
              ) as Record<string, string>,
            })),
          }),
        });
        const raw: unknown = await res.json();
        const data = asGraded(raw);
        if (!res.ok || !data) { setError(errorFrom(raw, "Could not mark this mock right now.")); setBusy(false); return; }
        collected[s] = data;
        recordMarked(track, s, items, data, (i, q) => ans[`${s}:${i}:${q}`]); // RR-480: notebook + forecast history
      }
      if (writingItems.length) {
        const res = await fetch("/api/ko/model", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ finished: true, items: writingItems.map((w) => ({ itemId: w.id, text: wt[w.id] ?? "" })) }),
        });
        const raw = (await res.json()) as { ok?: boolean; models?: Record<string, ModelAnswer | null> };
        if (res.ok && raw.ok && raw.models) setModels(raw.models);
      }
    } catch {
      setError("Could not reach the marking service.");
      setBusy(false);
      return;
    }
    const inputs = sections.map((s) =>
      s === "WRITING" ? { section: "WRITING" as TopikSection, score: writingEstimated ? writingEstimate : 0 } : { section: s, score: collected[s]?.percent ?? 0 },
    ).map((x) => ({ ...x, score: (x.score * (scoreCfg.sections.find((c) => c.section === x.section)?.scaleMax ?? 100)) / 100 }));
    setGraded(collected);
    setResult(scoreTopik(track, inputs, scoreCfg));
    setPhase("done");
    clearSaved();
    setBusy(false);
  }, [bank, busy, sections, track, scoreCfg, writingEstimate, writingEstimated, writingItems, clearSaved]);

  // move to the next section (by the button or at zero), or finish after the last one
  const advance = useCallback((byClock: boolean) => {
    const cur = sections[step];
    if (step >= sections.length - 1) { void finish(); return; }
    const next = step + 1;
    const t = Date.now();
    const end = t + minutesOf(sections[next]) * 60_000;
    setStep(next); setEndsAt(end); setNow(t);
    setNotice(byClock ? `Time is up for ${SECTION_LABEL[cur]}. Your answers there are kept as they were. ${SECTION_LABEL[sections[next]]} has started.` : null);
    persist({ step: next, endsAt: end });
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, sections, finish, persist]);

  // the clock ticks while a section runs
  useEffect(() => {
    if (phase !== "run" || endsAt === null) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [phase, endsAt]);
  const left = endsAt === null ? 0 : (endsAt - now) / 1000;
  // a section ends at zero
  // (once per deadline: a failed final submit shows its error and waits for the button, it does not loop)
  const zeroHandled = useRef<number | null>(null);
  useEffect(() => {
    if (phase === "run" && endsAt !== null && left <= 0 && !busy && zeroHandled.current !== endsAt) {
      zeroHandled.current = endsAt;
      advance(true);
    }
  }, [phase, endsAt, left, busy, advance]);

  // autosave answers and writing as they change
  useEffect(() => { if (phase === "run") persist({ answers, writing: writingTexts, estimate: writingEstimate, estimated: writingEstimated }); }, [phase, answers, writingTexts, writingEstimate, writingEstimated, persist]);

  const totalMinutes = sections.reduce((n, s) => n + minutesOf(s), 0);

  // ---- intro / resume / away ----
  if (phase === "intro" || phase === "resume" || phase === "away") {
    const s = saved.current;
    return (
      <div className="rounded-2xl border border-almi-line bg-almi-paper p-6">
        {phase === "away" && s ? (
          <>
            <p className="font-semibold text-almi-ink">Time ran out while you were away</p>
            <p className="mt-2 text-sm text-almi-text">
              The {SECTION_LABEL[sections[s.step]]} clock reached zero while this page was closed. Your answers in that section are kept as
              they were. Nothing moves on until you choose.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button onClick={() => { setPhase("run"); advance(true); }} className="rounded-full bg-almi-coral px-6 py-2.5 font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark">
                {s.step >= sections.length - 1 ? "Finish and see my estimate" : `Go on to ${SECTION_LABEL[sections[s.step + 1]]}`}
              </button>
              <button onClick={startNew} className="rounded-full border border-almi-line px-6 py-2.5 font-medium text-almi-ink hover:border-almi-coral">Start new</button>
            </div>
          </>
        ) : phase === "resume" && s ? (
          <>
            <p className="font-semibold text-almi-ink">You have a mock in progress</p>
            <p className="mt-2 text-sm text-almi-text">
              Section {s.step + 1} of {sections.length}: {SECTION_LABEL[sections[s.step]]}.{" "}
              {Date.now() < s.endsAt ? `${clock((s.endsAt - Date.now()) / 1000)} left on its clock (the clock kept running).` : "Its time has run out."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button onClick={resume} className="rounded-full bg-almi-coral px-6 py-2.5 font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark">Resume</button>
              <button onClick={startNew} className="rounded-full border border-almi-line px-6 py-2.5 font-medium text-almi-ink hover:border-almi-coral">Start new</button>
            </div>
          </>
        ) : (
          <>
            <p className="font-semibold text-almi-ink">{TRACK_LABEL[track]} mock{formLabel}</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-almi-text">
              {sections.map((sec) => (
                <li key={sec}>
                  {SECTION_LABEL[sec]}: {sec === "WRITING" ? `${writingItems.length} tasks (${writingItems.map((w) => w.payload.writing?.taskNumber).join(", ")})` : `${(bank[sec] ?? []).reduce((n, it) => n + it.payload.questions.length, 0)} questions`} in {minutesOf(sec)} minutes.
                </li>
              ))}
              <li>{totalMinutes} minutes in all, scored out of {fmt.totalMax}. The level comes from the total; there are no section minimums.</li>
              <li>Each section has its own clock. At zero the section ends and the next one starts. Your answers are saved in this browser, so a reload keeps them and the clock.</li>
            </ul>
            <button onClick={startNew} className="mt-5 rounded-full bg-almi-coral px-7 py-3 font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark">Start the mock</button>
          </>
        )}
      </div>
    );
  }

  // ---- results ----
  if (phase === "done" && result) {
    const cheapest = result.sections.find((s) => s.section === result.cheapestGainSection);
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-almi-line bg-almi-paper p-6 shadow-sm">
          <div className="flex items-baseline justify-between">
            <p className="font-semibold text-almi-ink">{TRACK_LABEL[track]} mock{formLabel} · {result.levelLabel}</p>
            <span className="rounded-full bg-almi-bg-peach px-3 py-1 text-xs text-almi-text">practice estimate</span>
          </div>
          <dl className="mt-4 space-y-2">
            {result.sections.map((s) => {
              const isWriting = s.section === "WRITING";
              const obj = isWriting ? null : graded[s.section];
              return (
                <div key={s.section} className="flex items-center justify-between text-sm">
                  <dt className="text-almi-text">
                    {SECTION_LABEL[s.section]}
                    {isWriting && <span className="ml-2 rounded bg-almi-bg-peach px-1.5 py-0.5 text-[10px] font-medium text-almi-text-muted">{writingEstimated ? "self-estimated" : "not estimated"}</span>}
                  </dt>
                  <dd className="tabular-nums text-almi-text-muted">{obj ? `${obj.correct}/${obj.total} → ` : ""}{s.score}/{s.scaleMax}</dd>
                </div>
              );
            })}
          </dl>
          <div className="mt-4 border-t border-almi-line pt-4 text-sm">
            <p className="text-almi-text">Total <span className="font-semibold text-almi-ink">{result.total}/{result.totalMax}</span>{" "}→ <span className="font-semibold text-almi-teal">{result.levelLabel}</span></p>
            {cheapest && <p className="mt-2 text-almi-text">Points are cheapest for you in <span className="font-semibold text-almi-ink">{SECTION_LABEL[cheapest.section]}</span>{" "}({cheapest.headroom} still available).</p>}
            <p className="mt-2 text-xs text-almi-text-muted">{result.honestyLine} Each section is shown out of 100 on this practice screen.</p>
          </div>
        </div>
        {track === "TOPIK_II" && !writingEstimated && (
          <p className="text-xs text-almi-text-muted">Your Writing wasn&apos;t self-estimated, so it counted as 0 toward the total. Real Writing is graded on official criteria — treat this level as a floor.</p>
        )}

        <button onClick={() => setShowReview((v) => !v)} className="text-sm font-medium text-almi-coral hover:underline">
          {showReview ? "Hide answer review" : "Show answer review"}
        </button>

        {showReview && (
          <div className="space-y-6">
            {sections.map((sec) =>
              sec === "WRITING" ? (
                <div key={sec} className="space-y-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-almi-coral">Writing review</p>
                  {writingItems.map((wi) => wi.payload.writing && (
                    <div key={wi.id} className="space-y-3 rounded-2xl border border-almi-line bg-almi-paper p-5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-almi-coral">Task {wi.payload.writing.taskNumber}</p>
                      <p className="whitespace-pre-line text-sm text-almi-text" lang="ko">{wi.payload.writing.prompt}</p>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-almi-text-muted">Your response ({charsWithSpaces(writingTexts[wi.id] ?? "")}자, 띄어쓰기 포함)</p>
                      <p className="whitespace-pre-line rounded-lg bg-almi-bg-peach/30 p-3 text-sm text-almi-text" lang="ko">{writingTexts[wi.id] || "—"}</p>
                      {/* RR-480: the model answers arrive from /api/ko/model after Finish; they are not in the page. */}
                      {models[wi.id] && <ModelAnswers model={models[wi.id]!} />}
                    </div>
                  ))}
                  <p className="text-xs text-almi-text-muted">Writing isn&apos;t auto-marked here. For AI feedback on the official criteria (an estimate), use Writing practice.</p>
                </div>
              ) : (
                <div key={sec} className="space-y-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-almi-coral">{SECTION_LABEL[sec]} review</p>
                  {(bank[sec] ?? []).map((it) => (
                    <div key={it.id} className="rounded-2xl border border-almi-line bg-almi-paper p-5">
                      {/* Review (after Finish only). The transcript comes from the marked reply, never from the page. */}
                      {it.section === "LISTENING" && (
                        <ListeningAudio url={it.payload.audioUrl} transcript={graded[sec]?.transcripts[it.id]} durationSec={it.payload.durationSec} playCount={it.payload.playCount} />
                      )}
                      {it.payload.passages?.map((p) => <PassageBody key={p.id} passage={p} />)}
                      {it.payload.questions.map((q, qi) => {
                        const key = `${sec}:${it.id}:${q.id}`;
                        const mark = markOf(sec, it.id, q.id);
                        const opts = shuffledOptions(it.title, q.id, q.options);
                        return (
                          <fieldset key={q.id} className="mb-3">
                            <legend className="text-sm font-medium text-almi-ink" lang="ko">{q.number ? `${q.number}. ` : ""}{q.stem}</legend>
                            <div className="mt-2 grid gap-1.5">
                              {opts.map((o) => {
                                const chosen = answers[key] === o.id;
                                const isAnswer = mark !== null && o.id === mark.correctOptionId;
                                const wrongChosen = mark !== null && chosen && !isAnswer;
                                return (
                                  <div key={o.id} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${isAnswer ? "border-almi-teal bg-almi-teal/10" : wrongChosen ? "border-almi-coral-deep bg-almi-coral/10" : "border-almi-line"}`}>
                                    <OptionBody option={o} />
                                    {isAnswer && <span className="ml-auto shrink-0 text-xs font-semibold text-almi-teal">correct</span>}
                                    {wrongChosen && <span className="ml-auto shrink-0 text-xs font-semibold text-almi-coral-deep">your answer</span>}
                                  </div>
                                );
                              })}
                            </div>
                            <ExplainBlock explain={mark?.explain} options={opts} correctOptionId={mark?.correctOptionId} coach={qi === 0 ? graded[sec]?.coach[it.id] : undefined} />
                          </fieldset>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ),
            )}
          </div>
        )}

        <button onClick={startNew} className="rounded-full border border-almi-line px-6 py-2.5 text-sm font-medium text-almi-ink hover:border-almi-coral">Start this mock again</button>
      </div>
    );
  }

  // ---- a section step ----
  const section = sections[step];
  const isLast = step === sections.length - 1;
  const low = left <= 300;

  return (
    <div className="space-y-5">
      <div className="sticky top-0 z-10 -mx-2 flex items-center justify-between gap-3 rounded-xl border border-almi-line bg-almi-paper/95 px-3 py-2 backdrop-blur">
        <p className="text-xs font-semibold uppercase tracking-widest text-almi-coral">
          {TRACK_LABEL[track]} · {SECTION_LABEL[section]} <span className="text-almi-text-muted">({step + 1}/{sections.length})</span>
        </p>
        <p role="timer" aria-label={`${SECTION_LABEL[section]} time left`} className={`tabular-nums text-lg font-bold ${low ? "text-almi-coral-deep" : "text-almi-ink"}`}>{clock(left)}</p>
      </div>
      {notice && <p role="status" className="rounded-xl bg-almi-bg-peach/50 px-4 py-3 text-sm text-almi-text">{notice}</p>}

      {section === "WRITING" ? (
        <div className="rounded-2xl border border-almi-line bg-almi-paper p-5">
          {writingItems.map((wi) => wi.payload.writing && (
            <div key={wi.id} className="mb-6 border-b border-almi-line pb-6 last:border-b-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-almi-coral" lang="ko">Task {wi.payload.writing.taskNumber}{wi.payload.writing.charMin ? ` · ${bandLabel(wi.payload.writing.charMin, wi.payload.writing.charMax!)}` : ""}</p>
              <p className="mt-2 whitespace-pre-line text-almi-text" lang="ko">{wi.payload.writing.prompt}</p>
              {wi.payload.writing.guidance && <p className="mt-2 text-xs text-almi-text-muted">{wi.payload.writing.guidance}</p>}
              <WritingGrid
                id={wi.id}
                taskNumber={wi.payload.writing.taskNumber}
                value={writingTexts[wi.id] ?? ""}
                onChange={(v) => setWritingTexts((w) => ({ ...w, [wi.id]: v }))}
                charMin={wi.payload.writing.charMin}
                charMax={wi.payload.writing.charMax}
              />
            </div>
          ))}
          <div className="mt-4 rounded-lg bg-almi-bg-peach/30 p-3 text-sm">
            <p className="text-almi-text">Real Writing is graded by raters on official criteria; this mock doesn&apos;t auto-score it. Self-estimate your Writing out of 100 to include it in your total:</p>
            <div className="mt-2 flex items-center gap-3">
              <input type="range" aria-label="Your own estimate for Writing, out of 100" min={0} max={100} value={writingEstimate} onChange={(e) => { setWritingEstimate(Number(e.target.value)); setWritingEstimated(true); }} className="flex-1" />
              <span className="w-14 text-right tabular-nums font-semibold text-almi-ink">{writingEstimate}/100</span>
            </div>
            {!writingEstimated && <p className="mt-1 text-xs text-almi-text-muted">(optional — leave it and Writing counts as 0)</p>}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {(bank[section] ?? []).map((it) => (
            <div key={it.id} className="rounded-2xl border border-almi-line bg-almi-paper p-5">
              {/* RR-441/RR-480: no transcript while the mock runs. */}
              {it.section === "LISTENING" && (
                <ListeningAudio url={it.payload.audioUrl} durationSec={it.payload.durationSec} playCount={it.payload.playCount} />
              )}
              {it.payload.passages?.map((p) => <PassageBody key={p.id} passage={p} />)}
              {it.payload.questions.map((q) => {
                const key = `${section}:${it.id}:${q.id}`;
                const opts = shuffledOptions(it.title, q.id, q.options);
                return (
                  <fieldset key={q.id} className="mb-3">
                    <legend className="text-sm font-medium text-almi-ink" lang="ko">{q.number ? `${q.number}. ` : ""}{q.stem}</legend>
                    <div className="mt-2 grid gap-1.5">
                      {opts.map((o) => {
                        const chosen = answers[key] === o.id;
                        return (
                          <label key={o.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${chosen ? "border-almi-coral" : "border-almi-line"}`}>
                            <input type="radio" name={key} value={o.id} checked={chosen} onChange={() => setAnswers((a) => ({ ...a, [key]: o.id }))} />
                            <OptionBody option={o} />
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {error && <p role="alert" className="rounded-xl bg-almi-coral/10 px-4 py-3 text-sm text-almi-coral-deep">{error}</p>}

      <button onClick={() => advance(false)} disabled={busy} className="rounded-full bg-almi-coral px-7 py-3 font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark disabled:opacity-40">
        {busy ? "Marking…" : isLast ? "Finish & see my estimate" : `End this section: go to ${SECTION_LABEL[sections[step + 1]]}`}
      </button>
      <p className="text-xs text-almi-text-muted">Practice mock. Scores are practice estimates — only NIIED&apos;s official sitting awards a level.</p>
    </div>
  );
}
