/**
 * ⚠️ SAMPLE DATA for the social side: sample devotees and pandits, their posts
 * with pictures, likes and comments, and a few temple and platform posts.
 *
 * It is here so the Feed and Search have something to show on a fresh
 * install. Every row is marked `is_mock`, and the app labels it "Sample".
 * The pictures are illustrations drawn by scripts/make-sample-media.mjs, not
 * photographs. The sample accounts have no sign-in: nobody can act as them.
 *
 * Added once, while no sample profile exists, so anything an admin or trust
 * removes later stays removed. Every insert can safely run twice, because the
 * API and the worker both seed at start.
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { STORAGE } from "../config/constants.js";
import { pool } from "../core/db.js";
import { hashtagsIn } from "../modules/social/posts.js";
import { storage } from "../providers/storage/index.js";

type L = { en: string; or: string; hi: string };
const L = (en: string, or: string, hi: string): L => ({ en, or, hi });
const MEDIA = fileURLToPath(new URL("../../db/sample-media/", import.meta.url));
const FOLDER = "samples";

/** The same key always gives the same id, so seeding twice writes the same rows. */
function idFor(key: string): string {
  const h = createHash("md5").update(`modeula-sample:${key}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000);

const PEOPLE = [
  { key: "ananya", name: "Ananya Mohanty", username: "ananya.m", city: "bhubaneswar", avatar: "avatar-lotus", bio: "Mornings at Lingaraj. Odissi student. (Sample account)" },
  { key: "subha", name: "Subhasmita Das", username: "subha.das", city: "cuttack", avatar: "avatar-marigold", bio: "Home cook. Bhog, prasad and festival sweets. (Sample account)" },
  { key: "raghunath", name: "Pandit Raghunath Mishra", username: "pt.raghunath", city: "bhubaneswar", avatar: "avatar-kalash", bio: "Rudrabhishek and Satyanarayan Katha. (Sample account)",
    pandit: { temple: "lingaraj", years: 18, speciality: L("Rudrabhishek", "ରୁଦ୍ରାଭିଷେକ", "रुद्राभिषेक") } },
  { key: "bikash", name: "Bikash Sahoo", username: "bikash.clicks", city: "bhubaneswar", avatar: "avatar-temple", bio: "Temples at first light. (Sample account)" },
  { key: "lipika", name: "Lipika Rath", username: "lipika.rath", city: "cuttack", avatar: "avatar-rose", bio: "Rangoli, jhoti and festival decor. (Sample account)" },
  { key: "debasis", name: "Debasis Nayak", username: "deba.nayak", city: "bhubaneswar", avatar: "avatar-diya", bio: "Bhajan evenings and long temple walks. (Sample account)" },
  { key: "sasmita", name: "Sasmita Panda", username: "sasmita.p", city: "cuttack", avatar: "avatar-white-lotus", bio: "Jai Jagannath. Annadaan volunteer. (Sample account)" },
  { key: "gopinath", name: "Pandit Gopinath Dash", username: "pt.gopinath", city: "cuttack", avatar: "avatar-bell", bio: "Chandi Path and Grah Shanti. (Sample account)",
    pandit: { temple: "cuttack-chandi", years: 11, speciality: L("Chandi Path", "ଚଣ୍ଡୀ ପାଠ", "चंडी पाठ") } },
] as const;
type Who = (typeof PEOPLE)[number]["key"];

interface SamplePost { by: Who; hours: number; text: string; category: string; temple?: string; images: string[] }
/** Newest first. `hours` is how long ago the post was made. */
const POSTS: SamplePost[] = [
  { by: "bikash", hours: 2, category: "darshan", temple: "lingaraj", images: ["temple-sunrise", "temple-golden", "bells-saffron"], text: "First light over the deula this morning. The bells had just begun. #Lingaraj #MorningDarshan #Bhubaneswar" },
  { by: "subha", hours: 5, category: "prasad", images: ["thali-cream", "thali-saffron"], text: "Today's bhog thali: khechudi, dalma, khata and a little kheer. Offered first, then shared. #Prasad #Bhog #OdiaFood" },
  { by: "raghunath", hours: 7, category: "devotion", temple: "lingaraj", images: ["kalash-yellow"], text: "Kalash sthapana before this morning's Rudrabhishek. Mango leaves, coconut and a quiet mind. #Rudrabhishek #Lingaraj #Puja" },
  { by: "lipika", hours: 9, category: "festivals", images: ["rangoli-rose", "rangoli-saffron", "rangoli-green"], text: "Three evenings, three rangolis. Which one would you keep at the door? #Rangoli #Festival #Jhoti" },
  { by: "ananya", hours: 12, category: "devotion", images: ["diyas-warm"], text: "Lit five diyas at dusk, one for each of us at home. #Diya #Sandhya #Devotion" },
  { by: "sasmita", hours: 15, category: "darshan", images: ["beach-sunrise"], text: "Sunrise at the sea before darshan. Jai Jagannath. #Puri #JaiJagannath #MorningDarshan" },
  { by: "debasis", hours: 19, category: "devotion", images: ["bells-maroon", "aarti-flames"], text: "Sandhya aarti. You hear the bells before you see the flame. #Aarti #Sandhya #Bhajan" },
  { by: "gopinath", hours: 22, category: "festivals", temple: "cuttack-chandi", images: ["kalash-red", "marigold-mixed"], text: "Preparing for Chandi Path. Red for the Mother, marigold for the door. #ChandiPath #CuttackChandi #Festival" },
  { by: "bikash", hours: 27, category: "darshan", images: ["temple-dusk"], text: "The same tower, twelve hours later. #TempleAtDusk #Bhubaneswar #Darshan" },
  { by: "subha", hours: 31, category: "prasad", images: ["thali-maroon"], text: "Pitha day. Arisa, kakara and manda, made the way my grandmother did. #Pitha #Prasad #OdiaFood" },
  { by: "ananya", hours: 36, category: "shlokas", images: [], text: "ॐ सर्वे भवन्तु सुखिनः। सर्वे सन्तु निरामयाः।\nMay all be happy. May all be free from illness. #Shloka #Shanti" },
  { by: "lipika", hours: 40, category: "festivals", images: ["marigold-orange", "bells-saffron"], text: "Forty garlands strung since morning. My fingers smell of marigold. #Marigold #Festival #Decor" },
  { by: "sasmita", hours: 46, category: "festivals", images: ["rath-day", "rath-dusk"], text: "A small rath our lane builds every year. The children pull it first. #RathaJatra #JaiJagannath #Puri" },
  { by: "debasis", hours: 52, category: "darshan", images: ["ghat-sunset"], text: "Evening lamps set afloat. Each one carries somebody's wish. #Deepdaan #Evening #Darshan" },
  { by: "raghunath", hours: 58, category: "shlokas", images: [], text: "त्वमेव माता च पिता त्वमेव। त्वमेव बन्धुश्च सखा त्वमेव।\nYou alone are mother and father, kinsman and friend. #Shloka #Prarthana" },
  { by: "bikash", hours: 66, category: "darshan", temple: "lingaraj", images: ["temple-night", "diyas-indigo"], text: "Full moon over the temple. Stayed until the lamps were lit. #Purnima #Lingaraj #NightDarshan" },
  { by: "ananya", hours: 74, category: "devotion", images: ["lotus-pink"], text: "Lotus from the temple pond, offered this morning. #Lotus #Offering #Devotion" },
  { by: "gopinath", hours: 83, category: "devotion", temple: "cuttack-chandi", images: ["aarti-flames"], text: "Pancha pradeep aarti: five flames for the five elements. #Aarti #CuttackChandi #Puja" },
  { by: "subha", hours: 95, category: "prasad", images: ["thali-saffron", "marigold-mixed"], text: "Annadaan this Sunday: we cooked for two hundred. Thank you to everyone who came to serve. #Annadaan #Seva #Prasad" },
  { by: "lipika", hours: 108, category: "festivals", images: ["diyas-maroon", "rangoli-saffron"], text: "Lamps and colour for Kartika. #Kartika #Diya #Rangoli" },
  { by: "sasmita", hours: 122, category: "devotion", images: ["lotus-white"], text: "White lotus for a quiet Monday. Om Namah Shivaya. #Somvar #Lotus #OmNamahShivaya" },
  { by: "debasis", hours: 140, category: "darshan", images: ["ghat-night"], text: "The river after the last aarti. #NightDarshan #Evening #Shanti" },
  { by: "bikash", hours: 160, category: "darshan", images: ["temple-golden"], text: "Golden hour, and not another soul in the courtyard. #GoldenHour #Darshan #Bhubaneswar" },
  { by: "ananya", hours: 185, category: "festivals", images: ["rath-dusk"], text: "Last year's rath at dusk. Counting the days again. #RathaJatra #Festival #JaiJagannath" },
];

/** Posts by the temples and the platform. Shlokas are traditional verses, long in the public domain; the meanings are plain renderings. */
const TEMPLE_POSTS: { key: string; temple: string | null; kind: string; hours: number; title: L; body: L; verse?: string; source?: string; images: string[] }[] = [
  { key: "lingaraj-kartika", temple: "lingaraj", kind: "festival", hours: 4, images: ["diyas-warm", "temple-dusk"],
    title: L("Evening lamps at the temple", "ମନ୍ଦିରରେ ସନ୍ଧ୍ୟା ଦୀପ", "मंदिर में संध्या दीप"),
    body: L("Devotees may offer a lamp in the outer courtyard each evening. (Sample post) #Lingaraj #Diya", "ଭକ୍ତମାନେ ପ୍ରତି ସନ୍ଧ୍ୟାରେ ବାହାର ପ୍ରାଙ୍ଗଣରେ ଦୀପ ଅର୍ପଣ କରିପାରିବେ। (ନମୁନା ପୋଷ୍ଟ) #Lingaraj #Diya", "भक्त हर शाम बाहरी प्रांगण में दीप अर्पित कर सकते हैं। (नमूना पोस्ट) #Lingaraj #Diya") },
  { key: "lingaraj-bells", temple: "lingaraj", kind: "announcement", hours: 30, images: ["bells-saffron"],
    title: L("Morning darshan hours", "ପ୍ରଭାତ ଦର୍ଶନ ସମୟ", "प्रातः दर्शन का समय"),
    body: L("The doors open with the first bell. Please check the ritual times before you travel. (Sample post) #Lingaraj #MorningDarshan", "ପ୍ରଥମ ଘଣ୍ଟା ସହ ଦ୍ୱାର ଖୋଲେ। ଆସିବା ପୂର୍ବରୁ ରୀତି ସମୟ ଦେଖନ୍ତୁ। (ନମୁନା ପୋଷ୍ଟ) #Lingaraj #MorningDarshan", "पहली घंटी के साथ द्वार खुलते हैं। आने से पहले अनुष्ठान का समय देख लें। (नमूना पोस्ट) #Lingaraj #MorningDarshan") },
  { key: "chandi-path", temple: "cuttack-chandi", kind: "festival", hours: 10, images: ["kalash-red", "rangoli-rose", "marigold-mixed"],
    title: L("Chandi Path this week", "ଏହି ସପ୍ତାହରେ ଚଣ୍ଡୀ ପାଠ", "इस सप्ताह चंडी पाठ"),
    body: L("The temple is being decorated for the recitation. All are welcome. (Sample post) #CuttackChandi #ChandiPath", "ପାଠ ପାଇଁ ମନ୍ଦିର ସଜା ହେଉଛି। ସମସ୍ତଙ୍କୁ ସ୍ୱାଗତ। (ନମୁନା ପୋଷ୍ଟ) #CuttackChandi #ChandiPath", "पाठ के लिए मंदिर सजाया जा रहा है। सभी का स्वागत है। (नमूना पोस्ट) #CuttackChandi #ChandiPath") },
  { key: "chandi-prasad", temple: "cuttack-chandi", kind: "announcement", hours: 50, images: ["thali-saffron"],
    title: L("Bhog is served at noon", "ମଧ୍ୟାହ୍ନରେ ଭୋଗ ବିତରଣ", "दोपहर में भोग वितरण"),
    body: L("Prasad is shared with every visitor after the noon offering. (Sample post) #CuttackChandi #Prasad", "ମଧ୍ୟାହ୍ନ ଭୋଗ ପରେ ସବୁ ଦର୍ଶନାର୍ଥୀଙ୍କୁ ପ୍ରସାଦ ଦିଆଯାଏ। (ନମୁନା ପୋଷ୍ଟ) #CuttackChandi #Prasad", "दोपहर के भोग के बाद सभी दर्शनार्थियों को प्रसाद दिया जाता है। (नमूना पोस्ट) #CuttackChandi #Prasad") },
  { key: "shloka-gayatri", temple: null, kind: "shloka", hours: 26, images: [], source: "Rigveda 3.62.10",
    verse: "ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं।\nभर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्॥",
    title: L("Gayatri Mantra", "ଗାୟତ୍ରୀ ମନ୍ତ୍ର", "गायत्री मंत्र"),
    body: L("We meditate on the radiance of the divine Sun; may it guide our understanding. #Shloka #Gayatri", "ଆମେ ଦିବ୍ୟ ସୂର୍ଯ୍ୟଙ୍କ ତେଜର ଧ୍ୟାନ କରୁ; ସେ ଆମ ବୁଦ୍ଧିକୁ ପ୍ରେରଣା ଦିଅନ୍ତୁ। #Shloka #Gayatri", "हम दिव्य सविता के तेज का ध्यान करते हैं; वह हमारी बुद्धि को प्रेरित करे। #Shloka #Gayatri") },
  { key: "shloka-asato", temple: null, kind: "shloka", hours: 72, images: [], source: "Brihadaranyaka Upanishad 1.3.28",
    verse: "असतो मा सद्गमय।\nतमसो मा ज्योतिर्गमय।\nमृत्योर्मा अमृतं गमय॥",
    title: L("Lead me to the light", "ମୋତେ ଆଲୋକକୁ ନିଅ", "मुझे प्रकाश की ओर ले चलो"),
    body: L("Lead me from the unreal to the real, from darkness to light, from death to immortality. #Shloka #Upanishad", "ମୋତେ ଅସତ୍‌ରୁ ସତ୍‌କୁ, ଅନ୍ଧକାରରୁ ଆଲୋକକୁ, ମୃତ୍ୟୁରୁ ଅମୃତକୁ ନିଅ। #Shloka #Upanishad", "मुझे असत् से सत् की ओर, अंधकार से प्रकाश की ओर, मृत्यु से अमरता की ओर ले चलो। #Shloka #Upanishad") },
  { key: "shloka-patram", temple: null, kind: "shloka", hours: 130, images: [], source: "Bhagavad Gita 9.26",
    verse: "पत्रं पुष्पं फलं तोयं यो मे भक्त्या प्रयच्छति।\nतदहं भक्त्युपहृतमश्नामि प्रयतात्मनः॥",
    title: L("A leaf, a flower, a fruit, water", "ପତ୍ର, ପୁଷ୍ପ, ଫଳ, ଜଳ", "पत्र, पुष्प, फल, जल"),
    body: L("Whoever offers me a leaf, a flower, a fruit or water with devotion, that offering of a pure heart I accept. #Shloka #Gita", "ଯିଏ ଭକ୍ତିରେ ମୋତେ ପତ୍ର, ପୁଷ୍ପ, ଫଳ ବା ଜଳ ଅର୍ପଣ କରେ, ସେହି ଶୁଦ୍ଧ ହୃଦୟର ଅର୍ପଣ ମୁଁ ଗ୍ରହଣ କରେ। #Shloka #Gita", "जो भक्ति से मुझे पत्र, पुष्प, फल या जल अर्पित करता है, उस शुद्ध हृदय की भेंट मैं स्वीकार करता हूं। #Shloka #Gita") },
];

const COMMENTS = ["Jai Jagannath 🙏", "Beautiful darshan, thank you for sharing.", "Har Har Mahadev", "So peaceful.", "ଜୟ ଜଗନ୍ନାଥ 🙏", "This made my morning.", "Which temple is this?", "Wish I could be there.", "ॐ नमः शिवाय", "Lovely colours!", "Blessed to see this.", "Jai Maa Chandi"];
const TEMPLE_PHOTOS: Record<string, string[]> = { lingaraj: ["temple-sunrise", "bells-saffron", "diyas-warm"], "cuttack-chandi": ["temple-dusk", "kalash-red", "rangoli-rose"] };

const picture = (name: string) => readFile(`${MEDIA}${name}.jpg`);
const put = async (bucket: string, name: string, as: string) => storage.upload(bucket, `${FOLDER}/${as}.jpg`, await picture(name), "image/jpeg");

async function attach(postId: string, key: string, images: string[]) {
  for (const [position, name] of images.entries()) {
    // Each post keeps its own copy of a picture, so removing one post never takes a picture from another.
    const path = await put(STORAGE.postImageBucket, name, `${key}-${position}`);
    await pool.query("insert into post_images (post_id, position, path) values ($1, $2, $3) on conflict do nothing", [postId, position, path]);
  }
}

export async function seedSocial(log: (msg: string) => void) {
  if ((await pool.query("select 1 from public_profiles where is_mock limit 1")).rowCount) return;
  const cities = new Set((await pool.query<{ id: string }>("select id from cities")).rows.map((r) => r.id));
  const temples = new Set((await pool.query<{ id: string }>("select id from temples")).rows.map((r) => r.id));
  const j = JSON.stringify;
  const user = (key: Who) => idFor(`user:${key}`);

  for (const person of PEOPLE) {
    const id = user(person.key);
    await pool.query("insert into users (id, is_anonymous) values ($1, false) on conflict (id) do nothing", [id]);
    const avatar = await put(STORAGE.avatarBucket, person.avatar, person.key);
    await pool.query(
      `insert into public_profiles (user_id, display_name, username, bio, city_id, avatar_path, is_mock) values ($1, $2, $3, $4, $5, $6, true)
       on conflict do nothing`,
      [id, person.name, person.username, person.bio, cities.has(person.city) ? person.city : null, avatar]);
    if ("pandit" in person && temples.has(person.pandit.temple)) {
      const panditId = `sample-${person.key}`;
      await pool.query(
        `insert into pandits (id, temple_id, name, speciality, years_experience, languages, user_id, kyc_status)
         values ($1, $2, $3, $4, $5, '{or,hi,en}', $6, 'verified') on conflict do nothing`,
        [panditId, person.pandit.temple, j({ en: person.name }), j(person.pandit.speciality), person.pandit.years, id]);
      await pool.query(
        "insert into pandit_temple_requests (pandit_id, temple_id, status, decided_at) select $1, $2, 'approved', now() where exists (select 1 from pandits where id = $1) on conflict (pandit_id, temple_id) do nothing",
        [panditId, person.pandit.temple]);
    }
  }
  // Everyone follows the next two in the list, so the sample pages have followers.
  for (const [i, person] of PEOPLE.entries()) {
    for (const step of [1, 2, 4]) {
      await pool.query("insert into user_follows (follower_id, followee_id) values ($1, $2) on conflict do nothing", [user(person.key), user(PEOPLE[(i + step) % PEOPLE.length]!.key)]);
    }
  }

  const postIds: string[] = [];
  for (const [index, post] of POSTS.entries()) {
    const key = `post-${index}`;
    const id = idFor(key);
    postIds.push(id);
    await pool.query(
      `insert into user_posts (id, user_id, body, category, temple_id, hashtags, is_mock, created_at) values ($1, $2, $3, $4, $5, $6, true, $7) on conflict (id) do nothing`,
      [id, user(post.by), post.text, post.category, post.temple && temples.has(post.temple) ? post.temple : null, hashtagsIn(post.text), hoursAgo(post.hours)]);
    await attach(id, key, post.images);
  }
  for (const post of TEMPLE_POSTS) {
    if (post.temple && !temples.has(post.temple)) continue;
    const id = idFor(`temple-post:${post.key}`);
    postIds.push(id);
    await pool.query(
      `insert into feed_posts (id, temple_id, kind, title, body, verse, source, publish_at, hashtags, is_mock) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, true) on conflict (id) do nothing`,
      [id, post.temple, post.kind, j(post.title), j(post.body), post.verse ?? null, post.source ?? null, hoursAgo(post.hours), hashtagsIn(Object.values(post.body).join(" "))]);
    await attach(id, post.key, post.images);
  }

  // Likes and comments, spread unevenly but the same on every install.
  for (const [p, postId] of postIds.entries()) {
    for (const [u, person] of PEOPLE.entries()) {
      if ((p * 7 + u * 3) % 11 < 6) await pool.query("insert into post_likes (post_id, user_id) values ($1, $2) on conflict do nothing", [postId, user(person.key)]);
    }
    const count = (p * 5) % 4;
    for (let c = 0; c < count; c++) {
      const who = PEOPLE[(p + c * 3 + 1) % PEOPLE.length]!;
      await pool.query(
        "insert into post_comments (id, post_id, user_id, body, created_at) values ($1, $2, $3, $4, now() - make_interval(mins => $5)) on conflict (id) do nothing",
        [idFor(`comment:${p}:${c}`), postId, user(who.key), COMMENTS[(p * 3 + c * 5) % COMMENTS.length], 20 + c * 17 + p]);
    }
  }

  // A temple with no photos yet gets three sample ones, so its page and the feed bar are not bare.
  for (const [templeId, names] of Object.entries(TEMPLE_PHOTOS)) {
    if (!temples.has(templeId) || (await pool.query("select 1 from temple_photos where temple_id = $1 limit 1", [templeId])).rowCount) continue;
    for (const [position, name] of names.entries()) {
      const path = await put(STORAGE.templeBucket, name, `${templeId}-${position}`);
      await pool.query(
        "insert into temple_photos (id, temple_id, path, is_cover, sort_order) values ($1, $2, $3, $4, $5) on conflict do nothing",
        [idFor(`temple-photo:${templeId}:${position}`), templeId, path, position === 0, position]);
    }
  }
  log(`sample social content added: ${PEOPLE.length} accounts, ${POSTS.length + TEMPLE_POSTS.length} posts`);
}
