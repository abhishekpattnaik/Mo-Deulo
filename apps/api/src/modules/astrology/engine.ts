/**
 * Astronomical calculation for the Panji and the Kundli.
 *
 * Method: positions come from the astronomy-engine library (tropical, geocentric,
 * ecliptic of date). They are converted to the sidereal zodiac by subtracting
 * the Lahiri ayanamsa. Everything else follows the standard definitions:
 *
 *   tithi      (Moon − Sun) in steps of 12°, thirty to a lunar month
 *   nakshatra  the Moon's sidereal longitude in steps of 13°20'
 *   yoga       (Sun + Moon) sidereal longitudes in steps of 13°20'
 *   rashi      the Moon's sidereal sign
 *   lagna      the sidereal sign rising on the eastern horizon
 *   houses     whole-sign, counted from the lagna
 *
 * A day's Panji values are those in force at local sunrise.
 *
 * These are calculated values. A printed regional Panji may follow different
 * conventions and can differ, especially near the moment a tithi changes.
 */
import * as Astronomy from "astronomy-engine";
import { AMAVASYA, KRISHNA, NAKSHATRAS, OBSERVANCES, PURNIMA, RASHI_KEYS, SHUKLA, TITHIS, YOGAS } from "./names.js";

const DEG = Math.PI / 180;
const norm = (deg: number) => ((deg % 360) + 360) % 360;
const NAKSHATRA_SPAN = 360 / 27;
const TITHI_SPAN = 12;
const SIGN_SPAN = 30;
const J2000_MS = Date.UTC(2000, 0, 1, 12);
const MS_PER_YEAR = 365.25 * 86_400_000;

/** Lahiri (Chitrapaksha) ayanamsa in degrees: its value at J2000 plus the yearly precession. */
const AYANAMSA_J2000 = 23.85306;
const AYANAMSA_PER_YEAR = 0.0139689;
export const ayanamsa = (date: Date) => AYANAMSA_J2000 + ((date.getTime() - J2000_MS) / MS_PER_YEAR) * AYANAMSA_PER_YEAR;

const sidereal = (tropical: number, date: Date) => norm(tropical - ayanamsa(date));
const sunTropical = (date: Date) => Astronomy.SunPosition(date).elon;
const moonTropical = (date: Date) => Astronomy.EclipticGeoMoon(date).lon;

/** Mean lunar ascending node (Rahu), tropical, in degrees. Ketu is opposite. */
const rahuTropical = (date: Date) => {
  const centuries = (date.getTime() - J2000_MS) / (MS_PER_YEAR * 100);
  return norm(125.04452 - 1934.136261 * centuries);
};

/** The sidereal sign rising on the eastern horizon at a place and moment. */
function ascendantSidereal(date: Date, lat: number, lng: number): number {
  const ramc = norm(Astronomy.SiderealTime(date) * 15 + lng) * DEG; // local sidereal time as an angle
  const tilt = Astronomy.e_tilt(Astronomy.MakeTime(date)).tobl * DEG; // true obliquity of the ecliptic
  const tropical = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(tilt) + Math.tan(lat * DEG) * Math.sin(tilt))) / DEG;
  return sidereal(norm(tropical), date);
}

export interface PanjiDay {
  tithi: (typeof TITHIS)[number];
  paksha: typeof SHUKLA;
  nakshatra: (typeof NAKSHATRAS)[number];
  yoga: (typeof YOGAS)[number];
  sunrise: string;
  sunset: string;
  festivals: { id: string; name: (typeof TITHIS)[number] }[];
}

const hhmm = (date: Date, utcOffsetMinutes: number) => new Date(date.getTime() + utcOffsetMinutes * 60_000).toISOString().slice(11, 16);

/**
 * The Panji for one calendar day at one place. `day` is the local date
 * (YYYY-MM-DD); `utcOffsetMinutes` is the place's offset from UTC.
 */
export function panjiForDay(day: string, lat: number, lng: number, utcOffsetMinutes: number): PanjiDay {
  const localMidnight = new Date(Date.parse(`${day}T00:00:00Z`) - utcOffsetMinutes * 60_000);
  const observer = new Astronomy.Observer(lat, lng, 0);
  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, localMidnight, 1)?.date ?? localMidnight;
  const set = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, rise, 1)?.date ?? rise;

  const sun = sunTropical(rise);
  const moon = moonTropical(rise);
  const index = Math.floor(norm(moon - sun) / TITHI_SPAN); // 0..29: 0-14 waxing, 15-29 waning
  const inFortnight = index % 15; // 0..14
  const waxing = index < 15;
  const tithi = inFortnight === 14 ? (waxing ? PURNIMA : AMAVASYA) : TITHIS[inFortnight]!;

  const sunSid = sidereal(sun, rise);
  const moonSid = sidereal(moon, rise);

  const keys: string[] = [];
  if (inFortnight === 10) keys.push("ekadashi");
  if (inFortnight === 12) keys.push("pradosh");
  if (inFortnight === 14) keys.push(waxing ? "purnima" : "amavasya");
  if (!waxing && inFortnight === 3) keys.push("sankashti");

  return {
    tithi,
    paksha: waxing ? SHUKLA : KRISHNA,
    nakshatra: NAKSHATRAS[Math.floor(moonSid / NAKSHATRA_SPAN)]!,
    yoga: YOGAS[Math.floor(norm(sunSid + moonSid) / NAKSHATRA_SPAN)]!,
    sunrise: hhmm(rise, utcOffsetMinutes),
    sunset: hhmm(set, utcOffsetMinutes),
    festivals: keys.map((key) => ({ id: `${key}-${day}`, name: OBSERVANCES[key]! })),
  };
}

