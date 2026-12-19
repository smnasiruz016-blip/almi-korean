"use client";

// RR-480 · TOPIK II Writing answer box: the text area, a 원고지-style grid that mirrors what is typed
// (one character per square, a space takes a square, a line break starts a new row), and a live counter
// that shows the count WITH and WITHOUT spaces and says which one the band check uses. The official rule
// on spaces is unconfirmed, so the label says so instead of pretending.
import { BAND_COUNT_RULE, charsWithSpaces, charsWithoutSpaces } from "@/lib/topik/char-count";

const COLS = 20;

function gridRows(text: string): string[][] {
  const rows: string[][] = [];
  for (const line of text.replace(/\r/g, "").split("\n")) {
    const cells = Array.from(line);
    if (cells.length === 0) { rows.push([]); continue; }
    for (let i = 0; i < cells.length; i += COLS) rows.push(cells.slice(i, i + COLS));
  }
  return rows;
}

export function WritingGrid({
  id,
  taskNumber,
  value,
  onChange,
  charMin,
  charMax,
  disabled,
}: {
  id: string;
  taskNumber: number;
  value: string;
  onChange: (v: string) => void;
  charMin?: number;
  charMax?: number;
  disabled?: boolean;
}) {
  const withSp = charsWithSpaces(value);
  const withoutSp = charsWithoutSpaces(value);
  const hasBand = charMin != null && charMax != null;
  const inBand = hasBand ? withSp >= charMin! && withSp <= charMax! : true;
  const essay = taskNumber >= 53;
  // rows shown: enough for the band's upper end (or the text), at least 3
  const minRows = essay && charMax ? Math.ceil(charMax / COLS) : 3;
  const rows = gridRows(value);
  while (rows.length < minRows) rows.push([]);

  return (
    <div>
      <textarea
        aria-label={`Your response to Writing Task ${taskNumber}`}
        aria-describedby={`count-${id}`}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        rows={essay ? 8 : 4}
        placeholder={taskNumber <= 52 ? "㉠ …\n㉡ …" : "여기에 작성하세요…"}
        className="mt-3 w-full resize-y rounded-lg border border-almi-line bg-almi-bg p-3 text-almi-ink focus:border-almi-coral focus:outline-none"
        lang="ko"
      />
      <div id={`count-${id}`} aria-live="polite" className="mt-1 flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className={`tabular-nums font-semibold ${!hasBand ? "text-almi-text-muted" : inBand ? "text-almi-teal" : "text-almi-coral-deep"}`}>
          {withSp} 자 with spaces · {withoutSp} 자 without spaces
        </span>
        {hasBand && (
          <span className="text-xs text-almi-text-muted">
            Band {charMin}–{charMax}자, checked on the count {BAND_COUNT_RULE}:{" "}
            {inBand ? "within band" : withSp < charMin! ? `${charMin! - withSp} more` : `${withSp - charMax!} over`}
          </span>
        )}
      </div>
      {hasBand && (
        <p className="mt-1 text-[11px] text-almi-text-muted">
          Whether spaces count toward the official range is not confirmed in the official guide, so both counts are shown. The band check
          uses the count with spaces, as on 원고지 paper, where a space takes a square.
        </p>
      )}
      {essay && (
        <div aria-hidden className="mt-3 overflow-x-auto">
          <div className="inline-grid border-l border-t border-almi-line bg-white" style={{ gridTemplateColumns: `repeat(${COLS}, min(1.4rem, calc((100vw - 5rem) / ${COLS})))` }}>
            {rows.flatMap((r, ri) =>
              Array.from({ length: COLS }, (_, ci) => (
                <span key={`${ri}-${ci}`} lang="ko" className="flex aspect-square items-center justify-center border-b border-r border-almi-line text-[0.75rem] leading-none text-almi-ink">
                  {r[ci] && r[ci] !== " " ? r[ci] : ""}
                </span>
              )),
            )}
          </div>
          <p className="mt-1 text-[11px] text-almi-text-muted">원고지-style practice grid, {COLS} squares per row: it mirrors your text as you type.</p>
        </div>
      )}
    </div>
  );
}
