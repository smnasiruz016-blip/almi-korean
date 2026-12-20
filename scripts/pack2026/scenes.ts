// RR-480 round 2 · The 160 TOPIK picture options ([그림]), each an original SVG drawn in code from its own
// option text (scene-kit.ts). Key = `<question id>-<option id>`. Every drawing shows the marks its text turns
// on (who holds what, who points where, which colour, inside or outside), so the four pictures of one
// question differ in exactly the way their texts differ. The alt text is the option text itself.
//
// sceneSvg(qid, optionId, text) → the SVG, or null when the option is not a [그림] option.
// SCENE_KEYS lists every drawing defined here (the gate checks each is used and each [그림] option has one).
import {
  C, G, W, man, woman, room, outdoor, street, sign, label, notes, speech, motion, arrow, rain, snowfall, table, counter, chair, bench, sofa, bed, blanket, pillow,
  windowPane, door, frame, shopFront, tree, shelfUnit, books, calendar, box, flatBox, umbrella, closedUmbrella, camera, phone, cup, teacup, iceCream, milk, ball, tissue, eggs,
  bag, suitcase, hat, book, newspaper, card, money, receipt, wallet, flashlight, hammer, screwdriver, bouquet, wateringCan, flowerpot, priceTag, plank, ladder, paintCan, roller,
  level, tape, scale, apples, appleBag, crutch, dumpling, plate, tieRack, tie, tripodCamera, photo, kiosk, sink, kitchenSink, faucetDisplay, bin, trafficLight, crosswalk,
  blackboard, tv, lampOn, lampOff, lightSwitch, dark, radio, crib, baby, babyHeld, vacuum, aircon, busStop, busSide, taxi, cardReader, gate, strapRail, trainInside, seat, belt,
  waterfall, ticketBooth, map, tent, pole, peg, sleepingBag, rose, arch, stairs, bikeAt, chainOff, steamer, freezer, fridge, shirtOnHanger, shirt, iron, mirror, fittingRoom,
  shoe, snowman, snowGround, shovel, snowball, spill, handDirt, recycle, kettle, rect, circ, ell, line, path, text, poly, g, sceneFrame, type Person, type PersonOpts, type Pt,
} from "./scene-kit";

type Maker = (o: PersonOpts) => Person;
/** draw a person twice when they hold something: once to find the hand, once with the thing in front of the body */
const holding = (mk: Maker, o: PersonOpts, thing: (p: Person) => string): string => mk({ ...o, held: thing(mk(o)) }).svg;
const M = (x: number, o: PersonOpts = {}, thing?: (p: Person) => string) => (thing ? holding((q) => man(x, q), o, thing) : man(x, o).svg);
const F = (x: number, o: PersonOpts = {}, thing?: (p: Person) => string) => (thing ? holding((q) => woman(x, q), o, thing) : woman(x, o).svg);
const gaze = (from: Pt, to: Pt) => line(from[0] + 6, from[1], to[0], to[1], "#6b7280", 1, { "stroke-dasharray": "1.5 2.5" });
const question = (x: number, y: number) => circ(x, y, 7, C.white) + text(x, y + 3.5, "?", 10, { fill: C.red });
const flash = (x: number, y: number) => poly([[x, y - 8], [x + 3, y - 2], [x + 9, y - 2], [x + 4, y + 2], [x + 6, y + 8], [x, y + 4], [x - 6, y + 8], [x - 4, y + 2], [x - 9, y - 2], [x - 3, y - 2]], C.yellow, { "stroke-width": 0.6 });
const desk = (x = 168) => table(x, 64, 38);
const liftedDesk = (x: number) => g("translate(0 -18)", table(x, 64, 38));
const roomWithWindowDoor = () => room() + door(14) + windowPane(168, 34, 46, 44);
const pot = (p: Person) => flowerpot(p.hand[0], p.hand[1] + 2);
const studio = () => room("#eef2f7") + sign(60, 18, "사진관", C.dark) + tripodCamera(214);
const shop = (name: string, color = C.staff) => room("#fbf6ee") + sign(W / 2, 18, name, color);

