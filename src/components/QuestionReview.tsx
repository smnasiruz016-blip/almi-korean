// RR-480 · what a learner sees about a question AFTER it is marked: why the key is right, why each
// other option is wrong, and the evidence phrase from the script or passage. Everything here comes from
// the /api/ko/submit reply (graded.marks[].explain); nothing is in the page before the submit.
import type { Explain } from "@/lib/topik/graded-response";
import type { RunnerOption } from "@/lib/items";

const CIRCLED = ["①", "②", "③", "④", "⑤"];

/** The option text, with its original SVG drawing when it has one (graph options). */
export function OptionBody({ option }: { option: RunnerOption }) {
  return (
    <span className="flex min-w-0 flex-col gap-1 text-almi-text">
      {option.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={option.image} alt={option.text} className="h-auto w-full max-w-[320px] rounded border border-almi-line bg-white" loading="lazy" />
      )}
      <span>{option.text}</span>
    </span>
  );
}

/** A reading passage, with its original SVG chart when it has one (TOPIK II reading 10). */
export function PassageBody({ passage }: { passage: { id: string; body: string; image?: string } }) {
  return (
    <div className="mb-3 rounded-lg bg-almi-bg-peach/30 p-3">
      {passage.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={passage.image} alt="" className="mb-2 h-auto w-full max-w-[360px] rounded border border-almi-line bg-white" loading="lazy" />
      )}
      <p className="whitespace-pre-line text-sm text-almi-text" lang="ko">{passage.body}</p>
    </div>
  );
}

export function ExplainBlock({ explain, options, correctOptionId, coach }: { explain?: Explain | null; options: RunnerOption[]; correctOptionId?: string; coach?: string }) {
  if (!explain && !coach) return null;
  const label = (id: string) => {
    const i = options.findIndex((o) => o.id === id);
    return i >= 0 ? CIRCLED[i] ?? `(${i + 1})` : id;
  };
  return (
    <div className="mt-2 space-y-1 rounded-lg bg-almi-bg-peach/30 p-3 text-xs text-almi-text">
      {explain && (
        <>
          <p>
            <span className="font-semibold text-almi-ink">Why {correctOptionId ? label(correctOptionId) : "the answer"} is right: </span>
            {explain.reason}
          </p>
          {explain.evidence && (
            <p>
              <span className="font-semibold text-almi-ink">Evidence: </span>
              <span lang="ko">{explain.evidence}</span>
            </p>
          )}
          <ul className="space-y-0.5">
            {options
              .filter((o) => explain.whyWrong[o.id])
              .map((o) => (
                <li key={o.id}>
                  <span className="font-semibold text-almi-ink">{label(o.id)} is wrong: </span>
                  {explain.whyWrong[o.id]}
                </li>
              ))}
          </ul>
        </>
      )}
      {coach && (
        <p>
          <span className="font-semibold text-almi-ink">Coach: </span>
          {coach}
        </p>
      )}
    </div>
  );
}
