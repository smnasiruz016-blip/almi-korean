// RR-480 round 3 · The 20 TOPIK Speaking task-5 charts ("Interpret data"), original SVG drawn in code from the pack's own
// invented practice data (KOREAN_pack_SPEAKING.json data_description). Same palette and font as charts.ts.
// Readable on a phone: the speaking card is 340 px wide at a 430 px screen (main px-6 + card p-5), so every chart is 340
// units wide (shown at 1:1 there) and no text is smaller than 12 units.
// Every mark carries its value (data-v) and the words shown beside it (data-label); bars are drawn from zero, line points on a
// linear scale, pie slices at value/total × 360°. The gate (rr480-speaking-art.ts) re-reads all of that from the SVG and
// compares every number with the item's own text.
const FONT = "'Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif";
export const CHART_W = 340;
export const CHART_MIN_FONT = 12;
const COLORS = ["#0f766e", "#e8735a", "#6b7280", "#a16207", "#4f46e5"];
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const r1 = (v: number) => Math.round(v * 100) / 100;
const T = (x: number, y: number, s: string, size = 12, o: { anchor?: string; weight?: number; fill?: string } = {}) =>
  `<text x="${r1(x)}" y="${r1(y)}" font-family="${FONT}" font-size="${size}"${o.weight ? ` font-weight="${o.weight}"` : ""} text-anchor="${o.anchor ?? "start"}" fill="${o.fill ?? "#1f2937"}">${esc(s)}</text>`;
