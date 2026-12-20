// RR-480 round 2 · A small drawing kit for the TOPIK picture options ([그림]): original SVG drawn in code.
// No image API, no AI image, nothing copied. One flat style shared with the charts (charts.ts): white
// ground, thin dark outlines, the same teal/coral palette and the same Korean font stack for signs.
//
// People are simple figures with fixed, easy-to-tell marks, because most TOPIK picture questions turn on
// WHO does WHAT:
//   남자 (man)   short hair, BLUE shirt, grey trousers
//   여자 (woman) long hair, CORAL top, plum skirt
//   직원 (staff) a teal apron over the shirt · 의사 (doctor) a white coat · 택배 기사 a brown cap and shirt
// A pointing hand can carry a dotted line to what it points at, so 위/아래, 창문 옆/문 옆, 파란/빨간 differ
// in the picture, not only in the words.

export type Pt = [number, number];
export const W = 240;
export const H = 160;
export const G = 140; // ground line
export const FONT = "'Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif";
export const C = {
  skin: "#f3cfa8", hair: "#3b2a20", line: "#1f2937",
  man: "#3b7dc4", manLeg: "#4b5563", woman: "#e8735a", skirt: "#8e3b5b", friend: "#4d9a52",
  staff: "#0f766e", white: "#ffffff", paper: "#fffdf5", wall: "#f6f0e6", floor: "#e2d3bd",
  sky: "#e3f0fa", grass: "#cfe6bf", road: "#9aa1ab", wood: "#b9834f", woodDark: "#8a5a32", metal: "#a7adb5",
  box: "#d29a5c", blue: "#2f6fd0", red: "#d63c3c", green: "#2e9e4f", yellow: "#f2c230", water: "#7cc3ee", dark: "#374151",
};