/** What the day's guidance is worked out from: the Sun's rising and setting, and the Moon at sunrise. */
export function skyForDay(day: string, lat: number, lng: number, utcOffsetMinutes: number) {
  const localMidnight = new Date(Date.parse(`${day}T00:00:00Z`) - utcOffsetMinutes * 60_000);
  const observer = new Astronomy.Observer(lat, lng, 0);
  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, localMidnight, 1)?.date ?? localMidnight;
  const set = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, rise, 1)?.date ?? rise;
  const nextRise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, set, 1)?.date ?? set;
  const moon = sidereal(moonTropical(rise), rise);
  return {
    rise, set, nextRise,
    /** 0 = Sunday, for the local calendar day. */
    weekday: new Date(`${day}T00:00:00Z`).getUTCDay(),
    moonSign: Math.floor(moon / SIGN_SPAN),
    moonNakshatra: Math.floor(moon / NAKSHATRA_SPAN),
  };
}

const GRAHAS = [
  ["sun", Astronomy.Body.Sun], ["moon", Astronomy.Body.Moon], ["mars", Astronomy.Body.Mars], ["mercury", Astronomy.Body.Mercury],
  ["jupiter", Astronomy.Body.Jupiter], ["venus", Astronomy.Body.Venus], ["saturn", Astronomy.Body.Saturn],
] as const;

export interface Chart {
  ayanamsa: number;
  /** The Moon's sign: the rashi used for Rashifal. */
  rashi: (typeof RASHI_KEYS)[number];
  nakshatra: (typeof NAKSHATRAS)[number];
  /** Position of the nakshatra in the cycle of 27 (0 = Ashwini), for Tara bala. */
  nakshatra_index: number;
  lagna: (typeof RASHI_KEYS)[number];
  /** Each graha's sign, its whole-sign house counted from the lagna (1 to 12), and its degree within the sign. */
  planets: { key: string; sign: (typeof RASHI_KEYS)[number]; house: number; degree: number }[];
}

/** The sidereal longitude, in degrees, of each of the nine grahas at a moment. Rahu is the mean node and Ketu is opposite it. */
export function grahaLongitudes(moment: Date): { key: string; lon: number }[] {
  const tropical = (body: Astronomy.Body) =>
    body === Astronomy.Body.Sun ? sunTropical(moment)
    : body === Astronomy.Body.Moon ? moonTropical(moment)
    : Astronomy.Ecliptic(Astronomy.GeoVector(body, moment, true)).elon;
  const rahu = sidereal(rahuTropical(moment), moment);
  return [
    ...GRAHAS.map(([key, body]) => ({ key, lon: sidereal(tropical(body), moment) })),
    { key: "rahu", lon: rahu },
    { key: "ketu", lon: norm(rahu + 180) },
  ];
}

/** The Moon's sidereal longitude at a moment: what the rashi, the nakshatra and the Dasha are counted from. */
export const moonSiderealAt = (moment: Date) => sidereal(moonTropical(moment), moment);

/** A birth chart (Janam Kundli) for a moment and place. Calculated, never stored. */
export function chartFor(moment: Date, lat: number, lng: number): Chart {
  const lagnaLon = ascendantSidereal(moment, lat, lng);
  const lagnaSign = Math.floor(lagnaLon / SIGN_SPAN);
  const planets = grahaLongitudes(moment).map(({ key, lon }) => {
    const sign = Math.floor(lon / SIGN_SPAN);
    return { key, sign: RASHI_KEYS[sign]!, house: ((sign - lagnaSign + 12) % 12) + 1, degree: Math.round((lon % SIGN_SPAN) * 100) / 100 };
  });
  const moonSid = sidereal(moonTropical(moment), moment);
  return {
    ayanamsa: Math.round(ayanamsa(moment) * 10_000) / 10_000,
    rashi: RASHI_KEYS[Math.floor(moonSid / SIGN_SPAN)]!,
    nakshatra: NAKSHATRAS[Math.floor(moonSid / NAKSHATRA_SPAN)]!,
    nakshatra_index: Math.floor(moonSid / NAKSHATRA_SPAN),
    lagna: RASHI_KEYS[lagnaSign]!,
    planets,
  };
}
