/**
 * Names and wording for the day's guidance, in English, Odia and Hindi.
 *
 * ⚠️ DRAFT CONTENT. The observances are the widely followed associations of
 * each weekday's graha; regional practice in Odisha may differ. They and the
 * Odia and Hindi wording must be reviewed by a pandit and a native speaker
 * before launch (content gate in docs/02).
 */
type L = { en: string; or: string; hi: string };
const L = (en: string, or: string, hi: string): L => ({ en, or, hi });

export const WINDOW_NAMES = {
  brahma_muhurta: L("Brahma Muhurta", "ବ୍ରାହ୍ମ ମୁହୂର୍ତ୍ତ", "ब्रह्म मुहूर्त"),
  abhijit: L("Abhijit Muhurat", "ଅଭିଜିତ ମୁହୂର୍ତ୍ତ", "अभिजित मुहूर्त"),
  rahu_kaal: L("Rahu Kaal", "ରାହୁ କାଳ", "राहु काल"),
  yamaganda: L("Yamaganda", "ଯମଗଣ୍ଡ", "यमगंड"),
  gulika: L("Gulika Kaal", "ଗୁଳିକ କାଳ", "गुलिक काल"),
} as const;

export const CHOGHADIYA_NAMES = {
  amrit: L("Amrit", "ଅମୃତ", "अमृत"),
  shubh: L("Shubh", "ଶୁଭ", "शुभ"),
  labh: L("Labh", "ଲାଭ", "लाभ"),
  char: L("Char", "ଚର", "चर"),
  udveg: L("Udveg", "ଉଦ୍‌ବେଗ", "उद्वेग"),
  kaal: L("Kaal", "କାଳ", "काल"),
  rog: L("Rog", "ରୋଗ", "रोग"),
} as const;

/** What each favourable choghadiya is traditionally used for. */
export const PURPOSES = {
  any: L("Any important decision or new beginning", "ଯେକୌଣସି ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ନିଷ୍ପତ୍ତି ବା ନୂଆ ଆରମ୍ଭ", "कोई भी महत्वपूर्ण निर्णय या नई शुरुआत"),
  ceremony: L("Ceremonies, family and relationship matters", "ପୂଜା, ପରିବାର ଓ ସମ୍ପର୍କ ସମ୍ବନ୍ଧୀୟ କାମ", "पूजा, परिवार और रिश्तों के काम"),
  money: L("Money, business and study", "ଅର୍ଥ, ବ୍ୟବସାୟ ଓ ପଢ଼ା", "धन, व्यापार और पढ़ाई"),
  travel: L("Travel and moving", "ଯାତ୍ରା ଓ ସ୍ଥାନ ପରିବର୍ତ୍ତନ", "यात्रा और स्थान परिवर्तन"),
} as const;

export interface Remedy { graha: L; deity: L; observance: L; charity: L; mantra: L }

