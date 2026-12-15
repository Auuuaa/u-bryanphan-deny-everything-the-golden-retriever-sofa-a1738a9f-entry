// Deny Everything: The Golden Retriever Sofa Cushion Contest
// A procedural editorial cartoon, drawn pixel by pixel with Node stdlib only.
// Gate: one whole PNG, 1024x1024, at most 1 MiB, written as entry.png.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024;
const SS = 2; // supersample factor, averaged down for smooth edges
const S = W * SS;
const buf = new Uint8ClampedArray(S * S * 3);

type C = [number, number, number];
const hex = (h: string): C => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];

const INK = hex("#22303c");
const WALL = hex("#f7e3b8");
const WALL2 = hex("#f2d49c");
const FLOOR = hex("#b96f3e");
const FLOOR_D = hex("#9a5527");
const RUG = hex("#a63d40");
const RUG_D = hex("#843034");
const CREAM = hex("#fff6e3");
const TEAL = hex("#17706e");
const TEAL_L = hex("#238982");
const TEAL_D = hex("#0f4f52");
const GOLD = hex("#e9a63c");
const GOLD_L = hex("#f6c15c");
const GOLD_D = hex("#c47a22");
const EAR = hex("#b96a1e");
const MUZZLE = hex("#ffe9bd");
const PINK = hex("#f2a18e");
const RED = hex("#c63b3b");
const FLUFF = hex("#ffffff");
const FLUFF_SH = hex("#d9e4ea");
const BROWN = hex("#5b3a1e");

function setPx(sx: number, sy: number, c: C): void {
  if (sx < 0 || sy < 0 || sx >= S || sy >= S) return;
  const i = (sy * S + sx) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}

// Visit every supersampled pixel in a logical bounding box.
function scan(
  x0: number, y0: number, x1: number, y1: number,
  test: (x: number, y: number) => boolean, c: C,
): void {
  const sx0 = Math.max(0, Math.floor(x0 * SS));
  const sy0 = Math.max(0, Math.floor(y0 * SS));
  const sx1 = Math.min(S - 1, Math.ceil(x1 * SS));
  const sy1 = Math.min(S - 1, Math.ceil(y1 * SS));
  for (let sy = sy0; sy <= sy1; sy++) {
    const y = (sy + 0.5) / SS;
    for (let sx = sx0; sx <= sx1; sx++) {
      const x = (sx + 0.5) / SS;
      if (test(x, y)) setPx(sx, sy, c);
    }
  }
}

function rect(x: number, y: number, w: number, h: number, c: C): void {
  scan(x, y, x + w, y + h, (px, py) => px >= x && px <= x + w && py >= y && py <= y + h, c);
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: C, rot = 0): void {
  const r = Math.max(rx, ry) + 2;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  scan(cx - r, cy - r, cx + r, cy + r, (px, py) => {
    const dx = px - cx;
    const dy = py - cy;
    const lx = dx * cos + dy * sin;
    const ly = -dx * sin + dy * cos;
    return (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1;
  }, c);
}

function circle(cx: number, cy: number, r: number, c: C): void {
  ellipse(cx, cy, r, r, c);
}

// Ring around an ellipse, for cartoon outlines.
function ellipseRing(cx: number, cy: number, rx: number, ry: number, w: number, c: C, rot = 0): void {
  const r = Math.max(rx, ry) + w + 2;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  scan(cx - r, cy - r, cx + r, cy + r, (px, py) => {
    const dx = px - cx;
    const dy = py - cy;
    const lx = dx * cos + dy * sin;
    const ly = -dx * sin + dy * cos;
    const outer = (lx * lx) / ((rx + w / 2) ** 2) + (ly * ly) / ((ry + w / 2) ** 2);
    const inner = (lx * lx) / ((rx - w / 2) ** 2) + (ly * ly) / ((ry - w / 2) ** 2);
    return outer <= 1 && inner >= 1;
  }, c);
}

function capsule(x1: number, y1: number, x2: number, y2: number, w: number, c: C): void {
  const r = w / 2 + 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  scan(
    Math.min(x1, x2) - r, Math.min(y1, y2) - r,
    Math.max(x1, x2) + r, Math.max(y1, y2) + r,
    (px, py) => {
      let t = ((px - x1) * dx + (py - y1) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const qx = x1 + t * dx - px;
      const qy = y1 + t * dy - py;
      return qx * qx + qy * qy <= (w / 2) ** 2;
    }, c,
  );
}

type Pt = [number, number];

function poly(pts: Pt[], c: C): void {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  scan(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (px, py) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
    return inside;
  }, c);
}

function polyStroke(pts: Pt[], w: number, c: C, close = true): void {
  const n = close ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    capsule(a[0], a[1], b[0], b[1], w, c);
  }
}

