/**
 * ⚠️ SAMPLE DATA. Idempotent: safe to run on every start. Rolling data (Panji
 * days and bookable slots) is topped up so there is always a window ahead of
 * today. Panji values are placeholders and are not astronomically accurate.
 */
import { SAMPLE } from "../config/constants.js";
import { env } from "../config/env.js";
import { pool } from "../core/db.js";

type L = { en: string; or: string; hi: string };
const L = (en: string, or: string, hi: string): L => ({ en, or, hi });
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** "Now" shifted to India time, so sample days line up with the devotee's calendar. */
const istNow = () => new Date(Date.now() + SAMPLE.timeZoneOffsetMinutes * 60_000);
const isoDay = (d: Date) => d.toISOString().slice(0, 10);
/** A timestamp for an India-time clock reading on the day `offset` days from today. */
function istAt(offsetDays: number, hour: number, minute: number): Date {
  const base = istNow();
  const utcMidnight = Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + offsetDays, hour, minute);
  return new Date(utcMidnight - SAMPLE.timeZoneOffsetMinutes * 60_000);
}

const cities = [
  { id: "bhubaneswar", name: L("Bhubaneswar", "ଭୁବନେଶ୍ୱର", "भुवनेश्वर"), state: "Odisha" },
  { id: "cuttack", name: L("Cuttack", "କଟକ", "कटक"), state: "Odisha" },
];

const temples = [
  { id: "lingaraj", city_id: "bhubaneswar", image_key: "temple_rekha", lat: 20.2382, lng: 85.8338, is_flagship: true,
    name: L("Lingaraj Temple", "ଲିଙ୍ଗରାଜ ମନ୍ଦିର", "लिंगराज मंदिर"),
    deity: L("Lord Lingaraj", "ଭଗବାନ ଲିଙ୍ଗରାଜ", "भगवान लिंगराज"),
    tagline: L("Bhubaneswar, Odisha", "ଭୁବନେଶ୍ୱର, ଓଡ଼ିଶା", "भुवनेश्वर, ओडिशा") },
  { id: "cuttack-chandi", city_id: "cuttack", image_key: "temple_pidha", lat: 20.4686, lng: 85.8792, is_flagship: true,
    name: L("Cuttack Chandi Temple", "କଟକ ଚଣ୍ଡୀ ମନ୍ଦିର", "कटक चंडी मंदिर"),
    deity: L("Maa Cuttack Chandi", "ମା' କଟକ ଚଣ୍ଡୀ", "माँ कटक चंडी"),
    tagline: L("Cuttack, Odisha", "କଟକ, ଓଡ଼ିଶା", "कटक, ओडिशा") },
];

const pandits = [
  { id: "pandit-1", temple_id: "lingaraj", years: 18, languages: ["or", "hi"],
    name: L("Pandit R. Mishra (sample)", "ପଣ୍ଡିତ ଆର୍. ମିଶ୍ର (ନମୁନା)", "पंडित आर. मिश्र (नमूना)"),
    speciality: L("Grah Pravesh, Vastu Shanti", "ଗୃହ ପ୍ରବେଶ, ବାସ୍ତୁ ଶାନ୍ତି", "गृह प्रवेश, वास्तु शांति") },
  { id: "pandit-2", temple_id: "cuttack-chandi", years: 12, languages: ["or", "hi", "en"],
    name: L("Pandit S. Panda (sample)", "ପଣ୍ଡିତ ଏସ୍. ପଣ୍ଡା (ନମୁନା)", "पंडित एस. पंडा (नमूना)"),
    speciality: L("Grah Pravesh, Satyanarayan Puja", "ଗୃହ ପ୍ରବେଶ, ସତ୍ୟନାରାୟଣ ପୂଜା", "गृह प्रवेश, सत्यनारायण पूजा") },
];