const tw = (s: string, size: number) => [...s].reduce((w, c) => w + (/[ᄀ-ᇿ㄰-㆏가-힣]/.test(c) ? size : size * 0.6), 0);
function wrap(s: string, max: number, size: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const word of s.split(" ")) {
    const next = cur ? `${cur} ${word}` : word;
    if (tw(next, size) > max && cur) { out.push(cur); cur = word; } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

export type Pt = { label: string; v: number; show: string };
export type Block =
  | { kind: "bars"; title: string; rows: Pt[] }
  | { kind: "line"; title: string; series: { name: string; points: Pt[] }[]; zero: boolean }
  | { kind: "pie"; title: string; slices: Pt[] }
  | { kind: "box"; title: string; lines: string[] }
  | { kind: "table"; title: string; rows: string[] };
export type ChartSpec = { title: string; sub?: string; blocks: Block[] };

const pt = (label: string, v: number, show: string): Pt => ({ label, v, show });
const pc = (label: string, v: number): Pt => pt(label, v, `${v}%`);

// ── the data, typed from each task's data_description (the gate checks every number against it) ─────────
export const CHART_SPEC: Record<string, ChartSpec> = {
  "SP-S01-T5": { title: "한빛시 1인 가구 비율", blocks: [
    { kind: "line", title: "", zero: true, series: [{ name: "", points: [pt("2006년", 15, "15%"), pt("2016년", 27, "27%"), pt("2026년", 36, "36%")] }] },
    { kind: "box", title: "원인", lines: ["① 결혼하는 나이가 늦어짐", "② 혼자 사는 노인 증가"] } ] },
  "SP-S02-T5": { title: "대학생 아르바이트 이유", sub: "대학생 500명 조사", blocks: [
    { kind: "bars", title: "", rows: [pc("생활비 마련", 48), pc("등록금 마련", 27), pc("사회 경험", 15), pc("용돈", 10)] } ] },
  "SP-S03-T5": { title: "새솔시 공공 자전거 연간 이용 건수", blocks: [
    { kind: "bars", title: "", rows: [pt("2020년", 40, "40만 건"), pt("2022년", 95, "95만 건"), pt("2024년", 160, "160만 건")] },
    { kind: "box", title: "원인", lines: ["대여소 3배 확대", "모바일 앱 결제 도입"] },
    { kind: "box", title: "문제점", lines: ["고장 자전거 증가", "자전거 도로 부족"] } ] },
  "SP-S04-T5": { title: "직장인 하루 평균 수면 시간", blocks: [
    { kind: "bars", title: "", rows: [pt("20대", 370, "6시간 10분"), pt("30대", 350, "5시간 50분"), pt("40대", 380, "6시간 20분")] },
    { kind: "box", title: "참고", lines: ["권장 수면 시간: 7~9시간"] },
    { kind: "pie", title: "잠이 부족한 이유", slices: [pc("늦은 시간 스마트폰 사용", 41), pc("야근", 33), pc("긴 출퇴근 시간", 18), pc("기타", 8)] } ] },
  "SP-S05-T5": { title: "누리군 종이 신문과 인터넷 뉴스", blocks: [
    { kind: "line", title: "", zero: true, series: [
      { name: "종이 신문 구독률", points: [pc("2010년", 52), pc("2018년", 28), pc("2026년", 11)] },
      { name: "인터넷 뉴스 이용률", points: [pc("2010년", 35), pc("2018년", 70), pc("2026년", 89)] } ] },
    { kind: "box", title: "주의할 점", lines: ["출처가 불분명한 기사 증가"] } ] },
  "SP-S06-T5": { title: "푸른시립도서관", blocks: [
    { kind: "bars", title: "연간 방문자 수", rows: [pt("2016년", 32, "32만 명"), pt("2021년", 18, "18만 명"), pt("2026년", 21, "21만 명")] },
    { kind: "bars", title: "전자책 대출", rows: [pt("2016년", 1, "1만 건"), pt("2021년", 9, "9만 건"), pt("2026년", 15, "15만 건")] },
    { kind: "box", title: "2026년 신설", lines: ["공유 작업실", "어린이 코딩 교실"] } ] },
  "SP-S07-T5": { title: "한국어를 배우는 이유", sub: "한울 한국어 학당 학습자 300명 조사", blocks: [
    { kind: "bars", title: "", rows: [pc("취업", 34), pc("한국 대중문화", 29), pc("유학", 20), pc("한국인 친구·가족과의 소통", 12), pc("기타", 5)] },
    { kind: "table", title: "나이별", rows: ["10대: 대중문화 1위", "20~30대: 취업 1위"] } ] },
  "SP-S08-T5": { title: "다온구 배달 주문과 포장재 쓰레기", blocks: [
    { kind: "line", title: "월평균 배달 주문", zero: true, series: [{ name: "", points: [pt("2019년", 12, "12만 건"), pt("2022년", 30, "30만 건"), pt("2025년", 34, "34만 건")] }] },
    { kind: "line", title: "일회용 포장재 쓰레기", zero: true, series: [{ name: "", points: [pt("2019년", 150, "150톤"), pt("2022년", 360, "360톤"), pt("2025년", 410, "410톤")] }] },
    { kind: "box", title: "주민 의견", lines: ["\"다회용기를 쓰고 싶지만 선택할 수 있는 가게가 적다\" 62%"] } ] },
  "SP-S09-T5": { title: "가람도 65세 이상 고용률", blocks: [
    { kind: "line", title: "", zero: true, series: [{ name: "", points: [pc("2012년", 28), pc("2019년", 33), pc("2026년", 39)] }] },
    { kind: "bars", title: "일하는 이유", rows: [pc("생활비 마련", 55), pc("건강 유지", 18), pc("사회 활동", 17), pc("자아실현", 10)] } ] },
  "SP-S10-T5": { title: "가정 음식물 쓰레기", sub: "1,000가구 조사", blocks: [
    { kind: "pie", title: "가정 음식물 쓰레기 종류", slices: [pc("채소·과일", 46), pc("남은 음식", 28), pc("유통 기한이 지난 가공식품", 17), pc("기타", 9)] },
    { kind: "bars", title: "버리는 이유", rows: [pc("너무 많이 사서", 41), pc("보관을 잘못해서", 30), pc("요리 양 조절 실패", 22), pc("기타", 7)] } ] },
  "SP-S11-T5": { title: "미래시 평균 초혼 연령", blocks: [
    { kind: "line", title: "", zero: false, series: [
      { name: "남성", points: [pt("2006년", 30.8, "30.8세"), pt("2016년", 32.6, "32.6세"), pt("2026년", 34.0, "34.0세")] },
      { name: "여성", points: [pt("2006년", 28.1, "28.1세"), pt("2016년", 30.1, "30.1세"), pt("2026년", 31.9, "31.9세")] } ] },
    { kind: "bars", title: "\"결혼을 꼭 해야 한다\" 응답", rows: [pc("2006년", 64), pc("2026년", 37)] } ] },
  "SP-S12-T5": { title: "바람섬 계절별 관광객 수 (2025년)", blocks: [
    { kind: "bars", title: "", rows: [pt("봄", 18, "18만 명"), pt("여름", 52, "52만 명"), pt("가을", 21, "21만 명"), pt("겨울", 6, "6만 명")] },
    { kind: "pie", title: "관광 목적", slices: [pc("해수욕", 58), pc("자연 경관", 22), pc("음식", 12), pc("기타", 8)] } ] },
  "SP-S13-T5": { title: "최근 1년 온라인 강좌 수강 경험", sub: "성인 2,000명 조사", blocks: [
    { kind: "bars", title: "", rows: [pc("20대", 71), pc("30대", 64), pc("40대", 48), pc("50대", 31), pc("60대 이상", 14)] },
    { kind: "table", title: "가장 많이 수강한 분야", rows: ["20대: 외국어", "30대: 직무 능력", "40대: 재테크", "50대: 건강", "60대 이상: 스마트폰 활용"] } ] },
  "SP-S14-T5": { title: "가온국 전력 생산 중 재생 에너지 비중", blocks: [
    { kind: "line", title: "", zero: true, series: [{ name: "", points: [pc("2014년", 5), pc("2020년", 11), pc("2026년", 23)] }] },
    { kind: "pie", title: "2026년 재생 에너지 구성", slices: [pc("태양광", 54), pc("풍력", 26), pc("수력", 12), pc("기타", 8)] },
    { kind: "box", title: "과제", lines: ["날씨에 따른 발전량 변동", "전력 저장 시설 부족"] } ] },
  "SP-S15-T5": { title: "비대면 진료", sub: "이용자 800명 조사", blocks: [
    { kind: "bars", title: "비대면 진료 이용 이유", rows: [pc("병원에 갈 시간이 없어서", 39), pc("가벼운 증상이라서", 31), pc("거동이 불편해서", 18), pc("감염이 걱정돼서", 12)] },
    { kind: "bars", title: "불편한 점", rows: [pc("정확한 진단에 대한 불안", 44), pc("약 수령의 어려움", 29), pc("앱 사용의 어려움", 19), pc("기타", 8)] } ] },
  "SP-S16-T5": { title: "청소년 하루 평균 화면 사용 시간", sub: "한결시 청소년 1,500명 조사", blocks: [
    { kind: "line", title: "", zero: true, series: [{ name: "", points: [pt("2018년", 160, "2시간 40분"), pt("2022년", 250, "4시간 10분"), pt("2026년", 290, "4시간 50분")] }] },
    { kind: "bars", title: "사용 목적", rows: [pc("동영상 시청", 43), pc("게임", 24), pc("메신저", 18), pc("학습", 11), pc("기타", 4)] } ] },
  "SP-S17-T5": { title: "초록시 과일 소비", blocks: [
    { kind: "bars", title: "가구당 연간 과일 소비량", rows: [pt("2010년", 62, "62kg"), pt("2018년", 57, "57kg"), pt("2026년", 55, "55kg")] },
    { kind: "line", title: "수입 과일 비율", zero: true, series: [{ name: "", points: [pc("2010년", 14), pc("2018년", 26), pc("2026년", 38)] }] },
    { kind: "box", title: "인기 수입 과일", lines: ["바나나, 망고, 체리"] } ] },
  "SP-S18-T5": { title: "모아펀드", blocks: [
    { kind: "bars", title: "연간 모금액", rows: [pt("2020년", 80, "80억 원"), pt("2023년", 210, "210억 원"), pt("2026년", 350, "350억 원")] },
    { kind: "pie", title: "분야별 비율(2026)", slices: [pc("생활용품", 35), pc("문화·예술", 27), pc("기술", 22), pc("사회 공헌", 16)] },
    { kind: "box", title: "참고", lines: ["목표 금액 달성 후 제품 배송 지연 신고 12%"] } ] },
  "SP-S19-T5": { title: "첫 직장 퇴사 이유", sub: "1,200명 조사", blocks: [
    { kind: "bars", title: "", rows: [pc("낮은 급여", 31), pc("업무가 적성에 맞지 않음", 24), pc("과도한 업무량", 21), pc("직장 내 인간관계", 15), pc("기타", 9)] },
    { kind: "pie", title: "근속 기간", slices: [pc("1년 미만", 46), pc("1~2년", 33), pc("2년 이상", 21)] } ] },
  "SP-S20-T5": { title: "솔빛시 가로수와 여름 기온", blocks: [
    { kind: "bars", title: "가로수 수", rows: [pt("2014년", 4, "4만 그루"), pt("2020년", 6, "6만 그루"), pt("2026년", 9, "9만 그루")] },
    { kind: "line", title: "여름철 도심 평균 최고 기온", zero: false, series: [{ name: "", points: [pt("2014년", 33.8, "33.8°C"), pt("2020년", 33.5, "33.5°C"), pt("2026년", 32.9, "32.9°C")] }] },
    { kind: "box", title: "같은 기간 인근 도시 평균", lines: ["33.6°C → 34.1°C"] } ] },
};

// ── drawing ──────────────────────────────────────────────────────────────────
const BAR_X = 12, BAR_MAX = 220;
function blockTitle(y: number, s: string): { svg: string; y: number } {
  if (!s) return { svg: "", y };
  return { svg: T(12, y + 14, s, 13, { weight: 700 }), y: y + 22 };
}
function bars(b: Extract<Block, { kind: "bars" }>, y0: number): { svg: string; y: number } {
  let { svg, y } = blockTitle(y0, b.title);
  const max = Math.max(...b.rows.map((r) => r.v));
  for (const r of b.rows) {
    const w = r1((BAR_MAX * r.v) / max);
    svg += T(BAR_X, y + 13, r.label, 12, { fill: "#374151" });
    svg += `<rect data-mark="bar" data-v="${r.v}" data-label="${esc(r.show)}" x="${BAR_X}" y="${y + 18}" width="${w}" height="14" rx="3" fill="${COLORS[0]}"/>`;
    svg += T(BAR_X + w + 6, y + 30, r.show, 12, { weight: 700 });
    y += 38;
  }
  return { svg, y: y + 4 };
}
function lineChart(b: Extract<Block, { kind: "line" }>, y0: number): { svg: string; y: number } {
  let { svg, y } = blockTitle(y0, b.title);
  const two = b.series.length > 1;
  if (two) {
    b.series.forEach((s, i) => { svg += `<rect x="${12 + i * 160}" y="${y + 3}" width="18" height="4" fill="${COLORS[i]}"/>` + T(36 + i * 160, y + 11, s.name, 12); });
    y += 20;
  }
  const all = b.series.flatMap((s) => s.points.map((p) => p.v));
  const lo = b.zero ? 0 : Math.floor(Math.min(...all) - 1), hi = Math.max(...all) + (Math.max(...all) - lo) * 0.18;
  const top = y + 18, h = 110, left = 50, right = 300;
  const xs = b.series[0].points.map((_, i, a) => left + ((right - left) * i) / Math.max(1, a.length - 1));
  const yOf = (v: number) => r1(top + h - ((v - lo) / (hi - lo)) * h);
  svg += `<line x1="${left - 20}" y1="${top + h}" x2="${right + 20}" y2="${top + h}" stroke="#9ca3af" stroke-width="1"/>`;
  b.series.forEach((s, si) => {
    svg += `<polyline points="${s.points.map((p, i) => `${r1(xs[i])},${yOf(p.v)}`).join(" ")}" fill="none" stroke="${COLORS[si]}" stroke-width="2.5"/>`;
    s.points.forEach((p, i) => {
      const below = two && p.v < b.series[1 - si].points[i].v; // the lower of two points is labelled under it
      // a label under its point needs room above the axis; otherwise it goes beside the point
      const side = below && yOf(p.v) + 22 > top + h;
      const ly = side ? yOf(p.v) + 4 : below ? yOf(p.v) + 20 : yOf(p.v) - 9;
      const right = xs[i] + 8 + tw(p.show, 12) <= CHART_W - 4;
      const lx = side ? xs[i] + (right ? 8 : -8) : xs[i];
      const anchor = side ? (right ? "start" : "end") : "middle";
      svg += `<circle data-mark="point" data-v="${p.v}" data-label="${esc(p.show)}" data-lo="${lo}" data-hi="${r1(hi)}" data-top="${top}" data-h="${h}" cx="${r1(xs[i])}" cy="${yOf(p.v)}" r="4" fill="${COLORS[si]}"/>`;
      svg += T(lx, ly, p.show, 12, { anchor, weight: 700, fill: COLORS[si] === COLORS[0] ? "#111827" : "#9a3412" });
    });
  });
  b.series[0].points.forEach((p, i) => { svg += T(xs[i], top + h + 18, p.label, 12, { anchor: "middle", fill: "#374151" }); });
  return { svg, y: top + h + 30 };
}
function pie(b: Extract<Block, { kind: "pie" }>, y0: number): { svg: string; y: number } {
  let { svg, y } = blockTitle(y0, b.title);
  const total = b.slices.reduce((n, s) => n + s.v, 0);
  const cx = CHART_W / 2, cy = y + 58, r = 52;
  let a = -90;
  b.slices.forEach((s, i) => {
    const sweep = (s.v / total) * 360;
    const p = (deg: number) => [r1(cx + r * Math.cos((deg * Math.PI) / 180)), r1(cy + r * Math.sin((deg * Math.PI) / 180))];
    const [x1, y1] = p(a), [x2, y2] = p(a + sweep);
    svg += `<path data-mark="slice" data-v="${s.v}" data-label="${esc(s.show)}" data-deg="${r1(sweep)}" d="M${cx},${r1(cy)} L${x1},${y1} A${r},${r} 0 ${sweep > 180 ? 1 : 0} 1 ${x2},${y2} Z" fill="${COLORS[i % COLORS.length]}" stroke="#ffffff" stroke-width="1.5"/>`;
    a += sweep;
  });
  y = cy + r + 14;
  b.slices.forEach((s, i) => {
    svg += `<rect x="12" y="${y + 3}" width="12" height="12" fill="${COLORS[i % COLORS.length]}"/>` + T(30, y + 14, s.label, 12, { fill: "#374151" }) + T(CHART_W - 12, y + 14, s.show, 12, { anchor: "end", weight: 700 });
    y += 20;
  });
  return { svg, y: y + 6 };
}
function box(b: Extract<Block, { kind: "box" | "table" }>, y0: number): { svg: string; y: number } {
  const lines = (b.kind === "box" ? b.lines : b.rows).flatMap((l) => wrap(l, CHART_W - 44, 12));
  const h = 26 + lines.length * 18;
  let svg = `<rect x="8" y="${y0 + 2}" width="${CHART_W - 16}" height="${h}" rx="6" fill="#f8fafc" stroke="#cbd5e1"/>` + T(18, y0 + 20, b.title, 12, { weight: 700 });
  lines.forEach((l, i) => { svg += T(18, y0 + 38 + i * 18, l, 12, { fill: "#374151" }); });
  return { svg, y: y0 + h + 10 };
}

export function speakingChartSvg(taskId: string, alt: string): string | null {
  const c = CHART_SPEC[taskId];
  if (!c) return null;
  let svg = T(12, 24, c.title, 14, { weight: 700 });
  let y = 30;
  if (c.sub) { svg += T(12, y + 16, c.sub, 12, { fill: "#6b7280" }); y += 22; }
  y += 6;
  for (const b of c.blocks) {
    const out = b.kind === "bars" ? bars(b, y) : b.kind === "line" ? lineChart(b, y) : b.kind === "pie" ? pie(b, y) : box(b, y);
    svg += out.svg;
    y = out.y;
  }
  const h = Math.ceil(y + 22);
  svg += T(CHART_W - 10, h - 8, "연습용 가상 자료 · AlmiKorean", 12, { anchor: "end", fill: "#6b7280" });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CHART_W} ${h}" width="${CHART_W}" height="${h}" role="img" aria-label="${esc(alt)}"><title>${esc(alt)}</title><rect width="${CHART_W}" height="${h}" fill="#ffffff"/>${svg}</svg>\n`;
}
export const SPEAKING_CHART_TASKS = Object.keys(CHART_SPEC);