const S: Record<string, () => string> = {
  // ── TOPIK I · T1-M1 15: box / desk ─────────────────────────────────────────
  "T1-M1-L15-1": () => roomWithWindowDoor() + desk() + F(80, { a: "give", b: "give" }, (p) => box(p.hand[0] + 4, p.hand[1] - 4)) + M(140, { f: -1, a: { to: [112, 78] }, b: { to: [112, 82] } }),
  "T1-M1-L15-2": () => roomWithWindowDoor() + desk() + M(60, { a: "hold", b: "hold" }, (p) => box(p.hand[0] + 2, p.hand[1] - 6)) + F(124, { a: { at: [196, G - 42] } }),
  "T1-M1-L15-3": () => roomWithWindowDoor() + liftedDesk(88) + M(70, { a: { to: [92, 86] }, b: { to: [90, 88] } }) + F(176, { f: -1, a: { to: [148, 86] }, b: { to: [150, 88] } }),
  "T1-M1-L15-4": () => roomWithWindowDoor() + desk() + M(60, { a: "hold", b: "hold" }, (p) => box(p.hand[0] + 2, p.hand[1] - 6)) + F(124, { a: { at: [200, G - 14] } }),
  // ── T1-M1 16: rain, umbrella ──────────────────────────────────────────────
  "T1-M1-L16-1": () => street() + rain() + M(150, { f: -1, a: "high", mood: "worry" }, (p) => umbrella(p.hand[0], p.hand[1] - 30, C.blue)) + F(96, { a: { to: [136, 82] }, mood: "worry", wet: true }),
  "T1-M1-L16-2": () => shop("우산 가게") + counter(150, 80) + F(196, { f: -1, role: "staff", a: "give" }) + M(110, { a: "give" }, (p) => money(p.hand[0] + 4, p.hand[1])) + [30, 40, 50].map((x, i) => closedUmbrella(x, G - 42, [C.red, C.blue, C.green][i])).join("") + rect(24, G - 10, 34, 10, C.dark),
  "T1-M1-L16-3": () => street() + rain() + F(140, { f: 1, pose: "walk", mood: "smile" }) + M(104, { pose: "walk", a: "high", mood: "smile" }, (p) => umbrella(p.hand[0] + 4, p.hand[1] - 30, C.blue, 34)),
  "T1-M1-L16-4": () => street() + rain() + M(70, { pose: "walk", a: "high" }, (p) => umbrella(p.hand[0], p.hand[1] - 30, C.blue)) + F(170, { pose: "walk", a: "high" }, (p) => umbrella(p.hand[0], p.hand[1] - 30, C.red)),
  // ── T1-M2 15: tree, camera ────────────────────────────────────────────────
  "T1-M2-L15-1": () => outdoor() + tree(150, 34) + M(170, { f: -1, mood: "smile" }) + F(70, { a: { at: [128, 70] } }),
  "T1-M2-L15-2": () => outdoor() + tree(150, 30) + F(150, { f: -1, mood: "smile", a: "wave" }) + M(124, { f: -1, mood: "smile", a: "high" }, (p) => phone(p.hand[0], p.hand[1] - 4)),
  "T1-M2-L15-3": () => outdoor() + tree(176, 30) + M(176, { f: -1, mood: "smile", a: "wave" }) + F(64, { a: { to: [86, G - 82] }, b: { to: [84, G - 80] } }, (p) => camera(p.hand[0] + 2, p.hand[1]) + flash(p.hand[0] + 16, p.hand[1] - 4)),
  "T1-M2-L15-4": () => outdoor() + tree(176, 30) + F(176, { f: -1, mood: "smile" }) + M(64, { a: { to: [86, G - 82] }, b: { to: [84, G - 80] } }, (p) => camera(p.hand[0] + 2, p.hand[1])),
  // ── T1-M2 16: fridge, eggs ────────────────────────────────────────────────
  "T1-M2-L16-1": () => room() + fridge(128, true, "none") + M(98, { a: { to: [184, G - 60] } }) + gaze([98 + 4, G - 82], [150, G - 86]) + circ(150, G - 86, 6, "none", { stroke: C.red, "stroke-width": 1.5 }),
  "T1-M2-L16-2": () => room() + fridge(128, true, "bottom") + F(108, { pose: "crouch", a: { to: [146, G - 34] } }),
  "T1-M2-L16-3": () => outdoor("#d6d3d1") + shopFront(6, 86, "가게") + M(140, { pose: "walk", a: "low" }, (p) => eggs(p.hand[0] + 4, p.hand[1] + 2)),
  "T1-M2-L16-4": () => room() + fridge(20, false) + table(100, 90, 36) + cup(120, G - 42) + plate(150, G - 37) + M(172, { f: -1, pose: "lean", a: { to: [146, G - 40] } }) + question(168, G - 104),
  // ── T1-M3 15: picture on the wall, window ─────────────────────────────────
  "T1-M3-L15-1": () => roomWithWindowDoor() + frame(60, 30) + F(104, { f: -1, a: { to: [90, 50] }, b: { to: [70, 50] } }) + M(150, { a: { to: [180, 58] } }, (p) => rect(p.hand[0] - 3, p.hand[1] - 3, 7, 6, C.yellow, { "stroke-width": 0.5 })),
  "T1-M3-L15-2": () => roomWithWindowDoor() + M(74, { a: "hold", b: "hold" }, (p) => frame(p.hand[0] - 14, p.hand[1] - 20)) + F(120, { a: { at: [150, 56] } }),
  "T1-M3-L15-3": () => room("#f3f4f6") + sign(W / 2, 16, "미술관", C.dark) + frame(40, 34, 40, 30) + frame(100, 30, 44, 34) + frame(166, 34, 40, 30) + M(80, { f: -1, mood: "smile" }) + F(150, { f: 1, mood: "smile", a: { at: [186, 50] } }),
  "T1-M3-L15-4": () => roomWithWindowDoor() + M(178, { f: -1, a: "hold", b: "hold" }, (p) => frame(p.hand[0] - 20, p.hand[1] - 20)) + F(104, { f: -1, a: { at: [64, 56] } }),
  // ── T1-M3 16: baby, music ─────────────────────────────────────────────────
  "T1-M3-L16-1": () => room() + crib(150) + baby(150, G - 30, "cry") + F(82, { mood: "sing", a: "chest" }) + notes(98, 50),
  "T1-M3-L16-2": () => room() + crib(150) + baby(150, G - 30, "sleep") + table(16, 44, 40) + radio(38, G - 50, true) + M(84, { f: -1, a: { to: [48, G - 52] } }),
  "T1-M3-L16-3": () => room() + table(180, 44, 40) + radio(202, G - 50, true) + notes(170, 40, 4, 18) + F(96, { mood: "sing", a: { to: [124, G - 40] } }, () => vacuum(126, G - 40)),
  "T1-M3-L16-4": () => room() + table(184, 44, 40) + radio(206, G - 50, true) + notes(150, 36, 3, 16) + M(110, { mood: "smile", a: "hold", b: "hold" }, (p) => babyHeld(p.hand[0] - 2, p.hand[1] - 6)) + motion(86, 80, 1) + motion(140, 80, -1),
  // ── TK1-M04 15: ice cream shop ────────────────────────────────────────────
  "TK1-M04-L15-1": () => shop("아이스크림") + counter(140, 90) + M(196, { f: -1, role: "staff", a: "give", b: "give" }) + F(104, { a: "give", b: "give" }, (p) => iceCream(p.hand[0] + 2, p.hand[1] - 6) + iceCream(p.hand2[0] + 12, p.hand2[1] - 8)),
  "TK1-M04-L15-2": () => shop("가게") + rect(130, 30, 80, G - 30, "#e0f2fe") + [50, 75, 100].map((y) => line(130, y, 210, y, C.metal, 2)).join("") + [146, 162, 178, 194].map((x) => milk(x, 92)).join("") + F(96, { a: "reach", b: "reach" }, (p) => milk(p.hand[0] + 4, p.hand[1]) + milk(p.hand2[0] + 12, p.hand2[1] + 2)),
  "TK1-M04-L15-3": () => shop("아이스크림") + counter(140, 90) + F(196, { f: -1, role: "staff", a: "give" }) + M(104, { a: "give" }, (p) => iceCream(p.hand[0] + 2, p.hand[1] - 6)),
  "TK1-M04-L15-4": () => outdoor() + tree(40, 22) + bench(80, 90) + M(104, { pose: "sit", y: G + 1, a: "ear", mood: "smile" }, (p) => iceCream(p.hand[0] + 4, p.hand[1] + 2)) + F(146, { pose: "sit", y: G + 1, a: "ear", mood: "smile" }, (p) => iceCream(p.hand[0] + 4, p.hand[1] + 2)),
  // ── TK1-M04 16: window, air conditioner ───────────────────────────────────
  "TK1-M04-L16-1": () => room() + windowPane(150, 30, 52, 52, "open") + F(126, { a: { to: [146, 50] }, b: { to: [148, 60] } }) + chair(50) + M(50, { pose: "sit", y: G - 2 }),
  "TK1-M04-L16-2": () => room() + windowPane(150, 30, 52, 52, "closing") + arrow(196, 26, 180, 26) + F(128, { a: { to: [156, 54] }, b: { to: [160, 62] } }) + chair(50) + M(50, { pose: "sit", y: G - 2 }),
  "TK1-M04-L16-3": () => room() + windowPane(30, 34, 52, 48, "closed") + aircon(180, 30, true) + F(140, { a: { at: [176, 36] } }, (p) => rect(p.hand[0] - 2, p.hand[1] - 4, 5, 9, C.white, { "stroke-width": 0.6 })),
  "TK1-M04-L16-4": () => room() + windowPane(150, 30, 52, 52, "closing") + arrow(196, 26, 180, 26) + chair(50) + M(126, { a: { to: [156, 54] }, b: { to: [160, 62] } }),
  // ── TK1-M05 15: ball in the park ──────────────────────────────────────────
  "TK1-M05-L15-1": () => outdoor() + tree(120, 20) + F(50, { a: "high", mood: "smile" }) + ball(132, 40) + arrow(84, 52, 120, 40, C.metal) + M(190, { f: -1, a: "reach", b: "reach" }),
  "TK1-M05-L15-2": () => outdoor() + tree(30, 22) + bench(80, 90) + M(104, { pose: "sit", y: G + 1, mood: "talk" }) + F(146, { pose: "sit", y: G + 1, f: -1, mood: "talk" }) + speech(104, 40) + speech(146, 30),
  "TK1-M05-L15-3": () => shop("가게") + counter(150, 80) + F(200, { f: -1, role: "staff" }) + rect(20, G - 26, 40, 26, "#c084fc") + ball(30, G - 30) + ball(44, G - 31) + M(116, { a: "give" }, (p) => ball(p.hand[0] + 4, p.hand[1] - 4)),
  "TK1-M05-L15-4": () => outdoor() + tree(120, 20) + M(50, { a: "high", mood: "smile" }) + ball(132, 40) + arrow(84, 52, 120, 40, C.metal) + F(190, { f: -1, a: "reach", b: "reach" }),
  // ── TK1-M05 16: coffee ────────────────────────────────────────────────────
  "TK1-M05-L16-1": () => room() + table(90, 80, 36) + spill(126, G - 38) + g("rotate(80 112 104)", cup(112, 104)) + M(70, { mood: "worry", a: "forward" }) + F(186, { f: -1, a: "give" }, (p) => tissue(p.hand[0] - 2, p.hand[1] - 2)),
  "TK1-M05-L16-2": () => room() + windowPane(150, 26, 70, 56, "closed") + M(196, { f: -1, s: 0.42, y: 80 }) + table(30, 86, 36) + spill(80, G - 38) + g("rotate(80 60 104)", cup(60, 104)) + F(116, { f: -1, pose: "lean", a: { to: [84, G - 38] } }, (p) => tissue(p.hand[0], p.hand[1] - 2)),
  "TK1-M05-L16-3": () => outdoor("#d6d3d1") + shopFront(110, 120, "카페", "#7c4a2a") + rect(130, 56, 80, 44, "#fef3c7") + M(150, { f: -1, s: 0.55, y: 100, role: "staff" }) + M(64, { a: "give" }, (p) => money(p.hand[0] + 4, p.hand[1])) + F(100, { mood: "smile" }),
  "TK1-M05-L16-4": () => room() + table(100, 50, 36) + M(80, { a: "give" }, (p) => cup(p.hand[0] + 4, p.hand[1] - 2)) + F(160, { f: -1, a: "give", mood: "smile" }),
  // ── TK1-M06 15: blackboard, name ──────────────────────────────────────────
  "TK1-M06-L15-1": () => room() + blackboard(20, 20, 200, 60, text(90, 58, "마이", 18, { fill: C.white }) + rect(124, 38, 50, 26, "#3f6b54", { stroke: "none" })) + M(190, { f: -1, a: { to: [160, 50] } }, (p) => rect(p.hand[0] - 6, p.hand[1] - 4, 14, 8, "#94a3b8", { "stroke-width": 0.6 })),
  "TK1-M06-L15-2": () => room() + blackboard(20, 16, 140, 56, text(80, 52, "마이클", 18, { fill: C.white })) + F(146, { f: -1, a: { to: [118, 48] } }) + chair(200, -1) + M(200, { f: -1, pose: "sit", y: G - 2 }),
  "TK1-M06-L15-3": () => room() + blackboard(20, 16, 140, 56, text(80, 52, "마이클", 18, { fill: C.white })) + M(146, { f: -1, a: { to: [118, 48] } }) + F(204, { f: -1 }) + gaze([196, G - 81], [118, 48]),
  "TK1-M06-L15-4": () => room() + blackboard(20, 16, 120, 50) + table(140, 80, 36) + rect(178, G - 40, 26, 4, C.white) + text(191, G - 45, "마이클", 7) + chair(122, 1) + M(122, { pose: "sit", y: G - 2, a: { to: [186, G - 42] } }),
  // ── TK1-M06 16: bed, light ────────────────────────────────────────────────
  "TK1-M06-L16-1": () => room("#e9e4f5") + lampOff(110) + bed(118, 100) + pillow(132) + M(212, { rot: -90, y: G - 28, mood: "sleep" }) + blanket(146, 70) + lightSwitch(58, 72, false) + F(40, { a: { to: [58, 72] } }) + dark(),
  "TK1-M06-L16-2": () => room("#fdf8e7") + lampOn(110) + bed(118, 100) + pillow(132) + M(212, { rot: -90, y: G - 28, mood: "plain" }) + blanket(146, 70) + lightSwitch(58, 72, true) + F(40, { a: { to: [58, 72] } }),
  "TK1-M06-L16-3": () => room("#fdf8e7") + lampOn(60) + tv(200, 70) + rect(186, 92, 30, 48, C.wood) + sofa(40, 100) + M(70, { pose: "sit", y: G - 3, mood: "smile" }) + F(116, { pose: "sit", y: G - 3, mood: "smile" }),
  "TK1-M06-L16-4": () => room("#e9e4f5") + lampOff(110) + bed(118, 100) + pillow(132) + F(212, { rot: -90, y: G - 28, mood: "sleep" }) + blanket(146, 70) + lightSwitch(58, 72, false) + M(40, { a: { to: [58, 72] } }) + dark(),
  // ── TK1-M07 15: bus, card ─────────────────────────────────────────────────
  "TK1-M07-L15-1": () => street() + busSide(6, 150, true) + cardReader(36, 72) + F(26, { s: 0.8, y: G - 12, a: { to: [36, 74] } }, (p) => card(p.hand[0], p.hand[1])) + busStop(204) + M(184, { f: -1 }),
  "TK1-M07-L15-2": () => street() + busStop(40) + bench(70, 110) + M(120, { pose: "sit", y: G + 1, a: "chest" }, (p) => book(p.hand[0] + 2, p.hand[1] - 2, C.blue)),
  "TK1-M07-L15-3": () => street() + busSide(100, 140, true) + F(86, { pose: "lean", a: "low" }, (p) => bag(p.hand[0] + 2, p.hand[1] + 2)) + question(110, 40) + M(40, { a: { at: [140, 60] } }),
  "TK1-M07-L15-4": () => street() + taxi(170) + F(70, { a: "up", mood: "talk" }),
  // ── TK1-M07 16: hat, shoes, mirror ────────────────────────────────────────
  "TK1-M07-L16-1": () => shop("신발 가게") + shelfUnit(170, 60, 80, 3, [shoe(186, G - 54), shoe(206, G - 54, C.blue), shoe(196, G - 28, C.red)]) + bench(30, 90) + M(70, { pose: "sit", y: G + 1, a: { to: [96, G - 4] } }) + shoe(92, G, C.blue),
  "TK1-M07-L16-2": () => outdoor("#d6d3d1") + M(90, { a: "give" }, (p) => hat(p.hand[0] + 6, p.hand[1] - 4, C.yellow)) + F(160, { f: -1, a: { to: [128, 66] } }),
  "TK1-M07-L16-3": () => shop("모자 가게") + mirror(200) + F(160, { mood: "smile" }, (p) => hat(p.head[0], p.head[1] - 10, C.red)) + M(70, { mood: "smile" }) + gaze([74, G - 81], [160, G - 90]),
  "TK1-M07-L16-4": () => shop("모자 가게") + mirror(200) + M(160, { mood: "smile" }, (p) => hat(p.head[0], p.head[1] - 10, C.red)) + F(70, { mood: "smile" }) + gaze([74, G - 81], [160, G - 90]),
  // ── TK1-M08 15: snow ──────────────────────────────────────────────────────
  "TK1-M08-L15-1": () => outdoor("#ffffff", "#dbeafe") + snowfall() + snowGround() + rect(150, 40, 80, 100, "#f1e4d0") + poly([[144, 40], [190, 14], [236, 40]], C.red) + M(90, { pose: "lean", a: { to: [118, G - 12] }, b: { to: [110, G - 22] } }) + shovel(104, G - 40) + rect(122, G - 10, 30, 6, C.white, { stroke: "#cbd5e1" }),
  "TK1-M08-L15-2": () => outdoor("#ffffff", "#dbeafe") + snowfall() + snowGround() + snowman(120) + M(84, { a: { to: [110, G - 26] }, mood: "smile" }) + F(160, { f: -1, a: { to: [130, G - 40] }, mood: "smile" }),
  "TK1-M08-L15-3": () => outdoor("#ffffff", "#dbeafe") + snowfall() + snowGround() + M(60, { a: "high", mood: "smile" }) + F(180, { f: -1, a: "high", mood: "smile" }) + snowball(100, 52) + snowball(140, 62) + arrow(90, 60, 98, 54, C.metal) + arrow(150, 66, 144, 62, C.metal),
  "TK1-M08-L15-4": () => room() + windowPane(70, 20, 110, 70, "snow") + M(96, { f: 1, mood: "smile" }) + F(150, { f: -1, mood: "smile" }) + gaze([96, G - 81], [110, 50]) + gaze([150, G - 81], [140, 50]),
  // ── TK1-M08 16: car, phone ────────────────────────────────────────────────
  "TK1-M08-L16-1": () => trainInside() + strapRail() + seat(40, 60) + seat(110, 60) + M(70, { pose: "sit", y: G - 3, a: "chest" }, (p) => phone(p.hand[0] + 2, p.hand[1] - 2)) + F(140, { pose: "sit", y: G - 3, a: "chest" }, (p) => phone(p.hand[0] + 2, p.hand[1] - 2)) + sign(206, 44, "버스", C.green),
  "TK1-M08-L16-2": () => carScene({ driver: "f", passenger: "m", passengerPhone: true }),
  "TK1-M08-L16-3": () => carScene({ driver: "m", passenger: null, driverPhone: true, parked: true }),
  "TK1-M08-L16-4": () => carScene({ driver: "m", passenger: "f", passengerPhone: true }),
  // ── TK1-M09 15: hands, food ───────────────────────────────────────────────
  "TK1-M09-L15-1": () => room() + sink(210) + table(70, 90, 36) + plate(110, G - 37) + ell(110, G - 41, 7, 4, C.white) + chair(56, 1) + (() => { const p = man(56, { pose: "sit", y: G - 2, a: { to: [104, G - 46] }, mood: "smile" }); return p.svg + handDirt(p.hand) + handDirt(p.hand2); })(),
  "TK1-M09-L15-2": () => room() + sink(54) + M(84, { f: -1, a: { to: [56, G - 66] }, b: { to: [62, G - 66] } }) + bubbles(56, G - 72) + table(130, 90, 36) + F(206, { f: -1, a: { to: [170, G - 42] } }, (p) => plate(p.hand[0] - 4, p.hand[1] + 2) + circ(p.hand[0] - 4, p.hand[1] - 2, 4, "#f59e0b")),
  "TK1-M09-L15-3": () => room() + kitchenSink(90, 90) + [0, 1, 2].map((i) => plate(150 + i * 4, G - 54 - i * 3, 16)).join("") + M(120, { a: { to: [138, G - 52] }, b: { to: [130, G - 52] } }, (p) => plate(p.hand[0], p.hand[1], 16)) + bubbles(132, G - 58),
  "TK1-M09-L15-4": () => room() + sink(54) + F(84, { f: -1, a: { to: [56, G - 66] }, b: { to: [62, G - 66] } }) + bubbles(56, G - 72) + table(130, 90, 36) + M(206, { f: -1, a: { to: [170, G - 42] } }, (p) => plate(p.hand[0] - 4, p.hand[1] + 2) + circ(p.hand[0] - 4, p.hand[1] - 2, 4, "#f59e0b")),
  // ── TK1-M09 16: door, boxes, stairs ───────────────────────────────────────
  "TK1-M09-L16-1": () => insideOutside() + rect(116, G - 86, 8, 86, "#a86b3c") + arrow(100, 40, 114, 46) + F(92, { a: { to: [116, 80] } }) + M(176, { f: -1 }),
  "TK1-M09-L16-2": () => room() + stairs(70, 6, 26, 12) + M(124, { y: G - 24, a: { to: [146, 84] }, b: { to: [146, 86] } }) + box(158, 80, 34, 24) + F(190, { y: G - 48, f: -1, a: { to: [174, 72] }, b: { to: [172, 74] } }),
  "TK1-M09-L16-3": () => insideOutside() + door(100, 30, 86, true) + M(150, { f: -1, a: { to: [138, 80] } }) + F(70, { pose: "walk", a: "hold", b: "hold" }, (p) => box(p.hand[0] + 2, p.hand[1] - 6)),
  "TK1-M09-L16-4": () => insideOutside() + door(100, 30, 86, true) + F(150, { f: -1, a: { to: [138, 80] } }) + M(70, { pose: "walk", a: "hold", b: "hold" }, (p) => box(p.hand[0] + 2, p.hand[1] - 4) + box(p.hand[0] + 2, p.hand[1] - 24) + box(p.hand[0] + 2, p.hand[1] - 44)),
  // ── TK1-M10 15: crossing ──────────────────────────────────────────────────
  "TK1-M10-L15-1": () => street() + crosswalk() + trafficLight(214, "green") + M(90, { pose: "walk", y: G + 10 }) + F(130, { pose: "walk", y: G + 10 }),
  "TK1-M10-L15-2": () => street() + taxi(170) + F(70, { a: "up", mood: "talk" }) + rect(0, 20, 50, 100, "#e5e7eb"),
  "TK1-M10-L15-3": () => street() + crosswalk() + trafficLight(214, "red") + M(110, { pose: "run", y: G + 10 }) + motion(96, 70, 1),
  "TK1-M10-L15-4": () => street() + crosswalk() + trafficLight(214, "red") + M(90, { y: G }) + F(130, { y: G }) + gaze([92, G - 81], [214, G - 92]) + gaze([132, G - 81], [212, G - 92]),
  // ── TK1-M10 16: rubbish, bins ─────────────────────────────────────────────
  "TK1-M10-L16-1": () => outdoor("#d6d3d1") + bin(170, C.blue) + bin(204, C.red) + F(60, { a: "low" }, (p) => trash(p.hand[0] + 2, p.hand[1] + 4)) + M(110, { a: { at: [170, G - 26] } }),
  "TK1-M10-L16-2": () => outdoor("#d6d3d1") + M(110, { pose: "lean", a: { to: [140, G - 4] } }) + rect(146, G - 4, 8, 4, C.white, { "stroke-width": 0.5 }) + poly([[170, G], [176, G - 5], [182, G]], "#facc15", { "stroke-width": 0.5 }) + cup(196, G - 4),
  "TK1-M10-L16-3": () => outdoor("#d6d3d1") + bin(170, C.blue) + bin(204, C.red) + M(150, { a: { to: [196, G - 44] } }, (p) => trash(p.hand[0] + 6, p.hand[1] + 4)) + arrow(206, 84, 206, 98, C.dark),
  "TK1-M10-L16-4": () => outdoor("#d6d3d1") + bin(170, C.blue) + bin(204, C.red) + M(60, { a: "low" }, (p) => trash(p.hand[0] + 2, p.hand[1] + 4)) + F(110, { a: { at: [170, G - 26] } }),
  // ── TOPIK II · T2-M1 1: shirt ─────────────────────────────────────────────
  "T2-M1-L01-1": () => shop("옷 가게") + rack() + M(150, { f: -1, role: "staff", a: "give" }, (p) => shirt(p.hand[0] - 6, p.hand[1] + 2)) + F(96, { a: { to: [126, 78] } }),
  "T2-M1-L01-2": () => shop("옷 가게") + fittingRoom(60) + mirror(200) + M(130, { pose: "walk", mood: "smile" }) + gaze([134, G - 81], [200, G - 60]),
  "T2-M1-L01-3": () => shop("옷 가게") + rack() + F(150, { f: -1, role: "staff", a: "give", b: "give" }, (p) => shirt(p.hand[0] - 6, p.hand[1] + 2)) + M(96, {}),
  "T2-M1-L01-4": () => shop("세탁소", C.blue) + counter(70, 100) + iron(90, G - 52) + F(180, { f: -1, role: "staff", a: "give" }, (p) => shirtOnHanger(p.hand[0] - 2, p.hand[1] + 10, "#dbeafe")) + M(40, { a: "reach" }),
  // ── T2-M1 2: flowerpot ────────────────────────────────────────────────────
  "T2-M1-L02-1": () => room("#d6d3d1") + rect(0, 0, 130, G, "#9ca3af", { stroke: "none", opacity: 0.5 }) + door(160, 34, 86, false) + arrow(204, 70, 196, 70) + flowerpot(70, G - 4) + M(120, { a: { to: [170, 90] } }),
  "T2-M1-L02-2": () => room() + windowPane(150, 24, 76, 70, "open") + circ(206, 40, 10, C.yellow) + M(120, { pose: "walk", a: "hold", b: "hold" }, pot) + F(50, { a: "low" }, (p) => wateringCan(p.hand[0] + 4, p.hand[1] + 6)),
  "T2-M1-L02-3": () => shop("꽃집", "#db2777") + table(40, 160, 30) + [64, 110, 156, 196].map((x) => flowerpot(x, G - 38) + priceTag(x, G - 20, "₩")).join("") + M(80, { f: 1, pose: "lean", a: { at: [110, G - 20] } }) + F(176, { f: -1, pose: "lean" }),
  "T2-M1-L02-4": () => room() + sofa(10, 50) + table(110, 70, 30) + F(100, { a: { to: [130, G - 40] } }, () => flowerpot(134, G - 38)) + M(204, { f: -1, a: "forward" }, (p) => wateringCan(p.hand[0] - 4, p.hand[1]) + path(`M${p.hand[0] - 22},${p.hand[1] - 4} q-6,6 -8,16`, "none", { stroke: C.water, "stroke-width": 1.5 })),
  // ── T2-M2 1: books ────────────────────────────────────────────────────────
  "T2-M2-L01-1": () => shop("서점", C.blue) + counter(130, 90) + rect(164, G - 54, 18, 10, C.dark) + F(200, { f: -1, role: "staff", a: { to: [150, G - 56] } }, () => path(`M140,${G - 64} h18 v18 h-18 Z`, "#fde68a") + book(149, G - 64, C.green)) + M(96, { a: "give" }, (p) => money(p.hand[0] + 4, p.hand[1])),
  "T2-M2-L01-2": () => shop("도서관", C.dark) + counter(110, 120) + rect(30, G - 34, 30, 34, "#64748b") + text(45, G - 18, "반납함", 7, { fill: C.white }) + F(200, { f: -1, role: "staff", a: { at: [46, G - 30] } }) + M(84, { a: "give" }, (p) => book(p.hand[0] + 6, p.hand[1] - 2)),
  "T2-M2-L01-3": () => room() + shelfUnit(10, 100, 110, 4, [books(18, 58, 13), books(18, 85, 13), books(18, 112, 13)]) + F(120, { f: -1, a: "give", mood: "smile" }, (p) => book(p.hand[0] - 2, p.hand[1] - 2, C.green)) + M(170, { f: -1, a: { to: [98, 70] } }) + label(150, 20, ""),
  "T2-M2-L01-4": () => room() + calendar(190, 30) + sofa(40, 90) + M(84, { pose: "sit", y: G - 3, a: "chest" }, (p) => book(p.hand[0] + 2, p.hand[1] - 2)) + gaze([86, G - 84], [196, 50]),
  // ── T2-M2 2: bicycle chain ────────────────────────────────────────────────
  "T2-M2-L02-1": () => outdoor() + bikeAt(160, G - 13) + F(156, { pose: "sit", y: G - 3, a: { to: [176, G - 46] } }) + motion(128, 100, 1) + M(50, { a: "wave", mood: "smile" }),
  "T2-M2-L02-2": () => outdoor() + bikeAt(110, G - 13) + chainOff(112, G - 10) + F(70, { a: { to: [104, G - 42] }, b: { to: [100, G - 40] } }) + M(160, { f: -1, pose: "crouch", a: { to: [118, G - 12] } }),
  "T2-M2-L02-3": () => shop("자전거 가게", C.red) + rect(96, 30, 100, 50, "#f1f5f9") + [104, 134, 164].map((x) => chainOff(x, 48) + priceTag(x + 12, 66)).join("") + M(64, { a: { at: [116, 48] }, mood: "talk" }) + F(30, { f: 1 }) + M(214, { f: -1, role: "staff" }),
  "T2-M2-L02-4": () => outdoor() + bikeAt(110, G - 13) + chainOff(112, G - 10) + M(70, { a: { to: [104, G - 42] }, b: { to: [100, G - 40] } }) + F(160, { f: -1, pose: "crouch", a: { to: [118, G - 12] } }),
  // ── T2-M3 1: waterfall photo ──────────────────────────────────────────────
  "T2-M3-L01-1": () => outdoor("#a3b18a") + waterfall(140, 70) + F(176, { f: -1, mood: "smile", a: "wave" }) + M(56, { a: { to: [76, G - 84] } }, (p) => phone(p.hand[0] + 2, p.hand[1])),
  "T2-M3-L01-2": () => outdoor("#a3b18a") + waterfall(170, 50) + ticketBooth(110) + M(96, { a: "give" }, (p) => money(p.hand[0] + 4, p.hand[1])) + F(40, { a: "give" }, (p) => map(p.hand[0] + 8, p.hand[1] - 4)),
  "T2-M3-L01-3": () => outdoor("#a3b18a") + waterfall(140, 80) + M(160, { f: -1, mood: "smile" }) + M(196, { f: -1, role: "friend", mood: "smile" }) + F(56, { a: { to: [76, G - 84] } }, (p) => phone(p.hand[0] + 2, p.hand[1])),
  "T2-M3-L01-4": () => outdoor("#a3b18a") + waterfall(80, 80) + M(100, { f: -1, a: "high", mood: "smile" }, (p) => phone(p.hand[0], p.hand[1] - 4)) + F(140, { f: -1, mood: "smile" }),
  // ── T2-M3 2: recycling ────────────────────────────────────────────────────
  "T2-M3-L02-1": () => outdoor("#d6d3d1") + sign(W / 2, 18, "분리수거장", C.green) + recycle(150) + M(70, { pose: "crouch", a: { to: [92, G - 8] } }) + flatBox(96, G - 6) + F(120, { a: { at: [150, G - 34] } }),
  "T2-M3-L02-2": () => outdoor("#d6d3d1") + sign(W / 2, 18, "분리수거장", C.green) + recycle(150) + F(70, { pose: "crouch", a: { to: [92, G - 8] } }) + flatBox(96, G - 6) + M(120, { a: { at: [150, G - 34] } }),
  "T2-M3-L02-3": () => shop("우체국", C.red) + counter(80, 120) + box(140, G - 58, 40, 24) + line(120, G - 58, 160, G - 58, "#d6b46a", 3) + M(70, { a: { to: [132, G - 60] } }, (p) => tape(p.hand[0] + 4, p.hand[1])),
  "T2-M3-L02-4": () => room() + sofa(170, 60) + box(110, G - 12, 40, 24) + poly([[90, G - 24], [80, G - 36], [100, G - 24]], C.box) + M(80, { pose: "crouch", a: { to: [104, G - 36] } }, (p) => book(p.hand[0], p.hand[1] - 6, C.green)),
  // ── TK2-M04 1: parcel ─────────────────────────────────────────────────────
  "TK2-M04-L01-1": () => shop("우체국", C.red) + counter(100, 120) + scale(140, 34, G - 50, "2.5kg") + box(140, G - 62, 26, 20) + M(100, { a: { to: [128, G - 64] }, b: { to: [126, G - 62] } }) + F(200, { f: -1, role: "staff" }) + gaze([196, G - 81], [140, G - 40]),
  "TK2-M04-L01-2": () => shop("서점", C.blue) + counter(90, 100) + box(130, G - 56, 30, 20) + F(100, { a: { to: [126, G - 66] } }, (p) => book(p.hand[0], p.hand[1] - 4, C.red)) + M(170, { a: "give", f: -1 }, (p) => card(p.hand[0] - 4, p.hand[1])),
  "TK2-M04-L01-3": () => outdoor("#d6d3d1") + door(10, 40, 90) + F(90, { a: { to: [118, 76] }, b: "hold" }, (p) => line(p.hand[0], p.hand[1], p.hand[0] + 6, p.hand[1] - 6, C.dark, 1.5)) + M(150, { f: -1, role: "courier", a: "hold", b: "hold" }, (p) => box(p.hand[0] - 6, p.hand[1] - 8) + rect(p.hand[0] - 22, p.hand[1] - 2, 12, 14, C.white)),
  "TK2-M04-L01-4": () => shop("우체국", C.red) + counter(100, 120) + scale(140, 34, G - 50, "2.5kg") + box(140, G - 62, 26, 20) + F(100, { a: { to: [128, G - 64] }, b: { to: [126, G - 62] } }) + M(200, { f: -1, role: "staff" }) + gaze([196, G - 81], [140, G - 40]),
  // ── TK2-M04 2: luggage on the train ───────────────────────────────────────
  "TK2-M04-L02-1": () => trainInside() + seat(150, 60) + F(80, { a: "up", b: "up" }, (p) => bag(p.hand[0], p.hand[1] - 6, "#6b4f9e")) + M(180, { pose: "sit", y: G - 3, a: "chest", b: "chest" }, (p) => newspaper(p.hand[0] + 4, p.hand[1] - 4)),
  "TK2-M04-L02-2": () => room("#e5e7eb") + sign(W / 2, 18, "수하물", C.dark) + belt(10, 120) + suitcase(40, G - 34) + M(120, { f: -1, a: "give", b: "give" }, (p) => suitcase(p.hand[0] - 6, p.hand[1] + 2)) + F(70, { a: "reach" }),
  "TK2-M04-L02-3": () => trainInside() + M(100, { a: "up", b: "up" }, (p) => suitcase(p.hand[0] + 4, p.hand[1] - 6)) + F(150, { f: -1, a: { to: [118, 34] } }),
  "TK2-M04-L02-4": () => room() + shelfUnit(150, 80, 100, 3, [book(170, G - 78, C.red), rect(190, G - 84, 14, 10, C.yellow)]) + bag(80, G - 8) + F(120, { a: { to: [164, G - 76] } }, (p) => rect(p.hand[0] - 5, p.hand[1] - 6, 10, 10, C.green)),
  // ── TK2-M05 1: cafe, ordering machine ─────────────────────────────────────
  "TK2-M05-L01-1": () => shop("카페", "#7c4a2a") + counter(100, 100) + F(186, { f: -1, role: "staff", a: "give" }, (p) => teacup(p.hand[0] - 4, p.hand[1] - 2)) + M(70, { a: "reach" }),
  "TK2-M05-L01-2": () => shop("카페", "#7c4a2a") + rect(130, 70, 110, 70, "#e5e7eb") + rect(160, G - 44, 50, 44, "#d1d5db") + kettle(185, G - 52) + label(170, 64, "주방", 8) + M(200, { f: -1, role: "staff", a: { to: [186, G - 56] } }) + counter(50, 70) + F(30, { a: "chest" }, (p) => rect(p.hand[0] - 2, p.hand[1] - 10, 14, 18, C.white) + text(p.hand[0] + 5, p.hand[1] - 3, "메뉴", 5)),
  "TK2-M05-L01-3": () => shop("카페", "#7c4a2a") + kiosk(120) + M(170, { f: -1, role: "staff", a: { at: [120, G - 76] } }) + F(80, { a: { to: [110, G - 70] } }),
  "TK2-M05-L01-4": () => shop("카페", "#7c4a2a") + kiosk(40) + table(150, 60, 34) + chair(210, -1) + F(100, { pose: "walk", a: "chest" }, (p) => receipt(p.hand[0] + 2, p.hand[1])) + arrow(126, 70, 150, 70, C.metal),
  // ── TK2-M05 2: bookcase ───────────────────────────────────────────────────
  "TK2-M05-L02-1": () => shop("가구점", C.woodDark) + shelfUnit(110, 50, 100, 4, [books(116, 63, 7), books(116, 88, 7)]) + priceTag(135, G - 104, "₩") + M(76, { a: { at: [135, G - 104] } }) + F(196, { f: -1 }),
  "TK2-M05-L02-2": () => room() + M(70, { a: { to: [100, 92] }, b: { to: [96, 92] } }) + plank(84, 92, 190, 92) + F(170, { f: -1, pose: "lean", a: { to: [150, 92] } }, (p) => screwdriver(p.hand[0], p.hand[1] - 2, -6, 8)),
  "TK2-M05-L02-3": () => room() + door(196, 36, 86, true) + sofa(10, 80) + F(46, { pose: "sit", y: G - 3, a: "chest" }, (p) => rect(p.hand[0] - 2, p.hand[1] - 10, 16, 12, C.white) + text(p.hand[0] + 6, p.hand[1] - 2, "설명서", 4.5)) + M(160, { pose: "walk", a: "hold", b: "hold" }, (p) => box(p.hand[0] + 2, p.hand[1] - 6, 28, 20)),
  "TK2-M05-L02-4": () => room() + windowPane(20, 30, 40, 40) + plank(120, G - 4, 120, 30) + F(96, { a: { to: [116, 60] }, b: { to: [116, 80] } }) + M(150, { f: -1, a: { to: [126, 78] } }, (p) => screwdriver(p.hand[0], p.hand[1], -8, 0)),
  // ── TK2-M06 1: photo studio, tie ──────────────────────────────────────────
  "TK2-M06-L01-1": () => shop("옷 가게") + tieRack(120, 50) + F(156, { f: -1, role: "staff", a: { at: [124, 60] } }) + M(70, {}),
  "TK2-M06-L01-2": () => outdoor("#d6d3d1") + shopFront(10, 120, "사진관", C.dark) + M(170, { a: "chest", mood: "smile" }, (p) => photo(p.hand[0] + 4, p.hand[1] - 4)),
  "TK2-M06-L01-3": () => studio() + M(150, { f: -1 }) + F(110, { a: { to: [140, G - 66] }, b: { to: [138, G - 62] } }) + tie(149, G - 66, C.red),
  "TK2-M06-L01-4": () => studio() + F(150, { f: -1 }) + M(108, { a: { to: [148, G - 68] }, b: { to: [146, G - 66] } }),
  // ── TK2-M06 2: dumplings ──────────────────────────────────────────────────
  "TK2-M06-L02-1": () => shop("식당", C.red) + table(76, 90, 36) + plate(120, G - 37, 34) + dumpling(112, G - 39) + dumpling(124, G - 39) + chair(58, 1) + chair(184, -1) + M(58, { pose: "sit", y: G - 2, a: { to: [110, G - 46] } }) + F(184, { f: -1, pose: "sit", y: G - 2, a: { to: [130, G - 46] } }),
  "TK2-M06-L02-2": () => room() + table(60, 120, 36) + [90, 102, 114].map((x) => dumpling(x, G - 38)).join("") + M(70, { a: { to: [130, G - 52] }, b: { to: [124, G - 50] } }, (p) => ell(p.hand[0] - 2, p.hand[1] + 2, 7, 3, "#fbf3e4")) + F(196, { f: -1, a: { to: [160, G - 40] } }, (p) => dumpling(p.hand[0] - 4, p.hand[1] + 2)),
  "TK2-M06-L02-3": () => room() + table(60, 120, 36) + [80, 92].map((x) => dumpling(x, G - 38)).join("") + steamer(160, G - 44) + F(56, { a: { to: [110, G - 50] }, b: { to: [104, G - 50] } }, (p) => ell(p.hand[0] - 2, p.hand[1] + 2, 7, 3, "#fbf3e4")) + M(204, { f: -1, a: { to: [164, G - 58] }, mood: "smile" }, (p) => dumpling(p.hand[0], p.hand[1] + 4)),
  "TK2-M06-L02-4": () => shop("마트", C.blue) + freezer(90, 80) + M(60, { pose: "lean", a: "chest", b: "chest" }, (p) => rect(p.hand[0] - 5, p.hand[1] - 6, 12, 10, "#bae6fd") + rect(p.hand2[0] - 16, p.hand2[1] - 6, 12, 10, "#bae6fd")) + question(104, 30),
  // ── TK2-M07 1: roses ──────────────────────────────────────────────────────
  "TK2-M07-L01-1": () => room("#fdf2f8") + arch(120) + sign(W / 2, 18, "결혼식", "#db2777") + M(90, { a: "give", mood: "smile" }, (p) => bouquet(p.hand[0] + 4, p.hand[1] - 6, C.red)) + F(150, { f: -1, a: "reach", mood: "smile" }),
  "TK2-M07-L01-2": () => outdoor() + rect(80, G - 14, 150, 14, "#8b5a2b") + [96, 112, 128, 144, 160, 176, 192, 208].map((x) => rose(x, C.yellow)).join("") + F(70, { pose: "lean", a: { to: [104, G - 30] }, b: "chest" }, (p) => bouquet(p.hand2[0] + 2, p.hand2[1] - 6, C.yellow)),
  "TK2-M07-L01-3": () => shop("꽃집", "#db2777") + counter(100, 90) + bouquet(146, G - 60, C.red) + F(196, { f: -1, role: "staff", a: { to: [152, G - 58] } }) + M(70, { a: "chest" }, (p) => wallet(p.hand[0] + 2, p.hand[1])),
  "TK2-M07-L01-4": () => shop("꽃집", "#db2777") + counter(100, 90) + bouquet(146, G - 60, C.red) + M(196, { f: -1, role: "staff", a: { to: [152, G - 58] } }) + F(70, { mood: "smile" }),
  // ── TK2-M07 2: painting ───────────────────────────────────────────────────
  "TK2-M07-L02-1": () => room() + [60, 96].map((x) => rect(x, G - 2, 34, 4, "#f3f4f6", { "stroke-width": 0.5 })).join("") + M(70, { pose: "floor", a: { to: [104, G - 2] } }) + F(170, { pose: "walk", a: "up", b: "hold" }) + g("rotate(-14 190 120)", ladder(176, 70)),
  "TK2-M07-L02-2": () => shop("페인트 가게", "#7c3aed") + shelfUnit(80, 80, 60, 2, [paintCan(96, G - 36, C.red), paintCan(120, G - 36, "#60a5fa"), paintCan(144, G - 36, C.green)]) + M(56, { a: { at: [96, G - 44] } }, (p) => rect(p.hand[0] - 3, p.hand[1] - 6, 6, 12, C.yellow)) + F(196, { f: -1, a: "chest" }, (p) => rect(p.hand[0] - 3, p.hand[1] - 6, 6, 12, "#60a5fa")),
  "TK2-M07-L02-3": () => room("#dbeafe") + rect(0, 0, W, 30, "#e5e7eb", { stroke: "none" }) + rect(150, 30, 90, 30, "#93c5fd", { stroke: "none" }) + ladder(120, 60) + M(134, { y: G - 46, a: { to: [158, 48] } }, (p) => roller(p.hand[0], p.hand[1] + 6)) + F(100, { a: { to: [124, G - 30] } }),
  "TK2-M07-L02-4": () => room() + rect(0, 0, W, 12, "#93c5fd", { stroke: "none" }) + ladder(110, 60) + F(124, { y: G - 46, a: { to: [152, 16] } }, (p) => roller(p.hand[0] - 4, p.hand[1] + 4)) + M(184, { f: -1, a: "low" }, (p) => paintCan(p.hand[0] - 2, p.hand[1] + 6)),
  // ── TK2-M08 1: hospital, bandage ──────────────────────────────────────────
  "TK2-M08-L01-1": () => outdoor("#d6d3d1") + shopFront(0, 100, "병원", C.blue) + door(30, 36, 70, true) + F(150, { pose: "walk", a: { to: [160, G - 58] }, b: { to: [146, G - 56] } }) + crutch(160, G - 58) + crutch(146, G - 56),
  "TK2-M08-L01-2": () => room("#e5e7eb") + stairs(20, 6, 22, 12) + F(110, { y: G - 50, rot: 34, mood: "cry", a: "up", b: "up" }) + M(204, { f: -1, pose: "run", a: "reach", b: "reach" }) + motion(226, 80, -1),
  "TK2-M08-L01-3": () => room("#eef6f5") + sign(W / 2, 18, "진료실", C.staff) + chair(70) + M(70, { pose: "sit", y: G - 2, a: "give" }) + F(150, { f: -1, role: "doctor", a: { to: [100, G - 58] } }, () => rect(96, G - 62, 10, 8, C.white, { "stroke-width": 0.6 })),
  "TK2-M08-L01-4": () => room("#eef6f5") + sign(W / 2, 18, "진료실", C.staff) + bed(20, 90) + F(60, { pose: "sit", y: G + 1 }) + rect(74, G - 8, 10, 7, C.white, { "stroke-width": 0.6 }) + M(150, { f: -1, role: "doctor", pose: "lean", a: { to: [84, G - 4] } }),
  // ── TK2-M08 2: tent ───────────────────────────────────────────────────────
  "TK2-M08-L02-1": () => outdoor() + tent(110, 90, false) + pole(150, 70) + M(168, { f: -1, a: { to: [150, G - 60] }, b: { to: [150, G - 40] } }) + peg(40) + F(56, { f: -1, pose: "crouch", a: { to: [42, G - 12] } }, (p) => hammer(p.hand[0] - 2, p.hand[1] - 10)),
  "TK2-M08-L02-2": () => outdoor() + tent(110, 90, false) + pole(150, 70) + F(168, { f: -1, a: { to: [150, G - 60] }, b: { to: [150, G - 40] } }) + peg(40) + M(56, { f: -1, pose: "crouch", a: { to: [42, G - 12] } }, (p) => hammer(p.hand[0] - 2, p.hand[1] - 10)),
  "TK2-M08-L02-3": () => outdoor() + poly([[10, G], [120, 20], [230, G]], "#f59e0b") + poly([[30, G], [120, 40], [210, G]], "#fde7c2") + sleepingBag(96, G - 10, "#2563eb", 70) + sleepingBag(150, G - 26, "#db2777", 70) + headOnly("m", 58, G - 14) + headOnly("f", 112, G - 30),
  "TK2-M08-L02-4": () => shop("캠핑 용품", C.green) + tent(120, 80, true) + priceTag(120, G - 64, "₩") + M(50, { mood: "plain" }) + F(76, {}) + M(196, { f: -1, role: "staff", a: { at: [140, G - 30] }, mood: "talk" }),
  // ── TK2-M09 1: subway ─────────────────────────────────────────────────────
  "TK2-M09-L01-1": () => room("#e5e7eb") + ticketBooth(150) + `<clipPath id="tbw"><rect x="132" y="${G - 82}" width="36" height="26"/></clipPath><g clip-path="url(#tbw)">${F(156, { f: -1, s: 0.7, y: 125, a: "give" })}</g>` + M(80, { a: { to: [128, G - 56] } }) + money(132, G - 57),
  "TK2-M09-L01-2": () => room("#e5e7eb") + sign(W / 2, 18, "지하철", C.blue) + gate(120) + M(150, { f: -1, role: "staff", a: { to: [124, G - 50] } }, (p) => card(p.hand[0], p.hand[1])) + F(70, { a: "give" }),
  "TK2-M09-L01-3": () => room("#e5e7eb") + sign(W / 2, 18, "지하철", C.blue) + gate(120) + F(170, { f: -1, role: "staff", a: { at: [120, G - 48] } }) + M(80, { a: { to: [114, G - 50] } }, (p) => card(p.hand[0] + 2, p.hand[1])),
  "TK2-M09-L01-4": () => trainInside() + strapRail() + M(130, { a: { to: [130, 32] }, b: "chest" }, (p) => phone(p.hand2[0] + 4, p.hand2[1] - 4)) + gaze([132, G - 81], [134, G - 66]),
  // ── TK2-M09 2: sink, pipe ─────────────────────────────────────────────────
  "TK2-M09-L02-1": () => room() + kitchenSink(70, 80, true) + F(110, { f: -1, pose: "crouch", a: { to: [104, G - 30] } }, (p) => line(p.hand[0], p.hand[1], p.hand[0] - 8, p.hand[1] - 2, C.metal, 3)) + M(190, { f: -1, a: "forward" }, (p) => flashlight(p.hand[0] - 2, p.hand[1], 110, G - 30)),
  "TK2-M09-L02-2": () => room() + kitchenSink(70, 80, true) + M(110, { f: -1, pose: "crouch", a: { to: [104, G - 30] } }) + F(190, { f: -1, a: "forward" }, (p) => flashlight(p.hand[0] - 2, p.hand[1], 110, G - 30)),
  "TK2-M09-L02-3": () => room() + kitchenSink(40, 90) + rect(150, 20, 80, 40, "#e7dcc9") + line(190, 20, 190, 60, C.woodDark, 1) + M(70, { a: { to: [92, G - 54] } }, (p) => plate(p.hand[0], p.hand[1], 16)) + bubbles(92, G - 58) + F(170, { f: 1, a: { to: [184, 52] } }, (p) => plate(p.hand[0], p.hand[1], 14)),
  "TK2-M09-L02-4": () => shop("철물점", C.dark) + faucetDisplay(120) + M(70, { a: { at: [104, G - 82] } }) + F(176, { f: -1, a: { at: [136, G - 82] } }),
  // ── TK2-M10 1: apples ─────────────────────────────────────────────────────
  "TK2-M10-L01-1": () => shop("마트", C.blue) + counter(110, 80) + rect(130, G - 60, 30, 14, C.dark) + F(200, { f: -1, role: "staff", a: "give" }, (p) => receipt(p.hand[0] - 4, p.hand[1]) + money(p.hand[0] - 14, p.hand[1] + 4)) + M(80, { a: "reach" }),
  "TK2-M10-L01-2": () => shop("과일", C.red) + table(80, 90, 34) + apples(110, G - 40, 6) + M(170, { f: -1, role: "staff", a: { to: [128, G - 48] } }, (p) => circ(p.hand[0], p.hand[1] - 4, 4, C.red)) + text(132, G - 70, "1, 2, 3…", 8) + F(54, {}),
  "TK2-M10-L01-3": () => outdoor() + tree(150, 40) + apples(140, 60, 3) + apples(166, 80, 2) + ladder(110, 56) + M(126, { y: G - 36, a: { to: [146, 64] } }, (p) => circ(p.hand[0], p.hand[1], 4, C.red)),
  "TK2-M10-L01-4": () => shop("과일", C.red) + counter(100, 90) + scale(140, 34, G - 50, "1.2kg") + appleBag(140, G - 60) + F(196, { f: -1, role: "staff", a: { to: [150, G - 64] } }) + M(60, {}) + gaze([62, G - 81], [140, G - 40]),
  // ── TK2-M10 2: picture frame, level ───────────────────────────────────────
  "TK2-M10-L02-1": () => room() + frame(100, 40, 44, 34) + M(84, { a: { to: [104, 56] }, b: { to: [102, 60] } }) + F(176, { f: -1, a: { to: [148, 34] } }, (p) => level(p.hand[0] - 14, p.hand[1])) + gaze([176, G - 81], [140, 34]),
  "TK2-M10-L02-2": () => room() + frame(100, 40, 44, 34) + F(84, { a: { to: [104, 56] }, b: { to: [102, 60] } }) + M(176, { f: -1, a: { to: [148, 34] } }, (p) => level(p.hand[0] - 14, p.hand[1])) + gaze([176, G - 81], [140, 34]),
  "TK2-M10-L02-3": () => room("#f3f4f6") + sign(W / 2, 16, "미술관", C.dark) + frame(40, 34, 40, 30) + frame(100, 30, 44, 34) + frame(166, 34, 40, 30) + M(90, { f: 1, mood: "smile" }) + F(140, { f: 1, mood: "smile" }) + gaze([92, G - 81], [120, 50]),
  "TK2-M10-L02-4": () => room() + F(70, { pose: "floor", a: { to: [104, G - 8] } }) + frame(98, G - 16, 26, 20) + photo(140, G - 6) + M(190, { f: -1, pose: "lean", mood: "worry" }) + question(176, 50),
};