/** The day's traditional observance for peace of the ruling graha (grah shanti), by weekday lord. */
export const REMEDIES: Record<"surya" | "chandra" | "mangal" | "budh" | "guru" | "shukra" | "shani", Remedy> = {
  surya: {
    graha: L("Surya (Sun)", "ସୂର୍ଯ୍ୟ", "सूर्य"),
    deity: L("Surya Dev", "ସୂର୍ଯ୍ୟ ଦେବ", "सूर्य देव"),
    observance: L("Offer water to the rising Sun.", "ଉଦୟ ସୂର୍ଯ୍ୟଙ୍କୁ ଜଳ ଅର୍ପଣ କରନ୍ତୁ।", "उगते सूर्य को जल अर्पित करें।"),
    charity: L("Give wheat or jaggery.", "ଗହମ ବା ଗୁଡ଼ ଦାନ କରନ୍ତୁ।", "गेहूं या गुड़ का दान करें।"),
    mantra: L("Om Suryaya Namah", "ଓଁ ସୂର୍ଯ୍ୟାୟ ନମଃ", "ॐ सूर्याय नमः"),
  },
  chandra: {
    graha: L("Chandra (Moon)", "ଚନ୍ଦ୍ର", "चंद्र"),
    deity: L("Lord Shiva", "ଭଗବାନ ଶିବ", "भगवान शिव"),
    observance: L("Offer water or milk to a Shiva linga.", "ଶିବଲିଙ୍ଗରେ ଜଳ ବା କ୍ଷୀର ଅର୍ପଣ କରନ୍ତୁ।", "शिवलिंग पर जल या दूध चढ़ाएं।"),
    charity: L("Give rice or milk.", "ଚାଉଳ ବା କ୍ଷୀର ଦାନ କରନ୍ତୁ।", "चावल या दूध का दान करें।"),
    mantra: L("Om Namah Shivaya", "ଓଁ ନମଃ ଶିବାୟ", "ॐ नमः शिवाय"),
  },
  mangal: {
    graha: L("Mangal (Mars)", "ମଙ୍ଗଳ", "मंगल"),
    deity: L("Lord Hanuman", "ଭଗବାନ ହନୁମାନ", "भगवान हनुमान"),
    observance: L("Recite the Hanuman Chalisa.", "ହନୁମାନ ଚାଳିଶା ପାଠ କରନ୍ତୁ।", "हनुमान चालीसा का पाठ करें।"),
    charity: L("Give red lentils (masoor).", "ମସୁର ଡାଲି ଦାନ କରନ୍ତୁ।", "मसूर दाल का दान करें।"),
    mantra: L("Om Angarakaya Namah", "ଓଁ ଅଙ୍ଗାରକାୟ ନମଃ", "ॐ अंगारकाय नमः"),
  },
  budh: {
    graha: L("Budh (Mercury)", "ବୁଧ", "बुध"),
    deity: L("Lord Ganesha", "ଭଗବାନ ଗଣେଶ", "भगवान गणेश"),
    observance: L("Offer durva grass to Lord Ganesha.", "ଗଣେଶଙ୍କୁ ଦୂବ ଘାସ ଅର୍ପଣ କରନ୍ତୁ।", "गणेश जी को दूर्वा अर्पित करें।"),
    charity: L("Give green moong.", "ସବୁଜ ମୁଗ ଦାନ କରନ୍ତୁ।", "हरी मूंग का दान करें।"),
    mantra: L("Om Budhaya Namah", "ଓଁ ବୁଧାୟ ନମଃ", "ॐ बुधाय नमः"),
  },
  guru: {
    graha: L("Guru (Jupiter)", "ଗୁରୁ", "गुरु"),
    deity: L("Lord Vishnu", "ଭଗବାନ ବିଷ୍ଣୁ", "भगवान विष्णु"),
    observance: L("Offer yellow flowers to Lord Vishnu.", "ବିଷ୍ଣୁଙ୍କୁ ହଳଦିଆ ଫୁଲ ଅର୍ପଣ କରନ୍ତୁ।", "विष्णु जी को पीले फूल अर्पित करें।"),
    charity: L("Give chana dal or turmeric.", "ବୁଟ ଡାଲି ବା ହଳଦୀ ଦାନ କରନ୍ତୁ।", "चना दाल या हल्दी का दान करें।"),
    mantra: L("Om Brihaspataye Namah", "ଓଁ ବୃହସ୍ପତୟେ ନମଃ", "ॐ बृहस्पतये नमः"),
  },
  shukra: {
    graha: L("Shukra (Venus)", "ଶୁକ୍ର", "शुक्र"),
    deity: L("Goddess Lakshmi", "ମା' ଲକ୍ଷ୍ମୀ", "माँ लक्ष्मी"),
    observance: L("Offer white flowers to Goddess Lakshmi.", "ମା' ଲକ୍ଷ୍ମୀଙ୍କୁ ଧଳା ଫୁଲ ଅର୍ପଣ କରନ୍ତୁ।", "माँ लक्ष्मी को सफेद फूल अर्पित करें।"),
    charity: L("Give rice or white sweets.", "ଚାଉଳ ବା ଧଳା ମିଠା ଦାନ କରନ୍ତୁ।", "चावल या सफेद मिठाई का दान करें।"),
    mantra: L("Om Shukraya Namah", "ଓଁ ଶୁକ୍ରାୟ ନମଃ", "ॐ शुक्राय नमः"),
  },
  shani: {
    graha: L("Shani (Saturn)", "ଶନି", "शनि"),
    deity: L("Shani Dev", "ଶନି ଦେବ", "शनि देव"),
    observance: L("Light a sesame-oil lamp in the evening.", "ସନ୍ଧ୍ୟାରେ ରାଶି ତେଲର ଦୀପ ଜାଳନ୍ତୁ।", "शाम को तिल के तेल का दीपक जलाएं।"),
    charity: L("Give black sesame or mustard oil.", "କଳା ରାଶି ବା ସୋରିଷ ତେଲ ଦାନ କରନ୍ତୁ।", "काले तिल या सरसों के तेल का दान करें।"),
    mantra: L("Om Shanaishcharaya Namah", "ଓଁ ଶନୈଶ୍ଚରାୟ ନମଃ", "ॐ शनैश्चराय नमः"),
  },
};
