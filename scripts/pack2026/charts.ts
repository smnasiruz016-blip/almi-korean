// RR-480 · Original SVG charts drawn in code from the pack's own (invented, labelled) data. No image API,
// no copied figure. Two kinds:
//   optionChart(text)  — a TOPIK II listening-3 option "[그래프] <title>: 1위 A, 2위 B, 3위 C" (ranks only:
//                        bar lengths only show the ORDER, no value is invented), or a two-value change
//                        ("2020년 5시간 → 2026년 3시간", "평균 25시간", "오 년 전보다 절반으로 감소").
//   passageChart(body) — a TOPIK II reading-10 data box: "[title] (연습용 가상 자료)" + value lines
//                        ("20대 18% · 30대 27%", "2016년: A 45% · B 15%", "2006년 16% → 2016년 26%").
// Every chart carries the words of its source, so the text and the picture can never disagree, and the
// pack's "연습용 가상 자료" (invented practice data) label.

const FONT = "'Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif";
const W = 360;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const COLORS = ["#0f766e", "#e8735a", "#6b7280", "#a16207", "#4f46e5"];

function frame(h: number, body: string, title: string, note: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" role="img" aria-label="${esc(title)}">` +
    `<rect width="${W}" height="${h}" fill="#ffffff"/>` +
    `<text x="12" y="22" font-family="${FONT}" font-size="13" font-weight="700" fill="#1f2937">${esc(title)}</text>` +
    body +
    `<text x="${W - 8}" y="${h - 8}" text-anchor="end" font-family="${FONT}" font-size="10" fill="#6b7280">${esc(note)}</text>` +
    `</svg>\n`;
}

function hbars(rows: { label: string; frac: number; value?: string; color?: string }[], top: number, x0 = 118, maxW = W - 118 - 56): { svg: string; h: number } {
  let svg = "";
  rows.forEach((r, i) => {
    const y = top + i * 30;
    const w = Math.max(4, Math.round(maxW * r.frac));
    svg += `<text x="${x0 - 8}" y="${y + 15}" text-anchor="end" font-family="${FONT}" font-size="12" fill="#374151">${esc(r.label)}</text>`;
    svg += `<rect x="${x0}" y="${y + 3}" width="${w}" height="18" rx="3" fill="${r.color ?? COLORS[0]}"/>`;
    if (r.value) svg += `<text x="${x0 + w + 6}" y="${y + 16}" font-family="${FONT}" font-size="12" fill="#111827">${esc(r.value)}</text>`;
  });
  return { svg, h: top + rows.length * 30 };
}

/** A listening-3 option. Returns null when the text is not a graph description. */
export function optionChart(text: string): string | null {
  const m = /^\[그래프\]\s*(.+?):\s*(.+)$/.exec(text);
  if (!m) return null;
  const title = m[1].trim();
  const rest = m[2].trim();
  const note = "연습용 가상 자료";
  // ranks: "1위 A, 2위 B, 3위 C" / "최하위 C"
  const ranks = [...rest.matchAll(/(\d+위|최하위)\s+([^,]+)/g)].map((x) => ({ rank: x[1], label: x[2].trim() }));
  if (ranks.length >= 2) {
    const n = ranks.length;
    const rows = ranks.map((r, i) => ({ label: `${r.rank}`, frac: (n - i) / n, value: r.label, color: COLORS[0] }));
    const { svg, h } = hbars(rows, 36, 56, 110);
    return frame(h + 24, svg, title, `순위만 표시 · ${note}`);
  }
  // change between two times with values: "2020년 5시간 → 2026년 3시간"
  const pair = /(\d{4}년)\s*([\d.,]+)\s*([^\s→]*)\s*→\s*(\d{4}년)\s*([\d.,]+)\s*(\S*)/.exec(rest);
  if (pair) {
    const a = Number(pair[2].replace(/,/g, "")), b = Number(pair[5].replace(/,/g, ""));
    const max = Math.max(a, b);
    const { svg, h } = hbars([
      { label: pair[1], frac: a / max, value: `${pair[2]}${pair[3]}`, color: COLORS[2] },
      { label: pair[4], frac: b / max, value: `${pair[5]}${pair[6]}`, color: COLORS[0] },
    ], 36);
    return frame(h + 24, svg, title, note);
  }
  // one value: "평균 25시간"
  const one = /^(평균|전체)?\s*([\d.,]+)\s*(\S+)$/.exec(rest);
  if (one) {
    const svg = `<text x="${W / 2}" y="78" text-anchor="middle" font-family="${FONT}" font-size="30" font-weight="700" fill="${COLORS[0]}">${esc(`${one[1] ?? ""} ${one[2]}${one[3]}`.trim())}</text>`;
    return frame(110, svg, title, note);
  }
  // a relative change with no numbers: "오 년 전보다 절반으로 감소" / "오 년 전보다 크게 감소"
  const rel = /^(.+?)보다\s*(.+?)\s*(감소|증가)$/.exec(rest);
  if (rel) {
    const half = /절반/.test(rel[2]);
    const down = rel[3] === "감소";
    const now = down ? (half ? 0.5 : 0.3) : 1, before = down ? 1 : half ? 0.5 : 0.3;
    const { svg, h } = hbars([
      { label: rel[1].trim(), frac: before, color: COLORS[2] },
      { label: "현재", frac: now, color: COLORS[0] },
    ], 36);
    return frame(h + 40, svg + `<text x="12" y="${h + 18}" font-family="${FONT}" font-size="12" fill="#374151">${esc(`${rel[2]} ${rel[3]}`)}</text>`, title, `값은 표시하지 않음 · ${note}`);
  }
  return null;
}

