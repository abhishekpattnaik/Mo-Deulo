/**
 * Names used by the calculated Panji and Kundli, in English, Odia and Hindi.
 * (Odia and Hindi spellings are drafts awaiting native-speaker review.)
 */
type L = { en: string; or: string; hi: string };
const L = (en: string, or: string, hi: string): L => ({ en, or, hi });

/** The fourteen tithis that occur in both fortnights, Pratipada to Chaturdashi. */
export const TITHIS: L[] = [
  L("Pratipada", "ପ୍ରତିପଦ", "प्रतिपदा"), L("Dwitiya", "ଦ୍ୱିତୀୟା", "द्वितीया"), L("Tritiya", "ତୃତୀୟା", "तृतीया"),
  L("Chaturthi", "ଚତୁର୍ଥୀ", "चतुर्थी"), L("Panchami", "ପଞ୍ଚମୀ", "पंचमी"), L("Shashthi", "ଷଷ୍ଠୀ", "षष्ठी"),
  L("Saptami", "ସପ୍ତମୀ", "सप्तमी"), L("Ashtami", "ଅଷ୍ଟମୀ", "अष्टमी"), L("Navami", "ନବମୀ", "नवमी"),
  L("Dashami", "ଦଶମୀ", "दशमी"), L("Ekadashi", "ଏକାଦଶୀ", "एकादशी"), L("Dwadashi", "ଦ୍ୱାଦଶୀ", "द्वादशी"),
  L("Trayodashi", "ତ୍ରୟୋଦଶୀ", "त्रयोदशी"), L("Chaturdashi", "ଚତୁର୍ଦ୍ଦଶୀ", "चतुर्दशी"),
];
export const PURNIMA = L("Purnima", "ପୂର୍ଣ୍ଣିମା", "पूर्णिमा");
export const AMAVASYA = L("Amavasya", "ଅମାବାସ୍ୟା", "अमावस्या");
export const SHUKLA = L("Shukla Paksha", "ଶୁକ୍ଳ ପକ୍ଷ", "शुक्ल पक्ष");
export const KRISHNA = L("Krishna Paksha", "କୃଷ୍ଣ ପକ୍ଷ", "कृष्ण पक्ष");

export const NAKSHATRAS: L[] = [
  L("Ashwini", "ଅଶ୍ୱିନୀ", "अश्विनी"), L("Bharani", "ଭରଣୀ", "भरणी"), L("Krittika", "କୃତ୍ତିକା", "कृत्तिका"),
  L("Rohini", "ରୋହିଣୀ", "रोहिणी"), L("Mrigashira", "ମୃଗଶିରା", "मृगशिरा"), L("Ardra", "ଆର୍ଦ୍ରା", "आर्द्रा"),
  L("Punarvasu", "ପୁନର୍ବସୁ", "पुनर्वसु"), L("Pushya", "ପୁଷ୍ୟା", "पुष्य"), L("Ashlesha", "ଅଶ୍ଳେଷା", "आश्लेषा"),
  L("Magha", "ମଘା", "मघा"), L("Purva Phalguni", "ପୂର୍ବ ଫାଲ୍ଗୁନୀ", "पूर्व फाल्गुनी"), L("Uttara Phalguni", "ଉତ୍ତର ଫାଲ୍ଗୁନୀ", "उत्तर फाल्गुनी"),
  L("Hasta", "ହସ୍ତା", "हस्त"), L("Chitra", "ଚିତ୍ରା", "चित्रा"), L("Swati", "ସ୍ୱାତୀ", "स्वाति"),
  L("Vishakha", "ବିଶାଖା", "विशाखा"), L("Anuradha", "ଅନୁରାଧା", "अनुराधा"), L("Jyeshtha", "ଜ୍ୟେଷ୍ଠା", "ज्येष्ठा"),
  L("Mula", "ମୂଳା", "मूल"), L("Purva Ashadha", "ପୂର୍ବାଷାଢ଼ା", "पूर्वाषाढ़ा"), L("Uttara Ashadha", "ଉତ୍ତରାଷାଢ଼ା", "उत्तराषाढ़ा"),
  L("Shravana", "ଶ୍ରବଣା", "श्रवण"), L("Dhanishta", "ଧନିଷ୍ଠା", "धनिष्ठा"), L("Shatabhisha", "ଶତଭିଷା", "शतभिषा"),
  L("Purva Bhadrapada", "ପୂର୍ବ ଭାଦ୍ରପଦ", "पूर्व भाद्रपद"), L("Uttara Bhadrapada", "ଉତ୍ତର ଭାଦ୍ରପଦ", "उत्तर भाद्रपद"), L("Revati", "ରେବତୀ", "रेवती"),
];

