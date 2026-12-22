/**
 * ⚠️ SAMPLE DATA, except the Panji, which is calculated astronomically for each
 * city (modules/astrology/engine.ts). Idempotent: safe to run on every start.
 * Rolling data (Panji days and bookable slots) is topped up so there is always
 * a window ahead of today.
 */
import { SAMPLE, YOUTUBE } from "../config/constants.js";
import { env } from "../config/env.js";
import { pool } from "../core/db.js";
import { panjiForDay } from "../modules/astrology/engine.js";
import { seedSocial } from "./seedSocial.js";

type L = { en: string; or: string; hi: string };
const L = (en: string, or: string, hi: string): L => ({ en, or, hi });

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
  { id: "bhubaneswar", name: L("Bhubaneswar", "ଭୁବନେଶ୍ୱର", "भुवनेश्वर"), state: "Odisha", lat: 20.2961, lng: 85.8245 },
  { id: "cuttack", name: L("Cuttack", "କଟକ", "कटक"), state: "Odisha", lat: 20.4625, lng: 85.883 },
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

const darshans = [
  { id: "d1", temple_id: "lingaraj", state: "live", at: [6, 0], title: L("Mangala Aarti", "ମଙ୍ଗଳ ଆରତି", "मंगला आरती") },
  { id: "d2", temple_id: "lingaraj", state: "upcoming", at: [19, 0], title: L("Sandhya Aarti", "ସନ୍ଧ୍ୟା ଆରତି", "संध्या आरती") },
  { id: "d3", temple_id: "cuttack-chandi", state: "upcoming", at: [18, 30], title: L("Sandhya Aarti", "ସନ୍ଧ୍ୟା ଆରତି", "संध्या आरती") },
  { id: "d4", temple_id: "cuttack-chandi", state: "awaiting_broadcast", at: [5, 30], title: L("Morning Darshan", "ପ୍ରଭାତ ଦର୍ଶନ", "प्रातः दर्शन") },
  { id: "d5", temple_id: "lingaraj", state: "replay", at: null, title: L("Yesterday's Bhoga Aarti", "ଗତକାଲିର ଭୋଗ ଆରତି", "कल की भोग आरती") },
  { id: "d6", temple_id: "cuttack-chandi", state: "unavailable", at: null, title: L("Special Puja", "ବିଶେଷ ପୂଜା", "विशेष पूजा") },
] as const;

/**
 * Sample ritual times for the alerts. These are NOT the temples' real timings:
 * each trust enters its own through the portal. They are added only to a
 * temple that has no ritual times at all, so a trust's own entries, edits and
 * removals are never overwritten.
 */
