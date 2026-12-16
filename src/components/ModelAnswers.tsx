// RR-439 · the pre-written model answers for a Writing task. Static text from the item bank:
// nothing here calls an API or generates anything.
//
//   Tasks 51/52 ("blanks")  : the model for ㉠ and ㉡, what else is accepted, and the marking note.
//   Tasks 53/54 ("samples") : three band samples — top / mid / low — with their character counts,
//                             and the note on why each sits in its band.
import type { ModelAnswer } from "@/lib/items";

const BAND_CLASS: Record<"TOP" | "MID" | "LOW", string> = {
  TOP: "border-almi-teal bg-almi-teal/10",
  MID: "border-almi-line bg-almi-bg-peach/40",
  LOW: "border-almi-coral bg-almi-coral/10",
};

export function ModelAnswers({ model }: { model: ModelAnswer }) {
  if (model.kind === "blanks") {
    return (
      <section aria-label="Model answers" className="rounded-2xl border border-almi-line bg-almi-paper p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-almi-coral">Model answers</p>
        <div className="mt-3 space-y-3">
          {model.blanks.map((b) => (
            <div key={b.blank} className="rounded-xl border border-almi-teal bg-almi-teal/10 px-4 py-3">
              <p className="text-sm text-almi-text">
                <span className="mr-2 font-semibold text-almi-ink">{b.blank}</span>
                <span className="font-medium text-almi-ink">{b.model}</span>
              </p>
              {b.accepted.length > 0 && (
                <p className="mt-1 text-sm text-almi-text">
                  <span className="text-xs font-semibold uppercase tracking-wide text-almi-text-muted">Also accepted: </span>
                  {b.accepted.join(" · ")}
                </p>
              )}
            </div>
          ))}
        </div>
        {model.note && (
          <p className="mt-3 text-sm text-almi-text">
            <span className="text-xs font-semibold uppercase tracking-wide text-almi-text-muted">Marking note: </span>
            {model.note}
          </p>
        )}
      </section>
    );
  }
  return (
    <section aria-label="Model answers" className="rounded-2xl border border-almi-line bg-almi-paper p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-almi-coral">Model answers · three bands</p>
      <div className="mt-3 space-y-3">
        {model.samples.map((s) => (
          <div key={s.band} className={`rounded-xl border px-4 py-3 ${BAND_CLASS[s.band]}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-almi-ink">{s.label}</p>
              <span className="text-xs tabular-nums text-almi-text-muted">{s.chars} 자</span>
            </div>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-almi-text">{s.text}</p>
          </div>
        ))}
      </div>
      {model.note && (
        <p className="mt-3 text-sm text-almi-text">
          <span className="text-xs font-semibold uppercase tracking-wide text-almi-text-muted">Why each band: </span>
          {model.note}
        </p>
      )}
    </section>
  );
}
