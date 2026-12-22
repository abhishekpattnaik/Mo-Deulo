import assert from "node:assert/strict";
import { test } from "node:test";
import { dayGuide } from "../modules/astrology/dayGuide.js";
import { ayanamsa, chartFor, panjiForDay } from "../modules/astrology/engine.js";

const BBSR = [20.2961, 85.8245, 330] as const;
const ist = (iso: string) => new Date(Date.parse(iso) + 330 * 60_000).toISOString().slice(11, 16);
const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

test("the Lahiri ayanamsa is right for 2026", () => {
  assert.ok(Math.abs(ayanamsa(new Date("2026-01-01T00:00:00Z")) - 24.216) < 0.01);
});

test("the Panji finds known full and new moons", () => {
  assert.equal(panjiForDay("2026-01-03", ...BBSR).tithi.en, "Purnima");
  assert.equal(panjiForDay("2026-11-09", ...BBSR).tithi.en, "Amavasya");
  const pradosh = panjiForDay("2026-12-22", ...BBSR);
  assert.equal(pradosh.tithi.en, "Trayodashi");
  assert.equal(pradosh.paksha.en, "Shukla Paksha");
  assert.ok(pradosh.festivals.some((f) => f.name.en === "Pradosh Vrat"));
});

test("sunrise and sunset are realistic for Bhubaneswar in December", () => {
  const day = panjiForDay("2026-12-22", ...BBSR);
  assert.ok(Math.abs(minutes(day.sunrise) - minutes("06:18")) <= 3, `sunrise ${day.sunrise}`);
  assert.ok(Math.abs(minutes(day.sunset) - minutes("17:12")) <= 3, `sunset ${day.sunset}`);
});

test("Choghadiya follows the standard order for each weekday", () => {
  const day = (date: string, night: boolean) => dayGuide(date, ...BBSR).choghadiya.filter((c) => c.night === night).map((c) => c.key);
  // 2026-12-22 is a Tuesday, 23 a Wednesday, 27 a Sunday.
  assert.deepEqual(day("2026-12-22", false), ["rog", "udveg", "char", "labh", "amrit", "kaal", "shubh", "rog"]);
  assert.deepEqual(day("2026-12-22", true), ["kaal", "labh", "udveg", "shubh", "amrit", "char", "rog", "kaal"]);
  assert.deepEqual(day("2026-12-23", false), ["labh", "amrit", "kaal", "shubh", "rog", "udveg", "char", "labh"]);
  assert.deepEqual(day("2026-12-27", false), ["udveg", "char", "labh", "amrit", "kaal", "shubh", "rog", "udveg"]);
  assert.deepEqual(day("2026-12-27", true), ["shubh", "amrit", "char", "rog", "kaal", "labh", "udveg", "shubh"]);
});

test("the day's windows fall in the right part of the day", () => {
  const tuesday = dayGuide("2026-12-22", ...BBSR);
  const window = (key: string) => tuesday.windows.find((w) => w.key === key)!;
  const eighth = (Date.parse(tuesday.sunset) - Date.parse(tuesday.sunrise)) / 8;
  // On a Tuesday Rahu Kaal is the seventh eighth of the day and Yamaganda the third.
  const near = (actual: string, expected: number) => assert.ok(Math.abs(Date.parse(actual) - expected) < 1000, `${actual} is not within a second of what was expected`);
  near(window("rahu_kaal").start, Date.parse(tuesday.sunrise) + 6 * eighth);
  near(window("yamaganda").start, Date.parse(tuesday.sunrise) + 2 * eighth);
  assert.equal(ist(window("brahma_muhurta").start), "04:42");
  // Abhijit straddles midday, and is left out on a Wednesday.
  const midday = (Date.parse(tuesday.sunrise) + Date.parse(tuesday.sunset)) / 2;
  assert.ok(Date.parse(window("abhijit").start) < midday && midday < Date.parse(window("abhijit").end));
  assert.equal(dayGuide("2026-12-23", ...BBSR).windows.some((w) => w.key === "abhijit"), false);
});

test("the best slots are favourable Choghadiya with Rahu Kaal and Yamaganda cut out", () => {
  const guide = dayGuide("2026-12-22", ...BBSR);
  const avoid = guide.windows.filter((w) => w.quality === "avoid");
  assert.ok(guide.best.length > 0);
  for (const slot of guide.best) {
    assert.ok(["amrit", "shubh", "labh", "char"].includes(slot.choghadiya));
    for (const w of avoid) {
      const overlaps = Date.parse(slot.start) < Date.parse(w.end) && Date.parse(w.start) < Date.parse(slot.end);
      assert.equal(overlaps, false, `${slot.choghadiya} overlaps ${w.key}`);
    }
  }
});

test("Chandra bala and Tara bala are counted from the person's rashi and nakshatra", () => {
  // On 2026-12-23 the Moon is in Vrishabha, in Rohini (the fourth nakshatra, index 3).
  const same = dayGuide("2026-12-23", ...BBSR, { rashi: "vrishabha", nakshatra_index: 3 });
  assert.equal(same.moon.rashi, "vrishabha");
  assert.deepEqual(same.personal.chandra_bala, { house: 1, quality: "good" });
  assert.deepEqual(same.personal.tara_bala, { tara: "janma", quality: "mixed" });
  // From Mithuna the Moon is in the twelfth house, which is weak.
  assert.deepEqual(dayGuide("2026-12-23", ...BBSR, { rashi: "mithuna" }).personal.chandra_bala, { house: 12, quality: "avoid" });
  assert.equal(dayGuide("2026-12-23", ...BBSR).personal.chandra_bala, null);
});

test("a Kundli places the lagna and the grahas consistently", () => {
  // At sunrise the rising sign is the Sun's own sign, so the Sun is in the first house.
  const sunrise = new Date("2026-12-22T00:48:00Z"); // 06:18 in India
  const atSunrise = chartFor(sunrise, BBSR[0], BBSR[1]);
  const sun = atSunrise.planets.find((p) => p.key === "sun")!;
  assert.equal(sun.sign, atSunrise.lagna);
  assert.equal(sun.house, 1);

  const chart = chartFor(new Date("1990-08-15T05:00:00Z"), BBSR[0], BBSR[1]); // 10:30 in India
  assert.equal(chart.planets.length, 9);
  const [rahu, ketu] = [chart.planets.find((p) => p.key === "rahu")!, chart.planets.find((p) => p.key === "ketu")!];
  assert.equal(Math.abs(rahu.house - ketu.house), 6, "Rahu and Ketu are always opposite");
  assert.equal(chart.planets.find((p) => p.key === "moon")!.sign, chart.rashi, "the rashi is the Moon's sign");
  for (const p of chart.planets) assert.ok(p.house >= 1 && p.house <= 12 && p.degree >= 0 && p.degree < 30);
});