function roundedRect(x: number, y: number, w: number, h: number, r: number, c: C): void {
  scan(x, y, x + w, y + h, (px, py) => {
    const qx = Math.max(x + r, Math.min(x + w - r, px));
    const qy = Math.max(y + r, Math.min(y + h - r, py));
    const dx = px - qx;
    const dy = py - qy;
    return dx * dx + dy * dy <= r * r;
  }, c);
}

// Thick stroked arc (angles in radians).
function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, c: C): void {
  const steps = Math.max(16, Math.floor(Math.abs(a1 - a0) * Math.max(rx, ry) / 3));
  let prev: Pt | null = null;
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const p: Pt = [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
    if (prev) capsule(prev[0], prev[1], p[0], p[1], w, c);
    prev = p;
  }
}

// Thick stroked cubic bezier.
function bezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt, w: number, c: C): void {
  let prev = p0;
  for (let i = 1; i <= 48; i++) {
    const t = i / 48;
    const u = 1 - t;
    const p: Pt = [
      u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0],
      u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1],
    ];
    capsule(prev[0], prev[1], p[0], p[1], w, c);
    prev = p;
  }
}

// A puff of cushion stuffing: shaded base circles, then white tops.
function cloud(cx: number, cy: number, scale: number): void {
  const lobes: [number, number, number][] = [
    [-46, 8, 30], [-18, -12, 36], [16, -16, 38], [46, 4, 30], [0, 12, 38], [-30, 18, 28], [30, 18, 28],
  ];
  for (const [dx, dy, r] of lobes) {
    circle(cx + dx * scale, cy + (dy + 7) * scale, r * scale, FLUFF_SH);
  }
  for (const [dx, dy, r] of lobes) {
    circle(cx + dx * scale, cy + dy * scale, r * scale, FLUFF);
  }
}

function fluffBit(cx: number, cy: number, rx: number, ry: number, rot: number): void {
  ellipse(cx, cy + 4, rx, ry, FLUFF_SH, rot);
  ellipse(cx, cy, rx, ry, FLUFF, rot);
}

// Stroke-letter font for the speech bubble. Glyphs live in a 0..1 box.
const GLYPHS: Record<string, Pt[][]> = {
  N: [[[0, 1], [0, 0], [1, 1], [1, 0]]],
  E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.78, 0.5]]],
  V: [[[0, 0], [0.5, 1], [1, 0]]],
  R: [
    [[0, 1], [0, 0], [0.72, 0], [0.98, 0.18], [0.98, 0.34], [0.72, 0.52], [0, 0.52]],
    [[0.48, 0.52], [1, 1]],
  ],
  S: [[[0.95, 0.14], [0.7, 0], [0.28, 0], [0.05, 0.18], [0.08, 0.38], [0.4, 0.5], [0.78, 0.58], [0.96, 0.76], [0.8, 0.98], [0.35, 1], [0.05, 0.86]]],
  I: [[[0.5, 0], [0.5, 1]], [[0.12, 0], [0.88, 0]], [[0.12, 1], [0.88, 1]]],
  T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]],
};

function drawText(text: string, cx: number, y: number, gw: number, gh: number, w: number, c: C): void {
  const advance = gw * 1.28;
  const total = advance * text.length - (advance - gw);
  let x = cx - total / 2;
  for (const ch of text) {
    if (ch === ".") {
      circle(x + gw / 2, y + gh - w / 2, w * 0.62, c);
    } else if (GLYPHS[ch]) {
      for (const stroke of GLYPHS[ch]) {
        const pts = stroke.map(([gx, gy]): Pt => [x + gx * gw, y + gy * gh]);
        polyStroke(pts, w, c, false);
      }
    }
    x += advance;
  }
}