const GRAH = L("A pandit performs the house-warming puja at your home.", "ପଣ୍ଡିତ ଆପଣଙ୍କ ଘରେ ଗୃହ ପ୍ରବେଶ ପୂଜା କରିବେ।", "पंडित आपके घर पर गृह प्रवेश पूजा करेंगे।");
const sevas = [
  { id: "lingaraj-rudrabhishek", temple_id: "lingaraj", kind: "seva", price: 50100, name: L("Rudrabhishek", "ରୁଦ୍ରାଭିଷେକ", "रुद्राभिषेक"),
    description: L("Abhishek of the Lord with sankalp in your name.", "ଆପଣଙ୍କ ନାମରେ ସଂକଳ୍ପ ସହ ପ୍ରଭୁଙ୍କ ଅଭିଷେକ।", "आपके नाम के संकल्प के साथ प्रभु का अभिषेक।") },
  { id: "lingaraj-archana", temple_id: "lingaraj", kind: "seva", price: 10100, name: L("Archana", "ଅର୍ଚ୍ଚନା", "अर्चना"),
    description: L("Offering of flowers and bilva leaves in your name.", "ଆପଣଙ୍କ ନାମରେ ଫୁଲ ଓ ବେଲପତ୍ର ଅର୍ପଣ।", "आपके नाम से फूल और बेलपत्र का अर्पण।") },
  { id: "lingaraj-deepa", temple_id: "lingaraj", kind: "seva", price: 5100, name: L("Deepa Dana", "ଦୀପ ଦାନ", "दीप दान"),
    description: L("A lamp lit at the temple on your behalf.", "ଆପଣଙ୍କ ପକ୍ଷରୁ ମନ୍ଦିରରେ ଦୀପ ପ୍ରଜ୍ୱଳନ।", "आपकी ओर से मंदिर में दीप प्रज्वलन।") },
  { id: "chandi-path", temple_id: "cuttack-chandi", kind: "seva", price: 70100, name: L("Chandi Path", "ଚଣ୍ଡୀ ପାଠ", "चंडी पाठ"),
    description: L("Recitation of the Chandi Path with sankalp in your name.", "ଆପଣଙ୍କ ନାମରେ ସଂକଳ୍ପ ସହ ଚଣ୍ଡୀ ପାଠ।", "आपके नाम के संकल्प के साथ चंडी पाठ।") },
  { id: "chandi-kumkum", temple_id: "cuttack-chandi", kind: "seva", price: 15100, name: L("Kumkum Archana", "କୁଙ୍କୁମ ଅର୍ଚ୍ଚନା", "कुमकुम अर्चना"),
    description: L("Kumkum offering to the Goddess in your name.", "ଆପଣଙ୍କ ନାମରେ ମା'ଙ୍କୁ କୁଙ୍କୁମ ଅର୍ପଣ।", "आपके नाम से माँ को कुमकुम अर्पण।") },
  { id: "chandi-archana", temple_id: "cuttack-chandi", kind: "seva", price: 10100, name: L("Archana", "ଅର୍ଚ୍ଚନା", "अर्चना"),
    description: L("Offering of flowers in your name.", "ଆପଣଙ୍କ ନାମରେ ଫୁଲ ଅର୍ପଣ।", "आपके नाम से फूल का अर्पण।") },
  { id: "lingaraj-grah-pravesh", temple_id: "lingaraj", kind: "grah_pravesh", price: 510000, name: L("Grah Pravesh Puja", "ଗୃହ ପ୍ରବେଶ ପୂଜା", "गृह प्रवेश पूजा"), description: GRAH },
  { id: "chandi-grah-pravesh", temple_id: "cuttack-chandi", kind: "grah_pravesh", price: 510000, name: L("Grah Pravesh Puja", "ଗୃହ ପ୍ରବେଶ ପୂଜା", "गृह प्रवेश पूजा"), description: GRAH },
];

