// RR-480 round 3 · The 40 TOPIK Speaking pictures, original SVG drawn in code with the round-2 kit (scene-kit.ts): the same
// flat style, the same fixed marks (man: blue shirt; woman: coral top; staff: teal apron), the same Korean font for signs.
// No image API, no AI image, nothing copied.
//   task 2 "one picture"  → /img/ko-speaking/<task>.svg            (240 × 160)
//   task 3 "four pictures" → /img/ko-speaking/<task>-<1..4>.svg     (one file per panel, shown 2 × 2 on desktop, stacked on a phone)
// Every element the pack's picture_description asks for is a group <g data-el="<id>">; the recorded spec
// (speaking-picture-spec.ts) lists them and the gate checks the two agree. Texts on signs, notes, screens and clocks are the
// description's own words. Children are the same figures at 70 %; older people have grey hair.
import {
  C, G, W, H, man, woman, room, outdoor, street, sign, notes, motion, arrow, rain, snowfall, table, counter, chair, sofa, bed, windowPane, door,
  tree, shelfUnit, books, box, umbrella, phone, cup, teacup, bag, suitcase, book, newspaper, plate, busStop, strapRail, seat, bikeAt, chainOff,
  sink, mirror, snowGround, shovel, rect, circ, ell, line, path, text, poly, g, esc, type Person, type PersonOpts, type Pt,
} from "./scene-kit";

const E = (id: string, body: string) => `<g data-el="${id}">${body}</g>`;
const OLD = "#d1d5db";
const KID = 0.7;
const boy = (x: number, o: PersonOpts = {}) => man(x, { s: KID, ...o });
const girl = (x: number, o: PersonOpts = {}) => woman(x, { s: KID, ...o });
const grandpa = (x: number, o: PersonOpts = {}) => man(x, { hair: OLD, shirt: "#8d6e63", ...o });
const grandma = (x: number, o: PersonOpts = {}) => woman(x, { hair: OLD, shirt: "#9b7fb8", ...o });
const friendM = (x: number, o: PersonOpts = {}) => man(x, { shirt: C.friend, ...o });
const friendF = (x: number, o: PersonOpts = {}) => woman(x, { shirt: "#f2b84b", ...o });
const crowdFig = (x: number, f: 1 | -1 = 1, s = 0.9) => man(x, { shirt: "#9ca3af", s, f, pose: "walk" }).svg;

// ── text and small things ─────────────────────────────────────────────────────
const tw = (s: string, size: number) => [...s].reduce((w, c) => w + (/[ᄀ-ᇿ㄰-㆏가-힣]/.test(c) ? size : size * 0.6), 0);
const TX = (x: number, y: number, s: string, size = 8, o: Record<string, string | number> = {}) => text(x, y, s, size, o);
/** a paper note / card / sign board sized to its lines */
function paper(cx: number, cy: number, lines: string[], size = 8, fill: string = C.paper, o: Record<string, string | number> = {}): string {
  const w = Math.max(...lines.map((l) => tw(l, size))) + 10, h = lines.length * (size + 3) + 5;
  return rect(cx - w / 2, cy - h / 2, w, h, fill, { rx: 2, ...o }) + lines.map((l, i) => TX(cx, cy - h / 2 + (i + 1) * (size + 3) - 1, l, size)).join("");
}
/** a speech bubble with its tail pointing at `to` */
function say(cx: number, cy: number, lines: string[], to: Pt, size = 8): string {
  const w = Math.max(...lines.map((l) => tw(l, size))) + 12, h = lines.length * (size + 3) + 6;
  const bx = Math.max(-2, Math.min(cx, W + 2));
  return poly([[bx - 5, cy + h / 2 - 1], [bx + 5, cy + h / 2 - 1], to], C.white) + rect(bx - w / 2, cy - h / 2, w, h, C.white, { rx: 5 }) +
    lines.map((l, i) => TX(bx, cy - h / 2 + (i + 1) * (size + 3), l, size)).join("");
}
/** a thought cloud (w × h) with small circles leading to `to`, holding `inner` */
function think(cx: number, cy: number, w: number, h: number, inner: string, to: Pt): string {
  const dx = to[0] - cx, dy = to[1] - cy;
  return ell(cx, cy, w / 2, h / 2, C.white) + circ(cx + dx * 0.62, cy + dy * 0.62, 3.5, C.white) + circ(cx + dx * 0.82, cy + dy * 0.82, 2.2, C.white) + inner;
}
function wallClock(cx: number, cy: number, r: number, hh: number, mm: number): string {
  const a = (deg: number, len: number) => [cx + len * Math.sin((deg * Math.PI) / 180), cy - len * Math.cos((deg * Math.PI) / 180)] as Pt;
  const hA = a(((hh % 12) + mm / 60) * 30, r * 0.5), mA = a(mm * 6, r * 0.8);
  return circ(cx, cy, r, C.white, { "stroke-width": 1.5 }) + line(cx, cy, hA[0], hA[1], C.line, 2) + line(cx, cy, mA[0], mA[1], C.line, 1.4) + circ(cx, cy, 1.2, C.line);
}
const digital = (cx: number, cy: number, s: string, size = 9) => rect(cx - tw(s, size) / 2 - 5, cy - size, tw(s, size) + 10, size + 5, C.dark, { rx: 2 }) + TX(cx, cy, s, size, { fill: "#86efac" });
const screen = (cx: number, cy: number, w: number, h: number, lines: string[], size = 8, light = "#e0f2fe") =>
  rect(cx - w / 2 - 3, cy - h / 2 - 3, w + 6, h + 6, C.dark, { rx: 3 }) + rect(cx - w / 2, cy - h / 2, w, h, light, { stroke: "none" }) +
  lines.map((l, i) => TX(cx, cy - h / 2 + 4 + (i + 1) * (size + 3) - 2, l, size)).join("");
const bigPhone = (cx: number, cy: number, w: number, h: number, lines: string[], size = 8) =>
  rect(cx - w / 2, cy - h / 2, w, h, C.dark, { rx: 6 }) + rect(cx - w / 2 + 4, cy - h / 2 + 8, w - 8, h - 16, "#f8fafc", { stroke: "none" }) +
  lines.map((l, i) => TX(cx, cy - h / 2 + 12 + (i + 1) * (size + 4) - 2, l, size)).join("");
const laptop = (cx: number, baseY: number, lines: string[]) => screen(cx, baseY - 24, 50, 32, lines, 8) + poly([[cx - 32, baseY], [cx + 32, baseY], [cx + 28, baseY - 5], [cx - 28, baseY - 5]], "#9ca3af");
const openBox = (cx: number, y: number) => rect(cx - 18, y, 36, 22, C.box) + poly([[cx - 18, y], [cx - 28, y - 8], [cx - 10, y - 8], [cx, y]], "#e0b07a") + poly([[cx + 18, y], [cx + 28, y - 8], [cx + 10, y - 8], [cx, y]], "#e0b07a");
const shirtL = (cx: number, y: number) => path(`M${cx - 10},${y} l-6,5 l3,4 l3,-2 v12 h20 v-12 l3,2 l3,-4 l-6,-5 h-6 l-4,3 l-4,-3 Z`, "#93c5fd") + rect(cx - 4, y + 3, 8, 8, C.white, { "stroke-width": 0.6 }) + TX(cx, y + 10, "L", 8);
const docs = (x: number, y: number, n: number) => Array.from({ length: n }, (_, i) => rect(x + (i % 2), y - i * 3, 26, 3, i % 3 ? C.white : "#fef3c7", { "stroke-width": 0.6 })).join("");
const stickies = (x: number, y: number, labels: string[]) => labels.map((s, i) => rect(x + i * 14, y + (i % 2) * 3, 12, 12, "#fde047", { "stroke-width": 0.6 }) + TX(x + 6 + i * 14, y + 9 + (i % 2) * 3, s, 8)).join("");
const sweat = (p: Person) => [[-14, -2], [14, -4]].map(([dx, dy]) => path(`M${p.head[0] + dx},${p.head[1] + dy} q2,4 0,5 q-2,-1 0,-5Z`, C.water, { "stroke-width": 0.5 })).join("");
const shock = (x: number, y: number) => TX(x, y, "!", 14, { fill: C.red });
const qmark = (x: number, y: number) => circ(x, y, 7, C.white) + TX(x, y + 3.5, "?", 10, { fill: C.red });
const heart = (x: number, y: number) => path(`M${x},${y + 4} l-5,-5 a3,3 0 0 1 5,-4 a3,3 0 0 1 5,4 Z`, "#f472b6", { "stroke-width": 0.6 });
const orange = (x: number, y: number) => circ(x, y, 3.5, "#f59e0b", { "stroke-width": 0.6 });
const sandwich = (x: number, y: number) => poly([[x - 6, y + 3], [x + 6, y + 3], [x, y - 5]], "#fde68a", { "stroke-width": 0.6 }) + line(x - 5, y + 1, x + 5, y + 1, C.green, 1.2);
const basket = (x: number, y: number) => path(`M${x - 14},${y - 8} h28 l-3,14 h-22 Z`, "#c08a4a") + path(`M${x - 10},${y - 8} q10,-14 20,0`, "none", { stroke: "#8a5a32", "stroke-width": 2 }) + line(x - 12, y - 2, x + 12, y - 2, "#8a5a32", 0.8);
const towel = (x: number, y: number, color = "#a7f3d0") => rect(x - 7, y - 4, 14, 9, color, { rx: 1 });
const mat = (x: number, w: number) => poly([[x, G - 2], [x + w, G - 2], [x + w + 8, G + 10], [x - 8, G + 10]], "#fca5a5") + line(x + 6, G + 4, x + w - 6, G + 4, C.white, 2);
const darkCloud = (x: number, y: number) => ell(x, y, 22, 9, "#6b7280") + ell(x + 14, y - 5, 14, 8, "#6b7280") + ell(x - 14, y - 3, 12, 7, "#6b7280");
const sun = (x: number, y: number) => circ(x, y, 7, C.yellow) + [0, 60, 120, 180, 240, 300].map((d) => { const r = (d * Math.PI) / 180; return line(x + 9 * Math.cos(r), y + 9 * Math.sin(r), x + 13 * Math.cos(r), y + 13 * Math.sin(r), "#f59e0b", 1.2); }).join("");
const moon = (x: number, y: number) => path(`M${x},${y - 7} a7,7 0 1 0 6,10 a6,6 0 1 1 -6,-10 Z`, "#fde68a");
const stars = (n = 8) => Array.from({ length: n }, (_, i) => TX(12 + ((i * 53) % 220), 12 + ((i * 29) % 40), "*", 9, { fill: "#fde68a" })).join("");
const bird = (x: number, y: number, flying = false) => (flying ? path(`M${x - 8},${y} q4,-6 8,0 q4,-6 8,0`, "none", { stroke: C.dark, "stroke-width": 1.6 }) : ell(x, y, 6, 4, "#93c5fd") + circ(x + 5, y - 3, 3, "#93c5fd") + poly([[x + 8, y - 3], [x + 11, y - 2], [x + 8, y - 1]], "#f59e0b", { "stroke-width": 0.4 }));
const bandage = (x: number, y: number) => rect(x - 4, y - 2, 8, 4, C.white, { "stroke-width": 0.7 }) + line(x - 2, y, x + 2, y, "#fca5a5", 0.8);
const schoolBuilding = (x: number) => rect(x, 30, 70, G - 30, "#fde7c7") + sign(x + 35, 44, "학교", C.blue) + [0, 1, 2].map((i) => rect(x + 8 + i * 20, 60, 14, 14, "#d4e9f7")).join("") + rect(x + 26, G - 26, 18, 26, C.woodDark);
const cake = (x: number, y: number, burnt = false, deco = false) => rect(x - 14, y - 10, 28, 12, "#fef3c7") + rect(x - 14, y - 14, 28, 5, burnt ? "#1f2937" : C.white) + (deco ? [-8, 0, 8].map((d, i) => circ(x + d, y - 16, 2.6, [C.red, "#f59e0b", C.green][i], { "stroke-width": 0.5 })).join("") : "");
const smoke = (x: number, y: number) => [0, 1, 2].map((i) => path(`M${x + i * 6},${y} q4,-6 0,-12 q-4,-6 0,-12`, "none", { stroke: "#6b7280", "stroke-width": 2.5, opacity: 0.8 })).join("");
const oven = (x: number) => rect(x, G - 50, 46, 50, "#d1d5db") + rect(x + 5, G - 38, 36, 26, "#1f2937") + [0, 1, 2].map((i) => circ(x + 10 + i * 13, G - 44, 2, C.dark)).join("");
const dog = (x: number, y: number, run = false, sleep = false) => ell(x, y - 8, 12, 6, "#c08a4a") + circ(x + 12, y - 14, 5, "#c08a4a") + ell(x + 10, y - 19, 2, 4, "#8a5a32") + (sleep ? line(x + 13, y - 14, x + 16, y - 14, C.line, 1) + TX(x + 22, y - 22, "z", 9, { fill: "#6b7280" }) : circ(x + 14, y - 15, 0.9, C.line)) +
  (run ? line(x - 6, y - 4, x - 12, y + 1, "#8a5a32", 2) + line(x + 6, y - 4, x + 12, y + 1, "#8a5a32", 2) : line(x - 6, y - 4, x - 6, y, "#8a5a32", 2) + line(x + 6, y - 4, x + 6, y, "#8a5a32", 2)) + path(`M${x - 12},${y - 10} q-5,-4 -4,-8`, "none", { stroke: "#8a5a32", "stroke-width": 2 });
