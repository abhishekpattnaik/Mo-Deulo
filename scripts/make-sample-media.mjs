/**
 * Draws the sample pictures used by the sample posts and sample accounts.
 *
 *   node scripts/make-sample-media.mjs
 *
 * They are illustrations drawn here from shapes, not photographs, so there is
 * nothing to license. The output (apps/api/db/sample-media) is committed, and
 * this only needs running again to change the pictures. It uses the `sharp`
 * image library that is installed with Next.js.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fromWeb = createRequire(join(root, "apps/web/package.json"));
const sharp = createRequire(fromWeb.resolve("next/package.json"))("sharp");
const OUT = join(root, "apps/api/db/sample-media");
const SIZE = 640, AVATAR = 256, QUALITY = 82;

// ---- Small drawing helpers. Everything is drawn on a 1000 x 1000 board. ----
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a, b) => a + rnd() * (b - a);
const pick = (list) => list[Math.floor(rnd() * list.length)];
let uid = 0;
const id = (p) => `${p}${++uid}`;

const linear = (stops, x2 = 0, y2 = 1) => {
  const name = id("g");
  return { def: `<linearGradient id="${name}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`, fill: `url(#${name})` };
};
const radial = (stops, cx = 0.5, cy = 0.5, r = 0.5) => {
  const name = id("r");
  return { def: `<radialGradient id="${name}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`, fill: `url(#${name})` };
};
const defs = [];
const use = (g) => (defs.push(g.def), g.fill);
const rect = (x, y, w, h, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const circle = (x, y, r, fill, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const ellipse = (x, y, rx, ry, fill, extra = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
const group = (inner, transform = "", extra = "") => `<g transform="${transform}" ${extra}>${inner}</g>`;
const glow = (x, y, r, colour, strength = 0.9) => circle(x, y, r, use(radial([[0, colour, strength], [0.35, colour, strength * 0.45], [1, colour, 0]])));
const ring = (n, draw) => Array.from({ length: n }, (_, i) => draw(i, (360 / n) * i)).join("");
/** Petals around a point. */
const petals = (x, y, n, length, width, fill, offset = 0, extra = "") =>
  ring(n, (_, angle) => `<ellipse cx="${x}" cy="${y - length / 2}" rx="${width / 2}" ry="${length / 2}" fill="${fill}" transform="rotate(${angle + offset} ${x} ${y})" ${extra}/>`);
const marigold = (x, y, r, tones = ["#E8590C", "#F59F00", "#FFD43B"]) =>
  petals(x, y, 14, r * 2, r * 0.62, tones[0]) + petals(x, y, 12, r * 1.5, r * 0.5, tones[1], 13) + petals(x, y, 9, r, r * 0.4, tones[2], 5) + circle(x, y, r * 0.2, tones[0]);
const lotus = (x, y, r, tones = ["#F06595", "#F783AC", "#FFDEEB"]) =>
  [[-62, 0.9, 0], [62, 0.9, 0], [-38, 1, 1], [38, 1, 1], [-16, 1.08, 2], [16, 1.08, 2], [0, 1.15, 2]].map(([a, k, t]) =>
    path(`M ${x} ${y} C ${x - r * 0.42} ${y - r * 0.5 * k}, ${x - r * 0.2} ${y - r * 0.95 * k}, ${x} ${y - r * 1.15 * k} C ${x + r * 0.2} ${y - r * 0.95 * k}, ${x + r * 0.42} ${y - r * 0.5 * k}, ${x} ${y} Z`, tones[t], `transform="rotate(${a} ${x} ${y})"`)).join("");
const diya = (x, y, s, lit = true) =>
  (lit ? glow(x, y - 62 * s, 210 * s, "#FFB347", 0.85) : "")
  + path(`M ${x - 70 * s} ${y - 10 * s} Q ${x} ${y + 62 * s} ${x + 70 * s} ${y - 10 * s} Q ${x + 92 * s} ${y - 22 * s} ${x + 96 * s} ${y - 34 * s} Q ${x} ${y + 4 * s} ${x - 70 * s} ${y - 10 * s} Z`, "#8A3B12")
  + ellipse(x, y - 12 * s, 68 * s, 13 * s, "#C4601C") + ellipse(x, y - 12 * s, 52 * s, 8 * s, "#F2B544")
  + (lit ? path(`M ${x} ${y - 112 * s} C ${x + 30 * s} ${y - 70 * s}, ${x + 22 * s} ${y - 20 * s}, ${x} ${y - 16 * s} C ${x - 22 * s} ${y - 20 * s}, ${x - 30 * s} ${y - 70 * s}, ${x} ${y - 112 * s} Z`, "#FFD43B")
    + path(`M ${x} ${y - 78 * s} C ${x + 14 * s} ${y - 52 * s}, ${x + 10 * s} ${y - 26 * s}, ${x} ${y - 22 * s} C ${x - 10 * s} ${y - 26 * s}, ${x - 14 * s} ${y - 52 * s}, ${x} ${y - 78 * s} Z`, "#FFF9DB") : "");
