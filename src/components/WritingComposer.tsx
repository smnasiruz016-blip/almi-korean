"use client";

import { useMemo, useState } from "react";
import { orderWritingTasks } from "@/lib/writing-order";
import { errorFrom } from "@/lib/topik/graded-response";
import { asWritingGraded, type Band, type WritingGraded } from "@/lib/topik/writing-response";
import type { ModelAnswer, RunnerItem } from "@/lib/items";
import { ModelAnswers } from "@/components/ModelAnswers";
import { WritingGrid } from "@/components/WritingGrid";
import { bandLabel, charsWithSpaces } from "@/lib/topik/char-count";

// TOPIK II Writing (Tasks 51–54): the composer, a LIVE character counter against each task's
// band, and criteria-based AI feedback from /api/ko/writing.
//
// ── THE ITEM IS CARRIED, NOT JUST ITS PROMPT ──
// This used to map straight to `payload.writing` and throw the item away, which was fine for a
// counter and impossible for grading: the server re-loads the task by its stable id, so the id
// has to survive to the submit. The prompt is still rendered from the client copy, but the
// server never trusts it — it grades against its OWN copy of the task it loaded by that id.
//
// Nothing here computes a band or an estimate. Both come from the server, and both are labelled
// an estimate wherever they appear — real TOPIK 쓰기 is scored by trained human raters, and only
// NIIED awards a result.

const BAND_LABEL: Record<Band, string> = { strong: "Strong", adequate: "Adequate", limited: "Developing" };
const BAND_CLASS: Record<Band, string> = {
  strong: "border-almi-teal bg-almi-teal/10 text-almi-ink",
  adequate: "border-almi-line bg-almi-bg-peach/40 text-almi-ink",
  limited: "border-almi-coral bg-almi-coral/10 text-almi-ink",
};