const fence = (x: number, w: number) => Array.from({ length: Math.floor(w / 8) }, (_, i) => rect(x + i * 8, G - 30, 5, 30, C.white, { "stroke-width": 0.6 })).join("") + line(x, G - 22, x + w, G - 22, C.metal, 1.5);
const doorHandleBag = (x: number, y: number) => path(`M${x - 5},${y} h10 l1,10 h-12 Z`, "#fbcfe8", { "stroke-width": 0.6 }) + line(x, y, x, y - 4, C.dark, 0.8);
const cookies = (x: number, y: number) => rect(x - 16, y, 32, 4, C.metal) + [-10, -3, 4, 11].map((d) => circ(x + d, y - 2, 3, "#d6a15a", { "stroke-width": 0.5 })).join("");
const officeBuilding = (x: number, w = 70) => rect(x, 20, w, G - 20, "#cbd5e1") + Array.from({ length: 6 }, (_, i) => rect(x + 8 + (i % 3) * 20, 30 + Math.floor(i / 3) * 24, 14, 16, "#d4e9f7")).join("") + rect(x + w / 2 - 10, G - 28, 20, 28, "#64748b");
const whiteboard = (x: number, y: number, w: number, h: number, lines: string[]) => rect(x, y, w, h, C.white, { "stroke-width": 1.5 }) + lines.map((l, i) => TX(x + w / 2, y + 14 + i * 12, l, 9, { fill: C.blue })).join("");
const ferris = (x: number, y: number) => circ(x, y, 26, "none", { stroke: "#a78bfa", "stroke-width": 2 }) + [0, 45, 90, 135].map((d) => { const r = (d * Math.PI) / 180; return line(x - 26 * Math.cos(r), y - 26 * Math.sin(r), x + 26 * Math.cos(r), y + 26 * Math.sin(r), "#c4b5fd", 1); }).join("") + line(x, y, x - 16, G, C.metal, 2) + line(x, y, x + 16, G, C.metal, 2);
const balloons = (x: number, y: number, k = 3) => Array.from({ length: k }, (_, i) => line(x, y + 22, x - 8 + i * 8, y + 4, C.dark, 0.6) + ell(x - 8 + i * 8, y, 5, 6, [C.red, C.blue, C.yellow, C.green][i % 4])).join("");
const radioTalk = (x: number, y: number) => rect(x - 3, y - 7, 6, 12, C.dark, { rx: 1 }) + line(x + 1, y - 7, x + 1, y - 13, C.dark, 1.2);
const megaphone = (x: number, y: number) => poly([[x, y - 4], [x + 12, y - 10], [x + 12, y + 10], [x, y + 4]], "#f59e0b") + [0, 1].map((i) => path(`M${x + 16 + i * 5},${y - 7} q4,7 0,14`, "none", { stroke: "#f59e0b", "stroke-width": 1.4 })).join("");
const elevatorPanel = (x: number, y: number, lit: string) => rect(x - 12, y - 30, 24, 60, "#e5e7eb") + Array.from({ length: 10 }, (_, i) => { const n = String(10 - i); const cx = x - 5 + (i % 2) * 10, cy = y - 24 + Math.floor(i / 2) * 11; return circ(cx, cy, 4, n === lit ? C.yellow : C.white, { "stroke-width": 0.6 }) + (n === lit ? TX(cx, cy + 3, n, 8) : ""); }).join("");
const badge = (x: number, y: number) => rect(x - 3, y - 4, 6, 8, C.white, { "stroke-width": 0.6 }) + rect(x - 3, y - 4, 6, 2, C.blue, { stroke: "none" });
const stairsUp = (x: number) => Array.from({ length: 5 }, (_, i) => rect(x + i * 10, G - (i + 1) * 9, 60 - i * 10, 9, "#d6d3d1", { "stroke-width": 0.8 })).join("");
const mountains = () => poly([[0, G], [50, 50], [100, G]], "#7c8b7a") + poly([[70, G], [140, 36], [210, G]], "#5f6f5d") + poly([[170, G], [220, 70], [W, 100], [W, G]], "#7c8b7a");
const campfire = (x: number) => [-8, 0, 8].map((d) => line(x + d - 4, G - 2, x - d + 4, G - 8, C.woodDark, 3)).join("") + path(`M${x - 8},${G - 8} q2,-14 8,-20 q6,8 8,20 Z`, "#f97316") + path(`M${x - 4},${G - 8} q2,-8 4,-12 q3,5 4,12 Z`, C.yellow);
const tarp = (x1: number, x2: number, y: number) => poly([[x1, y], [x2, y], [x2 + 10, G - 4], [x1 - 10, G - 4]], "#60a5fa", { opacity: 0.9 }) + line(x1 - 10, y - 10, x2 + 10, y - 10, "#a16207", 1.5);
const house = (x: number, w = 90) => rect(x, 60, w, G - 60, "#f1e4d0") + poly([[x - 8, 62], [x + w / 2, 26], [x + w + 8, 62]], "#b45309") + rect(x + w / 2 - 10, G - 32, 20, 32, C.woodDark) + rect(x + 10, 76, 20, 18, "#d4e9f7");
const cabbage = (x: number, y: number) => ell(x, y, 7, 5, "#a3d977") + path(`M${x - 4},${y} q4,-4 8,0`, "none", { stroke: "#5aa55a" });
const bareTree = (x: number) => line(x, G, x, G - 70, C.woodDark, 4) + line(x, G - 50, x - 16, G - 74, C.woodDark, 2) + line(x, G - 56, x + 18, G - 80, C.woodDark, 2);
const tub = (x: number, w = 60) => path(`M${x},${G - 26} h${w} l-6,26 h-${w - 12} Z`, "#93c5fd");
const kimchiBox = (x: number, y: number) => rect(x - 18, y - 10, 36, 20, C.white) + rect(x - 14, y - 6, 28, 10, "#ef4444", { "stroke-width": 0.6 });
const backpack = (x: number, y: number) => rect(x - 8, y - 9, 16, 18, "#1e3a8a", { rx: 3 }) + rect(x - 5, y - 2, 10, 6, "#1e40af", { "stroke-width": 0.5 });
const rack = (x: number, w: number, y: number) => line(x, y, x + w, y, C.metal, 2.5) + line(x, y + 6, x + w, y + 6, C.metal, 1.5) + line(x + 4, y - 10, x + 4, y, C.metal, 1.5) + line(x + w - 4, y - 10, x + w - 4, y, C.metal, 1.5);
const car = (x: number, color: string) => path(`M${x - 34},${G - 8} v-14 q2,-6 10,-6 l8,-12 h30 l8,12 q12,0 12,8 v12 Z`, color) + rect(x - 14, G - 37, 14, 9, "#d4e9f7") + rect(x + 4, G - 37, 14, 9, "#d4e9f7") + circ(x - 20, G - 8, 7, C.dark) + circ(x + 24, G - 8, 7, C.dark);
const taxiCar = (x: number) => car(x, C.yellow) + rect(x - 8, G - 50, 20, 9, C.white) + TX(x + 2, G - 42.5, "택시", 8);
const beach = () => rect(0, 0, W, 90, "#e3f0fa", { stroke: "none" }) + rect(0, 90, W, 26, "#7cc3ee", { stroke: "none" }) + rect(0, 116, W, H - 116, "#f3e2b3", { stroke: "none" }) + path("M0,116 q20,-5 40,0 t40,0 t40,0 t40,0 t40,0 t40,0", "none", { stroke: C.white, "stroke-width": 2 });
const bottle = (x: number, y: number, r = 0) => g(`rotate(${r} ${x} ${y})`, rect(x - 2.5, y - 7, 5, 12, "#bae6fd", { "stroke-width": 0.6 }) + rect(x - 1.5, y - 9, 3, 2, C.blue, { "stroke-width": 0.4 }));
const net = (x: number, y: number) => path(`M${x},${y} l18,-4 l4,8 l-18,4 Z`, "none", { stroke: "#64748b", "stroke-width": 1 }) + line(x + 4, y - 1, x + 8, y + 7, "#64748b", 0.7) + line(x + 10, y - 2, x + 14, y + 6, "#64748b", 0.7);
const rubbishBag = (x: number, y: number) => path(`M${x - 7},${y} q-2,-12 7,-14 q9,2 7,14 Z`, "#1f2937") + line(x - 2, y - 14, x + 2, y - 17, "#1f2937", 1.5);
const glove = (p: Person) => circ(p.hand[0], p.hand[1], 3.4, "#fde047", { "stroke-width": 0.6 });
const coffeeSplash = (x: number, y: number) => path(`M${x},${y} q6,-6 12,-2 q-2,6 4,8 q-8,4 -12,-2 q-6,2 -4,-4Z`, "#7c4a2a", { "stroke-width": 0.5 });
const stain = (x: number, y: number, r = 4) => ell(x, y, r, r * 0.8, "#7c4a2a", { stroke: "none", opacity: 0.85 });
const tie = (p: Person, s = 1) => poly([[p.head[0] - 1.5 * s, p.head[1] + 12 * s], [p.head[0] + 1.5 * s, p.head[1] + 12 * s], [p.head[0] + 2 * s, p.head[1] + 26 * s], [p.head[0], p.head[1] + 29 * s], [p.head[0] - 2 * s, p.head[1] + 26 * s]], C.red, { "stroke-width": 0.5 });
const mask = (p: Person) => rect(p.head[0] + 1, p.head[1] + 1, 10, 7, C.white, { rx: 2, "stroke-width": 0.6 });
const scarf = (p: Person) => rect(p.head[0] - 8, p.head[1] + 9, 16, 5, "#dc2626", { rx: 2 }) + rect(p.head[0] - 6, p.head[1] + 13, 4, 12, "#dc2626");
const castLeg = (x: number) => rect(x, G - 30, 32, 11, C.white, { rx: 4 }) + line(x + 8, G - 30, x + 8, G - 19, "#cbd5e1", 1) + line(x + 16, G - 30, x + 16, G - 19, "#cbd5e1", 1);
const brokenPlates = (x: number, y: number) => poly([[x - 12, y], [x - 2, y - 6], [x + 2, y]], C.white) + poly([[x + 3, y], [x + 8, y - 7], [x + 14, y - 1]], "#e0f2fe") + line(x - 2, y - 6, x + 1, y - 1, C.line, 0.8);
const noodles = (x: number, y: number) => path(`M${x - 14},${y - 6} h28 q-2,12 -14,12 q-12,0 -14,-12 Z`, C.white) + ell(x, y - 6, 14, 3, "#dc2626");
const trainSeats = () => rect(0, 0, W, G, "#eef2f7", { stroke: "none" }) + rect(0, G, W, H - G, "#9aa1ab", { stroke: "none" }) + [12, 172].map((x) => rect(x, 20, 56, 30, "#cfe8fb")).join("");
const trainSeat = (x: number, lbl: string) => rect(x, G - 30, 30, 10, "#3b82f6", { rx: 3 }) + rect(x + 22, G - 62, 8, 36, "#3b82f6", { rx: 3 }) + rect(x + 4, G - 20, 4, 20, C.dark) + (lbl ? TX(x + 14, G - 66, lbl, 8) : "");
const station = () => rect(0, 0, W, G, "#e5e7eb", { stroke: "none" }) + rect(0, G, W, H - G, "#9ca3af", { stroke: "none" }) + line(0, G, W, G, C.line, 1);
const riverPath = () => outdoor("#d6d3d1") + rect(0, 96, W, 26, C.water, { stroke: "none" }) + rect(0, 122, W, 18, C.grass, { stroke: "none" });
const nightSky = () => rect(0, 0, W, G, "#1e2a4a", { stroke: "none" }) + rect(0, G, W, H - G, "#3f4a3a", { stroke: "none" });
const sunsetSky = () => rect(0, 0, W, 90, "#fdba74", { stroke: "none" });
const busInside = () => rect(0, 0, W, G, "#eef2f7", { stroke: "none" }) + rect(0, G, W, H - G, "#9aa1ab", { stroke: "none" }) + [8, 88, 168].map((x) => rect(x, 36, 64, 34, "#cfe8fb")).join("") + strapRail();
const libraryDesk = (x: number) => counter(x, 90, 40, "#c7a27a");