/** A temple in the Kalinga style: a tall curved tower beside a stepped hall. */
const temple = (x, base, s, fill, flag = "#F03E3E") => {
  const tower = `M ${x - 110 * s} ${base} L ${x - 110 * s} ${base - 150 * s} C ${x - 108 * s} ${base - 420 * s}, ${x - 70 * s} ${base - 560 * s}, ${x - 46 * s} ${base - 600 * s} L ${x + 46 * s} ${base - 600 * s} C ${x + 70 * s} ${base - 560 * s}, ${x + 108 * s} ${base - 420 * s}, ${x + 110 * s} ${base - 150 * s} L ${x + 110 * s} ${base} Z`;
  const steps = Array.from({ length: 7 }, (_, i) => rect(x - (360 - i * 26) * s, base - (170 + i * 30) * s, (230 - i * 52 + i * 26) * s, 30 * s, fill)).join("");
  return path(tower, fill) + ellipse(x, base - 612 * s, 62 * s, 22 * s, fill) + rect(x - 22 * s, base - 660 * s, 44 * s, 40 * s, fill) + circle(x, base - 672 * s, 20 * s, fill)
    + rect(x - 3 * s, base - 790 * s, 6 * s, 110 * s, fill) + path(`M ${x + 3 * s} ${base - 790 * s} L ${x + 84 * s} ${base - 768 * s} L ${x + 3 * s} ${base - 742 * s} Z`, flag)
    + rect(x - 372 * s, base - 170 * s, 250 * s, 170 * s, fill) + steps + rect(x - 255 * s, base - 410 * s, 16 * s, 34 * s, fill) + circle(x - 247 * s, base - 418 * s, 12 * s, fill)
    + rect(x - 400 * s, base - 14 * s, 540 * s, 14 * s, fill);
};
const palm = (x, base, h, fill) =>
  path(`M ${x - 6} ${base} Q ${x + 14} ${base - h / 2} ${x} ${base - h} L ${x + 10} ${base - h} Q ${x + 26} ${base - h / 2} ${x + 8} ${base} Z`, fill)
  + ring(7, (i) => { const a = -200 + i * 36; const rad = (a * Math.PI) / 180; return path(`M ${x + 5} ${base - h} Q ${x + 5 + Math.cos(rad) * 60} ${base - h + Math.sin(rad) * 60 - 26} ${x + 5 + Math.cos(rad) * 118} ${base - h + Math.sin(rad) * 80 + 26} Q ${x + 5 + Math.cos(rad) * 60} ${base - h + Math.sin(rad) * 44} ${x + 5} ${base - h} Z`, fill); });
const birds = (colour) => Array.from({ length: 6 }, () => { const x = between(120, 880), y = between(110, 330), w = between(14, 26); return `<path d="M ${x - w} ${y} q ${w / 2} ${-w / 2} ${w} 0 q ${w / 2} ${-w / 2} ${w} 0" fill="none" stroke="${colour}" stroke-width="3.5" stroke-linecap="round"/>`; }).join("");
const stars = (n, maxY = 520) => Array.from({ length: n }, () => circle(between(0, 1000), between(0, maxY), between(1.2, 3.4), "#FFF9DB", `opacity="${between(0.35, 0.95).toFixed(2)}"`)).join("");
const bokeh = (n, colours) => Array.from({ length: n }, () => glow(between(0, 1000), between(0, 1000), between(30, 110), pick(colours), between(0.15, 0.5))).join("");
const bell = (x, top, s, colour = "#E0A526", dark = "#9A6A0B") =>
  rect(x - 2 * s, top, 4 * s, 90 * s, dark) + path(`M ${x - 52 * s} ${top + 200 * s} C ${x - 52 * s} ${top + 120 * s}, ${x - 34 * s} ${top + 88 * s}, ${x} ${top + 86 * s} C ${x + 34 * s} ${top + 88 * s}, ${x + 52 * s} ${top + 120 * s}, ${x + 52 * s} ${top + 200 * s} Z`, colour)
  + rect(x - 62 * s, top + 194 * s, 124 * s, 16 * s, dark, `rx="${8 * s}"`) + circle(x, top + 224 * s, 13 * s, dark) + path(`M ${x - 30 * s} ${top + 190 * s} C ${x - 30 * s} ${top + 130 * s}, ${x - 22 * s} ${top + 104 * s}, ${x - 6 * s} ${top + 98 * s}`, "none", `stroke="#FFE8A3" stroke-width="${7 * s}" stroke-linecap="round" opacity="0.7"`);