const n = (v: number) => String(Math.round(v * 10) / 10);
const attrs = (o: Record<string, string | number | undefined>) =>
  Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}="${typeof v === "number" ? n(v) : v}"`).join(" ");
export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const rect = (x: number, y: number, w: number, h: number, fill: string, o: Record<string, string | number> = {}) =>
  `<rect ${attrs({ x, y, width: w, height: h, fill, stroke: C.line, "stroke-width": 1, ...o })}/>`;
export const circ = (cx: number, cy: number, r: number, fill: string, o: Record<string, string | number> = {}) =>
  `<circle ${attrs({ cx, cy, r, fill, stroke: C.line, "stroke-width": 1, ...o })}/>`;
export const ell = (cx: number, cy: number, rx: number, ry: number, fill: string, o: Record<string, string | number> = {}) =>
  `<ellipse ${attrs({ cx, cy, rx, ry, fill, stroke: C.line, "stroke-width": 1, ...o })}/>`;
export const line = (x1: number, y1: number, x2: number, y2: number, stroke = C.line, w = 1.5, o: Record<string, string | number> = {}) =>
  `<line ${attrs({ x1, y1, x2, y2, stroke, "stroke-width": w, "stroke-linecap": "round", ...o })}/>`;
export const path = (d: string, fill: string, o: Record<string, string | number> = {}) =>
  `<path ${attrs({ d, fill, stroke: C.line, "stroke-width": 1, "stroke-linejoin": "round", ...o })}/>`;
export const poly = (pts: Pt[], fill: string, o: Record<string, string | number> = {}) =>
  `<polygon ${attrs({ points: pts.map(([x, y]) => `${n(x)},${n(y)}`).join(" "), fill, stroke: C.line, "stroke-width": 1, "stroke-linejoin": "round", ...o })}/>`;
export const text = (x: number, y: number, s: string, size = 9, o: Record<string, string | number> = {}) =>
  `<text ${attrs({ x, y, "font-family": FONT, "font-size": size, "text-anchor": "middle", fill: C.line, "font-weight": 700, ...o })}>${esc(s)}</text>`;
export const g = (transform: string, body: string) => `<g transform="${transform}">${body}</g>`;

// ── people ──────────────────────────────────────────────────────────────────
export type Pose = "stand" | "walk" | "run" | "sit" | "crouch" | "lean" | "floor";
type Joints = { hip: Pt; sh: Pt; head: Pt; kneeF: Pt; footF: Pt; kneeB: Pt; footB: Pt };
const POSES: Record<Pose, Joints> = {
  stand: { hip: [0, -38], sh: [0, -68], head: [1, -81], kneeF: [2, -19], footF: [3, 0], kneeB: [-2, -19], footB: [-3, 0] },
  walk: { hip: [0, -38], sh: [1, -68], head: [2, -81], kneeF: [6, -20], footF: [11, 0], kneeB: [-5, -19], footB: [-10, 0] },
  run: { hip: [0, -40], sh: [6, -68], head: [9, -80], kneeF: [13, -26], footF: [17, -9], kneeB: [-6, -20], footB: [-16, -5] },
  sit: { hip: [0, -27], sh: [-2, -57], head: [-1, -70], kneeF: [18, -27], footF: [18, 0], kneeB: [16, -25], footB: [15, 0] },
  crouch: { hip: [-4, -17], sh: [7, -44], head: [12, -55], kneeF: [12, -26], footF: [10, 0], kneeB: [6, -20], footB: [-6, 0] },
  lean: { hip: [0, -38], sh: [15, -62], head: [25, -69], kneeF: [2, -19], footF: [3, 0], kneeB: [-2, -19], footB: [-3, 0] },
  floor: { hip: [0, -7], sh: [-2, -37], head: [-1, -50], kneeF: [14, -17], footF: [26, 0], kneeB: [12, -15], footB: [24, -1] },
};
const ARMS = {
  down: [3, 29], point: [30, -1], hold: [16, 13], give: [26, 4], up: [5, -31], wave: [13, -25], reach: [23, -15],
  back: [-9, 27], low: [12, 26], chest: [13, 2], ear: [6, -13], high: [18, -24], forward: [22, 12],
} as const;
export type Arm = keyof typeof ARMS | { to: Pt } | { at: Pt };
export type Mood = "smile" | "plain" | "cry" | "sleep" | "sing" | "talk" | "worry";
export type Role = "staff" | "doctor" | "courier" | "friend";
export type PersonOpts = { pose?: Pose; f?: 1 | -1; a?: Arm; b?: Arm; s?: number; mood?: Mood; role?: Role; y?: number; rot?: number; held?: string; wet?: boolean; hair?: string; shirt?: string };
export type Person = { svg: string; hand: Pt; hand2: Pt; head: Pt };

function headSvg(sex: "m" | "f", mood: Mood, role?: Role, hair: string = C.hair): string {
  let s = "";
  if (sex === "f") s += path("M-10,-3 C-12,-13 -2,-14.5 2,-13 C9,-12 12,-7 10,-2 L-2,-6 L-4,6 C-5,12 -7,18 -9,23 L-16,21 C-15,10 -12,4 -10,-3Z", hair);
  s += circ(0, 0, 10, C.skin, { "stroke-width": 0.8 });
  if (sex === "m") s += path("M-10.5,1 C-12,-11 -5,-13 1,-12.5 C8,-12.5 11.5,-8 10.5,-3 L5,-6 L-3,-5 L-6,1 Z", hair);
  else s += path("M-10.5,0 C-11,-11 -4,-13.5 2,-12.5 C9,-12 12,-7 10.5,-2 L4,-7 L-3,-5 L-6,2 Z", hair);
  if (role === "courier") s += path("M-11,-5 C-10,-14 8,-15 10,-6 L17,-5 L17,-3 L-11,-3 Z", "#8a5a32");
  if (mood === "sleep") s += line(3.5, -1, 7.5, -1, C.line, 1.2);
  else s += circ(5.5, -1.5, 1.3, C.line, { stroke: "none" });
  if (mood === "smile") s += path("M3.5,3.5 Q6.5,7 9,3.5", "none", { "stroke-width": 1.2 });
  else if (mood === "sing" || mood === "talk") s += ell(7, 4.5, 1.8, 2, "#7a2e2e", { "stroke-width": 0.6 });
  else if (mood === "cry") s += path("M4,6.5 Q6.5,4 9,6.5", "none", { "stroke-width": 1.2 }) + circ(6.5, 2.5, 1.2, "#60a5fa", { stroke: "none" }) + circ(7.5, 6.5, 1.2, "#60a5fa", { stroke: "none" });
  else if (mood === "worry") s += path("M4,6 Q6.5,4.5 9,6", "none", { "stroke-width": 1.2 }) + line(3.5, -5, 7.5, -4, C.line, 1);
  else s += line(5, 4.5, 8.5, 4.5, C.line, 1.1);
  return s;
}

function person(sex: "m" | "f", x: number, o: PersonOpts = {}): Person {
  const y = o.y ?? G;
  const f = o.f ?? 1;
  const s = o.s ?? 1;
  const J = POSES[o.pose ?? "stand"];
  const role = o.role;
  const shirt = o.shirt ?? (role === "doctor" ? C.white : role === "courier" ? "#a8703f" : role === "friend" ? C.friend : sex === "m" ? C.man : C.woman);
  const toAbs = (p: Pt): Pt => [x + p[0] * s * f, y + p[1] * s];
  const toLocal = (p: Pt): Pt => [(p[0] - x) / (s * f), (p[1] - y) / s];
  const shF: Pt = [J.sh[0] + 2, J.sh[1] + 3];
  const shB: Pt = [J.sh[0] - 2, J.sh[1] + 3];
  let overlay = "";
  const armEnd = (sh: Pt, a: Arm | undefined): Pt => {
    if (!a) return [sh[0] + ARMS.down[0], sh[1] + ARMS.down[1]];
    if (typeof a === "string") return [sh[0] + ARMS[a][0], sh[1] + ARMS[a][1]];
    const t = toLocal("to" in a ? a.to : a.at);
    let v: Pt = [t[0] - sh[0], t[1] - sh[1]];
    const len = Math.hypot(v[0], v[1]) || 1;
    if ("to" in a) { if (len > 36) v = [(v[0] * 36) / len, (v[1] * 36) / len]; }
    else v = [(v[0] * 30) / len, (v[1] * 30) / len];
    const hand: Pt = [sh[0] + v[0], sh[1] + v[1]];
    if ("at" in a) {
      const h = toAbs(hand);
      overlay += line(h[0], h[1], a.at[0], a.at[1], C.line, 1.2, { "stroke-dasharray": "2 3", opacity: 0.75 }) + circ(a.at[0], a.at[1], 5, "none", { stroke: C.red, "stroke-width": 1.5 });
    }
    return hand;
  };
  const handF = armEnd(shF, o.a);
  const handB = armEnd(shB, o.b);
  const arm = (sh: Pt, hand: Pt, color: string) => {
    const dy = hand[1] - sh[1];
    const elbow: Pt = [(sh[0] + hand[0]) / 2 - (dy > 12 ? 2 : 0), (sh[1] + hand[1]) / 2 + (Math.abs(dy) < 8 ? 3 : 2)];
    return path(`M${n(sh[0])},${n(sh[1])} L${n(elbow[0])},${n(elbow[1])} L${n(hand[0])},${n(hand[1])}`, "none", { stroke: color, "stroke-width": 5.5, "stroke-linecap": "round" }) +
      circ(hand[0], hand[1], 2.8, C.skin, { "stroke-width": 0.8 });
  };
  const sleeve = role === "staff" ? shirt : shirt;
  const leg = (hip: Pt, knee: Pt, foot: Pt) =>
    (sex === "m" || role === "doctor"
      ? path(`M${n(hip[0])},${n(hip[1])} L${n(knee[0])},${n(knee[1])} L${n(foot[0])},${n(foot[1] - 2)}`, "none", { stroke: C.manLeg, "stroke-width": 7, "stroke-linecap": "round" })
      : path(`M${n(knee[0])},${n(knee[1])} L${n(foot[0])},${n(foot[1] - 2)}`, "none", { stroke: C.skin, "stroke-width": 4, "stroke-linecap": "round" }) +
        (o.pose === "sit" || o.pose === "crouch" || o.pose === "floor" ? "" : path(`M${n(hip[0])},${n(hip[1])} L${n(knee[0])},${n(knee[1])}`, "none", { stroke: C.skin, "stroke-width": 4, "stroke-linecap": "round" }))) +
    ell(foot[0] + 3, foot[1] - 1.5, 5, 2.5, C.dark, { "stroke-width": 0.6 });
  let body = "";
  body += arm(shB, handB, sleeve);
  body += leg(J.hip, J.kneeB, J.footB) + leg(J.hip, J.kneeF, J.footF);
  // torso
  body += line(J.hip[0], J.hip[1] - 3, J.sh[0], J.sh[1], C.line, 19) + line(J.hip[0], J.hip[1] - 3, J.sh[0], J.sh[1], shirt, 17);
  if (sex === "f" && role !== "doctor") {
    if (o.pose === "sit" || o.pose === "crouch" || o.pose === "floor") body += line(J.hip[0], J.hip[1], J.kneeF[0], J.kneeF[1], C.skirt, 12);
    else body += poly([[J.hip[0] - 8, J.hip[1] - 4], [J.hip[0] + 8, J.hip[1] - 4], [J.hip[0] + 12, J.hip[1] + 18], [J.hip[0] - 12, J.hip[1] + 18]], C.skirt);
  }
  if (role === "staff") body += line(J.hip[0] + 1, J.hip[1] + 6, J.sh[0] + 2, J.sh[1] + 9, C.staff, 13) + rect(J.sh[0] + 2, J.sh[1] + 11, 5, 3, C.white, { "stroke-width": 0.5 });
  if (role === "doctor") body += line(J.hip[0], J.hip[1] + 16, J.hip[0], J.hip[1], C.white, 19) + path(`M${n(J.sh[0] - 3)},${n(J.sh[1] + 2)} Q${n(J.sh[0] + 4)},${n(J.sh[1] + 16)} ${n(J.sh[0] + 6)},${n(J.sh[1] + 10)}`, "none", { stroke: C.dark, "stroke-width": 1.4 });
  body += g(`translate(${n(J.head[0])} ${n(J.head[1])})`, headSvg(sex, o.mood ?? "plain", role, o.hair));
  const T = `translate(${n(x)} ${n(y)}) scale(${n(f * s)} ${n(s)})`;
  let svg = g(T, body) + (o.held ?? "") + g(T, arm(shF, handF, sleeve));
  if (o.wet) svg += [[-14, -95], [12, -100], [-18, -70], [16, -66]].map(([dx, dy]) => path(`M${n(x + dx * s)},${n(y + dy * s)} q2,4 0,5 q-2,-1 0,-5Z`, C.water, { "stroke-width": 0.5 })).join("");
  if (o.rot) svg = g(`rotate(${o.rot} ${n(x)} ${n(y)})`, svg);
  const rot = (p: Pt): Pt => {
    if (!o.rot) return p;
    const r = (o.rot * Math.PI) / 180, dx = p[0] - x, dy = p[1] - y;
    return [x + dx * Math.cos(r) - dy * Math.sin(r), y + dx * Math.sin(r) + dy * Math.cos(r)];
  };
  return { svg: svg + overlay, hand: rot(toAbs(handF)), hand2: rot(toAbs(handB)), head: rot(toAbs(J.head)) };
}
export const man = (x: number, o: PersonOpts = {}) => person("m", x, o);
export const woman = (x: number, o: PersonOpts = {}) => person("f", x, o);

// ── settings ────────────────────────────────────────────────────────────────
export const room = (wall = C.wall, floor = C.floor) => rect(0, 0, W, G, wall, { stroke: "none" }) + rect(0, G, W, H - G, floor, { stroke: "none" }) + line(0, G, W, G, C.line, 1);
export const outdoor = (ground = C.grass, sky = C.sky) => rect(0, 0, W, G, sky, { stroke: "none" }) + rect(0, G, W, H - G, ground, { stroke: "none" }) + line(0, G, W, G, C.line, 0.8);
export const street = () => outdoor("#c9ccd1") + rect(0, G + 6, W, 14, C.road, { stroke: "none" });
export const sign = (x: number, y: number, label: string, bg = C.staff, w?: number) => {
  const ww = w ?? 12 + label.length * 10;
  return rect(x - ww / 2, y - 11, ww, 15, bg, { rx: 2 }) + text(x, y, label, 10, { fill: C.white });
};
export const label = (x: number, y: number, s: string, size = 8) => text(x, y, s, size, { "font-weight": 700 });
export const notes = (x: number, y: number, k = 2, size = 14) => Array.from({ length: k }, (_, i) => text(x + i * 11, y - (i % 2) * 8, i % 2 ? "♫" : "♪", size, { fill: "#6d28d9" })).join("");
export const speech = (x: number, y: number) => path(`M${x - 12},${y - 8} h24 a4,4 0 0 1 4,4 v8 a4,4 0 0 1 -4,4 h-14 l-5,5 l0,-5 h-5 a4,4 0 0 1 -4,-4 v-8 a4,4 0 0 1 4,-4Z`, C.white) + text(x, y + 2, "...", 9);
export const motion = (x: number, y: number, dir: 1 | -1 = 1) => [0, 5, 10].map((d) => line(x, y + d - 5, x - dir * 9, y + d - 5, C.metal, 1.2)).join("");
export const arrow = (x1: number, y1: number, x2: number, y2: number, color = C.red) => {
  const a = Math.atan2(y2 - y1, x2 - x1), h = 6;
  return line(x1, y1, x2, y2, color, 2) + poly([[x2, y2], [x2 - h * Math.cos(a - 0.5), y2 - h * Math.sin(a - 0.5)], [x2 - h * Math.cos(a + 0.5), y2 - h * Math.sin(a + 0.5)]], color, { stroke: color });
};
export const rain = () => Array.from({ length: 34 }, (_, i) => { const x = (i * 37) % W, y = ((i * 53) % 120) + 4; return line(x, y, x - 3, y + 9, "#5b9bd5", 1.2); }).join("");
export const snowfall = () => Array.from({ length: 26 }, (_, i) => circ((i * 41) % W + 4, ((i * 29) % 120) + 6, 1.8, C.white, { stroke: "#9ca3af", "stroke-width": 0.5 })).join("");

// ── furniture and places ────────────────────────────────────────────────────
export const table = (x: number, w = 60, h = 34, color = C.wood) => rect(x, G - h, w, 5, color) + rect(x + 4, G - h + 5, 4, h - 5, C.woodDark) + rect(x + w - 8, G - h + 5, 4, h - 5, C.woodDark);
export const counter = (x: number, w = 70, h = 44, color = C.wood) => rect(x, G - h, w, h, color) + rect(x - 2, G - h - 4, w + 4, 5, C.woodDark);
export const chair = (x: number, f: 1 | -1 = 1) => rect(x - 9, G - 28, 20, 4, C.woodDark) + rect(x - 9, G - 24, 3, 24, C.woodDark) + rect(x + 8, G - 24, 3, 24, C.woodDark) + rect(f === 1 ? x - 11 : x + 9, G - 58, 3, 32, C.woodDark);
export const bench = (x: number, w = 70) => rect(x, G - 26, w, 5, C.wood) + rect(x, G - 44, w, 4, C.wood) + rect(x + 5, G - 21, 4, 21, C.woodDark) + rect(x + w - 9, G - 21, 4, 21, C.woodDark);
export const sofa = (x: number, w = 70) => rect(x, G - 44, w, 20, "#7aa3c8", { rx: 4 }) + rect(x - 4, G - 30, w + 8, 18, "#6a93b8", { rx: 4 }) + rect(x, G - 12, 4, 12, C.woodDark) + rect(x + w - 4, G - 12, 4, 12, C.woodDark);
export const bed = (x: number, w = 92) => rect(x, G - 26, w, 14, C.white) + rect(x - 4, G - 46, 6, 46, C.woodDark) + rect(x + w - 2, G - 34, 6, 34, C.woodDark) + rect(x, G - 12, 4, 12, C.woodDark);
export const blanket = (x: number, w: number, y = G - 30) => rect(x, y, w, 16, "#9ec5e8", { rx: 4 });
export const pillow = (x: number) => ell(x, G - 30, 11, 5, C.white);
export const windowPane = (x: number, y: number, w: number, h: number, mode: "closed" | "open" | "closing" | "night" | "snow" = "closed") => {
  const sky = mode === "night" ? "#1e2a4a" : C.sky;
  let s = rect(x, y, w, h, sky) + rect(x - 3, y + h, w + 6, 4, C.wood);
  if (mode === "snow") s += Array.from({ length: 8 }, (_, i) => circ(x + 5 + ((i * 13) % (w - 8)), y + 5 + ((i * 17) % (h - 8)), 1.6, C.white, { "stroke-width": 0.4 })).join("");
  if (mode === "closed" || mode === "night" || mode === "snow") s += line(x + w / 2, y, x + w / 2, y + h, C.woodDark, 2.5) + line(x, y + h / 2, x + w, y + h / 2, C.woodDark, 1.5);
  if (mode === "open") {
    s += poly([[x, y], [x - w / 3, y + 6], [x - w / 3, y + h - 6], [x, y + h]], "#cfe3f3") + poly([[x + w, y], [x + w + w / 3, y + 6], [x + w + w / 3, y + h - 6], [x + w, y + h]], "#cfe3f3");
    s += [0, 1, 2].map((i) => path(`M${x + 6},${y + 10 + i * 10} q8,-4 16,0 t16,0`, "none", { stroke: "#64748b", "stroke-width": 1.2 })).join("");
  }
  if (mode === "closing") s += rect(x + 4, y, w / 2 - 4, h, "#cfe3f3") + rect(x + w / 2, y, w / 2, h, "#cfe3f3") + line(x + w / 2, y, x + w / 2, y + h, C.woodDark, 2.5);
  return s;
};
export const door = (x: number, w = 34, h = 84, open = false, color = "#a86b3c") =>
  open
    ? rect(x, G - h, w, h, "#2b2b2b") + poly([[x + w, G - h], [x + w + 14, G - h + 6], [x + w + 14, G], [x + w, G]], color) + circ(x + w + 11, G - h / 2, 1.6, C.yellow)
    : rect(x, G - h, w, h, color) + circ(x + w - 6, G - h / 2, 2, C.yellow);
export const frame = (x: number, y: number, w = 34, h = 26) => rect(x, y, w, h, C.woodDark) + rect(x + 3, y + 3, w - 6, h - 6, "#bfe0f5", { "stroke-width": 0.5 }) + poly([[x + 4, y + h - 4], [x + w / 2.6, y + 8], [x + w / 1.6, y + h - 4]], "#4d9a52", { "stroke-width": 0.5 }) + circ(x + w - 9, y + 8, 2.6, C.yellow, { "stroke-width": 0.4 });
export const shopFront = (x: number, w: number, name: string, color = C.staff) => rect(x, 26, w, G - 26, "#f1e4d0") + rect(x, 26, w, 20, color) + text(x + w / 2, 41, name, 11, { fill: C.white }) + rect(x + 8, 56, w - 16, 44, "#d4e9f7");
export const tree = (x: number, r = 26, y = G) => rect(x - 4, y - 50, 8, 50, C.woodDark) + circ(x, y - 64, r, "#5aa55a") + circ(x - 12, y - 58, r * 0.6, "#4f9a4f", { stroke: "none" });
export const shelfUnit = (x: number, w: number, h: number, rows = 3, fillers: string[] = []) => {
  let s = rect(x, G - h, w, h, "#d9b98f");
  for (let i = 1; i < rows; i++) s += line(x, G - h + (h * i) / rows, x + w, G - h + (h * i) / rows, C.woodDark, 2);
  return s + fillers.join("");
};
export const books = (x: number, y: number, k = 6, h = 16) => Array.from({ length: k }, (_, i) => rect(x + i * 6, y - h + (i % 3), 5, h - (i % 3), ["#2f6fd0", "#d63c3c", "#2e9e4f", "#f2c230", "#8e3b5b", "#0f766e"][i % 6], { "stroke-width": 0.5 })).join("");
export const calendar = (x: number, y: number) => rect(x, y, 26, 24, C.white) + rect(x, y, 26, 7, C.red) + Array.from({ length: 9 }, (_, i) => rect(x + 3 + (i % 3) * 7, y + 9 + Math.floor(i / 3) * 5, 5, 3, "#e5e7eb", { "stroke-width": 0.3 })).join("") + circ(x + 19.5, y + 20.5, 3.6, "none", { stroke: C.red, "stroke-width": 1.4 });

// ── things people hold ──────────────────────────────────────────────────────
export const box = (x: number, y: number, w = 26, h = 20) => rect(x - w / 2, y - h / 2, w, h, C.box) + line(x - w / 2, y - h / 2 + 4, x + w / 2, y - h / 2 + 4, "#a8703f", 1.5);
export const flatBox = (x: number, y: number) => poly([[x - 16, y], [x + 16, y], [x + 20, y + 5], [x - 20, y + 5]], C.box);
export const umbrella = (x: number, y: number, color = C.blue, r = 24) => path(`M${x - r},${y} Q${x},${y - r * 1.1} ${x + r},${y} Z`, color) + line(x, y - r * 0.55, x, y + 30, C.dark, 1.6) + path(`M${x},${y + 30} q0,4 -4,4`, "none", { "stroke-width": 1.6 });
export const closedUmbrella = (x: number, y: number, color = C.blue) => poly([[x, y], [x + 4, y + 30], [x - 4, y + 30]], color) + line(x, y + 30, x, y + 38, C.dark, 1.5);
export const camera = (x: number, y: number) => rect(x - 7, y - 5, 14, 10, C.dark, { rx: 2 }) + circ(x + 1, y, 3, "#9ca3af") + rect(x - 5, y - 8, 5, 3, C.dark);
export const phone = (x: number, y: number) => rect(x - 3, y - 5, 6, 10, C.dark, { rx: 1 }) + rect(x - 2, y - 4, 4, 7, "#93c5fd", { stroke: "none" });
export const cup = (x: number, y: number, color = C.white) => path(`M${x - 4},${y - 6} L${x + 4},${y - 6} L${x + 3},${y + 4} L${x - 3},${y + 4} Z`, color) + rect(x - 4.5, y - 8, 9, 2.5, "#7c4a2a");
export const teacup = (x: number, y: number) => path(`M${x - 5},${y - 3} h10 q0,7 -5,7 q-5,0 -5,-7Z`, C.white) + path(`M${x + 5},${y - 1} q4,0 3,3 q-1,2 -3,1`, "none") + path(`M${x - 1},${y - 6} q2,-3 0,-6 M${x + 2},${y - 6} q2,-3 0,-6`, "none", { stroke: C.metal });
export const iceCream = (x: number, y: number, color = "#f9c6d3") => poly([[x - 4, y], [x + 4, y], [x, y + 11]], "#e0a55a") + circ(x, y - 3, 5, color);
export const milk = (x: number, y: number) => poly([[x - 4, y - 6], [x + 4, y - 6], [x + 4, y + 8], [x - 4, y + 8]], C.white) + poly([[x - 4, y - 6], [x, y - 11], [x + 4, y - 6]], "#bfdbfe") + rect(x - 3, y - 1, 6, 4, C.blue, { "stroke-width": 0.4 });
export const ball = (x: number, y: number) => circ(x, y, 6, "#f59e0b") + path(`M${x - 6},${y} Q${x},${y - 4} ${x + 6},${y}`, "none", { "stroke-width": 0.8 });
export const tissue = (x: number, y: number) => path(`M${x - 7},${y - 6} q3,-3 7,0 q4,-3 7,0 l-1,12 q-6,2 -12,0 Z`, C.white, { "stroke-width": 0.8 }) + path(`M${x - 4},${y - 1} l2,3 M${x + 2},${y - 2} l1,3`, "none", { stroke: "#cbd5e1", "stroke-width": 0.8 });
export const eggs = (x: number, y: number) => rect(x - 11, y - 2, 22, 7, "#d6c3a3") + [-6, 0, 6].map((d) => ell(x + d, y - 3, 3, 4, "#fbf3e4", { "stroke-width": 0.6 })).join("");
export const bag = (x: number, y: number, color = "#6b4f9e") => rect(x - 9, y - 6, 18, 14, color, { rx: 3 }) + path(`M${x - 5},${y - 6} q5,-8 10,0`, "none", { stroke: color, "stroke-width": 2 });
export const suitcase = (x: number, y: number, w = 26, h = 18) => rect(x - w / 2, y - h / 2, w, h, "#2563eb", { rx: 3 }) + rect(x - 4, y - h / 2 - 4, 8, 4, C.dark);
export const hat = (x: number, y: number, color = C.yellow) => ell(x, y + 2, 13, 3, color) + path(`M${x - 8},${y + 2} Q${x - 8},${y - 9} ${x},${y - 9} Q${x + 8},${y - 9} ${x + 8},${y + 2}Z`, color) + rect(x - 8, y - 1, 16, 3, C.red, { "stroke-width": 0.5 });
export const book = (x: number, y: number, color = C.red) => rect(x - 6, y - 8, 12, 16, color) + line(x - 4, y - 8, x - 4, y + 8, C.white, 1);
export const newspaper = (x: number, y: number, w = 24, h = 18) => rect(x - w / 2, y - h / 2, w, h, "#f3f4f6") + [0, 1, 2, 3].map((i) => line(x - w / 2 + 3, y - h / 2 + 4 + i * 4, x + w / 2 - 3, y - h / 2 + 4 + i * 4, "#9ca3af", 1)).join("");
export const card = (x: number, y: number) => rect(x - 5, y - 3.5, 10, 7, "#f97316", { rx: 1, "stroke-width": 0.6 });
export const money = (x: number, y: number) => rect(x - 7, y - 4, 14, 8, "#86c38b", { "stroke-width": 0.6 }) + circ(x + 9, y + 3, 2.5, "#e5c45a", { "stroke-width": 0.5 });
export const receipt = (x: number, y: number) => rect(x - 4, y - 7, 8, 14, C.white) + [0, 1, 2].map((i) => line(x - 2.5, y - 4 + i * 4, x + 2.5, y - 4 + i * 4, "#9ca3af", 0.8)).join("");
export const wallet = (x: number, y: number) => rect(x - 6, y - 4, 12, 8, "#5b3a1e", { rx: 1.5 });
export const flashlight = (x: number, y: number, tx: number, ty: number) => {
  const a = Math.atan2(ty - y, tx - x);
  return poly([[x, y], [tx + 10 * Math.sin(a), ty - 10 * Math.cos(a)], [tx - 10 * Math.sin(a), ty + 10 * Math.cos(a)]], "#fde68a", { stroke: "none", opacity: 0.8 }) + circ(x, y, 3.5, C.dark);
};
export const hammer = (x: number, y: number) => line(x, y, x + 3, y + 14, C.woodDark, 2.5) + rect(x - 6, y - 4, 12, 5, C.dark);
export const screwdriver = (x: number, y: number, dx = 10, dy = 0) => line(x, y, x + dx, y + dy, C.metal, 1.6) + line(x - dx * 0.5, y - dy * 0.5, x, y, C.red, 3.2);
export const bouquet = (x: number, y: number, color = C.red) => poly([[x - 6, y], [x + 6, y], [x, y + 14]], "#f3f4f6") + [-5, 0, 5, -2.5, 2.5].map((d, i) => circ(x + d, y - 3 - (i > 2 ? 5 : 0), 3.4, color, { "stroke-width": 0.6 })).join("");
export const wateringCan = (x: number, y: number) => rect(x - 7, y - 6, 14, 11, "#22a3a3") + line(x + 7, y - 2, x + 14, y - 8, "#22a3a3", 2.5) + path(`M${x - 7},${y - 4} q-5,0 -4,6`, "none", { stroke: "#22a3a3", "stroke-width": 2 });
export const flowerpot = (x: number, y: number) => poly([[x - 8, y - 9], [x + 8, y - 9], [x + 6, y + 4], [x - 6, y + 4]], "#c0643a") + line(x, y - 9, x, y - 22, C.green, 1.8) + circ(x - 5, y - 18, 4, "#5aa55a") + circ(x + 5, y - 22, 4, "#5aa55a") + circ(x, y - 26, 3.5, "#f472b6");
export const priceTag = (x: number, y: number, s = "₩") => rect(x - 9, y - 5, 18, 10, C.yellow, { "stroke-width": 0.6 }) + text(x, y + 3, s, 7);
export const plank = (x1: number, y1: number, x2: number, y2: number) => line(x1, y1, x2, y2, C.line, 9) + line(x1, y1, x2, y2, "#e3b67a", 7);
export const ladder = (x: number, h: number) => line(x, G, x + 10, G - h, C.metal, 3) + line(x + 18, G, x + 26, G - h, C.metal, 3) + Array.from({ length: Math.floor(h / 16) }, (_, i) => { const t = (i + 1) * 16; return line(x + (10 * t) / h, G - t, x + 18 + (8 * t) / h, G - t, C.metal, 2.5); }).join("");
export const paintCan = (x: number, y: number, color = "#60a5fa") => rect(x - 7, y - 8, 14, 14, "#d1d5db") + rect(x - 7, y - 8, 14, 4, color) + path(`M${x - 7},${y - 8} q7,-9 14,0`, "none");
export const roller = (x: number, y: number, color = "#60a5fa") => line(x, y, x + 4, y - 10, C.dark, 2) + rect(x - 3, y - 16, 14, 6, color, { rx: 2 });
export const level = (x: number, y: number, w = 34) => rect(x - w / 2, y - 3, w, 6, C.yellow) + rect(x - 4, y - 2, 8, 4, "#a7f3d0", { "stroke-width": 0.5 }) + circ(x, y, 1.2, C.green, { stroke: "none" });
export const tape = (x: number, y: number) => circ(x, y, 5, "#d6b46a") + circ(x, y, 2, C.white);
export const scale = (x: number, w = 30, top = G - 44, reading = "2.5kg") => rect(x - w / 2, top, w, 6, C.metal) + rect(x - w / 2 + 2, top + 6, w - 4, 8, C.dark) + text(x, top + 12.5, reading, 6, { fill: "#86efac" });
export const apples = (x: number, y: number, k = 3) => Array.from({ length: k }, (_, i) => circ(x + (i % 3) * 8 - 8, y - Math.floor(i / 3) * 7, 4, C.red, { "stroke-width": 0.6 })).join("");
export const appleBag = (x: number, y: number) => path(`M${x - 9},${y - 10} h18 l2,16 h-22 Z`, "#eef6ff", { opacity: 0.95 }) + apples(x, y + 2, 3) + apples(x - 0, y - 5, 2);
export const crutch = (x: number, y: number) => line(x, y, x + 3, y + 54, C.metal, 2.5) + line(x - 4, y, x + 4, y, C.metal, 3);
export const dumpling = (x: number, y: number) => path(`M${x - 6},${y} Q${x},${y - 8} ${x + 6},${y} Z`, "#fbf3e4") + path(`M${x - 4},${y - 3} l2,-2 l2,2 l2,-2`, "none", { "stroke-width": 0.6 });
export const plate = (x: number, y: number, w = 22) => ell(x, y, w / 2, 3, C.white);
export const tieRack = (x: number, y: number) => line(x - 18, y, x + 18, y, C.dark, 2) + [C.red, C.blue, C.green, C.yellow].map((c, i) => poly([[x - 14 + i * 9, y], [x - 11 + i * 9, y + 3], [x - 12 + i * 9, y + 18], [x - 14 + i * 9, y + 21], [x - 16 + i * 9, y + 18], [x - 17 + i * 9, y + 3]], c, { "stroke-width": 0.6 })).join("");
export const tie = (x: number, y: number, color = C.red) => poly([[x - 2, y], [x + 2, y], [x + 1.5, y + 14], [x, y + 17], [x - 1.5, y + 14]], color, { "stroke-width": 0.6 });
export const tripodCamera = (x: number) => line(x, G - 50, x - 12, G, C.dark, 2) + line(x, G - 50, x + 12, G, C.dark, 2) + line(x, G - 50, x, G, C.dark, 2) + rect(x - 10, G - 64, 20, 14, C.dark, { rx: 2 }) + circ(x - 10, G - 57, 4, "#9ca3af");
export const photo = (x: number, y: number) => rect(x - 9, y - 7, 18, 14, C.white) + rect(x - 7, y - 5, 14, 10, "#bfe0f5", { "stroke-width": 0.4 }) + circ(x - 2, y, 2, C.skin, { "stroke-width": 0.4 }) + circ(x + 3, y, 2, C.skin, { "stroke-width": 0.4 });
export const kiosk = (x: number) => rect(x - 12, G - 92, 24, 92, "#e5e7eb") + rect(x - 9, G - 86, 18, 26, "#60a5fa") + [0, 1, 2, 3].map((i) => rect(x - 7 + (i % 2) * 8, G - 83 + Math.floor(i / 2) * 11, 6, 8, C.white, { "stroke-width": 0.4 })).join("") + rect(x - 6, G - 52, 12, 3, C.dark);
export const sink = (x: number) => rect(x - 16, G - 92, 32, 26, "#e0f2fe") + rect(x - 14, G - 58, 28, 10, C.white, { rx: 4 }) + rect(x - 4, G - 48, 8, 48, C.white) + line(x, G - 64, x + 6, G - 64, C.metal, 2.5) + line(x + 6, G - 64, x + 6, G - 60, C.metal, 2);
export const kitchenSink = (x: number, w = 60, cabinetOpen = false) => {
  let s = rect(x, G - 46, w, 46, cabinetOpen ? "#3a2f2a" : "#e7dcc9") + rect(x - 2, G - 50, w + 4, 5, "#cbd5e1") + line(x + w / 2, G - 50, x + w / 2, G - 64, C.metal, 2.5) + line(x + w / 2, G - 64, x + w / 2 + 10, G - 64, C.metal, 2.5);
  if (cabinetOpen) s += path(`M${x + w / 2},${G - 45} v12 h-10 v8`, "none", { stroke: C.metal, "stroke-width": 3 }) + poly([[x, G - 46], [x - 12, G - 40], [x - 12, G], [x, G]], "#e7dcc9");
  else s += line(x + w / 2, G - 44, x + w / 2, G - 4, C.woodDark, 1);
  return s;
};
export const faucetDisplay = (x: number) => rect(x - 26, G - 96, 52, 60, "#e5e7eb") + [0, 1, 2].map((i) => path(`M${x - 18 + i * 16},${G - 70} v-10 h8`, "none", { stroke: C.metal, "stroke-width": 3 }) + priceTag(x - 14 + i * 16, G - 58)).join("");
export const bin = (x: number, color: string, lbl?: string) => rect(x - 12, G - 32, 24, 32, color, { rx: 2 }) + rect(x - 14, G - 36, 28, 5, color) + (lbl ? text(x, G - 14, lbl, lbl.length > 3 ? 5.5 : 6.5, { fill: C.white }) : "");
export const trafficLight = (x: number, on: "red" | "green") => rect(x - 2, G - 70, 4, 70, C.dark) + rect(x - 8, G - 100, 16, 30, "#1f2937") + rect(x - 5, G - 97, 10, 10, "#7f1d1d", { stroke: "none" }) + rect(x - 5, G - 83, 10, 10, "#14532d", { stroke: "none" }) + (on === "red" ? text(x, G - 88, "●", 12, { fill: C.red }) + circ(x, G - 92, 5, C.red) : circ(x, G - 78, 5, "#22c55e")) + (on === "red" ? path(`M${x - 4},${G - 89} h1`, "none", { stroke: "none" }) : "");
export const crosswalk = () => Array.from({ length: 8 }, (_, i) => rect(10 + i * 28, G + 4, 16, 12, C.white, { stroke: "none" })).join("");
export const blackboard = (x: number, y: number, w: number, h: number, content = "") => rect(x, y, w, h, "#24543c", { "stroke-width": 2, stroke: C.woodDark }) + content;
export const tv = (x: number, y: number) => rect(x - 22, y - 16, 44, 30, C.dark, { rx: 2 }) + rect(x - 19, y - 13, 38, 24, "#60a5fa", { stroke: "none" }) + rect(x - 4, y + 14, 8, 6, C.dark);
export const lampOn = (x: number) => line(x, 0, x, 14, C.dark, 1.5) + path(`M${x - 10},${24} L${x - 5},${14} L${x + 5},${14} L${x + 10},${24} Z`, C.yellow) + poly([[x - 10, 24], [x + 10, 24], [x + 40, 110], [x - 40, 110]], "#fde68a", { stroke: "none", opacity: 0.45 });
export const lampOff = (x: number) => line(x, 0, x, 14, C.dark, 1.5) + path(`M${x - 10},${24} L${x - 5},${14} L${x + 5},${14} L${x + 10},${24} Z`, "#9ca3af");
export const lightSwitch = (x: number, y: number, on: boolean) => rect(x - 5, y - 7, 10, 14, C.white) + rect(x - 2, on ? y - 5 : y, 4, 5, on ? C.yellow : C.dark, { "stroke-width": 0.5 });
export const dark = (o = 0.42) => rect(0, 0, W, H, "#0b1229", { stroke: "none", opacity: o });
export const radio = (x: number, y: number, playing: boolean) => rect(x - 14, y - 9, 28, 18, "#7c3aed", { rx: 3 }) + circ(x - 6, y, 5, C.dark) + rect(x + 3, y - 4, 8, 3, C.white, { "stroke-width": 0.4 }) + (playing ? notes(x + 12, y - 14, 2, 12) : text(x + 18, y - 12, "×", 11, { fill: C.red }));
export const crib = (x: number) => rect(x - 26, G - 44, 52, 4, C.wood) + rect(x - 26, G - 22, 52, 4, C.wood) + Array.from({ length: 7 }, (_, i) => line(x - 24 + i * 8, G - 42, x - 24 + i * 8, G - 20, C.woodDark, 1.5)).join("") + rect(x - 28, G - 48, 4, 48, C.woodDark) + rect(x + 24, G - 48, 4, 48, C.woodDark);
export const baby = (x: number, y: number, mood: "sleep" | "cry") =>
  ell(x + 4, y + 2, 12, 6, "#bfdbfe") + circ(x - 9, y, 6, C.skin) +
  (mood === "sleep" ? line(x - 11, y - 1, x - 8, y - 1, C.line, 1) + text(x - 2, y - 12, "z Z", 9, { fill: "#6b7280" }) : path(`M${x - 11},${y + 2} q1.5,-2 3,0`, "none") + circ(x - 12, y + 1, 1, "#60a5fa", { stroke: "none" }) + text(x - 6, y - 10, "응애", 7, { fill: C.red }));
export const babyHeld = (x: number, y: number) => ell(x, y, 8, 6, "#bfdbfe") + circ(x + 6, y - 5, 5, C.skin);
export const vacuum = (x: number, y: number) => rect(x - 10, G - 12, 18, 12, C.red, { rx: 3 }) + path(`M${x - 2},${G - 12} Q${x - 2},${y + 10} ${x},${y}`, "none", { stroke: C.dark, "stroke-width": 2 });
export const aircon = (x: number, y: number, on: boolean) => rect(x - 24, y - 8, 48, 16, C.white, { rx: 3 }) + line(x - 20, y + 4, x + 20, y + 4, C.metal, 1) + (on ? [0, 1, 2].map((i) => path(`M${x - 16 + i * 16},${y + 12} q3,6 0,12 q-3,6 0,12`, "none", { stroke: C.water, "stroke-width": 1.4 })).join("") : "");
export const busStop = (x: number) => rect(x - 1.5, G - 80, 3, 80, C.dark) + rect(x - 12, G - 96, 24, 18, C.blue, { rx: 3 }) + text(x, G - 84, "버스", 8, { fill: C.white });
export const busSide = (x: number, w: number, doorOpen = false) => rect(x, G - 96, w, 86, "#34a853", { rx: 6 }) + Array.from({ length: Math.floor((w - 40) / 30) }, (_, i) => rect(x + 36 + i * 30, G - 86, 24, 26, "#d4e9f7")).join("") + (doorOpen ? rect(x + 8, G - 84, 22, 74, "#1f2937") : rect(x + 8, G - 84, 22, 74, "#d4e9f7")) + circ(x + 20, G - 8, 9, C.dark) + circ(x + w - 22, G - 8, 9, C.dark);
export const taxi = (x: number) => path(`M${x - 34},${G - 10} v-16 q2,-6 10,-6 l8,-12 h30 l8,12 q12,0 12,8 v14 Z`, C.yellow) + rect(x - 6, G - 52, 16, 7, C.white) + text(x + 2, G - 46.5, "TAXI", 5.5) + rect(x - 14, G - 41, 14, 9, "#d4e9f7") + rect(x + 4, G - 41, 14, 9, "#d4e9f7") + circ(x - 20, G - 8, 7, C.dark) + circ(x + 24, G - 8, 7, C.dark);
export const cardReader = (x: number, y: number) => rect(x - 6, y - 8, 12, 16, "#f59e0b", { rx: 2 }) + rect(x - 4, y - 6, 8, 6, C.dark, { "stroke-width": 0.4 });
export const gate = (x: number) => rect(x - 10, G - 46, 20, 46, "#cbd5e1") + rect(x - 8, G - 52, 16, 8, "#1e40af") + rect(x - 5, G - 50, 10, 4, "#93c5fd", { stroke: "none" }) + poly([[x + 10, G - 30], [x + 34, G - 30], [x + 34, G - 26], [x + 10, G - 26]], C.red);
export const strapRail = () => line(0, 14, W, 14, C.metal, 3) + [30, 80, 130, 180, 220].map((x) => line(x, 14, x, 28, C.metal, 1.5) + circ(x, 32, 4.5, "none", { stroke: C.metal, "stroke-width": 2 })).join("");
export const trainInside = () => rect(0, 0, W, G, "#eef2f7", { stroke: "none" }) + rect(0, G, W, H - G, "#9aa1ab", { stroke: "none" }) + [10, 90, 170].map((x) => rect(x, 52, 60, 34, "#cfe8fb")).join("") + rect(0, 26, W, 5, C.metal) + line(0, 31, W, 31, C.dark, 1);
export const seat = (x: number, w = 40) => rect(x, G - 30, w, 10, "#3b82f6", { rx: 3 }) + rect(x + w - 8, G - 58, 8, 34, "#3b82f6", { rx: 3 }) + rect(x + 6, G - 20, 4, 20, C.dark);
export const belt = (x: number, w: number) => rect(x, G - 26, w, 14, "#4b5563") + Array.from({ length: Math.floor(w / 14) }, (_, i) => line(x + 7 + i * 14, G - 26, x + 7 + i * 14, G - 12, "#6b7280", 1)).join("") + rect(x, G - 12, w, 12, "#9ca3af");
export const waterfall = (x: number, w: number) => rect(x, 10, w, G - 16, "#7cc3ee") + Array.from({ length: 6 }, (_, i) => line(x + 6 + i * (w / 6), 14, x + 6 + i * (w / 6), G - 20, C.white, 2)).join("") + rect(x - 30, 0, 30, G, "#8b8f94", { stroke: "none" }) + rect(x + w, 0, 30, G, "#8b8f94", { stroke: "none" }) + ell(x + w / 2, G - 8, w / 2 + 14, 9, "#bfe3f7");
export const ticketBooth = (x: number) => rect(x - 26, G - 92, 52, 92, "#f1e4d0") + rect(x - 26, G - 104, 52, 14, C.staff) + text(x, G - 93, "매표소", 9, { fill: C.white }) + rect(x - 18, G - 82, 36, 26, "#d4e9f7") + rect(x - 26, G - 54, 52, 5, C.woodDark);
export const map = (x: number, y: number) => rect(x - 10, y - 8, 20, 16, "#fef3c7") + path(`M${x - 7},${y + 4} l5,-7 l4,4 l5,-6`, "none", { stroke: C.green, "stroke-width": 1.2 });
export const tent = (x: number, w: number, up: boolean) => (up ? poly([[x - w / 2, G], [x, G - 56], [x + w / 2, G]], "#f59e0b") + poly([[x - 10, G], [x, G - 30], [x + 10, G]], "#7c2d12") : poly([[x - w / 2, G], [x - w / 2 + 10, G - 18], [x + w / 2 - 6, G - 30], [x + w / 2, G]], "#f59e0b", { opacity: 0.95 }));
export const pole = (x: number, h: number) => line(x, G, x, G - h, C.dark, 2.5);
export const peg = (x: number) => line(x, G - 6, x + 2, G + 2, C.dark, 2) + line(x, G - 6, x - 40, G - 60, "#6b7280", 1);
export const sleepingBag = (x: number, y: number, color: string, w = 50) => rect(x - w / 2, y - 7, w, 14, color, { rx: 7 });
export const rose = (x: number, color = C.yellow) => line(x, G - 30, x, G - 10, C.green, 1.5) + circ(x, G - 32, 4, color);
export const arch = (x: number) => path(`M${x - 34},${G} V${G - 80} Q${x},${G - 118} ${x + 34},${G - 80} V${G}`, "none", { stroke: "#f9a8d4", "stroke-width": 6 }) + [0, 1, 2, 3, 4].map((i) => circ(x - 30 + i * 15, G - 92 - (i % 2) * 8, 4, C.white, { stroke: "#f9a8d4" })).join("");
export const stairs = (x: number, steps = 5, sw = 16, sh = 10) => Array.from({ length: steps }, (_, i) => rect(x + i * sw, G - (i + 1) * sh, W, sh, "#d6d3d1", { "stroke-width": 0.8 })).join("");
export const bikeAt = (x: number, y: number, s = 1) => g(`translate(${x} ${y}) scale(${s})`, circ(-20, 0, 13, "none", { "stroke-width": 2.5 }) + circ(22, 0, 13, "none", { "stroke-width": 2.5 }) + path("M-20,0 L-4,-22 L14,-22 L22,0 M-4,-22 L2,0 L-20,0 M2,0 L14,-22 M-6,-27 h8 M14,-22 l-2,-8 h6", "none", { stroke: C.red, "stroke-width": 2.5 }) + path("M-20,0 a3,3 0 1 0 0.1,0", "none") + path("M2,0 L-20,0", "none", { stroke: C.dark, "stroke-width": 1.2, "stroke-dasharray": "1.5 1" }));
export const chainOff = (x: number, y: number) => path(`M${x},${y} q6,8 12,0 q6,-8 12,0`, "none", { stroke: C.dark, "stroke-width": 1.6, "stroke-dasharray": "1.5 1" });
export const steamer = (x: number, y: number) => rect(x - 13, y - 9, 26, 14, "#d6b46a", { rx: 3 }) + line(x - 13, y - 3, x + 13, y - 3, C.woodDark, 1) + path(`M${x - 5},${y - 12} q2,-4 0,-8 M${x + 4},${y - 12} q2,-4 0,-8`, "none", { stroke: C.metal });
export const freezer = (x: number, w = 70) => rect(x, G - 40, w, 40, "#e0f2fe") + rect(x + 4, G - 38, w - 8, 14, "#bae6fd") + [0, 1, 2].map((i) => rect(x + 8 + i * 20, G - 36, 14, 10, C.white, { "stroke-width": 0.6 }) + priceTag(x + 15 + i * 20, G - 46)).join("");
export const fridge = (x: number, open: boolean, eggsOn?: "top" | "bottom" | "none") => {
  let s = rect(x, G - 100, 46, 100, "#f1f5f9", { rx: 3 });
  if (!open) return s + line(x, G - 62, x + 46, G - 62, C.metal, 1) + line(x + 40, G - 90, x + 40, G - 70, C.dark, 2);
  s += rect(x + 3, G - 97, 40, 94, "#e0f2fe") + [G - 74, G - 50, G - 26].map((yy) => line(x + 3, yy, x + 43, yy, C.metal, 2)).join("");
  s += poly([[x + 46, G - 100], [x + 62, G - 94], [x + 62, G - 6], [x + 46, G]], "#f8fafc");
  if (eggsOn === "top") s += eggs(x + 23, G - 78); else if (eggsOn === "bottom") s += eggs(x + 23, G - 30);
  return s + milk(x + 10, G - 56) + rect(x + 22, G - 60, 14, 9, "#fca5a5", { "stroke-width": 0.5 });
};
export const shirtOnHanger = (x: number, y: number, color = "#93c5fd") => path(`M${x - 2},${y - 10} q2,-4 4,0 M${x},${y - 10} L${x - 12},${y - 4} M${x},${y - 10} L${x + 12},${y - 4}`, "none", { stroke: C.dark, "stroke-width": 1.2 }) + path(`M${x - 12},${y - 4} L${x - 16},${y + 4} L${x - 10},${y + 6} L${x - 10},${y + 22} L${x + 10},${y + 22} L${x + 10},${y + 6} L${x + 16},${y + 4} L${x + 12},${y - 4} L${x + 4},${y - 6} L${x},${y - 1} L${x - 4},${y - 6} Z`, color);
export const shirt = (x: number, y: number, color = "#93c5fd") => path(`M${x - 8},${y - 8} L${x - 14},${y - 2} L${x - 10},${y + 1} L${x - 8},${y - 1} L${x - 8},${y + 10} L${x + 8},${y + 10} L${x + 8},${y - 1} L${x + 10},${y + 1} L${x + 14},${y - 2} L${x + 8},${y - 8} L${x + 3},${y - 8} L${x},${y - 4} L${x - 3},${y - 8} Z`, color);
export const iron = (x: number, y: number) => path(`M${x - 10},${y + 4} L${x + 10},${y + 4} Q${x + 8},${y - 6} ${x - 4},${y - 4} Z`, "#94a3b8") + path(`M${x - 2},${y - 4} q2,-6 8,-4`, "none", { stroke: C.dark, "stroke-width": 2 });
export const mirror = (x: number, w = 26, h = 60) => rect(x - w / 2, G - h - 30, w, h, "#e0f2fe", { "stroke-width": 2, stroke: C.woodDark }) + line(x - w / 2 + 5, G - h - 20, x - w / 2 + 12, G - h - 27, C.white, 2);
export const fittingRoom = (x: number) => rect(x - 22, G - 104, 44, 104, "#e9d5ff") + line(x - 22, G - 104, x + 22, G - 104, C.dark, 3) + path(`M${x - 22},${G - 102} q5,8 0,16 q5,8 0,16 q5,8 0,16`, "none", { stroke: "#a78bfa", "stroke-width": 2 });
export const shoe = (x: number, y: number, color = "#7c2d12") => path(`M${x - 8},${y} h16 q1,-5 -4,-6 l-5,-3 h-7 Z`, color);
export const snowman = (x: number) => circ(x, G - 14, 14, C.white) + circ(x, G - 38, 10, C.white) + circ(x + 3, G - 40, 1, C.dark) + poly([[x + 6, G - 37], [x + 13, G - 36], [x + 6, G - 35]], "#f97316", { "stroke-width": 0.5 });
export const snowGround = () => rect(0, G - 4, W, H - G + 4, C.white, { stroke: "#cbd5e1" });
export const shovel = (x: number, y: number) => line(x, y, x + 12, y + 26, C.woodDark, 2.5) + poly([[x + 6, y + 26], [x + 20, y + 22], [x + 22, y + 34], [x + 8, y + 36]], "#64748b");
export const snowball = (x: number, y: number) => circ(x, y, 4, C.white, { stroke: "#94a3b8" });
export const spill = (x: number, y: number) => path(`M${x - 14},${y} q4,-4 10,-2 q6,-3 12,0 q6,2 4,4 q-10,3 -26,-2Z`, "#7c4a2a", { "stroke-width": 0.6 });
export const handDirt = (p: Pt) => circ(p[0] - 1, p[1] - 1, 1.3, "#6b4f2a", { stroke: "none" }) + circ(p[0] + 1.5, p[1] + 1, 1.1, "#6b4f2a", { stroke: "none" });
export const recycle = (x: number) => bin(x, "#2f6fd0", "종이류") + bin(x + 30, "#16a34a", "플라스틱") + bin(x + 60, "#ca8a04", "캔");
export const carFront = (x: number) =>
  path(`M${x - 70},${G - 6} v-40 q0,-10 10,-12 l14,-38 h92 l14,38 q10,2 10,12 v40 Z`, "#cbd5e1") + path(`M${x - 50},${G - 60} l12,-30 h76 l12,30 Z`, "#dbeafe") + line(x, G - 90, x, G - 60, C.metal, 2) +
  rect(x - 64, G - 40, 14, 8, C.yellow) + rect(x + 50, G - 40, 14, 8, C.yellow) + rect(x - 30, G - 30, 60, 10, C.dark, { rx: 2 }) + rect(x - 66, G - 8, 18, 10, C.dark) + rect(x + 48, G - 8, 18, 10, C.dark);
export const kettle = (x: number, y: number) => path(`M${x - 9},${y + 6} q0,-12 9,-12 q9,0 9,12 Z`, "#9ca3af") + line(x + 8, y - 1, x + 15, y - 6, "#9ca3af", 2.5) + path(`M${x - 4},${y - 6} q0,-5 4,-5 q4,0 4,5`, "none", { "stroke-width": 1.4 }) + path(`M${x + 15},${y - 10} q2,-4 0,-8 M${x + 19},${y - 9} q2,-4 0,-8`, "none", { stroke: C.metal }) + rect(x - 12, y + 6, 24, 3, C.dark);
export const wheelAt = (x: number, y: number) => circ(x, y, 7, "none", { stroke: C.dark, "stroke-width": 2.5 });
export const sceneFrame = (alt: string, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(alt)}"><title>${esc(alt)}</title>` +
  `<rect width="${W}" height="${H}" fill="#ffffff"/>${body}<rect width="${W}" height="${H}" fill="none" stroke="#d1d5db"/></svg>\n`;