// ── the pictures: task → panels (each a function that returns the drawing) ────────────────────────
const S: Record<string, (() => string)[]> = {
  "SP-S01-T2": [() => {
    const m = man(50, { a: "ear", mood: "worry" });
    return room() + windowPane(14, 20, 40, 36) + E("table", table(100, 130, 32)) + E("box", openBox(140, G - 54)) + E("shirt", shirtL(140, G - 74)) +
      E("laptop", laptop(200, G - 32, ["사이즈: M"])) + E("man", m.svg) + E("phone", phone(m.hand[0], m.hand[1]));
  }],
  "SP-S02-T2": [() => {
    const w = woman(70, { pose: "sit", a: "ear", mood: "worry" }), b = man(196, { pose: "sit", f: -1, a: "forward" });
    return room("#eef2f7") + E("clock", wallClock(124, 26, 13, 6, 40) + TX(124, 52, "6:40", 9)) + chair(64) + E("desk", table(80, 56, 40)) + E("documents", docs(96, G - 44, 9)) + E("woman", w.svg) + E("phone", phone(w.hand[0], w.hand[1])) +
      table(160, 70, 40) + E("boss", b.svg) + E("bubble", say(178, 22, ["이것만 끝내고 가요"], [190, 52]));
  }],
  "SP-S03-T2": [() => {
    const w = woman(70, { a: { to: [118, G - 60] }, mood: "worry", shirt: "#bcd4f6" });
    return rect(0, 0, W, G, "#e7e2d6", { stroke: "none" }) + rect(0, G, W, H - G, C.floor, { stroke: "none" }) + E("clock", digital(40, 22, "오후 11:30")) + door(10, 30, 80) +
      E("door", door(124, 34, 86, true)) + E("notes", notes(150, 40, 3, 14)) + E("woman", w.svg + path(`M${70 - 8},${G - 56} h16`, "none", { stroke: C.white, "stroke-width": 1, "stroke-dasharray": "2 2" })) + E("man", man(200, { f: -1, a: { to: [176, G - 70] }, mood: "worry" }).svg + shock(212, 38));
  }],
  "SP-S04-T2": [() => {
    const s = man(150, { f: -1, mood: "worry", a: "chest" });
    return room("#f3f4f6") + shelfUnit(4, 50, 90, 3, [books(8, 78, 6), books(8, 108, 6)]) + E("screen", screen(84, 30, 92, 20, ["반납 예정일: 3월 15일"])) + E("librarian", woman(86, { role: "staff" }).svg) + E("desk", libraryDesk(52)) +
      E("student", s.svg) + E("thought", think(196, 30, 76, 46, "", [160, 56])) + E("subwaySeat", rect(170, 32, 50, 9, "#3b82f6", { rx: 3 }) + rect(170, 22, 6, 18, "#3b82f6")) + E("book", book(196, 26, C.red));
  }],
  "SP-S05-T2": [() =>
    room() + E("sofa", sofa(22, 90)) + E("man", man(64, { pose: "sit", a: { to: [82, G - 6] }, mood: "worry" }).svg + TX(52, 46, ">_<", 9)) + E("shoes", poly([[78, G - 4], [96, G - 4], [96, G - 10], [86, G - 12], [80, G - 10]], C.white)) +
      E("gift", rect(112, G - 22, 22, 22, "#f472b6") + line(123, G - 22, 123, G, C.white, 3) + line(112, G - 11, 134, G - 11, C.white, 3)) + E("card", paper(124, G - 34, ["생일 축하해!"], 8, "#fef9c3")) +
      chair(196, -1) + E("friend", friendF(196, { pose: "sit", f: -1, mood: "smile" }).svg)],
  "SP-S06-T2": [() => {
    const w = woman(110, { a: "ear", b: "high", mood: "worry" });
    return E("room", room("#fde7d7") + bed(150, 80) + rect(150, G - 34, 80, 8, "#fca5a5")) + E("thermometer", rect(28, 30, 8, 40, C.white, { rx: 4 }) + rect(30, 46, 4, 22, C.red, { stroke: "none" }) + TX(32, 86, "31°C", 10, { fill: C.red })) +
      aircon(84, 22) + E("woman", w.svg + sweat(w)) + E("brochure", rect(w.hand2[0] - 6, w.hand2[1] - 9, 12, 14, "#bfdbfe") + motion(w.hand2[0] - 8, w.hand2[1] - 2, 1)) +
      E("phone", rect(w.hand[0] - 3, w.hand[1] - 6, 6, 12, C.white, { rx: 2 }) + path(`M${w.hand[0]},${w.hand[1] + 6} q8,20 -2,${G - 30 - w.hand[1]}`, "none", { stroke: C.dark, "stroke-width": 1 }) + rect(52, G - 34, 24, 10, C.white)) +
      table(46, 36, 24) + E("remote", rect(130, G - 48, 22, 12, C.dark, { rx: 2 }) + TX(141, G - 39, "ERROR", 8, { fill: C.red }));
  }],
  "SP-S07-T2": [() => {
    const m = man(150, { f: -1, a: { to: [138, G - 84] }, mood: "worry" });
    return room("#eef7f3") + sign(60, 16, "약국", C.green) + E("pharmacist", woman(50, { role: "staff" }).svg) + E("counter", counter(14, 92, 46)) + E("man", m.svg) + E("scarf", scarf(m)) + E("cough", [0, 1, 2].map((i) => line(132, G - 80 + i * 4, 124, G - 82 + i * 5, C.metal, 1.2)).join("")) +
      E("thermometer", think(196, 22, 70, 30, rect(168, 18, 22, 5, C.white, { rx: 2 }) + rect(168, 18, 12, 5, C.red, { stroke: "none" }) + TX(206, 26, "37.8°C", 9, { fill: C.red }), [168, 48])) +
      E("throat", think(210, 64, 36, 26, circ(210, 60, 6, C.skin) + rect(206, 66, 8, 6, "#fca5a5"), [170, 64])) + E("nose", think(214, 98, 30, 22, poly([[212, 92], [216, 98], [210, 98]], C.skin) + circ(212, 102, 1.8, C.water, { "stroke-width": 0.4 }), [176, 86]));
  }],
  "SP-S08-T2": [() => {
    const w = woman(70, { a: "chest", mood: "worry" }), m = man(186, { pose: "walk", f: -1 });
    return E("station", station() + crowdFig(120, 1, 0.85) + crowdFig(140, -1, 0.85)) + E("signs", paper(60, 16, ["← 1~4번 출구"], 9, "#facc15") + paper(176, 16, ["5~8번 출구 →"], 9, "#facc15")) +
      E("woman", w.svg) + E("suitcase", suitcase(44, G - 14, 20, 24)) + E("phone", bigPhone(98, 64, 56, 42, ["한빛 박물관"], 8) + line(w.hand[0], w.hand[1], 80, 84, C.metal, 0.8, { "stroke-dasharray": "2 2" })) + E("man", m.svg + tie(m));
  }],
  "SP-S09-T2": [() => {
    const m = man(150, { f: -1, a: "give", b: "give" });
    return room("#f1f5f9") + sign(60, 16, "전자제품", C.dark) + shelfUnit(10, 80, 60, 2, []) + E("clerk", woman(60, { role: "staff" }).svg) + E("counter", counter(20, 100, 44)) + E("man", m.svg) +
      E("earphones", circ(m.hand[0] - 2, m.hand[1] - 3, 3, C.white) + circ(m.hand[0] + 5, m.hand[1] - 4, 3, C.white)) + E("muted", circ(118, 46, 9, C.white) + poly([[112, 44], [116, 44], [120, 40], [120, 52], [116, 48], [112, 48]], C.dark, { "stroke-width": 0.5 }) + line(110, 38, 126, 54, C.red, 2)) +
      E("receipt", paper(90, 60, ["영수증", "일주일 전"], 8, C.white));
  }],
  "SP-S10-T2": [() => {
    const w = woman(70, { pose: "sit", a: "ear", mood: "worry" });
    return room("#eef2f7") + chair(64) + E("desk", table(80, 100, 40)) + E("woman", w.svg) + E("phone", phone(w.hand[0], w.hand[1])) +
      E("calendar", paper(176, 30, ["화 10:00 치과 예약", "출장 – 부산"], 8, C.white)) + E("crossed", line(130, 24, 222, 24, C.red, 1.6)) + E("card", paper(140, G - 50, ["밝은미소치과"], 8, "#dbeafe"));
  }],
  "SP-S11-T2": [() => {
    const s = man(96, { a: { to: [126, G - 78] }, b: "chest" });
    return rect(0, 0, W, G, "#ede9e3", { stroke: "none" }) + rect(0, G, W, H - G, C.floor, { stroke: "none" }) + E("door", door(126, 40, 96, true) + paper(146, 30, ["교수 연구실"], 8, C.white)) +
      E("student", s.svg) + E("mask", mask(s)) + E("note", paper(s.hand2[0] - 6, s.hand2[1] + 2, ["진단서"], 8, C.white)) + E("desk", table(176, 56, 34)) + E("paper", paper(186, 70, ["보고서 제출 마감: 내일"], 8, C.white));
  }],
  "SP-S12-T2": [() =>
    room("#fdf2e9") + E("table", table(60, 110, 34)) + E("woman", woman(46, { pose: "sit", mood: "worry", a: { to: [92, G - 44] } }).svg) + E("bowl", noodles(104, G - 40)) +
      E("slip", paper(144, G - 46, ["짜장면 1"], 8, C.white)) + E("server", woman(200, { role: "staff", f: -1 }).svg)],
  "SP-S13-T2": [() => {
    const w = woman(150, { f: -1, a: "chest", mood: "smile" });
    return E("room", room("#f5f3ef") + sign(215, G - 82, "휴게실", C.dark) + rect(200, G - 70, 30, 70, "#4b5563") + rect(206, G - 62, 18, 12, "#9ca3af")) + E("man", man(96, { a: "give", mood: "talk" }).svg) + E("woman", w.svg) + E("cup", cup(w.hand[0], w.hand[1])) +
      E("card", paper(120, 26, ["새 집: 하늘마을 아파트 103동 1204호", "하늘역 3번 출구 도보 5분", "토 오후 6시"], 8, "#fef9c3"));
  }],
  "SP-S14-T2": [() => {
    const m = man(70, { pose: "sit", a: "ear", mood: "worry" });
    return room() + E("sofa", sofa(30, 90)) + E("man", m.svg) + E("cast", castLeg(80)) + E("phone", phone(m.hand[0], m.hand[1])) + line(132, G - 60, 136, G, C.metal, 2.5) +
      E("card", paper(180, 50, ["튼튼 헬스클럽", "6개월 회원권", "(남은 기간 4개월)"], 8, "#dbeafe"));
  }],
  "SP-S15-T2": [() =>
    room() + E("woman", woman(60, { pose: "crouch", a: { to: [104, G - 24] }, mood: "worry" }).svg) + E("box", openBox(126, G - 24)) + E("plates", brokenPlates(126, G - 26)) +
      E("corner", poly([[144, G - 24], [144, G - 12], [136, G - 24]], "#a8703f")) + E("slip", paper(176, 40, ["운송장 번호 4821-7730"], 8, C.white))],
  "SP-S16-T2": [() => {
    const w = woman(116, { a: "high" });
    return E("train", trainSeats()) + trainSeat(10, "") + E("mother", trainSeat(56, "8B") + woman(64, { pose: "sit", hair: "#6b5444", shirt: "#7c9a6a" }).svg) + E("man", man(30, { pose: "sit" }).svg) + E("newspaper", newspaper(48, G - 44, 22, 18)) +
      E("seat12A", trainSeat(196, "12A")) + E("woman", w.svg) + E("ticket", paper(w.hand[0] + 10, w.hand[1] - 8, ["5호차 12A"], 8, "#fde68a"));
  }],
  "SP-S17-T2": [() =>
    E("carPark", outdoor("#c9ccd1") + rect(0, G + 4, W, 3, C.yellow, { stroke: "none" }) + sign(214, 18, "P", C.blue, 20)) + E("clock", digital(40, 22, "오전 8:10")) + E("car", car(96, "#94a3b8")) + E("otherCar", car(160, "#ef4444") + TX(160, G - 52, "이중 주차", 8)) +
      E("card", paper(176, 60, ["연락처 010-0000-0000"], 8, C.white) + line(170, 66, 166, G - 36, C.metal, 0.8, { "stroke-dasharray": "2 2" })) + E("woman", woman(40, { mood: "worry", shirt: "#475569" }).svg)],
  "SP-S18-T2": [() => {
    const m = man(60, { a: "chest", mood: "worry" });
    return E("path", riverPath()) + E("river", rect(0, 100, W, 4, "#60a5fa", { stroke: "none" })) + E("man", m.svg) + E("phone", bigPhone(42, 26, 76, 40, ["이용 시간 25분"], 8)) +
      E("bike", bikeAt(150, G - 13, 1)) + E("chain", chainOff(140, G - 6)) + E("plate", paper(150, G - 56, ["새솔 2045"], 8, C.white));
  }],
  "SP-S19-T2": [() => {
    const w = woman(150, { f: -1, a: "give" });
    return E("classroom", room("#f3f0e8") + rect(10, 16, 110, 44, "#24543c", { "stroke-width": 2, stroke: C.woodDark })) + table(40, 70, 30) + E("man", man(66, { a: { to: [90, G - 38] } }).svg) + E("bag", bag(96, G - 36, "#6b4f9e")) + E("woman", w.svg) +
      E("note", paper(160, 26, ["경제학 원론 스터디", "화·목 오후 4시", "중앙도서관 세미나실 3"], 8, "#fef9c3") + line(w.hand[0], w.hand[1], 160, 44, C.metal, 0.8, { "stroke-dasharray": "2 2" }));
  }],
  "SP-S20-T2": [() =>
    E("window", rect(0, 0, 110, G, "#cbd5e1", { stroke: "none" }) + rect(10, 30, 90, 60, "#d4e9f7") + sign(55, 18, "역무실", C.blue)) + rect(0, G, W, H - G, "#9ca3af", { stroke: "none" }) + E("staff", woman(56, { role: "staff", s: 0.8, y: 120 }).svg) + rect(0, 96, 110, 44, "#94a3b8") +
      E("man", man(136, { f: -1, a: "wave", b: { to: [104, 80] }, mood: "talk" }).svg) +
      E("thought", think(186, 50, 104, 84, "", [150, 60])) + E("rack", rack(150, 64, 24)) + E("backpack", backpack(178, 15)) + E("clock", digital(166, 62, "7:42", 9)) + E("sign", paper(196, 82, ["2호선 외선 순환"], 8, "#bbf7d0"))],

  // ── task 3 ────────────────────────────────────────────────────────────────
  "SP-S01-T3": [
    () => room() + E("window", windowPane(150, 18, 60, 46) + sun(196, 32)) + paper(40, 18, ["토요일"], 8, C.white) + table(70, 90, 34) + E("basket", basket(114, G - 40)) + E("sandwiches", sandwich(92, G - 40) + sandwich(136, G - 38)) +
      E("boy", boy(60, { a: { to: [90, G - 40] }, mood: "smile" }).svg) + E("girl", girl(178, { f: -1, a: { to: [138, G - 40] }, mood: "smile" }).svg),
    () => E("park", outdoor("#a3b899", "#9ca3af")) + E("clouds", darkCloud(70, 22) + darkCloud(170, 18)) + E("rain", rain()) + E("tree", tree(190, 34)) + E("boy", boy(110, { pose: "run", mood: "worry", wet: true }).svg) + E("girl", girl(80, { pose: "run", mood: "worry", wet: true }).svg) + arrow(130, 100, 160, 100, C.dark),
    () => E("home", room() + door(10, 34, 84, true)) + E("boy", boy(70, { mood: "worry", wet: true }).svg) + E("girl", girl(100, { mood: "worry", wet: true }).svg) + E("mother", woman(170, { f: -1, a: "give", b: "give", mood: "smile" }).svg) + E("towels", towel(144, G - 62) + towel(150, G - 56, "#bfdbfe")),
    () => room() + sofa(150, 80) + E("floor", rect(0, G, W, H - G, "#d6c3a3", { stroke: "none" })) + E("mat", mat(50, 120)) + E("boy", boy(80, { pose: "floor", y: G + 4, a: { to: [98, G - 30] }, mood: "smile" }).svg) + E("girl", girl(150, { pose: "floor", f: -1, y: G + 4, a: { to: [132, G - 30] }, mood: "smile" }).svg) +
      E("sandwiches", sandwich(100, G - 30) + sandwich(130, G - 30) + sandwich(115, G + 2)) + TX(115, 40, "하하", 9, { fill: C.red }),
  ],
  "SP-S02-T3": [
    () => {
      const j = man(70, { pose: "sit", a: "chest" });
      return E("bus", busInside()) + E("crowd", crowdFig(200, -1) + crowdFig(222, -1)) + seat(40, 50) + E("junho", j.svg) + E("phone", phone(j.hand[0], j.hand[1])) + E("grandmother", grandma(140, { f: -1, a: "low", b: "low", mood: "worry" }).svg) + E("bags", bag(128, G - 44, "#a16207") + bag(156, G - 44, "#a16207"));
    },
    () => busInside() + E("seat", seat(40, 50)) + E("grandmother", grandma(62, { pose: "sit", mood: "smile" }).svg) + E("junho", man(130, { f: -1, a: { to: [94, G - 34] }, mood: "smile" }).svg),
    () => busInside() + E("brake", motion(30, 60, 1) + motion(30, 90, 1) + TX(60, 26, "끼익!", 10, { fill: C.red })) + seat(160, 50) + E("grandmother", grandma(182, { pose: "sit", mood: "worry", f: -1 }).svg) + E("bag", bag(140, G - 6, "#a16207")) +
      E("oranges", orange(110, G - 3) + orange(96, G - 2) + orange(80, G - 3) + motion(118, G - 4, 1)) + E("junho", man(66, { pose: "crouch", a: { to: [84, G - 6] } }).svg),
    () => outdoor("#c9ccd1") + E("busStop", busStop(26)) + E("grandmother", grandma(150, { f: -1, a: "give", mood: "smile" }).svg) + E("oranges", orange(126, G - 66) + orange(132, G - 64)) + E("junho", man(90, { pose: "lean", mood: "smile", a: "give" }).svg),
  ],
  "SP-S03-T3": [
    () => E("cafe", room("#fbf6ee") + sign(60, 16, "카페", C.woodDark)) + E("table", table(30, 60, 34)) + E("wallet", rect(52, G - 40, 14, 8, "#5b3a1e", { rx: 1.5 })) + E("mina", woman(160, { pose: "walk", mood: "worry" }).svg + motion(140, 70, 1)) + door(200, 34, 84),
    () => E("bookshop", room("#f6f0e6") + sign(60, 16, "서점", C.blue) + shelfUnit(150, 86, 90, 3, [books(156, G - 62, 10), books(156, G - 32, 10)])) + E("counter", counter(20, 70, 44)) + E("clerk", man(40, { role: "staff" }).svg) +
      E("mina", woman(110, { f: -1, mood: "worry", a: { to: [104, G - 52] } }).svg + qmark(126, 30)) + E("bag", bag(100, G - 50, "#6b4f9e")),
    () => E("cafe", room("#fbf6ee") + sign(60, 16, "카페", C.woodDark)) + E("owner", man(70, { role: "staff", a: "high", mood: "smile" }).svg) + E("wallet", rect(84, 22, 14, 8, "#5b3a1e", { rx: 1.5 })) + E("mina", woman(170, { pose: "run", f: -1, mood: "worry" }).svg + motion(190, 70, -1)),
    () => room("#fbf6ee") + sign(60, 16, "카페", C.woodDark) + E("nextDay", paper(196, 16, ["다음 날"], 8, C.white)) + E("counter", counter(80, 80, 44)) + E("owner", man(150, { role: "staff", f: -1, mood: "smile" }).svg) + E("mina", woman(54, { a: "give", mood: "smile" }).svg) +
      E("card", paper(98, G - 54, ["감사합니다"], 8, "#fce7f3")) + E("cake", rect(116, G - 60, 18, 14, C.white) + path(`M116,${G - 60} l9,-6 l9,6`, "none", { stroke: "#f472b6", "stroke-width": 1.5 })),
  ],
  "SP-S04-T3": [
    () => { const d = man(150, { f: -1, mood: "smile", a: "up" }); return room("#eef2f7") + E("poster", paper(70, 50, ["마라톤 대회", "참가자 모집", "10km"], 10, "#fef3c7")) + E("daeho", d.svg + tie(d)) + E("excited", TX(176, 30, "!", 14, { fill: C.red }) + TX(186, 36, "!", 12, { fill: C.red })); },
    () => E("evening", rect(0, 0, W, 96, "#fdba74", { stroke: "none" }) + sun(200, 70)) + E("river", rect(0, 96, W, 22, C.water, { stroke: "none" })) + rect(0, 118, W, H - 118, C.grass, { stroke: "none" }) + E("daeho", man(90, { pose: "run", shirt: "#f59e0b" }).svg + motion(74, 70, 1)) +
      E("calendar", rect(170, 10, 56, 40, C.white) + rect(170, 10, 56, 8, C.red) + Array.from({ length: 10 }, (_, i) => TX(176 + (i % 5) * 11, 30 + Math.floor(i / 5) * 11, "×", 9, { fill: C.red })).join("")),
    () => outdoor("#c9ccd1") + E("sign", paper(40, 30, ["8km"], 12, C.white) + rect(38, 40, 4, 100, C.dark)) + E("daeho", man(110, { pose: "lean", a: { to: [112, G - 40] }, mood: "worry", shirt: "#f59e0b" }).svg + sweat(man(110, { pose: "lean" }))) +
      E("runner", woman(180, { f: -1, a: "wave", mood: "talk", shirt: "#22c55e" }).svg + say(190, 24, ["힘내요!"], [184, 50])),
    () => outdoor("#c9ccd1") + E("finish", rect(20, 20, 4, 120, C.dark) + rect(216, 20, 4, 120, C.dark) + paper(120, 24, ["FINISH"], 12, "#fef3c7")) + E("daeho", man(110, { a: "up", b: "up", mood: "smile", shirt: "#f59e0b" }).svg) +
      E("family", woman(190, { f: -1, a: "up", mood: "smile" }).svg + girl(214, { f: -1, a: "up", mood: "smile" }).svg),
  ],
  "SP-S05-T3": [
    () => E("school", outdoor() + schoolBuilding(160)) + E("tree", tree(50, 30)) + E("bird", bird(84, G - 6) + line(78, G - 12, 86, G - 4, C.red, 1.2)) + E("girl", girl(110, { pose: "crouch", f: -1, a: { to: [92, G - 6] }, mood: "worry" }).svg),
    () => room("#eef7f3") + sign(60, 16, "과학실", C.green) + E("teacher", man(180, { f: -1, mood: "smile" }).svg) + E("girl", girl(100, { a: "hold", b: "hold" }).svg) + E("box", box(114, G - 44, 22, 14)) + E("bird", bird(114, G - 54)),
    () => room("#eef7f3") + E("days", paper(82, 18, ["1일 → 2일 → 3일"], 8, C.white)) + table(60, 120, 34) + box(120, G - 40, 30, 14) + E("bird", bird(120, G - 52)) + E("bandage", bandage(116, G - 52)) +
      E("girl", girl(76, { a: { to: [110, G - 52] }, mood: "smile" }).svg + circ(108, G - 52, 1.5, "#a16207")) + E("teacher", man(186, { f: -1, a: { to: [134, G - 52] }, mood: "smile" }).svg),
    () => E("garden", outdoor("#bbf7d0") + rect(0, G - 26, W, 4, C.metal) + [20, 60, 180, 220].map((x) => line(x, G - 26, x, G, C.metal, 2)).join("") + flowerBox(40) + flowerBox(190)) + E("bird", bird(170, 30, true) + bird(190, 22, true) + motion(150, 36, 1)) +
      E("girl", girl(100, { a: "wave", mood: "smile" }).svg) + E("classmates", boy(130, { mood: "smile", a: "up" }).svg + girl(70, { mood: "smile", shirt: "#f2b84b" }).svg),
  ],
  "SP-S06-T3": [
    () => { const gp = grandpa(80, { pose: "sit", a: "chest", mood: "worry" }); return room() + sofa(40, 120) + E("grandfather", gp.svg) + E("phone", phone(gp.hand[0], gp.hand[1])) + E("confused", qmark(78, 22) + qmark(94, 16)) + E("yuna", woman(140, { pose: "sit", f: -1, mood: "smile", a: { to: [108, G - 64] } }).svg); },
    () => room() + table(60, 120, 34) + E("phone", rect(110, G - 44, 12, 8, C.dark, { rx: 1 })) + E("notes", stickies(130, G - 52, ["①", "②", "③"])) + E("yuna", woman(90, { a: { to: [134, G - 46] }, mood: "smile" }).svg) + book(80, G - 40, C.blue),
    () => { const gp = grandpa(110, { pose: "sit", a: "chest", mood: "smile" }); return room() + chair(110) + table(130, 70, 34) + E("notes", stickies(150, G - 52, ["①", "②", "③"])) + E("grandfather", gp.svg) + E("phone", rect(gp.hand[0] - 5, gp.hand[1] - 8, 10, 16, C.dark, { rx: 2 }) + circ(gp.hand[0], gp.hand[1] - 2, 3, C.skin, { "stroke-width": 0.5 })); },
    () => { const gp = grandpa(60, { a: "high", mood: "smile" }); return room() + E("screen", rect(110, 16, 110, 120, C.dark, { rx: 8 }) + rect(116, 26, 98, 100, "#e0f2fe", { stroke: "none" })) + E("yuna", woman(166, { y: 150, s: 0.9, mood: "smile", a: "up", b: "up" }).svg + TX(196, 40, "!", 14, { fill: C.red })) +
      E("grandfather", gp.svg) + E("thumb", circ(gp.hand[0], gp.hand[1], 4, C.skin) + line(gp.hand[0], gp.hand[1] - 3, gp.hand[0], gp.hand[1] - 10, C.skin, 3)); },
  ],
  "SP-S07-T3": [
    () => outdoor("#e5e7eb") + E("sign", paper(120, 30, ["아파트 요리 대회", "주제: 케이크"], 10, "#fef3c7") + rect(118, 46, 4, 94, C.dark)) + E("hyunwoo", man(70, { a: { at: [94, 34] } }).svg) + E("taemin", friendM(176, { f: -1, mood: "smile" }).svg),
    () => E("kitchen", room("#fdf6ec") + kitchenTop()) + E("oven", oven(96)) + E("smoke", smoke(110, G - 56)) + E("cake", cake(46, G - 52, true)) + E("hyunwoo", man(190, { f: -1, mood: "worry" }).svg) + E("taemin", friendM(160, { f: -1, mood: "worry", a: "ear" }).svg),
    () => room("#fdf6ec") + table(50, 140, 34) + E("cake", path(`M120,${G - 70} l8,14 h16 l-13,10 l5,16 l-16,-10 l-16,10 l5,-16 l-13,-10 h16 Z`, "#fef3c7")) + E("cream", ell(120, G - 52, 10, 4, C.white)) + E("fruit", circ(112, G - 58, 2.6, C.red) + circ(128, G - 58, 2.6, C.green) + circ(120, G - 64, 2.6, "#f59e0b")) +
      E("knife", line(62, G - 40, 80, G - 50, C.metal, 2) + rect(54, G - 38, 10, 3, C.dark)) + E("hyunwoo", man(40, { a: { to: [70, G - 46] }, mood: "smile" }).svg) + E("taemin", friendM(196, { f: -1, a: { to: [132, G - 58] }, mood: "smile" }).svg),
    () => room("#f3f4f6") + E("judges", table(10, 80, 34) + woman(30, { pose: "sit", mood: "smile" }).svg + man(66, { pose: "sit", mood: "smile" }).svg) + E("cake", cake(46, G - 36, false, true)) + E("hyunwoo", man(140, { a: "give", mood: "smile" }).svg) + E("taemin", friendM(200, { f: -1, mood: "smile", a: "up" }).svg) +
      E("certificate", paper(160, 40, ["아이디어상"], 10, "#fef9c3")),
  ],
  "SP-S08-T3": [
    () => outdoor() + E("gate", fence(0, 90) + poly([[90, G - 30], [118, G - 40], [118, G - 2], [90, G]], C.white)) + fence(130, 110) + E("dog", dog(150, G, true) + motion(134, G - 10, 1)) + E("boy", boy(60, { a: "hold", b: "hold" }).svg) + E("groceries", bag(72, G - 36, "#16a34a") + apples3(72, G - 44)),
    () => street() + rect(120, 20, 6, 120, C.metal) + E("poster", paper(123, 40, ["강아지를 찾습니다"], 8, C.white)) + E("photo", rect(110, 52, 26, 20, "#bfe0f5") + dog(118, 70)) + E("boy", boy(80, { a: { to: [110, 44] } }).svg) + E("mother", woman(170, { f: -1, a: { to: [136, 44] } }).svg),
    () => E("evening", room("#e7e2d6") + windowPane(160, 20, 56, 44, "night") + moon(190, 34)) + table(30, 70, 34) + E("phone", rect(56, G - 44, 18, 10, C.dark, { rx: 2 }) + [0, 1].map((i) => path(`M${80 + i * 5},${G - 52} q4,5 0,10`, "none", { stroke: C.red, "stroke-width": 1.4 })).join("") + TX(66, G - 54, "따르릉", 9, { fill: C.red })) +
      E("baker", think(150, 100, 80, 50, man(150, { s: 0.45, y: 122, role: "staff", mood: "talk" }).svg + paper(174, 92, ["빵집"], 8, C.white), [80, G - 46])),
    () => E("bakery", room("#fbf6ee") + sign(60, 16, "빵집", "#a16207")) + E("oven", oven(16)) + E("dog", dog(80, G, false, true)) + E("boy", boy(120, { pose: "crouch", f: -1, a: { to: [96, G - 14] }, mood: "smile" }).svg + heart(110, 60)) +
      E("baker", man(200, { role: "staff", f: -1, mood: "smile" }).svg) + E("fruit", rect(160, G - 70, 22, 14, "#fcd34d") + apples3(171, G - 72)),
  ],
  "SP-S09-T3": [
    () => { const s = woman(120, { mood: "worry" }); return room("#f3f4f6") + E("boxes", box(40, G - 10, 30, 20) + box(40, G - 30, 26, 20) + box(190, G - 10, 34, 20) + box(210, G - 30, 24, 18) + box(160, G - 8, 22, 16)) + E("sora", s.svg) + E("tired", sweat(s) + TX(140, 40, "휴…", 9)); },
    () => room("#fdf6ec") + table(60, 140, 34) + E("cookies", cookies(90, G - 38)) + E("bags", doorHandleBag(150, G - 50) + doorHandleBag(166, G - 50)) + E("note", paper(160, 30, ["새로 이사 왔어요.", "잘 부탁드려요"], 8, C.white)) + E("sora", woman(40, { a: { to: [80, G - 40] }, mood: "smile" }).svg),
    () => rect(0, 0, W, G, "#ede9e3", { stroke: "none" }) + rect(0, G, W, H - G, C.floor, { stroke: "none" }) + E("doors", door(20, 40, 90) + door(150, 40, 90) + circ(54, G - 45, 2, C.yellow)) + E("bags", doorHandleBag(54, G - 44) + doorHandleBag(184, G - 44)) + E("sora", woman(110, { a: { to: [176, G - 44] }, mood: "smile" }).svg),
    () => rect(0, 0, W, G, "#ede9e3", { stroke: "none" }) + rect(0, G, W, H - G, C.floor, { stroke: "none" }) + E("later", paper(56, 16, ["일주일 후"], 8, C.white)) + E("door", door(110, 44, 94)) + E("plant", flowerpotBig(170)) + E("note", paper(186, 80, ["환영해요!"], 9, "#fef9c3")) + E("sora", woman(70, { mood: "smile", a: "chest" }).svg + heart(90, 40)),
  ],
  "SP-S10-T3": [
    () => { const m = man(70, { a: "high" }); return E("busStop", outdoor("#c9ccd1") + busStop(200)) + E("rain", rain()) + E("minjun", m.svg) + E("umbrella", umbrella(m.hand[0], m.hand[1] - 30, C.blue)) + E("woman", woman(140, { a: "up", b: "up", mood: "worry", wet: true }).svg) + E("bag", bag(140, 44, "#6b4f9e")); },
    () => { const m = man(100, { pose: "walk", a: "high", mood: "smile" }); return street() + rain() + E("building", officeBuilding(160)) + E("minjun", m.svg) + E("woman", woman(126, { pose: "walk", mood: "smile" }).svg) + E("umbrella", umbrella(m.hand[0] + 8, m.hand[1] - 30, C.blue, 34)); },
    () => E("room", room("#eef2f7") + whiteboard(130, 14, 100, 40, ["새 팀장님"])) + table(20, 90, 34) + E("minjun", man(60, { pose: "sit", mood: "worry" }).svg) + E("surprise", TX(78, 28, "!", 16, { fill: C.red })) + E("woman", woman(170, { f: -1, a: "wave", mood: "smile", shirt: "#475569" }).svg),
    () => room("#eef2f7") + table(20, 80, 34) + E("minjun", man(50, { pose: "sit", mood: "smile", a: "forward" }).svg) + E("coffee", cup(90, G - 40)) + E("note", paper(130, 40, ["아침에 고마웠어요"], 8, "#fef9c3")) + E("woman", woman(150, { f: -1, a: { to: [96, G - 42] }, mood: "smile", shirt: "#475569" }).svg),
  ],
  "SP-S11-T3": [
    () => E("counter", room("#eef2f7") + sign(170, 16, "체크인", C.blue) + counter(130, 100, 44) + woman(190, { role: "staff", f: -1 }).svg) + E("yujin", woman(70, { mood: "worry", a: { to: [96, G - 40] } }).svg) + E("bag", suitcase(100, G - 30, 30, 20)) + E("shock", shock(80, 30)) +
      E("noPassport", think(40, 28, 46, 30, rect(32, 20, 14, 18, "#1e3a8a") + line(28, 16, 50, 42, C.red, 2), [62, 48])),
    () => { const b = man(80, { a: "ear", b: "up", mood: "smile" }); return room("#f3f0e8") + E("desk", table(10, 60, 34)) + E("brother", b.svg) + E("phone", phone(b.hand[0], b.hand[1])) + E("passport", rect(b.hand2[0] - 7, b.hand2[1] - 18, 14, 18, "#1e3a8a")) +
      E("yujin", think(180, 40, 96, 62, woman(180, { s: 0.45, y: 66, a: "ear", mood: "worry" }).svg, [120, 70])); },
    () => street() + E("airport", paper(190, 26, ["공항 →"], 10, "#dbeafe")) + E("taxi", taxiCar(110)) + E("brother", `<clipPath id="taxiWindow"><rect x="114" y="${G - 37}" width="14" height="9"/></clipPath><g clip-path="url(#taxiWindow)">${man(121, { s: 0.4, y: G + 2, mood: "worry" }).svg}</g>`) + E("passport", rect(98, G - 36, 8, 8, "#1e3a8a")) + motion(60, G - 24, 1),
    () => room("#eef2f7") + E("departures", paper(120, 18, ["출국"], 12, "#dbeafe") + rect(150, 30, 6, 110, "#cbd5e1") + rect(180, 30, 6, 110, "#cbd5e1")) + E("yujin", woman(168, { f: -1, a: "wave", b: "hold", mood: "smile" }).svg) + E("passport", rect(152, G - 66, 12, 15, "#1e3a8a")) + E("brother", man(60, { a: "wave", mood: "smile" }).svg),
  ],
  "SP-S12-T3": [
    () => E("park", outdoor() + tree(30, 24) + tree(214, 22)) + E("bicycle", bikeAt(120, G - 13, 0.8)) + E("haeun", girl(116, { pose: "sit", y: G - 26, mood: "worry", a: { to: [134, G - 46] } }).svg) + E("father", man(80, { a: { to: [104, G - 40] }, mood: "smile" }).svg),
    () => outdoor() + E("bicycle", g(`rotate(-70 150 ${G - 13})`, bikeAt(150, G - 13, 0.8))) + E("haeun", girl(90, { pose: "floor", mood: "cry" }).svg) + E("knee", circ(104, G - 14, 3, C.red, { "stroke-width": 0.5 })) + E("cry", TX(80, 50, "앙앙", 9, { fill: C.blue })),
    () => outdoor() + tree(214, 22) + E("haeun", girl(70, { pose: "sit", y: G, mood: "smile" }).svg + TX(62, 54, "하하", 9, { fill: C.red })) + E("bandage", bandage(88, G - 22)) + E("father", man(140, { pose: "crouch", f: -1, a: { to: [120, G - 56] } }).svg) +
      E("phone", rect(108, G - 74, 26, 36, C.dark, { rx: 3 })) + E("video", rect(111, G - 70, 20, 28, "#e0f2fe", { stroke: "none" }) + boy(121, { s: 0.25, y: G - 46, pose: "floor" }).svg),
    () => outdoor() + tree(30, 24) + E("bicycle", bikeAt(160, G - 13, 0.8) + motion(126, G - 30, 1)) + E("haeun", girl(156, { pose: "sit", y: G - 26, mood: "smile", a: { to: [176, G - 46] } }).svg) + E("father", man(60, { a: { to: [70, G - 64] }, b: { to: [72, G - 64] }, mood: "smile" }).svg) +
      E("clap", TX(84, G - 74, "짝짝", 9, { fill: C.red })),
  ],
  "SP-S13-T3": [
    () => E("beach", beach()) + E("bottles", bottle(40, 126, 70) + bottle(70, 132, -30) + bottle(150, 128, 90) + bottle(200, 134, 20)) + E("nets", net(96, 130) + net(170, 124)) + E("seojin", woman(124, { mood: "worry", y: 136 }).svg) + E("frown", line(118, 52, 130, 54, C.line, 1)),
    () => room() + E("seojin", woman(70, { a: "chest", mood: "plain" }).svg) + E("phone", bigPhone(160, 80, 134, 110, [], 8)) + E("post", paper(160, 70, ["토요일 아침 해변 청소 함께해요"], 8, "#dbeafe") + TX(160, 120, "♥ 20", 9, { fill: C.red })),
    () => { const figs = [30, 66, 102, 138, 174, 210].map((x, i) => (i % 2 ? woman : man)(x, { s: 0.8, pose: "crouch", y: 140, a: "low", shirt: i % 3 === 0 ? C.friend : undefined })); return E("beach", beach()) + E("neighbours", figs.map((p) => p.svg).join("") + paper(120, 16, ["약 20명"], 8, C.white)) + E("gloves", figs.map(glove).join("")) + E("bags", rubbishBag(48, 150) + rubbishBag(156, 150)); },
    () => E("sunset", sunsetSky() + circ(120, 88, 16, "#f97316")) + E("beach", rect(0, 90, W, 26, "#7cc3ee", { stroke: "none" }) + rect(0, 116, W, H - 116, "#f3e2b3", { stroke: "none" })) +
      E("group", [50, 80, 110, 140, 170].map((x, i) => (i % 2 ? woman : man)(x, { s: 0.75, y: 146, mood: "smile", a: i === 2 ? "up" : "down" }).svg).join("")) + E("bags", rubbishBag(30, 148) + rubbishBag(196, 148) + rubbishBag(214, 148)),
  ],
  "SP-S14-T3": [
    () => { const d = man(80, { pose: "run", shirt: C.white }); return street() + paper(200, 24, ["면접"], 9, C.white) + E("doyun", d.svg + tie(d)) + E("passerby", woman(170, { f: -1, a: "give", mood: "worry" }).svg) + E("cup", cup(150, 62)) + E("splash", coffeeSplash(108, 66)); },
    () => { const d = man(120, { a: { to: [128, 78] }, mood: "worry", shirt: C.white }); return E("restroom", room("#e0f2fe") + mirror(60) + sink(60)) + E("doyun", d.svg + tie(d)) + E("stain", stain(126, 82, 8)) + E("clock", digital(196, 24, "9:50", 10)); },
    () => { const d = man(70, { pose: "sit", mood: "talk", a: "chest", shirt: C.white }); return E("room", room("#f3f4f6") + table(120, 110, 34)) + chair(70) + E("doyun", d.svg + tie(d)) + E("stain", stain(72, G - 48, 6)) + E("interviewers", woman(150, { pose: "sit", f: -1, mood: "smile" }).svg + man(200, { pose: "sit", f: -1, mood: "smile" }).svg); },
    () => room() + E("later", paper(56, 16, ["일주일 후"], 8, C.white)) + E("jump", motion(60, G - 10, 1) + line(78, G - 4, 90, G - 4, C.metal, 1)) + E("doyun", man(90, { y: G - 14, a: "up", b: { to: [124, 70] }, mood: "smile" }).svg) +
      E("phone", bigPhone(176, 70, 124, 64, [], 8)) + E("message", paper(176, 74, ["최종 합격을 축하드립니다"], 8, "#dcfce7")),
  ],
  "SP-S15-T3": [
    () => E("countryside", outdoor("#e7dcc9") + house(140)) + E("winter", bareTree(40)) + E("cabbages", [0, 1, 2, 3, 4, 5].map((i) => cabbage(100 + (i % 3) * 12, G - 4 - Math.floor(i / 3) * 8)).join("")) + E("grandmother", grandma(180, { f: -1, mood: "smile", a: "wave" }).svg) + E("gahyun", woman(70, { a: "low", mood: "smile" }).svg + bag(82, G - 52, "#6b4f9e")),
    () => outdoor("#e7dcc9") + E("cabbages", tub(90) + cabbage(110, G - 26) + cabbage(124, G - 28) + cabbage(138, G - 26)) + E("gahyun", woman(70, { pose: "crouch", a: { to: [106, G - 28] }, mood: "worry" }).svg) + E("sting", TX(112, G - 70, "따끔!", 9, { fill: C.red })) +
      E("grandmother", grandma(180, { pose: "crouch", f: -1, a: { to: [146, G - 28] }, mood: "smile" }).svg),
    () => room() + E("seasoning", rect(70, G - 12, 100, 10, "#dc2626", { rx: 3 })) + E("family", man(40, { pose: "crouch", mood: "smile", a: { to: [76, G - 10] } }).svg + woman(200, { pose: "crouch", f: -1, mood: "smile", a: { to: [164, G - 10] } }).svg) +
      E("grandmother", grandma(110, { pose: "crouch", mood: "smile", a: { to: [140, G - 56] } }).svg) + E("kimchi", rect(138, G - 60, 6, 4, "#dc2626", { "stroke-width": 0.5 })) + E("gahyun", woman(160, { pose: "crouch", f: -1, mood: "talk" }).svg),
    () => E("city", rect(0, 0, W, G, "#dbe3ea", { stroke: "none" }) + [10, 50, 180, 214].map((x, i) => rect(x, 30 + (i % 2) * 20, 30, G - 30 - (i % 2) * 20, "#94a3b8")).join("")) + rect(0, G, W, H - G, C.floor, { stroke: "none" }) + E("box", kimchiBox(150, G - 20)) +
      E("note", paper(130, 40, ["추운데 잘 챙겨 먹어라"], 8, "#fef9c3")) + E("gahyun", woman(110, { pose: "crouch", a: { to: [140, G - 26] }, mood: "smile" }).svg),
  ],
  "SP-S16-T3": [
    () => E("park", outdoor() + ferris(190, 50)) + E("seller", man(120, { a: "high", role: "staff" }).svg) + E("balloons", balloons(134, 30, 4)) + E("mother", woman(40, { a: { to: [60, G - 40] } }).svg) + E("siwoo", boy(76, { f: 1, a: "up", s: 0.6 }).svg),
    () => outdoor() + ferris(200, 50) + E("crowd", crowdFig(40) + crowdFig(70) + crowdFig(180, -1)) + E("siwoo", boy(124, { s: 0.6, mood: "cry" }).svg + TX(124, 58, "엄마!", 9, { fill: C.blue })),
    () => outdoor() + E("staff", man(140, { pose: "crouch", f: -1, role: "staff", a: "ear" }).svg) + E("radio", radioTalk(152, 72)) + E("siwoo", boy(92, { s: 0.6, mood: "cry" }).svg) + E("announcement", megaphone(180, 30)),
    () => E("info", room("#eef2f7") + sign(120, 16, "안내소", C.blue) + counter(150, 80, 40)) + E("staff", woman(200, { role: "staff", f: -1, mood: "smile" }).svg) + E("mother", woman(80, { pose: "crouch", a: { to: [106, G - 40] }, mood: "smile" }).svg + heart(96, 54)) +
      E("siwoo", boy(116, { s: 0.6, a: "up", f: -1, mood: "smile" }).svg) + E("balloon", line(110, G - 46, 110, 40, C.dark, 0.6) + ell(110, 34, 6, 8, C.red)),
  ],
  "SP-S17-T3": [
    () => E("elevator", rect(0, 0, W, G, "#cbd5e1", { stroke: "none" }) + rect(0, G, W, H - G, "#94a3b8", { stroke: "none" }) + line(120, 0, 120, G, "#94a3b8", 2)) + E("button", elevatorPanel(190, 70, "7")) + E("taeyang", man(130, { a: { to: [186, 72] }, mood: "smile" }).svg + badge(126, 70)),
    () => E("office", room("#eef2f7") + table(10, 90, 34) + table(150, 80, 34)) + E("sign", paper(120, 16, ["회계팀"], 10, "#dbeafe")) + E("people", woman(40, { pose: "sit" }).svg + man(186, { pose: "sit", f: -1 }).svg + qmark(40, 46) + qmark(186, 46)) + E("taeyang", man(118, { pose: "lean", mood: "smile" }).svg),
    () => E("stairs", stairsUp(170) + paper(196, 30, ["계단"], 8, C.white)) + E("employee", woman(80, { a: { to: [118, G - 56] }, mood: "smile" }).svg) + E("taeyang", man(132, { f: -1, mood: "worry" }).svg) + E("badge", badge(128, G - 56) + paper(60, 26, ["디자인팀 – 9층"], 9, C.white)),
    () => room("#eef2f7") + E("team", paper(60, 16, ["9층 디자인팀"], 8, "#dbeafe") + woman(30, { a: "up", mood: "smile" }).svg + man(60, { a: "up", mood: "smile", shirt: C.friend }).svg) + E("taeyang", man(96, { mood: "smile" }).svg) + line(120, 0, 120, G, C.metal, 1) +
      E("lunch", table(140, 90, 30) + plate(170, G - 32) + plate(200, G - 32)) + E("employee", woman(220, { pose: "sit", f: -1, mood: "smile" }).svg + man(150, { pose: "sit", mood: "smile" }).svg),
  ],
  "SP-S18-T3": [
    () => E("evening", rect(0, 0, W, G, "#fdba74", { stroke: "none" })) + E("campsite", mountains() + rect(0, G, W, H - G, C.grass, { stroke: "none" })) + E("tent", rect(110, G - 14, 30, 14, "#f59e0b", { rx: 4 })) +
      E("friends", man(70, { a: { to: [112, G - 12] }, mood: "smile" }).svg + woman(170, { f: -1, mood: "smile" }).svg + friendM(200, { f: -1, mood: "smile" }).svg),
    () => mountains() + rect(0, G, W, H - G, C.grass, { stroke: "none" }) + E("tent", poly([[90, G], [100, G - 10], [150, G - 14], [160, G]], "#f59e0b")) + E("poles", rect(110, G - 30, 30, 10, "#64748b", { rx: 4 }) + TX(125, G - 34, "×", 14, { fill: C.red })) +
      E("friends", man(50, { mood: "worry" }).svg + woman(190, { f: -1, mood: "worry" }).svg + friendM(214, { f: -1, mood: "worry" }).svg + qmark(50, 40)),
    () => mountains() + rect(0, G, W, H - G, C.grass, { stroke: "none" }) + tree(20, 20) + tree(220, 20) + E("tarp", tarp(60, 180, 70)) + E("rope", line(20, 70, 60, 60, "#a16207", 1.5) + line(220, 70, 180, 60, "#a16207", 1.5)) + E("shelter", rect(80, G - 6, 80, 6, "#fde68a")) +
      E("family", man(196, { f: -1, a: "give", shirt: "#7c3aed" }).svg + girl(220, { f: -1 }).svg) + E("friends", man(50, { a: "up", mood: "smile" }).svg + woman(120, { mood: "smile", a: "up" }).svg),
    () => E("stars", nightSky() + stars(12) + moon(210, 24)) + E("campfire", campfire(120)) + E("group", man(50, { pose: "sit", mood: "smile" }).svg + woman(84, { pose: "sit", mood: "smile" }).svg + friendM(170, { pose: "sit", f: -1, mood: "smile" }).svg + man(204, { pose: "sit", f: -1, mood: "smile", shirt: "#7c3aed" }).svg) +
      E("food", plate(100, G - 20) + plate(150, G - 20) + TX(120, 58, "하하", 9, { fill: C.yellow })),
  ],
  "SP-S19-T3": [
    () => E("snow", outdoor("#f8fafc", "#dbe3ea") + snowfall() + snowGround()) + E("house", house(140)) + E("neighbour", grandpa(90, { pose: "lean", mood: "worry", a: { to: [110, G - 4] } }).svg) + E("broom", line(100, G - 40, 114, G - 2, C.woodDark, 2) + poly([[108, G - 6], [120, G - 6], [118, G], [106, G]], "#d6b46a")),
    () => rect(0, 0, W, G, "#ede9e3", { stroke: "none" }) + rect(0, G, W, H - G, C.floor, { stroke: "none" }) + E("window", windowPane(20, 20, 80, 60, "snow") + grandpa(60, { s: 0.4, y: 74 }).svg) + E("jaehyun", man(150, { a: "hold", mood: "smile" }).svg) + E("shovel", shovel(156, G - 70)) + door(196, 36, 90, true),
    () => E("path", outdoor("#f8fafc", "#dbe3ea") + snowGround() + rect(60, G - 4, 120, 10, "#cbd5e1", { stroke: "none" })) + E("jaehyun", man(90, { pose: "lean", a: { to: [110, G - 4] } }).svg + shovel(104, G - 40)) + E("neighbour", grandpa(150, { pose: "lean", f: -1, mood: "smile" }).svg) +
      E("others", woman(30, { a: "low", mood: "smile" }).svg + man(214, { f: -1, mood: "smile", shirt: C.friend }).svg),
    () => E("room", room() + sofa(10, 100) + windowPane(170, 20, 56, 40, "snow")) + table(80, 90, 26) + E("tea", teacup(100, G - 32) + teacup(140, G - 32) + paper(120, 70, ["유자차"], 8, "#fef9c3")) +
      E("neighbour", grandpa(200, { f: -1, a: "give", mood: "smile" }).svg) + E("group", man(30, { pose: "sit", mood: "talk" }).svg + woman(64, { pose: "sit", mood: "smile" }).svg),
  ],
  "SP-S20-T3": [
    () => E("nari", woman(50, { a: "chest", mood: "smile" }).svg) + E("phone", bigPhone(160, 80, 150, 120, [], 8)) +
      E("message", paper(160, 52, ["오늘 6시, 학교 앞 카페에서 봐!"], 8, "#e5e7eb") + line(96, 52, 224, 52, C.red, 1) + TX(160, 76, "↓ 자동 수정", 8, { fill: C.red }) + paper(160, 100, ["학교 앞 카페 말고 봐!"], 8, "#dbeafe")),
    () => E("street", street()) + shopFront2(150, 80, "카페 2") + E("otherCafe", rect(150, 20, 80, 6, C.red)) + E("bomi", woman(110, { a: "chest", mood: "worry", shirt: "#a78bfa" }).svg + qmark(110, 28)) + E("phone", phone(124, 80)) + shopFront2(4, 70, "학교 앞 카페"),
    () => E("cafes", shopFront2(4, 110, "학교 앞 카페") + shopFront2(130, 106, "카페 2")) + rect(118, 0, 6, G, C.white, { stroke: "none" }) + E("nari", woman(60, { a: { to: [62, G - 70] }, mood: "worry" }).svg) + E("watch", digital(60, 16, "6:30", 10)) + E("bomi", woman(190, { mood: "worry", f: -1, shirt: "#a78bfa" }).svg + TX(190, 30, "…", 12)),
    () => E("street", street()) + shopFront2(4, 60, "학교 앞 카페") + shopFront2(176, 60, "카페 2") + E("nari", woman(100, { mood: "smile", a: { to: [118, G - 66] } }).svg) + E("bomi", woman(140, { f: -1, mood: "smile", shirt: "#a78bfa" }).svg) +
      E("phone", phone(120, G - 66)) + E("laugh", TX(120, 30, "하하하!", 10, { fill: C.red })),
  ],
};