const kalash = (x, base, s) =>
  ring(5, (i) => path(`M ${x} ${base - 250 * s} Q ${x + (i - 2) * 46 * s} ${base - 330 * s} ${x + (i - 2) * 72 * s} ${base - 400 * s + Math.abs(i - 2) * 26 * s} Q ${x + (i - 2) * 26 * s} ${base - 320 * s} ${x} ${base - 250 * s} Z`, i % 2 ? "#2F9E44" : "#37B24D"))
  + ellipse(x, base - 300 * s, 62 * s, 74 * s, "#8D5524") + path(`M ${x - 30 * s} ${base - 352 * s} q ${30 * s} ${-44 * s} ${60 * s} 0`, "#6F4118")
  + path(`M ${x - 150 * s} ${base - 110 * s} C ${x - 160 * s} ${base - 10 * s}, ${x - 70 * s} ${base}, ${x} ${base} C ${x + 70 * s} ${base}, ${x + 160 * s} ${base - 10 * s}, ${x + 150 * s} ${base - 110 * s} C ${x + 140 * s} ${base - 190 * s}, ${x + 78 * s} ${base - 206 * s}, ${x + 70 * s} ${base - 236 * s} L ${x - 70 * s} ${base - 236 * s} C ${x - 78 * s} ${base - 206 * s}, ${x - 140 * s} ${base - 190 * s}, ${x - 150 * s} ${base - 110 * s} Z`, use(linear([[0, "#F2B544"], [0.5, "#D98B1E"], [1, "#A65F0D"]], 1, 0)))
  + rect(x - 84 * s, base - 252 * s, 168 * s, 22 * s, "#B8730F", `rx="${10 * s}"`) + rect(x - 150 * s, base - 128 * s, 300 * s, 16 * s, "#C92A2A", 'opacity="0.9"')
  + ring(7, (i) => circle(x - 114 * s + i * 38 * s, base - 84 * s, 9 * s, "#FFF3BF")) + path(`M ${x - 110 * s} ${base - 150 * s} C ${x - 120 * s} ${base - 80 * s}, ${x - 90 * s} ${base - 36 * s}, ${x - 60 * s} ${base - 24 * s}`, "none", `stroke="#FFE8A3" stroke-width="${9 * s}" stroke-linecap="round" opacity="0.55"`);
const flame = (x, y, s) => glow(x, y - 60 * s, 260 * s, "#FF922B", 0.9)
  + path(`M ${x} ${y - 190 * s} C ${x + 70 * s} ${y - 90 * s}, ${x + 46 * s} ${y}, ${x} ${y} C ${x - 46 * s} ${y}, ${x - 70 * s} ${y - 90 * s}, ${x} ${y - 190 * s} Z`, "#FF922B")
  + path(`M ${x} ${y - 140 * s} C ${x + 44 * s} ${y - 70 * s}, ${x + 30 * s} ${y - 6 * s}, ${x} ${y - 4 * s} C ${x - 30 * s} ${y - 6 * s}, ${x - 44 * s} ${y - 70 * s}, ${x} ${y - 140 * s} Z`, "#FFD43B")
  + path(`M ${x} ${y - 84 * s} C ${x + 20 * s} ${y - 44 * s}, ${x + 14 * s} ${y - 10 * s}, ${x} ${y - 8 * s} C ${x - 14 * s} ${y - 10 * s}, ${x - 20 * s} ${y - 44 * s}, ${x} ${y - 84 * s} Z`, "#FFF9DB");
const vignette = () => rect(0, 0, 1000, 1000, use(radial([[0.55, "#000", 0], [1, "#000", 0.38]], 0.5, 0.5, 0.75)));
const grain = (colour, n = 260) => Array.from({ length: n }, () => circle(between(0, 1000), between(0, 1000), between(0.8, 2.2), colour, `opacity="${between(0.05, 0.2).toFixed(2)}"`)).join("");