function Criterion({ label, korean, band }: { label: string; korean: string; band: Band }) {
  return (
    <div className={`rounded-xl border px-4 py-3 ${BAND_CLASS[band]}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-almi-text-muted">
        {label} <span className="font-normal">· {korean}</span>
      </p>
      <p className="mt-1 font-semibold">{BAND_LABEL[band]}</p>
    </div>
  );
}

export function WritingComposer({ items }: { items: RunnerItem[] }) {
  // RR-441: grouped by task (51, 52, 53, 54), bank order inside each task.
  const tasks = useMemo(() => orderWritingTasks(items), [items]);
  const [idx, setIdx] = useState(0);
  const [text, setText] = useState("");
  const [graded, setGraded] = useState<WritingGraded | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // RR-480: the model answers are not in the page. They arrive after a submit: with the AI feedback,
  // or from /api/ko/model when the learner submits their answer without (or before) AI feedback.
  const [model, setModel] = useState<ModelAnswer | null>(null);
  const [showModel, setShowModel] = useState(false);
  const item = tasks[idx];
  const task = item?.payload.writing;

  if (!item || !task) {
    return <div className="rounded-2xl border border-dashed border-almi-line bg-almi-paper p-6 text-almi-text">Writing prompts arrive with Batch 1.</div>;
  }

  const count = charsWithSpaces(text);
  const min = task.charMin;
  const max = task.charMax;
  const bandText = min != null && max != null ? bandLabel(min, max) : "no fixed length";

  function pick(i: number) {
    setIdx(i);
    setText("");
    setGraded(null);
    setError(null);
    setShowModel(false);
    setModel(null);
  }

  async function revealModels() {
    if (busy || !text.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/ko/model", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: [{ itemId: item.id, text }] }) });
      const raw = (await res.json()) as { ok?: boolean; models?: Record<string, ModelAnswer | null>; error?: string };
      if (!res.ok || !raw.ok || !raw.models) setError(errorFrom(raw, "Could not load the model answers."));
      else { setModel(raw.models[item.id] ?? null); setShowModel(true); }
    } catch {
      setError("Could not reach the server.");
    }
    setBusy(false);
  }

  async function submit() {
    if (busy || !text.trim()) return;
    setBusy(true);
    setError(null);
    try {
      // The id and the learner's Korean. Nothing else — no prompt, no task number, no band.
      const res = await fetch("/api/ko/writing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id, text }),
      });
      // Checked, not cast — see lib/topik/writing-response.ts.
      const raw: unknown = await res.json();
      const data = asWritingGraded(raw);
      if (!res.ok || !data) setError(errorFrom(raw, "Could not assess this response right now."));
      else { setGraded(data); if (data.modelAnswer) { setModel(data.modelAnswer as ModelAnswer); setShowModel(true); } }
    } catch {
      setError("Could not reach the feedback service.");
    }
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      {tasks.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {tasks.map((it, i) => (
            <button
              key={it.id}
              onClick={() => pick(i)}
              aria-label={`Task ${it.payload.writing!.taskNumber}, item ${tasks.slice(0, i + 1).filter((t) => t.payload.writing!.taskNumber === it.payload.writing!.taskNumber).length}`}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${i === idx ? "bg-almi-coral text-almi-ink" : "border border-almi-line text-almi-text"}`}
            >
              {/* RR-439: 15 items per task now, so each is numbered within its task (51·1 … 51·15). */}
              {it.payload.writing!.taskNumber}·{tasks.slice(0, i + 1).filter((t) => t.payload.writing!.taskNumber === it.payload.writing!.taskNumber).length}
            </button>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-almi-line bg-almi-paper p-5">
        <div className="flex items-baseline justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-almi-coral">Task {task.taskNumber}</p>
          <span className="text-xs text-almi-text-muted" lang="ko">Required: {bandText}</span>
        </div>
        <p className="mt-2 whitespace-pre-line text-almi-text">{task.prompt}</p>
        {task.guidance && <p className="mt-2 text-xs text-almi-text-muted">{task.guidance}</p>}

        {/* RR-480: 원고지-style grid + live counter, one count WITH spaces (round 2, owner decision). */}
        <WritingGrid id={item.id} taskNumber={task.taskNumber} value={text} onChange={setText} charMin={min} charMax={max} />

        <button
          onClick={submit}
          disabled={busy || count === 0}
          className="mt-4 rounded-full bg-almi-coral px-7 py-3 font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark disabled:opacity-40"
        >
          {busy ? "Assessing…" : graded ? "Assess again" : "Get criteria feedback"}
        </button>
        <button
          type="button"
          onClick={() => (model ? setShowModel((v) => !v) : void revealModels())}
          disabled={busy || count === 0}
          aria-expanded={showModel}
          className="ml-3 mt-4 rounded-full border border-almi-line px-6 py-3 text-sm font-medium text-almi-ink hover:border-almi-coral disabled:opacity-40"
        >
          {model ? (showModel ? "Hide model answers" : "Show model answers") : "Submit my answer and see the model answers"}
        </button>
      </div>

      {showModel && model && <ModelAnswers model={model} />}

      {/* role="alert" so the failure is ANNOUNCED, not just coloured. Without it the only
          signal that an assessment failed is a red box a screen-reader user never hears. */}
      {error && <p role="alert" className="rounded-xl bg-almi-coral/10 px-4 py-3 text-sm text-almi-coral-deep">{error}</p>}

      {graded && (
        <div className="rounded-2xl border border-almi-line bg-almi-paper p-6">
          <div className="flex items-baseline justify-between">
            <p className="font-semibold text-almi-ink">Task {graded.taskNumber} · criteria feedback</p>
            <span className="rounded-full bg-almi-bg-peach px-3 py-1 text-xs text-almi-text">practice estimate</span>
          </div>

          <p className="mt-3 text-almi-text">
            Practice estimate: <strong className="text-almi-ink">{graded.taskPoints ? `${graded.taskPoints.estimate}/${graded.taskPoints.max} points` : `${graded.estimate}/100`}</strong>
            {graded.taskPoints && <span className="text-almi-text-muted"> ({graded.estimate}/100)</span>}
            {graded.band && (
              <span className="text-almi-text-muted">
                {" "}· {graded.chars} 자 ({graded.band.withinBand ? "within" : "outside"} the {graded.band.min}–{graded.band.max} band)
              </span>
            )}
          </p>

          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <Criterion label="Content & task" korean="내용 및 과제 수행" band={graded.feedback.contentAndTask} />
            {/* Absent for Tasks 51/52 by design — a blank completion has no discourse to
                organise, so no band is shown rather than an empty one. */}
            {graded.feedback.organization && (
              <Criterion label="Organisation" korean="글의 전개 구조" band={graded.feedback.organization} />
            )}
            <Criterion label="Language use" korean="언어사용" band={graded.feedback.languageUse} />
          </div>

          <p className="mt-4 text-almi-text">{graded.feedback.overallComment}</p>

          {graded.feedback.strengths.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-almi-text-muted">What worked</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-almi-text">
                {graded.feedback.strengths.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          )}
          {graded.feedback.improvements.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-almi-text-muted">Next time</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-almi-text">
                {graded.feedback.improvements.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          )}

          <p className="mt-4 text-xs text-almi-text-muted">
            This estimate is AlmiKorean&apos;s own, derived from the criteria bands above — it is not TOPIK&apos;s official
            weighting and not an official score. Real TOPIK 쓰기 is graded by trained human raters, and only NIIED&apos;s official
            sitting awards a result.
          </p>
        </div>
      )}

      <p className="text-xs text-almi-text-muted">
        Real TOPIK Writing is graded by trained human raters on official criteria (내용 및 과제 수행, 글의 전개 구조,
        언어사용). Anything shown here is an <strong>estimate</strong>{" "}mirroring those criteria — never an official result.
      </p>
    </div>
  );
}