const rituals = [
  { temple_id: "lingaraj", type: "aarti", at: "06:00", title: L("Mangala Aarti", "ମଙ୍ଗଳ ଆରତି", "मंगला आरती") },
  { temple_id: "lingaraj", type: "aarti", at: "19:00", title: L("Sandhya Aarti", "ସନ୍ଧ୍ୟା ଆରତି", "संध्या आरती") },
  { temple_id: "cuttack-chandi", type: "live_chant", at: "05:30", title: L("Morning Chant", "ପ୍ରଭାତ କୀର୍ତ୍ତନ", "प्रातः कीर्तन") },
  { temple_id: "cuttack-chandi", type: "aarti", at: "18:30", title: L("Sandhya Aarti", "ସନ୍ଧ୍ୟା ଆରତି", "संध्या आरती") },
];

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
    await q(
      "insert into cities (id, name, state, lat, lng) values ($1,$2,$3,$4,$5) on conflict (id) do update set name = excluded.name, lat = excluded.lat, lng = excluded.lng",
      [c.id, j(c.name), c.state, c.lat, c.lng],
    );
  }
  for (const t of temples) {
    await q(
      `insert into temples (id, city_id, name, deity, tagline, image_key, lat, lng, is_flagship) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       on conflict (id) do nothing`, // a temple that exists is left alone: its trust may have edited it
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
  for (const p of pandits) {
    await q(
      "insert into pandit_temple_requests (pandit_id, temple_id, status, decided_at) values ($1, $2, 'approved', now()) on conflict (pandit_id, temple_id) do nothing",
      [p.id, p.temple_id],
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

  // Rolling Panji window from today, calculated for each city's coordinates.
  // Rows from an earlier source (the first sample generator) are replaced.
  const today = istNow();
  for (const c of cities) {
    for (let i = 0; i < SAMPLE.panjiDaysAhead; i++) {
      const day = isoDay(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + i)));
      const p = panjiForDay(day, c.lat, c.lng, SAMPLE.timeZoneOffsetMinutes);
      await q(
        `insert into panji_entries (city_id, date, tithi, paksha, nakshatra, yoga, lucky_colour, sunrise, sunset, festivals, source_id, is_mock)
         values ($1,$2,$3,$4,$5,$6,null,$7,$8,$9,$10,false)
         on conflict (city_id, date) do update set
           tithi = excluded.tithi, paksha = excluded.paksha, nakshatra = excluded.nakshatra, yoga = excluded.yoga,
           lucky_colour = null, sunrise = excluded.sunrise, sunset = excluded.sunset, festivals = excluded.festivals,
           source_id = excluded.source_id, is_mock = false
         where panji_entries.source_id <> excluded.source_id`,
        [c.id, day, j(p.tithi), j(p.paksha), j(p.nakshatra), j(p.yoga), p.sunrise, p.sunset, j(p.festivals), SAMPLE.calculatedPanjiSource],
      );
    }
  }

  for (const d of darshans) {
    await q(
      // The sample live and replay darshans carry the demonstration video; a video set later is kept.
      `insert into darshan_schedules (id, temple_id, title, state, scheduled_at, current_video_id, fallback_url) values ($1,$2,$3,$4,$5,$6,$7)
       on conflict (id) do update set scheduled_at = excluded.scheduled_at,
         current_video_id = coalesce(darshan_schedules.current_video_id, excluded.current_video_id),
         fallback_url = coalesce(darshan_schedules.fallback_url, excluded.fallback_url)`,
      [d.id, d.temple_id, j(d.title), d.state, d.at ? istAt(0, d.at[0], d.at[1]) : null,
       ...(d.state === "live" || d.state === "replay" ? [SAMPLE.demoVideoId, YOUTUBE.watchUrl(SAMPLE.demoVideoId)] : [null, null])],
    );
  }

  for (const templeId of new Set(rituals.map((r) => r.temple_id))) {
    await q(
      `insert into temple_ritual_schedules (temple_id, ritual_type, title, starts_at_local, is_mock)
       select $1, x.type, x.title, x.at::time, true
       from jsonb_to_recordset($2::jsonb) as x(type text, title jsonb, at text)
       where not exists (select 1 from temple_ritual_schedules where temple_id = $1)`,
      [templeId, j(rituals.filter((r) => r.temple_id === templeId))],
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

  await seedFeed();
  await seedStaff(log);
  await seedSocial(log);
  log("sample data is in place");
}

/**
 * Sample feed posts, so the Today screen has something to show. Added only
 * while the feed is empty, so staff posts and removals are never overwritten.
 * The shloka is Bhagavad Gita 2.47 (public domain); its meaning is a plain rendering.
 */
async function seedFeed() {
  if ((await pool.query("select 1 from feed_posts limit 1")).rowCount) return;
  const j = JSON.stringify;
  const add = (post: { temple_id?: string; kind: string; title: L; body: L; verse?: string; source?: string; event_date?: string; darshan_id?: string }) =>
    pool.query(
      `insert into feed_posts (temple_id, kind, title, body, verse, source, event_date, darshan_id, is_mock)
       values ($1,$2,$3,$4,$5,$6,$7,$8,true)`,
      [post.temple_id ?? null, post.kind, j(post.title), j(post.body), post.verse ?? null, post.source ?? null, post.event_date ?? null, post.darshan_id ?? null],
    );

  await add({
    temple_id: "cuttack-chandi", kind: "darshan", darshan_id: "d3",
    title: L("Sandhya Aarti this evening", "ଆଜି ସନ୍ଧ୍ୟାରେ ସନ୍ଧ୍ୟା ଆରତି", "आज शाम संध्या आरती"),
    body: L("Join the evening aarti from wherever you are. (Sample post)", "ଯେଉଁଠି ଥାଆନ୍ତୁ ସନ୍ଧ୍ୟା ଆରତିରେ ଯୋଗ ଦିଅନ୍ତୁ। (ନମୁନା ପୋଷ୍ଟ)", "जहां भी हों, संध्या आरती में शामिल हों। (नमूना पोस्ट)"),
  });
  await add({
    temple_id: "lingaraj", kind: "announcement",
    title: L("A note from the temple office", "ମନ୍ଦିର କାର୍ଯ୍ୟାଳୟରୁ ଏକ ସୂଚନା", "मंदिर कार्यालय से एक सूचना"),
    body: L(
      "This is a sample post. The temple trust will share its announcements here.",
      "ଏହା ଏକ ନମୁନା ପୋଷ୍ଟ। ମନ୍ଦିର ଟ୍ରଷ୍ଟ ଏଠାରେ ନିଜ ସୂଚନା ଦେବେ।",
      "यह एक नमूना पोस्ट है। मंदिर ट्रस्ट अपनी सूचनाएं यहां साझा करेगा।"),
  });
  // A reminder for the next observance in the calculated Panji.
  const next = (await pool.query<{ day: string; name: L }>(
    `select to_char(date, 'YYYY-MM-DD') as day, festivals -> 0 -> 'name' as name from panji_entries
     where date >= current_date and jsonb_array_length(festivals) > 0 order by date limit 1`)).rows[0];
  if (next) {
    await add({
      kind: "festival", event_date: next.day, title: next.name,
      body: L("A reminder for the coming observance. (Sample post)", "ଆସନ୍ତା ପର୍ବ ପାଇଁ ଏକ ସ୍ମାରକ। (ନମୁନା ପୋଷ୍ଟ)", "आने वाले पर्व के लिए एक स्मरण। (नमूना पोस्ट)"),
    });
  }
  await add({
    kind: "shloka", source: "Bhagavad Gita 2.47",
    verse: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि॥",
    title: L("Shloka of the day", "ଆଜିର ଶ୍ଳୋକ", "आज का श्लोक"),
    body: L(
      "You have a right to your work alone, never to its fruits. Let not the fruit of action be your motive, and do not cling to inaction.",
      "କର୍ମ କରିବାରେ ହିଁ ତୁମର ଅଧିକାର, ତାହାର ଫଳରେ କେବେ ନୁହେଁ। କର୍ମଫଳ ତୁମର ଉଦ୍ଦେଶ୍ୟ ନ ହେଉ, ଆଉ ଅକର୍ମରେ ମଧ୍ୟ ଆସକ୍ତି ନ ରହୁ।",
      "तुम्हारा अधिकार केवल कर्म करने में है, उसके फल में कभी नहीं। कर्मफल तुम्हारा उद्देश्य न हो, और अकर्म में भी आसक्ति न हो।"),
  });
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