// ── composite settings used above ───────────────────────────────────────────
function bubbles(x: number, y: number): string {
  return [[-6, 0], [0, -6], [6, -1], [2, 4]].map(([dx, dy]) => circ(x + dx, y + dy, 2.6, "#e0f2fe", { "stroke-width": 0.5 })).join("");
}
function trash(x: number, y: number): string {
  return path(`M${x - 6},${y - 6} h12 l2,14 h-16 Z`, "#e5e7eb") + path(`M${x - 3},${y - 6} q3,-5 6,0`, "none");
}
function rack(): string {
  return line(10, 40, 80, 40, C.dark, 2) + [22, 44, 66].map((x, i) => shirtOnHanger(x, 54, ["#93c5fd", "#fca5a5", "#bbf7d0"][i])).join("");
}
/** a wall in the middle: inside (left, room) and outside (right, street) */
function insideOutside(): string {
  return rect(0, 0, 112, G, C.wall, { stroke: "none" }) + rect(0, G, 112, 20, C.floor, { stroke: "none" }) + rect(112, 0, W - 112, G, C.sky, { stroke: "none" }) + rect(112, G, W - 112, 20, "#c9ccd1", { stroke: "none" }) +
    rect(108, 0, 6, G - 88, "#9ca3af") + line(0, G, W, G, C.line, 0.8) + text(50, 18, "안", 9, { fill: "#6b7280" }) + text(190, 18, "밖", 9, { fill: "#6b7280" });
}
function headOnly(sex: "m" | "f", x: number, y: number): string {
  const p = sex === "m" ? man(x, { y: y + 81, mood: "sleep" }) : woman(x, { y: y + 81, mood: "sleep" });
  // only the head: the body is inside the sleeping bag (clip the figure above the bag line)
  return `<clipPath id="h${sex}${x}"><rect x="${x - 20}" y="${y - 16}" width="40" height="${26}"/></clipPath><g clip-path="url(#h${sex}${x})">${p.svg}</g>`;
}
/** a car seen from the front: the driver sits behind the steering wheel (viewer's right, Korean left-hand drive) */
function carScene(o: { driver: "m" | "f"; passenger: "m" | "f" | null; passengerPhone?: boolean; driverPhone?: boolean; parked?: boolean }): string {
  const x = 120;
  let s = o.parked ? outdoor("#c9ccd1") + rect(0, G + 4, W, 3, C.yellow, { stroke: "none" }) + sign(214, 40, "P", C.blue, 20) + rect(213, 40, 3, 100, C.dark) : street();
  s += path(`M${x - 66},${G - 40} l14,-50 h104 l14,50 Z`, "#cbd5e1") + path(`M${x - 54},${G - 46} l12,-38 h84 l12,38 Z`, "#dbeafe");
  const seatX = { driver: x + 26, passenger: x - 26 };
  const mk = (sex: "m" | "f", px: number, f: 1 | -1, arm: PersonOpts["a"], item?: (p: Person) => string) =>
    (sex === "m" ? M : F)(px, { pose: "sit", y: G - 8, s: 0.8, f, a: arm }, item);
  if (o.passenger) s += mk(o.passenger, seatX.passenger, 1, o.passengerPhone ? "chest" : "down", o.passengerPhone ? (p) => phone(p.hand[0] + 2, p.hand[1] - 2) : undefined);
  s += mk(o.driver, seatX.driver, -1, o.driverPhone ? "ear" : { to: [x + 14, G - 44] }, o.driverPhone ? (p) => phone(p.hand[0], p.hand[1]) : undefined);
  s += path(`M${x - 74},${G - 6} v-30 q0,-6 8,-8 h132 q8,2 8,8 v30 Z`, "#94a3b8") + rect(x - 68, G - 30, 16, 8, C.yellow) + rect(x + 52, G - 30, 16, 8, C.yellow) + rect(x - 28, G - 24, 56, 9, C.dark, { rx: 2 }) + rect(x - 70, G - 8, 18, 10, C.dark) + rect(x + 52, G - 8, 18, 10, C.dark);
  s += circ(x + 18, G - 48, 8, "none", { stroke: C.dark, "stroke-width": 3 });
  if (o.parked) s += text(x, G - 34, "정차", 7, { fill: C.white });
  return s;
}

export const SCENE_KEYS = Object.keys(S);

/** the drawing for a [그림] option, or null for any other option */
export function sceneSvg(qid: string, optionId: string, optionText: string): string | null {
  if (!optionText.startsWith("[그림]")) return null;
  const make = S[`${qid}-${optionId}`];
  if (!make) return null;
  return sceneFrame(optionText.replace(/^\[그림\]\s*/, ""), make());
}