function aircon(x: number, y: number) { return rect(x - 24, y - 8, 48, 16, C.white, { rx: 3 }) + line(x - 20, y + 4, x + 20, y + 4, C.metal, 1); }
function flowerBox(x: number) { return rect(x - 16, G - 12, 32, 12, "#a16207") + [-10, 0, 10].map((d, i) => circ(x + d, G - 16, 3.5, ["#f472b6", C.yellow, "#a78bfa"][i], { "stroke-width": 0.5 })).join(""); }
function kitchenTop() { return rect(0, G - 40, W, 40, "#e7dcc9") + rect(0, G - 44, W, 5, "#cbd5e1"); }
function apples3(x: number, y: number) { return [-5, 0, 5].map((d) => circ(x + d, y, 3, C.red, { "stroke-width": 0.5 })).join(""); }
function flowerpotBig(x: number) { return poly([[x - 12, G - 22], [x + 12, G - 22], [x + 9, G], [x - 9, G]], "#c0643a") + line(x, G - 22, x, G - 50, C.green, 2) + circ(x - 8, G - 40, 7, "#5aa55a") + circ(x + 8, G - 46, 7, "#5aa55a") + circ(x, G - 54, 6, "#5aa55a"); }
function shopFront2(x: number, w: number, name: string) { return rect(x, 30, w, G - 30, "#f1e4d0") + rect(x, 30, w, 18, C.woodDark) + TX(x + w / 2, 43, name, 9, { fill: C.white }) + rect(x + 8, 56, w - 16, 40, "#d4e9f7"); }