const TITHIS = [
  L("Pratipada", "ପ୍ରତିପଦ", "प्रतिपदा"), L("Dwitiya", "ଦ୍ୱିତୀୟା", "द्वितीया"), L("Tritiya", "ତୃତୀୟା", "तृतीया"),
  L("Chaturthi", "ଚତୁର୍ଥୀ", "चतुर्थी"), L("Panchami", "ପଞ୍ଚମୀ", "पंचमी"), L("Shashthi", "ଷଷ୍ଠୀ", "षष्ठी"),
  L("Saptami", "ସପ୍ତମୀ", "सप्तमी"), L("Ashtami", "ଅଷ୍ଟମୀ", "अष्टमी"), L("Navami", "ନବମୀ", "नवमी"),
  L("Dashami", "ଦଶମୀ", "दशमी"), L("Ekadashi", "ଏକାଦଶୀ", "एकादशी"), L("Dwadashi", "ଦ୍ୱାଦଶୀ", "द्वादशी"),
  L("Trayodashi", "ତ୍ରୟୋଦଶୀ", "त्रयोदशी"), L("Chaturdashi", "ଚତୁର୍ଦ୍ଦଶୀ", "चतुर्दशी"),
];
const PURNIMA = L("Purnima", "ପୂର୍ଣ୍ଣିମା", "पूर्णिमा");
const AMAVASYA = L("Amavasya", "ଅମାବାସ୍ୟା", "अमावस्या");
const SHUKLA = L("Shukla Paksha", "ଶୁକ୍ଳ ପକ୍ଷ", "शुक्ल पक्ष");
const KRISHNA = L("Krishna Paksha", "କୃଷ୍ଣ ପକ୍ଷ", "कृष्ण पक्ष");
const NAKSHATRAS = [
  L("Ashwini", "ଅଶ୍ୱିନୀ", "अश्विनी"), L("Bharani", "ଭରଣୀ", "भरणी"), L("Krittika", "କୃତ୍ତିକା", "कृत्तिका"),
  L("Rohini", "ରୋହିଣୀ", "रोहिणी"), L("Mrigashira", "ମୃଗଶିରା", "मृगशिरा"), L("Ardra", "ଆର୍ଦ୍ରା", "आर्द्रा"),
  L("Punarvasu", "ପୁନର୍ବସୁ", "पुनर्वसु"), L("Pushya", "ପୁଷ୍ୟା", "पुष्य"), L("Ashlesha", "ଅଶ୍ଳେଷା", "आश्लेषा"),
  L("Magha", "ମଘା", "मघा"),
];
const YOGAS = [
  L("Vishkambha", "ବିଷ୍କମ୍ଭ", "विष्कम्भ"), L("Priti", "ପ୍ରୀତି", "प्रीति"), L("Ayushman", "ଆୟୁଷ୍ମାନ", "आयुष्मान"),
  L("Saubhagya", "ସୌଭାଗ୍ୟ", "सौभाग्य"), L("Shobhana", "ଶୋଭନ", "शोभन"), L("Siddhi", "ସିଦ୍ଧି", "सिद्धि"),
];
const EKADASHI_VRAT = L("Ekadashi Vrat", "ଏକାଦଶୀ ବ୍ରତ", "एकादशी व्रत");
const PURNIMA_VRAT = L("Purnima Vrat", "ପୂର୍ଣ୍ଣିମା ବ୍ରତ", "पूर्णिमा व्रत");

/** A stable day number, so a given calendar day always gets the same sample values. */
const dayNumber = (d: Date) => Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86_400_000);

function panjiFor(day: Date, cityIndex: number) {
  const n = dayNumber(day);
  const lunar = n % 30; // 0-13 shukla, 14 purnima, 15-28 krishna, 29 amavasya
  const tithi = lunar === 14 ? PURNIMA : lunar === 29 ? AMAVASYA : TITHIS[lunar % 15]!;
  const festivals: { id: string; name: L }[] = [];
  if (lunar % 15 === 10) festivals.push({ id: `ekadashi-${isoDay(day)}`, name: EKADASHI_VRAT });
  if (lunar === 14) festivals.push({ id: `purnima-${isoDay(day)}`, name: PURNIMA_VRAT });
  return {
    tithi,
    paksha: lunar < 15 ? SHUKLA : KRISHNA,
    nakshatra: NAKSHATRAS[(n + cityIndex) % NAKSHATRAS.length]!,
    yoga: YOGAS[(n + 2 * cityIndex) % YOGAS.length]!,
    // Every third day the Panji names a colour that differs from the weekday palette.
    lucky_colour: n % 3 === 0 ? WEEKDAYS[(day.getUTCDay() + 3 + cityIndex) % 7]! : null,
    sunrise: cityIndex === 0 ? "06:14" : "06:13",
    sunset: cityIndex === 0 ? "17:12" : "17:11",
    festivals,
  };
}