// ---- Scenes ----
const SKIES = {
  sunrise: { sky: [[0, "#3B1C5A"], [0.4, "#C2410C"], [0.72, "#FDBA74"], [1, "#FEF3C7"]], sun: "#FFF3BF", land: "#2B120A", far: "#7A2E0E", birds: "#2B120A", stars: 0 },
  golden: { sky: [[0, "#F59E0B"], [0.5, "#FDBA74"], [1, "#FFF7ED"]], sun: "#FFFFFF", land: "#4A1D0B", far: "#B45309", birds: "#4A1D0B", stars: 0 },
  dusk: { sky: [[0, "#1E1B4B"], [0.45, "#7C2D92"], [0.8, "#F472B6"], [1, "#FDBA74"]], sun: "#FFE4B5", land: "#170B2B", far: "#4C1D6B", birds: "#170B2B", stars: 40 },
  night: { sky: [[0, "#050B24"], [0.6, "#132B5E"], [1, "#274690"]], sun: "#F8F9FA", land: "#030712", far: "#0B1B45", birds: "none", stars: 140 },
};
function templeScene(name, x = 560) {
  const p = SKIES[name];
  const night = name === "night";
  return rect(0, 0, 1000, 1000, use(linear(p.sky))) + stars(p.stars)
    + glow(night ? 760 : 330, night ? 200 : 640, night ? 240 : 420, p.sun, night ? 0.5 : 0.95) + circle(night ? 760 : 330, night ? 200 : 640, night ? 62 : 96, p.sun)
    + path("M 0 800 Q 180 700 360 770 T 700 740 T 1000 780 L 1000 1000 L 0 1000 Z", p.far, 'opacity="0.75"')
    + (p.birds === "none" ? "" : birds(p.birds))
    + temple(x, 850, 0.95, p.land, night ? "#FFD43B" : "#E03131")
    + palm(110, 860, 330, p.land) + palm(196, 870, 240, p.land) + palm(900, 866, 300, p.land)
    + rect(0, 846, 1000, 154, p.land)
    + (night || name === "dusk" ? ring(9, (i) => glow(120 + i * 96, 880 + (i % 2) * 34, 46, "#FFB347", 0.9) + circle(120 + i * 96, 880 + (i % 2) * 34, 5, "#FFF3BF")) : "")
    + vignette();
}
function diyaScene(bg, tints) {
  return rect(0, 0, 1000, 1000, use(radial([[0, bg[0]], [1, bg[1]]], 0.5, 0.62, 0.8))) + bokeh(22, tints)
    + ellipse(500, 880, 620, 150, "#000", 'opacity="0.28"')
    + diya(230, 600, 0.9) + diya(760, 570, 0.85) + diya(500, 500, 0.7) + diya(330, 800, 1.35) + diya(690, 810, 1.25)
    + petals(500, 900, 10, 70, 26, "#F59F00", 0, 'opacity="0.9"') + circle(120, 880, 16, "#E8590C") + circle(880, 900, 13, "#F59F00") + vignette();
}
function thaliScene(cloth, accent) {
  const bowl = (x, y, r, food) => circle(x, y, r, "#B8730F") + circle(x, y, r * 0.86, "#F2B544") + circle(x, y, r * 0.72, food) + ellipse(x - r * 0.2, y - r * 0.25, r * 0.3, r * 0.14, "#FFF", 'opacity="0.35"');
  const leaf = path("M 500 110 C 880 130, 930 520, 900 880 C 700 940, 300 940, 100 880 C 70 520, 120 130, 500 110 Z", use(linear([[0, "#2F9E44"], [1, "#1B6E32"]])))
    + ring(9, (i) => `<path d="M 500 150 Q ${200 + i * 75} 500 ${150 + i * 88} 880" fill="none" stroke="#8CE99A" stroke-width="4" opacity="0.4"/>`);
  return rect(0, 0, 1000, 1000, use(linear([[0, cloth[0]], [1, cloth[1]]], 1, 1)))
    + ring(12, (i) => rect(0, i * 84, 1000, 10, accent, 'opacity="0.18"')) + ellipse(520, 560, 430, 430, "#000", 'opacity="0.2"') + leaf
    + circle(500, 520, 300, "#B8730F") + circle(500, 520, 284, use(radial([[0, "#FFE8A3"], [0.8, "#E0A526"], [1, "#B8730F"]])))
    + bowl(400, 420, 78, "#FFF8E1") + bowl(610, 430, 70, "#E67700") + bowl(380, 620, 66, "#F8F0D8") + bowl(620, 630, 74, "#7B3F00")
    + ring(5, (i) => circle(470 + i * 16, 500 + (i % 2) * 26, 30, "#F59F00") + circle(462 + i * 16, 492 + (i % 2) * 26, 9, "#FFE066", 'opacity="0.7"'))
    + path("M 470 700 q 60 -50 130 20 q -70 30 -130 -20 Z", "#FFE066") + path("M 470 700 q 60 -50 130 20", "none", 'stroke="#C9A227" stroke-width="5"')
    + marigold(170, 190, 56) + marigold(850, 820, 62) + marigold(830, 170, 40, ["#C92A2A", "#F03E3E", "#FFA8A8"]) + lotus(150, 880, 70)
    + diya(880, 520, 0.55) + vignette();
}
function rangoliScene(floor, tones) {
  const c = 500;
  return rect(0, 0, 1000, 1000, use(radial([[0, floor[0]], [1, floor[1]]], 0.5, 0.5, 0.75))) + grain("#000")
    + petals(c, c, 16, 440, 120, tones[0]) + petals(c, c, 16, 380, 84, tones[1], 11.25)
    + circle(c, c, 300, tones[2]) + petals(c, c, 12, 290, 90, tones[3], 15) + petals(c, c, 12, 230, 56, "#FFF9DB", 0)
    + circle(c, c, 150, tones[0]) + petals(c, c, 8, 140, 56, tones[4], 22.5) + circle(c, c, 52, "#FFF9DB") + circle(c, c, 26, tones[1])
    + ring(16, (_, a) => circle(c + Math.cos((a * Math.PI) / 180) * 322, c + Math.sin((a * Math.PI) / 180) * 322, 12, "#FFF9DB"))
    + ring(8, (_, a) => { const x = c + Math.cos(((a + 22.5) * Math.PI) / 180) * 452, y = c + Math.sin(((a + 22.5) * Math.PI) / 180) * 452; return diya(x, y + 20, 0.42); })
    + vignette();
}
function ghatScene(night) {
  const sky = night ? [[0, "#0B1437"], [1, "#3B2A6B"]] : [[0, "#7C2D12"], [0.55, "#F97316"], [1, "#FDE68A"]];
  const water = night ? [[0, "#3B2A6B"], [1, "#050B24"]] : [[0, "#FDBA74"], [1, "#7C2D12"]];
  const dark = night ? "#050B24" : "#3A1408";
  return rect(0, 0, 1000, 520, use(linear(sky))) + (night ? stars(110, 480) + circle(220, 170, 56, "#F8F9FA") + glow(220, 170, 200, "#F8F9FA", 0.4) : glow(640, 500, 420, "#FFF3BF", 0.95) + circle(640, 500, 90, "#FFF9DB"))
    + temple(330, 520, 0.42, dark) + temple(840, 520, 0.3, dark) + rect(0, 506, 1000, 20, dark)
    + rect(0, 520, 1000, 480, use(linear(water)))
    + ring(16, (i) => rect(between(0, 900), 540 + i * 28, between(60, 240), 4, night ? "#A5B4FC" : "#FFF3BF", `opacity="${between(0.15, 0.5).toFixed(2)}" rx="2"`))
    + ring(11, () => { const x = between(60, 940), y = between(600, 950), s = 0.28 + ((y - 600) / 350) * 0.5; return ellipse(x, y + 6, 70 * s, 14 * s, "#000", 'opacity="0.25"') + petals(x, y, 8, 60 * s, 30 * s, "#F06595") + diya(x, y, s * 0.8); })
    + vignette();
}
function bellScene(wall, arch) {
  const garland = (y, sag, tones) => ring(15, (i) => { const t = i / 14; return marigold(60 + t * 880, y + Math.sin(t * Math.PI) * sag, 34, tones); });
  return rect(0, 0, 1000, 1000, use(linear([[0, wall[0]], [1, wall[1]]]))) + grain("#000", 200)
    + path("M 120 1000 L 120 430 C 120 150, 880 150, 880 430 L 880 1000 Z", use(linear([[0, arch[0]], [1, arch[1]]])))
    + glow(500, 720, 420, "#FFB347", 0.8)
    + path("M 120 1000 L 120 430 C 120 150, 880 150, 880 430 L 880 1000", "none", 'stroke="#E0A526" stroke-width="18"')
    + bell(280, 160, 1.05) + bell(500, 110, 1.35) + bell(720, 160, 1.05)
    + garland(70, 110, ["#E8590C", "#F59F00", "#FFD43B"]) + garland(40, 60, ["#C92A2A", "#F03E3E", "#FFA8A8"])
    + diya(330, 900, 0.9) + diya(670, 900, 0.9) + diya(500, 840, 0.7) + vignette();
}
function kalashScene(bg, pattern) {
  return rect(0, 0, 1000, 1000, use(radial([[0, bg[0]], [1, bg[1]]], 0.5, 0.45, 0.8)))
    + group(petals(500, 470, 24, 760, 70, pattern, 0, 'opacity="0.22"') + petals(500, 470, 24, 560, 50, "#FFF", 7.5, 'opacity="0.12"'))
    + ellipse(500, 880, 330, 60, "#000", 'opacity="0.3"') + kalash(500, 870, 1.15)
    + marigold(170, 860, 60) + marigold(840, 850, 66) + marigold(260, 920, 40, ["#C92A2A", "#F03E3E", "#FFA8A8"]) + marigold(750, 930, 38, ["#C92A2A", "#F03E3E", "#FFA8A8"])
    + diya(110, 720, 0.5) + diya(900, 710, 0.5) + vignette();
}
function beachScene() {
  return rect(0, 0, 1000, 560, use(linear([[0, "#FB7185"], [0.5, "#FDBA74"], [1, "#FEF9C3"]]))) + glow(500, 540, 460, "#FFFFFF", 0.95) + circle(500, 540, 110, "#FFFBEB")
    + birds("#7C2D12") + temple(830, 560, 0.2, "#7C2D12")
    + rect(0, 556, 1000, 240, use(linear([[0, "#FDBA74"], [0.3, "#38BDF8"], [1, "#0E7490"]])))
    + ring(7, (i) => path(`M 0 ${620 + i * 26} Q 250 ${596 + i * 26} 500 ${620 + i * 26} T 1000 ${620 + i * 26}`, "none", `stroke="#FFF" stroke-width="5" opacity="${0.2 + i * 0.07}"`))
    + path("M 0 790 Q 300 730 560 790 T 1000 770 L 1000 1000 L 0 1000 Z", use(linear([[0, "#F6D7A7"], [1, "#D9A066"]])))
    + path("M 0 790 Q 300 730 560 790 T 1000 770", "none", 'stroke="#FFF" stroke-width="12" opacity="0.8"') + grain("#7C2D12", 300)
    + group(temple(420, 960, 0.28, "#C68642", "#E03131"), "", 'opacity="0.95"') + vignette();
}
function lotusScene(water, tones) {
  const pad = (x, y, r) => path(`M ${x} ${y} L ${x + r} ${y - r * 0.18} A ${r} ${r * 0.42} 0 1 1 ${x + r * 0.86} ${y + r * 0.2} Z`, "#2B8A3E") + ellipse(x - r * 0.1, y, r * 0.6, r * 0.22, "#51CF66", 'opacity="0.35"');
  return rect(0, 0, 1000, 1000, use(linear([[0, water[0]], [1, water[1]]])))
    + ring(14, (i) => ellipse(between(0, 1000), 60 + i * 70, between(120, 320), 5, "#FFF", `opacity="${between(0.05, 0.2).toFixed(2)}"`))
    + pad(200, 330, 150) + pad(790, 260, 120) + pad(840, 760, 170) + pad(170, 800, 140) + pad(520, 640, 230)
    + lotus(790, 250, 90, tones) + lotus(190, 780, 110, tones) + ellipse(500, 640, 150, 34, "#000", 'opacity="0.2"') + lotus(500, 640, 240, tones)
    + circle(500, 560, 26, "#FFD43B") + glow(500, 480, 320, "#FFF", 0.25) + vignette();
}
function rathScene(dusk) {
  const sky = dusk ? [[0, "#4C1D95"], [0.6, "#DB2777"], [1, "#FDBA74"]] : [[0, "#0EA5E9"], [0.7, "#BAE6FD"], [1, "#FEF9C3"]];
  const wheel = (x) => circle(x, 800, 86, "#5C2A0E") + circle(x, 800, 66, "#F2B544") + ring(8, (_, a) => rect(x - 5, 738, 10, 124, "#5C2A0E", `transform="rotate(${a} ${x} 800)"`)) + circle(x, 800, 18, "#5C2A0E");
  const tier = (y, w, h, fill) => path(`M ${500 - w / 2} ${y} L ${500 - w / 2 + 26} ${y - h} L ${500 + w / 2 - 26} ${y - h} L ${500 + w / 2} ${y} Z`, fill);
  return rect(0, 0, 1000, 1000, use(linear(sky))) + (dusk ? stars(50, 380) : "") + glow(500, 520, 520, "#FFF3BF", 0.7)
    + ring(9, (i) => `<path d="M 0 ${100 + i * 8} Q 500 ${190 + i * 6} 1000 ${100 + i * 8}" fill="none" stroke="#FFF" stroke-width="2" opacity="0.25"/>`)
    + ring(13, (i) => path(`M ${40 + i * 76} ${122 + Math.sin((i / 12) * Math.PI) * 52} l 34 0 l -17 44 Z`, pick(["#E03131", "#F59F00", "#2F9E44", "#FFD43B"])))
    + tier(300, 150, 110, "#C92A2A") + tier(410, 250, 110, "#F59F00") + tier(520, 350, 110, "#C92A2A") + tier(640, 470, 120, "#F59F00")
    + ellipse(500, 186, 44, 16, "#FFD43B") + circle(500, 160, 20, "#FFD43B") + rect(497, 60, 6, 90, "#5C2A0E") + path("M 503 60 L 590 84 L 503 110 Z", "#E03131")
    + ring(4, (i) => rect(325 + i * 110, 660, 20, 100, "#5C2A0E")) + rect(240, 640, 520, 34, "#5C2A0E") + rect(210, 740, 580, 40, "#7A3B10")
    + ring(9, (i) => circle(290 + i * 52, 592, 13, "#FFF9DB", 'opacity="0.9"'))
    + wheel(300) + wheel(500) + wheel(700)
    + rect(0, 880, 1000, 120, dusk ? "#2B0B3A" : "#C68642") + ring(26, (i) => circle(20 + i * 39, 880 + (i % 3) * 8, between(20, 30), dusk ? "#1A0625" : "#7A4A1E"))
    + vignette();
}
function aartiScene() {
  return rect(0, 0, 1000, 1000, use(radial([[0, "#5C1A0B"], [1, "#120503"]], 0.5, 0.55, 0.8))) + bokeh(16, ["#FFB347", "#FF6B6B", "#FFD43B"])
    + ring(3, (i) => `<path d="M ${300 + i * 200} 520 C ${240 + i * 200} 380, ${380 + i * 200} 300, ${300 + i * 200} 120" fill="none" stroke="#FFF" stroke-width="10" opacity="0.1" stroke-linecap="round"/>`)
    + ellipse(500, 860, 380, 60, "#000", 'opacity="0.4"')
    + ellipse(500, 800, 330, 70, "#8A5A06") + ellipse(500, 785, 330, 70, use(linear([[0, "#FFE8A3"], [1, "#C9891A"]]))) + ellipse(500, 785, 270, 50, "#B8730F", 'opacity="0.5"')
    + ring(5, (i) => flame(300 + i * 100, 740 - (i === 2 ? 40 : i % 2 ? 16 : 0), i === 2 ? 1.2 : 0.8))
    + marigold(200, 880, 40) + marigold(800, 890, 44) + vignette();
}
function marigoldScene(tones, second) {
  seed = 7;
  const flowers = [];
  for (let row = 0; row < 7; row++) for (let col = 0; col < 7; col++) flowers.push(marigold(col * 170 + (row % 2) * 85 - 10 + between(-12, 12), row * 160 + between(-12, 12), between(92, 108), (row + col) % 3 === 0 ? second : tones));
  return rect(0, 0, 1000, 1000, "#7A2E0E") + flowers.join("") + rect(0, 0, 1000, 1000, use(linear([[0, "#FFF", 0.12], [1, "#000", 0.25]]))) + vignette();
}