function pawPrint(cx: number, cy: number, scale: number, c: C, rot = 0): void {
  ellipse(cx, cy, 17 * scale, 13 * scale, c, rot);
  const toes: [number, number][] = [[-20, -13], [-7, -20], [7, -20], [20, -13]];
  for (const [dx, dy] of toes) {
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    ellipse(cx + (dx * cos - dy * sin) * scale, cy + (dx * sin + dy * cos) * scale, 6.5 * scale, 8.5 * scale, c, rot);
  }
}

function scene(): void {
  // ---- Room ----
  rect(0, 0, W, 770, WALL);
  for (let x = 40; x < W; x += 128) rect(x, 0, 34, 770, WALL2); // wallpaper stripes
  rect(0, 742, W, 30, hex("#e8c88f")); // skirting board
  rect(0, 770, W, W - 770, FLOOR);
  for (let i = 0; i < 7; i++) capsule(0, 806 + i * 34, W, 806 + i * 34, 4, FLOOR_D);
  for (let i = 0; i < 9; i++) capsule(70 + i * 118, 770, 30 + i * 118, W, 4, FLOOR_D);

  // Rug
  ellipse(512, 928, 448, 104, RUG_D);
  ellipse(512, 922, 448, 104, RUG);
  ellipseRing(512, 922, 398, 82, 7, hex("#e5b26a"));
  ellipseRing(512, 922, 330, 60, 5, hex("#e5b26a"));

  // Crooked picture frame, knocked askew by the blast.
  const frame: Pt[] = [[86, 104], [282, 76], [306, 248], [110, 278]];
  poly(frame, BROWN);
  poly([[104, 118], [268, 94], [288, 234], [124, 258]], CREAM);
  pawPrint(196, 182, 1.7, TEAL, 0.18);
  capsule(150, 66, 196, 92, 5, BROWN); // hanging wire, one side slipped

  // ---- Sofa ----
  ellipse(512, 872, 430, 52, hex("#8a4d24")); // floor shadow
  roundedRect(98, 278, 828, 402, 58, TEAL_D); // backrest outline
  roundedRect(112, 292, 800, 388, 50, TEAL);
  for (const x of [312, 512, 712]) capsule(x, 318, x, 560, 7, TEAL_D); // seams
  for (const x of [212, 412, 612, 812]) {
    for (const y of [380, 480]) circle(x, y, 9, TEAL_D); // tuft buttons
  }
  // Seat base and intact side cushions
  roundedRect(176, 636, 672, 168, 34, TEAL_D);
  roundedRect(190, 648, 644, 144, 28, TEAL);
  roundedRect(200, 584, 216, 104, 30, TEAL_D);
  roundedRect(210, 592, 196, 90, 24, TEAL_L);
  roundedRect(608, 584, 216, 104, 30, TEAL_D);
  roundedRect(618, 592, 196, 90, 24, TEAL_L);
  // Arms
  roundedRect(62, 462, 158, 330, 56, TEAL_D);
  roundedRect(76, 476, 130, 302, 48, TEAL);
  ellipse(141, 486, 66, 34, TEAL_L);
  roundedRect(804, 462, 158, 330, 56, TEAL_D);
  roundedRect(818, 476, 130, 302, 48, TEAL);
  ellipse(883, 486, 66, 34, TEAL_L);
  // Legs
  rect(150, 792, 34, 62, BROWN);
  rect(840, 792, 34, 62, BROWN);

  // ---- The exploded centre cushion, behind the dog ----
  // Torn fabric halves leaning away from the blast.
  poly([[356, 618], [468, 548], [446, 626], [492, 676], [428, 724], [352, 700]], TEAL_D);
  poly([[372, 622], [452, 572], [436, 628], [468, 668], [422, 700], [368, 682]], CREAM);
  poly([[668, 618], [556, 548], [578, 626], [532, 676], [596, 724], [672, 700]], TEAL_D);
  poly([[652, 622], [572, 572], [588, 628], [556, 668], [602, 700], [656, 682]], CREAM);
  // A sprung coil, still bouncing.
  polyStroke(
    [[322, 640], [352, 612], [316, 588], [352, 560], [318, 534], [348, 508]],
    9, hex("#8d99a4"), false,
  );
  circle(350, 500, 13, hex("#8d99a4"));

  // Stuffing mound the dog is enthroned on.
  cloud(392, 668, 1.15);
  cloud(632, 668, 1.15);
  cloud(512, 700, 1.35);
  cloud(300, 712, 0.95);
  cloud(724, 712, 0.95);

  // ---- Tail, wagging with total innocence ----
  bezier([636, 726], [760, 724], [826, 648], [812, 556], 58, GOLD_D);
  bezier([636, 726], [752, 718], [812, 646], [800, 566], 42, GOLD);
  ellipse(804, 562, 25, 40, GOLD_L, 0.3);
  arc(852, 560, 46, 70, -1.15, 0.5, 8, GOLD_D); // wag motion
  arc(876, 560, 46, 70, -1.05, 0.42, 8, GOLD_D);

  // ---- Dog body, sitting proudly ----
  ellipse(372, 764, 112, 88, GOLD_D, 0.25); // haunches
  ellipse(652, 764, 112, 88, GOLD_D, -0.25);
  ellipse(372, 756, 102, 80, GOLD, 0.25);
  ellipse(652, 756, 102, 80, GOLD, -0.25);
  ellipse(512, 648, 178, 196, GOLD); // torso
  ellipseRing(512, 648, 178, 196, 7, GOLD_D);
  ellipse(512, 686, 108, 148, MUZZLE); // chest
  // Chest fluff zigzag
  poly([[452, 588], [486, 626], [512, 592], [538, 626], [572, 588], [560, 650], [464, 650]], MUZZLE);

  // Planted front leg (viewer left)
  capsule(452, 606, 446, 824, 76, GOLD_D);
  capsule(452, 606, 446, 824, 62, GOLD);
  capsule(419, 648, 416, 818, 6, GOLD_D);
  capsule(485, 648, 478, 818, 6, GOLD_D);
  ellipse(446, 846, 64, 34, GOLD_L);
  ellipseRing(446, 846, 64, 34, 6, GOLD_D);
  capsule(424, 828, 424, 856, 6, GOLD_D); // toes
  capsule(452, 830, 452, 858, 6, GOLD_D);
  capsule(480, 828, 480, 856, 6, GOLD_D);

  // The raised front leg is drawn later, over the ear, so its paw reads clearly.

  // Hind paws peeking out of the fluff
  ellipse(330, 848, 66, 32, GOLD_L, 0.15);
  ellipseRing(330, 848, 66, 32, 6, GOLD_D, 0.15);
  ellipse(694, 848, 66, 32, GOLD_L, -0.15);
  ellipseRing(694, 848, 66, 32, 6, GOLD_D, -0.15);

  // Collar and tag
  arc(512, 512, 128, 92, 0.35, Math.PI - 0.35, 30, RED);
  circle(512, 604, 24, hex("#e8b33c"));
  ellipseRing(512, 604, 24, 24, 5, hex("#b9821e"));
  pawPrint(512, 606, 0.55, hex("#b9821e"));

  // ---- Head ----
  ellipse(358, 438, 64, 150, EAR, 0.22); // ears
  ellipse(666, 438, 64, 150, EAR, -0.22);
  ellipse(366, 452, 38, 112, GOLD_D, 0.22);
  ellipse(658, 452, 38, 112, GOLD_D, -0.22);
  ellipse(512, 404, 178, 160, GOLD);
  ellipseRing(512, 404, 178, 160, 7, GOLD_D);
  ellipse(512, 330, 118, 62, GOLD_L); // forehead light
  // Gentle cheek shading
  ellipse(392, 500, 44, 58, GOLD_L, 0.35);
  ellipse(632, 500, 44, 58, GOLD_L, -0.35);

  // Muzzle, nose, smug mouth
  ellipse(512, 482, 108, 74, MUZZLE);
  ellipse(512, 448, 44, 30, INK);
  ellipse(496, 438, 14, 8, hex("#5a6b78"));
  capsule(512, 476, 512, 498, 7, BROWN);
  bezier([512, 498], [478, 524], [448, 518], [436, 500], 8, BROWN); // calm left mouth
  bezier([512, 498], [548, 526], [584, 520], [596, 496], 8, BROWN); // smirk lifting right
  capsule(596, 496, 606, 484, 8, BROWN); // smirk tick
  ellipse(406, 486, 30, 17, PINK); // blush
  ellipse(618, 486, 30, 17, PINK);

  // Eyes glancing sideways, away from the evidence.
  for (const ex of [444, 580]) {
    ellipse(ex, 392, 31, 37, FLUFF);
    ellipseRing(ex, 392, 31, 37, 6, BROWN);
    circle(ex - 13, 386, 16, hex("#7a4a1c")); // iris, slid left
    circle(ex - 13, 386, 9, INK);
    circle(ex - 18, 379, 4.5, FLUFF);
    arc(ex, 384, 33, 38, Math.PI * 1.08, Math.PI * 1.92, 9, BROWN); // upper lid
  }
  // Raised, innocent eyebrows
  arc(444, 338, 40, 24, Math.PI * 1.12, Math.PI * 1.88, 10, EAR);
  arc(580, 338, 40, 24, Math.PI * 1.12, Math.PI * 1.88, 10, EAR);

  // The raised denial paw, drawn over the ear so the gesture reads clearly.
  capsule(612, 636, 748, 462, 74, GOLD_D);
  capsule(612, 636, 748, 462, 60, GOLD);
  ellipse(762, 414, 52, 62, GOLD_L, -0.1);
  ellipseRing(762, 414, 52, 62, 6, GOLD_D, -0.1);
  ellipse(762, 438, 25, 20, hex("#a85f4d"));
  for (const [dx, dy] of [[-32, -30], [-11, -43], [11, -43], [32, -30]] as [number, number][]) {
    ellipse(762 + dx, 414 + dy, 10, 13, hex("#a85f4d"));
  }

  // ---- Fluff everywhere: the evidence ----
  cloud(452, 252, 0.72); // a wig of stuffing on the head
  fluffBit(620, 282, 34, 20, 0.5);
  fluffBit(344, 560, 30, 18, -0.4); // caught on the ear
  fluffBit(560, 430, 16, 10, 0.3); // one speck on the cheek
  // Foreground drift burying the seat and spilling to the floor
  cloud(258, 764, 1.0);
  cloud(766, 764, 1.0);
  cloud(392, 830, 0.95);
  cloud(632, 830, 0.95);
  cloud(512, 864, 0.78);
  cloud(196, 852, 0.85);
  cloud(828, 852, 0.85);
  cloud(316, 906, 0.8);
  cloud(708, 906, 0.8);
  // Airborne bits still settling
  const airborne: [number, number, number, number, number][] = [
    [238, 420, 30, 17, 0.4], [286, 330, 22, 13, -0.5], [782, 352, 26, 15, 0.6],
    [836, 448, 32, 18, -0.3], [196, 560, 24, 14, 0.2], [880, 612, 24, 14, 0.5],
    [404, 168, 24, 14, -0.4], [640, 150, 20, 12, 0.3], [150, 688, 28, 16, -0.2],
    [902, 724, 28, 16, 0.4],
  ];
  for (const [x, y, rx, ry, rot] of airborne) fluffBit(x, y, rx, ry, rot);
  // A scrap of teal fabric sailing away, with motion lines
  poly([[252, 238], [316, 214], [330, 262], [276, 288], [246, 266]], TEAL);
  poly([[266, 242], [306, 228], [314, 254], [282, 270]], TEAL_L);
  capsule(214, 252, 160, 268, 7, GOLD_D);
  capsule(222, 282, 172, 304, 7, GOLD_D);
  // Torn cushion halves flung to either side, jagged burst edges facing in.
  poly([[196, 688], [250, 652], [316, 650], [292, 692], [330, 720], [294, 748], [322, 778], [232, 786], [188, 744]], TEAL_D);
  poly([[210, 692], [256, 666], [300, 664], [282, 694], [310, 718], [282, 742], [302, 764], [238, 770], [204, 738]], TEAL);
  poly([[300, 664], [282, 694], [310, 718], [282, 742], [302, 764], [276, 766], [258, 742], [284, 718], [258, 694], [276, 668]], CREAM);
  poly([[828, 688], [774, 652], [708, 650], [732, 692], [694, 720], [730, 748], [702, 778], [792, 786], [836, 744]], TEAL_D);
  poly([[814, 692], [768, 666], [724, 664], [742, 694], [714, 718], [742, 742], [722, 764], [786, 770], [820, 738]], TEAL);
  poly([[724, 664], [742, 694], [714, 718], [742, 742], [722, 764], [748, 766], [766, 742], [740, 718], [766, 694], [748, 668]], CREAM);

  // Paw prints trailing through the spilled fluff, leading nowhere, allegedly.
  pawPrint(300, 946, 1.0, hex("#e8dcc4"), 0.5);
  pawPrint(412, 972, 1.0, hex("#e8dcc4"), 0.2);
  pawPrint(624, 972, 1.0, hex("#e8dcc4"), -0.2);

  // A slightly crooked halo of innocence, hovering over the stuffing wig.
  ellipseRing(448, 196, 74, 20, 11, hex("#f2c94c"), -0.1);
  ellipseRing(448, 196, 74, 20, 4, hex("#ffe29a"), -0.1);

  // ---- Speech bubble: the denial itself ----
  poly([[676, 196], [618, 316], [742, 214]], FLUFF); // tail
  capsule(676, 196, 618, 316, 7, INK);
  capsule(618, 316, 742, 214, 7, INK);
  roundedRect(658, 50, 312, 176, 44, INK);
  roundedRect(666, 58, 296, 160, 38, FLUFF);
  drawText("NEVER", 814, 86, 35, 50, 12, INK);
  drawText("SEEN IT.", 814, 152, 26, 42, 10, INK);
}