const darshans = [
  { id: "d1", temple_id: "lingaraj", state: "live", at: [6, 0], title: L("Mangala Aarti", "ମଙ୍ଗଳ ଆରତି", "मंगला आरती") },
  { id: "d2", temple_id: "lingaraj", state: "upcoming", at: [19, 0], title: L("Sandhya Aarti", "ସନ୍ଧ୍ୟା ଆରତି", "संध्या आरती") },
  { id: "d3", temple_id: "cuttack-chandi", state: "upcoming", at: [18, 30], title: L("Sandhya Aarti", "ସନ୍ଧ୍ୟା ଆରତି", "संध्या आरती") },
  { id: "d4", temple_id: "cuttack-chandi", state: "awaiting_broadcast", at: [5, 30], title: L("Morning Darshan", "ପ୍ରଭାତ ଦର୍ଶନ", "प्रातः दर्शन") },
  { id: "d5", temple_id: "lingaraj", state: "replay", at: null, title: L("Yesterday's Bhoga Aarti", "ଗତକାଲିର ଭୋଗ ଆରତି", "कल की भोग आरती") },
  { id: "d6", temple_id: "cuttack-chandi", state: "unavailable", at: null, title: L("Special Puja", "ବିଶେଷ ପୂଜା", "विशेष पूजा") },
] as const;

const lifeNeeds = [
  { key: "financial_stability", sevas: ["lingaraj-rudrabhishek", "chandi-kumkum"], title: L("Financial Stability", "ଆର୍ଥିକ ସ୍ଥିରତା", "आर्थिक स्थिरता") },
  { key: "career_study", sevas: ["lingaraj-archana", "chandi-archana"], title: L("Career / Study", "ବୃତ୍ତି / ପଢ଼ା", "करियर / पढ़ाई") },
  { key: "health_peace", sevas: ["lingaraj-deepa", "chandi-path"], title: L("Health / Peace", "ସ୍ୱାସ୍ଥ୍ୟ / ଶାନ୍ତି", "स्वास्थ्य / शांति") },
  { key: "dosha_protection", sevas: ["lingaraj-rudrabhishek", "chandi-path"], title: L("Dosha / Protection", "ଦୋଷ / ସୁରକ୍ଷା", "दोष / सुरक्षा") },
  { key: "home_milestones", sevas: ["lingaraj-grah-pravesh", "chandi-grah-pravesh"], title: L("Home & Milestones", "ଘର ଓ ଶୁଭ ଅବସର", "घर और शुभ अवसर") },
];