export const YOGAS: L[] = [
  L("Vishkambha", "ବିଷ୍କମ୍ଭ", "विष्कम्भ"), L("Priti", "ପ୍ରୀତି", "प्रीति"), L("Ayushman", "ଆୟୁଷ୍ମାନ", "आयुष्मान"),
  L("Saubhagya", "ସୌଭାଗ୍ୟ", "सौभाग्य"), L("Shobhana", "ଶୋଭନ", "शोभन"), L("Atiganda", "ଅତିଗଣ୍ଡ", "अतिगण्ड"),
  L("Sukarma", "ସୁକର୍ମା", "सुकर्मा"), L("Dhriti", "ଧୃତି", "धृति"), L("Shula", "ଶୂଳ", "शूल"),
  L("Ganda", "ଗଣ୍ଡ", "गण्ड"), L("Vriddhi", "ବୃଦ୍ଧି", "वृद्धि"), L("Dhruva", "ଧ୍ରୁବ", "ध्रुव"),
  L("Vyaghata", "ବ୍ୟାଘାତ", "व्याघात"), L("Harshana", "ହର୍ଷଣ", "हर्षण"), L("Vajra", "ବଜ୍ର", "वज्र"),
  L("Siddhi", "ସିଦ୍ଧି", "सिद्धि"), L("Vyatipata", "ବ୍ୟତୀପାତ", "व्यतीपात"), L("Variyan", "ବରୀୟାନ", "वरीयान"),
  L("Parigha", "ପରିଘ", "परिघ"), L("Shiva", "ଶିବ", "शिव"), L("Siddha", "ସିଦ୍ଧ", "सिद्ध"),
  L("Sadhya", "ସାଧ୍ୟ", "साध्य"), L("Shubha", "ଶୁଭ", "शुभ"), L("Shukla", "ଶୁକ୍ଳ", "शुक्ल"),
  L("Brahma", "ବ୍ରହ୍ମ", "ब्रह्म"), L("Indra", "ଇନ୍ଦ୍ର", "इन्द्र"), L("Vaidhriti", "ବୈଧୃତି", "वैधृति"),
];

/** Observances that follow from the tithi alone. `key` is stable and is what other features match on. */
export const OBSERVANCES: Record<string, L> = {
  ekadashi: L("Ekadashi Vrat", "ଏକାଦଶୀ ବ୍ରତ", "एकादशी व्रत"),
  pradosh: L("Pradosh Vrat", "ପ୍ରଦୋଷ ବ୍ରତ", "प्रदोष व्रत"),
  purnima: L("Purnima", "ପୂର୍ଣ୍ଣିମା", "पूर्णिमा"),
  amavasya: L("Amavasya", "ଅମାବାସ୍ୟା", "अमावस्या"),
  sankashti: L("Sankashti Chaturthi", "ସଙ୍କଷ୍ଟୀ ଚତୁର୍ଥୀ", "संकष्टी चतुर्थी"),
};

/** The twelve signs in order, matching the app's rashi keys. */
export const RASHI_KEYS = ["mesha", "vrishabha", "mithuna", "karka", "simha", "kanya", "tula", "vrishchika", "dhanu", "makara", "kumbha", "meena"] as const;