type Series = { name: string; points: { label: string; value: number; unit: string }[] };
/** "A 45% · B 15%" → points; items are split on " · " (a middle dot WITH spaces), so a label may hold a tight "·" (자전거·도보). */
function points(seg: string): { label: string; value: number; unit: string }[] {
  const out: { label: string; value: number; unit: string }[] = [];
  for (const part of seg.split(/\s+·\s+|,\s+/)) {
    const m = /^(.+?)\s+([\d.,]+)\s*(%|보|명|시간|권)$/.exec(part.trim());
    if (!m) return [];
    out.push({ label: m[1].trim(), value: Number(m[2].replace(/,/g, "")), unit: m[3] });
  }
  return out;
}

/** A reading-10 data box → a bar chart (one or two series). Returns null if it cannot be read exactly. */
export function passageChart(body: string): string | null {
  const lines = body.split("\n").map((l) => l.trim()).filter(Boolean);
  const head = /^\[(.+?)\]\s*\((연습용 가상 자료)\)$/.exec(lines[0] ?? "");
  if (!head) return null;
  const title = head[1];
  const series: Series[] = [];
  const notes: string[] = [];
  for (const line of lines.slice(1)) {
    const yearSeries = /^(\d{4}년)\s*:\s*(.+)$/.exec(line);
    if (yearSeries) {
      series.push({ name: yearSeries[1], points: points(yearSeries[2]) });
      continue;
    }
    if (/→/.test(line) && /^\d{4}년/.test(line)) {
      const pts = [...line.matchAll(/(\d{4}년)\s*([\d.,]+)\s*(%)/g)].map((x) => ({ label: x[1], value: Number(x[2]), unit: x[3] }));
      if (pts.length) { series.push({ name: "", points: pts }); continue; }
    }
    if (/^\(.+\)$/.test(line)) { notes.push(line); continue; }
    const sub = /^(.+?):\s*(.+)$/.exec(line);
    if (sub && !/^\d{4}년/.test(line)) {
      series.push({ name: sub[1], points: points(sub[2]) });
      continue;
    }
    const pts = points(line);
    if (pts.length) series.push({ name: "", points: pts });
    else notes.push(line);
  }
  if (!series.length || series.some((s) => s.points.length === 0)) return null;
  // paired years with the same labels → grouped bars; else stacked blocks of bars
  let svg = "";
  let y = 34;
  const paired = series.length === 2 && series[0].name && series[1].name && series[0].points.map((p) => p.label).join() === series[1].points.map((p) => p.label).join();
  if (paired) {
    const max = Math.max(...series.flatMap((s) => s.points.map((p) => p.value)));
    svg += series.map((s, i) => `<rect x="${12 + i * 70}" y="${y}" width="10" height="10" fill="${COLORS[i === 0 ? 2 : 0]}"/><text x="${26 + i * 70}" y="${y + 9}" font-family="${FONT}" font-size="11" fill="#374151">${esc(s.name)}</text>`).join("");
    y += 18;
    for (let k = 0; k < series[0].points.length; k++) {
      const rows = series.map((s, i) => ({ label: i === 0 ? s.points[k].label : "", frac: s.points[k].value / max, value: `${s.points[k].value.toLocaleString("en-US")}${s.points[k].unit}`, color: COLORS[i === 0 ? 2 : 0] }));
      const b = hbars(rows, y);
      svg += b.svg;
      y = b.h + 6;
    }
  } else {
    for (const s of series) {
      if (s.name) { svg += `<text x="12" y="${y + 12}" font-family="${FONT}" font-size="12" font-weight="700" fill="#374151">${esc(s.name)}</text>`; y += 18; }
      const max = Math.max(...s.points.map((p) => p.value));
      const b = hbars(s.points.map((p) => ({ label: p.label, frac: p.value / max, value: `${p.value.toLocaleString("en-US")}${p.unit}` })), y);
      svg += b.svg;
      y = b.h + 8;
    }
  }
  for (const n of notes) { svg += `<text x="12" y="${y + 12}" font-family="${FONT}" font-size="11" fill="#374151">${esc(n)}</text>`; y += 18; }
  return frame(y + 24, svg, title, head[2]);
}
