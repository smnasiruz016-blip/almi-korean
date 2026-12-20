"use client";

// RR-480 · Speaking practice runner: one task at a time — listen to the prompt, a prep countdown, then an
// answer countdown while the browser records (MediaRecorder; the recording stays in this tab, it is never
// uploaded). When the answer time ends (or the learner stops), the learner can play their recording back,
// and the two model answers (mid and high, AlmiKorean estimates) are fetched and played.
// Timings are the pack's "AlmiKorean practice format", not confirmed official timings.
import { useEffect, useRef, useState } from "react";
import type { SpeakingSet, SpeakingTask, SpeakingModels } from "@/lib/speaking";

type Phase = "ready" | "prep" | "answer" | "done";
type Models = SpeakingModels & { dialogue?: { speaker: string; text: string }[] };

function useCountdown(endsAt: number | null, onZero: () => void): number {
  const [now, setNow] = useState(() => Date.now());
  const fired = useRef<number | null>(null);
  useEffect(() => {
    if (endsAt === null) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [endsAt]);
  const left = endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000));
  useEffect(() => {
    if (endsAt !== null && left === 0 && fired.current !== endsAt) {
      fired.current = endsAt;
      onZero();
    }
  }, [left, endsAt, onZero]);
  return left;
}

function TaskView({ task, onNext, last }: { task: SpeakingTask; onNext: () => void; last: boolean }) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [recUrl, setRecUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [models, setModels] = useState<Models | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  const stopRecording = () => {
    const r = recorder.current;
    if (r && r.state !== "inactive") r.stop();
  };
  const finish = () => {
    stopRecording();
    setEndsAt(null);
    setPhase("done");
    fetch("/api/ko/speaking-model", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ taskId: task.id, attempted: true }) })
      .then((r) => r.json())
      .then((j: { ok?: boolean; models?: Models; error?: string }) => (j.ok && j.models ? setModels(j.models) : setModelError(j.error ?? "The model answers could not be loaded.")))
      .catch(() => setModelError("The model answers could not be loaded."));
  };
  const startAnswer = async () => {
    setPhase("answer");
    setEndsAt(Date.now() + task.answerSeconds * 1000);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      chunks.current = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecUrl(URL.createObjectURL(new Blob(chunks.current, { type: r.mimeType || "audio/webm" })));
      };
      r.start();
      recorder.current = r;
    } catch {
      setMicError("The microphone is not available, so this answer is not recorded. You can still speak aloud and compare with the models.");
    }
  };
  const onZero = () => (phase === "prep" ? void startAnswer() : phase === "answer" ? finish() : undefined);
  const left = useCountdown(endsAt, onZero);
  useEffect(() => () => { stopRecording(); if (recUrl) URL.revokeObjectURL(recUrl); }, [recUrl]);

  return (
    <section className="mt-6 rounded-2xl border border-almi-line bg-almi-paper p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-almi-text-muted">
        Task {task.number} · {task.typeEn} ({task.typeKo}) · prep {task.prepSeconds}s · answer {task.answerSeconds}s · {task.timingLabel}
      </p>
      <p className="mt-3 text-almi-ink" lang="ko">{task.cardKo}</p>
      <p className="mt-1 text-sm text-almi-text-muted">{task.cardEn}</p>
      {task.pictures && task.pictures.length > 0 && (
        <div className={task.pictures.length > 1 ? "mt-3 grid gap-2 sm:grid-cols-2" : "mt-3 max-w-[480px]"} data-speaking-pictures>
          {task.pictures.map((p) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p.src} src={p.src} alt={p.alt} width={240} height={160} className="h-auto w-full rounded-lg border border-almi-line bg-white" />
          ))}
        </div>
      )}
      {task.picture && (
        <details className="mt-2 text-sm text-almi-text-muted">
          <summary className="cursor-pointer">The picture in words</summary>
          <p className="mt-1">{task.picture}</p>
        </details>
      )}
      {task.chart && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={task.chart.src} alt={task.data ?? ""} width={task.chart.width} height={task.chart.height} className="mt-3 h-auto w-full max-w-[400px] rounded-lg border border-almi-line bg-white" data-speaking-chart />
      )}
      {task.data && (
        <details className="mt-2 text-sm text-almi-text-muted">
          <summary className="cursor-pointer">The data in words</summary>
          <p className="mt-1">{task.data}</p>
        </details>
      )}
      {task.dataNote && <p className="mt-2 text-xs text-almi-text-muted">{task.dataNote}</p>}
      {task.learnerRole && <p className="mt-2 text-sm text-almi-text">You speak as: <span lang="ko">{task.learnerRole}</span></p>}
      <div className="mt-3 space-y-2">
        {task.promptAudio && <audio controls preload="none" src={task.promptAudio} className="w-full" aria-label="Task prompt audio" />}
        {task.dialogueAudio && (
          <div>
            <p className="text-xs text-almi-text-muted">The conversation (the text is shown after your answer):</p>
            <audio controls preload="none" src={task.dialogueAudio} className="w-full" aria-label="Conversation audio" />
          </div>
        )}
      </div>

      {phase === "ready" && (
        <button type="button" onClick={() => { setPhase("prep"); setEndsAt(Date.now() + task.prepSeconds * 1000); }} className="mt-4 rounded-full bg-almi-coral px-5 py-2 font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark">
          Start {task.prepSeconds}s preparation
        </button>
      )}
      {(phase === "prep" || phase === "answer") && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p role="timer" aria-live="polite" className="rounded-full bg-almi-ink px-4 py-1.5 font-mono text-almi-on-dark">
            {phase === "prep" ? "Prepare" : "Speak now"} · {left}s
          </p>
          {phase === "prep" ? (
            <button type="button" onClick={() => void startAnswer()} className="rounded-full border border-almi-line px-4 py-1.5 text-sm hover:border-almi-coral">Start answering now</button>
          ) : (
            <button type="button" onClick={finish} className="rounded-full border border-almi-line px-4 py-1.5 text-sm hover:border-almi-coral">Stop and finish</button>
          )}
          {phase === "answer" && !micError && <span className="text-sm text-almi-text-muted">Recording in this browser only — nothing is uploaded.</span>}
        </div>
      )}
      {micError && <p className="mt-2 text-sm text-almi-text">{micError}</p>}

      {phase === "done" && (
        <div className="mt-4 space-y-3">
          {recUrl && (
            <div>
              <p className="text-sm font-semibold text-almi-ink">Your answer</p>
              <audio controls src={recUrl} className="w-full" aria-label="Your recorded answer" />
            </div>
          )}
          {modelError && <p className="text-sm text-almi-text">{modelError}</p>}
          {models && (
            <>
              {models.dialogue && (
                <div className="rounded-lg bg-almi-bg-peach/30 p-3 text-sm" lang="ko">
                  {models.dialogue.map((d, i) => <p key={i}><span className="font-semibold">{d.speaker}:</span> {d.text}</p>)}
                </div>
              )}
              {(["mid", "high"] as const).map((lv) => (
                <div key={lv} className="rounded-lg border border-almi-line p-3">
                  <p className="text-sm font-semibold text-almi-ink">{lv === "mid" ? "Mid model" : "High model"} · {models[lv].level}</p>
                  {models[lv].audio && <audio controls preload="none" src={models[lv].audio} className="mt-2 w-full" aria-label={`${lv} model answer audio`} />}
                  <p className="mt-2 text-sm text-almi-text" lang="ko">{models[lv].text}</p>
                </div>
              ))}
              <p className="text-sm text-almi-text"><span className="font-semibold">Why the high model scores higher: </span>{models.whyHighIsBetter}</p>
            </>
          )}
          <button type="button" onClick={onNext} className="rounded-full bg-almi-coral px-5 py-2 font-semibold text-almi-ink hover:bg-almi-coral-deep hover:text-almi-on-dark">
            {last ? "Back to the first task" : "Next task"}
          </button>
        </div>
      )}
    </section>
  );
}

export function SpeakingRunner({ set }: { set: SpeakingSet }) {
  const [i, setI] = useState(0);
  const task = set.tasks[i];
  return (
    <div>
      <nav aria-label="Tasks" className="mt-4 flex flex-wrap gap-2 text-sm">
        {set.tasks.map((t, k) => (
          <button key={t.id} type="button" onClick={() => setI(k)} className={`rounded-full px-3 py-1 ${k === i ? "bg-almi-coral text-almi-ink" : "border border-almi-line text-almi-text"}`}>
            Task {t.number}
          </button>
        ))}
      </nav>
      <TaskView key={task.id} task={task} last={i === set.tasks.length - 1} onNext={() => setI((i + 1) % set.tasks.length)} />
      <p className="mt-4 text-xs text-almi-text-muted">
        AI feedback on spoken answers is not part of AlmiKorean yet: compare your recording with the two models. Timings: AlmiKorean practice format.
      </p>
    </div>
  );
}