export async function seed(log: (msg: string) => void = console.log) {
  const q = (text: string, params: unknown[]) => pool.query(text, params);
  const j = JSON.stringify;

  for (const c of cities) {
    await q("insert into cities (id, name, state) values ($1,$2,$3) on conflict (id) do update set name = excluded.name", [c.id, j(c.name), c.state]);
  }
  for (const t of temples) {
    await q(
      `insert into temples (id, city_id, name, deity, tagline, image_key, lat, lng, is_flagship) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       on conflict (id) do update set name = excluded.name, deity = excluded.deity, tagline = excluded.tagline`,
      [t.id, t.city_id, j(t.name), j(t.deity), j(t.tagline), t.image_key, t.lat, t.lng, t.is_flagship],
    );
  }
  for (const p of pandits) {
    await q(
      `insert into pandits (id, temple_id, name, speciality, years_experience, languages) values ($1,$2,$3,$4,$5,$6)
       on conflict (id) do update set name = excluded.name, speciality = excluded.speciality`,
      [p.id, p.temple_id, j(p.name), j(p.speciality), p.years, p.languages],
    );
  }
  for (const s of sevas) {
    await q(
      `insert into seva_offerings (id, temple_id, kind, name, description, price_paise) values ($1,$2,$3,$4,$5,$6)
       on conflict (id) do update set name = excluded.name, description = excluded.description, price_paise = excluded.price_paise`,
      [s.id, s.temple_id, s.kind, j(s.name), j(s.description), s.price],
    );
  }

  // Rolling window of bookable slots, starting tomorrow. Existing rows keep their bookings.
  for (const s of sevas.filter((x) => x.kind === "seva")) {
    for (let day = 1; day <= SAMPLE.slotDaysAhead; day++) {
      for (const [h, m] of SAMPLE.slotTimes) {
        await q(
          "insert into seva_slots (seva_id, starts_at, capacity) values ($1,$2,$3) on conflict (seva_id, starts_at) do nothing",
          [s.id, istAt(day, h, m), SAMPLE.slotCapacity],
        );
      }
    }
  }

  // Placeholder muhurats, refreshed so they are always in the future.
  const muhurats = [[3, 7, 15, 9, 40], [7, 10, 5, 12, 20], [12, 6, 50, 8, 30], [18, 11, 10, 13, 0]] as const;
  for (const [i, [day, h1, m1, h2, m2]] of muhurats.entries()) {
    await q(
      `insert into muhurats (id, starts_at, ends_at, is_mock) values ($1,$2,$3,true)
       on conflict (id) do update set starts_at = excluded.starts_at, ends_at = excluded.ends_at
       where muhurats.starts_at < now()`,
      [`muhurat-${i + 1}`, istAt(day, h1, m1), istAt(day, h2, m2)],
    );
  }

  // Rolling Panji window from today.
  const today = istNow();
  for (const [cityIndex, c] of cities.entries()) {
    for (let i = 0; i < SAMPLE.panjiDaysAhead; i++) {
      const day = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + i));
      const p = panjiFor(day, cityIndex);
      await q(
        `insert into panji_entries (city_id, date, tithi, paksha, nakshatra, yoga, lucky_colour, sunrise, sunset, festivals, source_id, is_mock)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'mock-panji-v1',true) on conflict (city_id, date) do nothing`,
        [c.id, isoDay(day), j(p.tithi), j(p.paksha), j(p.nakshatra), j(p.yoga), p.lucky_colour, p.sunrise, p.sunset, j(p.festivals)],
      );
    }
  }

  for (const d of darshans) {
    await q(
      `insert into darshan_schedules (id, temple_id, title, state, scheduled_at) values ($1,$2,$3,$4,$5)
       on conflict (id) do update set scheduled_at = excluded.scheduled_at`,
      [d.id, d.temple_id, j(d.title), d.state, d.at ? istAt(0, d.at[0], d.at[1]) : null],
    );
  }

  for (const [i, n] of lifeNeeds.entries()) {
    await q(
      "insert into life_needs (key, title, description, sort_order) values ($1,$2,$2,$3) on conflict (key) do update set title = excluded.title",
      [n.key, j(n.title), i],
    );
    for (const sevaId of n.sevas) {
      await q("insert into life_need_sevas (need_key, seva_id) values ($1,$2) on conflict do nothing", [n.key, sevaId]);
    }
  }

  // Placeholder channels for the admin approval queue. These are NOT real YouTube channel ids.
  const channels = [
    { temple_id: "lingaraj", channel_id: "UC-SAMPLE-0001", title: "Lingaraj Temple (sample channel)" },
    { temple_id: "cuttack-chandi", channel_id: "UC-SAMPLE-0002", title: "Cuttack Chandi (sample channel)" },
    { temple_id: "cuttack-chandi", channel_id: "UC-SAMPLE-0099", title: "Unverified uploader (sample)" },
  ];
  for (const c of channels) {
    await q("insert into youtube_sources (temple_id, channel_id, channel_title) values ($1,$2,$3) on conflict (temple_id, channel_id) do nothing", [c.temple_id, c.channel_id, c.title]);
  }

  await seedStaff(log);
  log("sample data is in place");
}

/** Sample portal accounts. Development only: created through Supabase Auth with the password from .env. */
const STAFF = [
  { email: "admin@modeula.example", role: "admin", temples: ["lingaraj", "cuttack-chandi"] },
  { email: "trust.lingaraj@modeula.example", role: "trust", temples: ["lingaraj"] },
  { email: "trust.chandi@modeula.example", role: "trust", temples: ["cuttack-chandi"] },
] as const;

async function seedStaff(log: (msg: string) => void) {
  if (!env.DEV_STAFF_PASSWORD) return;
  for (const person of STAFF) {
    let id = (await pool.query<{ id: string }>("select id from auth.users where email = $1", [person.email])).rows[0]?.id;
    if (!id) {
      const response = await fetch(`${env.SUPABASE_AUTH_URL}/admin/users`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
        body: JSON.stringify({ email: person.email, password: env.DEV_STAFF_PASSWORD, email_confirm: true }),
      });
      if (!response.ok) {
        log(`could not create sample staff account ${person.email} (${response.status})`);
        continue;
      }
      id = ((await response.json()) as { id: string }).id;
      log(`sample staff account created: ${person.email}`);
    }
    await pool.query("insert into users (id, is_anonymous) values ($1, false) on conflict (id) do nothing", [id]);
    for (const templeId of person.temples) {
      await pool.query(
        "insert into temple_memberships (user_id, temple_id, role) values ($1,$2,$3) on conflict (user_id, temple_id) do update set role = excluded.role",
        [id, templeId, person.role],
      );
    }
  }
}