// ---- PNG encoding (stdlib zlib + hand-rolled CRC32) ----
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function encodePng(): Uint8Array {
  // Downsample the supersampled canvas by box averaging.
  const raw = new Uint8Array(W * (1 + W * 3));
  for (let y = 0; y < W; y++) {
    const rowStart = y * (1 + W * 3);
    raw[rowStart] = 0; // filter: none
    for (let x = 0; x < W; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let dy = 0; dy < SS; dy++) {
        for (let dx = 0; dx < SS; dx++) {
          const i = ((y * SS + dy) * S + (x * SS + dx)) * 3;
          r += buf[i];
          g += buf[i + 1];
          b += buf[i + 2];
        }
      }
      const o = rowStart + 1 + x * 3;
      raw[o] = Math.round(r / (SS * SS));
      raw[o + 1] = Math.round(g / (SS * SS));
      raw[o + 2] = Math.round(b / (SS * SS));
    }
  }
  const ihdr = new Uint8Array(13);
  const hv = new DataView(ihdr.buffer);
  hv.setUint32(0, W);
  hv.setUint32(4, W);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", new Uint8Array(0)),
  ];
  const total = parts.reduce((n, p) => n + p.length, 0);
  const png = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    png.set(part, offset);
    offset += part.length;
  }
  return png;
}

scene();
const png = encodePng();

// Gate validation, exactly as the sealed scorer states it:
// a whole PNG, 1024 by 1024, at most 1 MiB.
const MAX_BYTES = 1048576;
if (png.length > MAX_BYTES) {
  throw new Error(`entry.png is ${png.length} bytes, over the ${MAX_BYTES} byte gate`);
}
const sig = [137, 80, 78, 71, 13, 10, 26, 10];
for (let i = 0; i < sig.length; i++) {
  if (png[i] !== sig[i]) throw new Error("entry.png is missing its PNG signature");
}
const ihdrView = new DataView(png.buffer, png.byteOffset + 16, 8);
if (ihdrView.getUint32(0) !== 1024 || ihdrView.getUint32(4) !== 1024) {
  throw new Error("entry.png is not 1024 by 1024");
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR || import.meta.dirname;
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log(`wrote entry.png: 1024x1024, ${png.length} bytes (gate: at most ${MAX_BYTES})`);