/** The served path(s) of each task's picture(s). */
export function speakingPicturePaths(taskId: string): string[] {
  const panels = S[taskId];
  if (!panels) return [];
  return panels.length === 1 ? [`/img/ko-speaking/${taskId}.svg`] : panels.map((_, i) => `/img/ko-speaking/${taskId}-${i + 1}.svg`);
}

/** Every speaking picture: served path → SVG text. `alt(taskId, panelIndex)` gives the description words for that picture. */
export function speakingPictures(alt: (taskId: string, panel: number) => string): Map<string, string> {
  const out = new Map<string, string>();
  for (const [task, panels] of Object.entries(S)) {
    const paths = speakingPicturePaths(task);
    panels.forEach((make, i) => {
      const words = alt(task, i);
      const badge = panels.length > 1 ? circ(14, 14, 10, C.dark) + TX(14, 18, String(i + 1), 11, { fill: C.white }) : "";
      out.set(paths[i], `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(words)}"><title>${esc(words)}</title>` +
        `<rect width="${W}" height="${H}" fill="#ffffff"/><g data-panel="${i + 1}">${make()}</g>${badge}<rect width="${W}" height="${H}" fill="none" stroke="#d1d5db"/></svg>\n`);
    });
  }
  return out;
}
export const SPEAKING_PICTURE_TASKS = Object.keys(S);
