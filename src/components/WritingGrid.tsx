"use client";

// RR-480 · TOPIK II Writing answer box: the text area, a 원고지-style grid that mirrors what is typed
// (one character per square, a space takes a square, a line break starts a new row), and a live counter.
// Round 2 (owner decision, 20 Dec): ONE count, WITH spaces (원고지: a space takes a square). The counter,
// the 200–300 / 600–700자 target and the grid all use it, and the grid is labelled "띄어쓰기 포함".
import { bandLabel, bandStatus, charsWithSpaces, gridRows } from "@/lib/topik/char-count";

const COLS = 20;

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
  const hasBand = charMin != null && charMax != null;
  const status = hasBand ? bandStatus(value, charMin!, charMax!) : null;
  const inBand = status ? status.inBand : true;
  const essay = taskNumber >= 53;
  // rows shown: enough for the band's upper end (or the text), at least 3
  const minRows = essay && charMax ? Math.ceil(charMax / COLS) : 3;
  const rows = gridRows(value, COLS);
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
          {withSp}자 (띄어쓰기 포함 · spaces count)
        </span>
        {status && (
          <span className="text-xs text-almi-text-muted" lang="ko">
            {bandLabel(charMin!, charMax!)}: {status.message}
          </span>
        )}
      </div>
      {hasBand && (
        <p className="mt-1 text-[11px] text-almi-text-muted">
          Counted as on 원고지 paper: every space takes a square, so spaces count toward the target. Line breaks do not.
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
          <p className="mt-1 text-[11px] text-almi-text-muted" lang="ko">
            원고지-style practice grid, {COLS} squares per row · {hasBand ? bandLabel(charMin!, charMax!) : "띄어쓰기 포함 (spaces count)"}: a space takes a square.
          </p>
        </div>
      )}
    </div>
  );
}