const POSTS = {
  "temple-sunrise": () => templeScene("sunrise"), "temple-golden": () => templeScene("golden", 520), "temple-dusk": () => templeScene("dusk", 600), "temple-night": () => templeScene("night", 480),
  "diyas-warm": () => diyaScene(["#7A2A12", "#160703"], ["#FFB347", "#FF922B", "#FFD43B"]), "diyas-maroon": () => diyaScene(["#641220", "#12030A"], ["#FF6B6B", "#FFB347"]), "diyas-indigo": () => diyaScene(["#1E2A78", "#050816"], ["#FFB347", "#91A7FF", "#FFD43B"]),
  "thali-saffron": () => thaliScene(["#F59E0B", "#C2410C"], "#FFF"), "thali-cream": () => thaliScene(["#FBF6EE", "#E8DEC8"], "#C85A17"), "thali-maroon": () => thaliScene(["#7A2A12", "#4A130A"], "#F2B544"),
  "rangoli-saffron": () => rangoliScene(["#8A3B12", "#3A1408"], ["#E8590C", "#FFD43B", "#C92A2A", "#F59F00", "#FFF3BF"]), "rangoli-rose": () => rangoliScene(["#5B1037", "#22051A"], ["#D6336C", "#FFD43B", "#862E9C", "#F783AC", "#FFDEEB"]), "rangoli-green": () => rangoliScene(["#14532D", "#052012"], ["#2F9E44", "#FFD43B", "#E8590C", "#94D82D", "#FFF3BF"]),
  "ghat-sunset": () => ghatScene(false), "ghat-night": () => ghatScene(true),
  "bells-saffron": () => bellScene(["#C2410C", "#7C2D12"], ["#431407", "#1C0A03"]), "bells-maroon": () => bellScene(["#7A2A12", "#3F0D12"], ["#2A0A0A", "#0F0303"]),
  "kalash-yellow": () => kalashScene(["#FCD34D", "#D97706"], "#B45309"), "kalash-red": () => kalashScene(["#DC2626", "#7F1D1D"], "#FDE68A"),
  "beach-sunrise": beachScene,
  "lotus-pink": () => lotusScene(["#0F766E", "#042F2E"], ["#F06595", "#F783AC", "#FFDEEB"]), "lotus-white": () => lotusScene(["#1E3A8A", "#0B1437"], ["#CED4DA", "#F1F3F5", "#FFFFFF"]),
  "rath-day": () => rathScene(false), "rath-dusk": () => rathScene(true),
  "aarti-flames": aartiScene,
  "marigold-orange": () => marigoldScene(["#E8590C", "#F59F00", "#FFD43B"], ["#D9480F", "#F76707", "#FFA94D"]), "marigold-mixed": () => marigoldScene(["#F59F00", "#FFD43B", "#FFF3BF"], ["#C92A2A", "#F03E3E", "#FFA8A8"]),
};
const tile = (bg, motif) => rect(0, 0, 1000, 1000, use(linear([[0, bg[0]], [1, bg[1]]], 1, 1))) + petals(500, 500, 20, 900, 80, "#FFF", 0, 'opacity="0.1"') + motif;
const AVATARS = {
  "avatar-lotus": () => tile(["#0F766E", "#134E4A"], lotus(500, 720, 330)),
  "avatar-diya": () => tile(["#7A2A12", "#2B0D05"], diya(500, 720, 3)),
  "avatar-bell": () => tile(["#C2410C", "#7C2D12"], bell(500, 150, 3)),
  "avatar-kalash": () => tile(["#B91C1C", "#7F1D1D"], kalash(500, 900, 1.6)),
  "avatar-marigold": () => tile(["#14532D", "#052E16"], marigold(500, 500, 190)),
  "avatar-temple": () => tile(["#F59E0B", "#C2410C"], temple(590, 900, 0.95, "#4A1D0B")),
  "avatar-flame": () => tile(["#1E2A78", "#0B1030"], flame(500, 760, 2.6)),
  "avatar-rose": () => tile(["#9D174D", "#500724"], marigold(500, 500, 190, ["#F06595", "#F783AC", "#FFDEEB"])),
  "avatar-white-lotus": () => tile(["#1D4ED8", "#172554"], lotus(500, 720, 330, ["#CED4DA", "#F1F3F5", "#FFFFFF"])),
  "avatar-sun": () => tile(["#F59E0B", "#B45309"], petals(500, 500, 16, 560, 70, "#FFF3BF") + circle(500, 500, 170, "#FFF9DB")),
};

mkdirSync(OUT, { recursive: true });
let n = 0;
for (const [set, size] of [[POSTS, SIZE], [AVATARS, AVATAR]]) {
  for (const [name, draw] of Object.entries(set)) {
    seed = 1 + (n++) * 7919; defs.length = 0; uid = 0;
    const body = draw();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="${size}" height="${size}"><defs>${defs.join("")}</defs>${body}</svg>`;
    const jpeg = await sharp(Buffer.from(svg)).jpeg({ quality: QUALITY, mozjpeg: true }).toBuffer();
    writeFileSync(join(OUT, `${name}.jpg`), jpeg);
  }
}
console.log(`${n} pictures written to ${OUT}`);
