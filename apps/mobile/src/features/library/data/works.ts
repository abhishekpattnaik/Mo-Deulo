/**
 * ⚠️ SAMPLE library content: a few short, well-known public-domain passages,
 * included so the reader can be tried. They have NOT been checked by a
 * scholar. Full texts are added only after a rights and accuracy review
 * (see the gates in docs/02).
 */
import type { LocalizedText } from "@modeula/shared-types";
import type { IconName } from "@/core/feature";

export type WorkKind = "gita" | "bhagabata" | "chalisa" | "stotra" | "aarti" | "vrat_katha";

export interface Section {
  id: string;
  title: LocalizedText;
  /** The passage in its original language and script. Empty when the text is still to be added. */
  original: string;
  meaning: LocalizedText;
  /** Ready for a later phase: narration and its timed transcript. */
  audio_url?: string;
  transcript_segments?: { start_ms: number; end_ms: number; text: string }[];
}

export interface Work {
  id: string;
  kind: WorkKind;
  icon: IconName;
  title: LocalizedText;
  sections: Section[];
  /** The observance this work is the Vrat Katha for, if any. */
  kathaFor?: string;
}

const L = (en: string, or: string, hi: string): LocalizedText => ({ en, or, hi });

export const works: Work[] = [
  {
    id: "gita", kind: "gita", icon: "book",
    title: L("Bhagavad Gita", "ଭଗବଦ୍ ଗୀତା", "भगवद् गीता"),
    sections: [{
      id: "gita-2-47",
      title: L("Chapter 2, verse 47", "ଅଧ୍ୟାୟ ୨, ଶ୍ଳୋକ ୪୭", "अध्याय 2, श्लोक 47"),
      original: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि॥",
      meaning: L(
        "You have a right to your work, but never to its fruits. Do not let the fruits of action be your motive, and do not be attached to inaction.",
        "ତୁମର ଅଧିକାର କେବଳ କର୍ମରେ, ତା'ର ଫଳରେ କେବେ ନୁହେଁ। କର୍ମଫଳକୁ ଉଦ୍ଦେଶ୍ୟ କର ନାହିଁ, ଏବଂ କର୍ମ ନ କରିବାରେ ମଧ୍ୟ ଆସକ୍ତ ହୁଅ ନାହିଁ।",
        "तुम्हारा अधिकार केवल कर्म करने में है, उसके फल में कभी नहीं। कर्मफल को अपना उद्देश्य मत बनाओ, और कर्म न करने में भी आसक्त मत हो।",
      ),
    }],
  },
  {
    id: "hanuman-chalisa", kind: "chalisa", icon: "flame",
    title: L("Hanuman Chalisa", "ହନୁମାନ ଚାଳିଶା", "हनुमान चालीसा"),
    sections: [
      {
        id: "chalisa-doha",
        title: L("Opening doha", "ପ୍ରାରମ୍ଭିକ ଦୋହା", "प्रारंभिक दोहा"),
        original: "श्रीगुरु चरन सरोज रज, निज मनु मुकुरु सुधारि।\nबरनउँ रघुबर बिमल जसु, जो दायकु फल चारि॥",
        meaning: L(
          "Having cleansed the mirror of my mind with the dust of my Guru's lotus feet, I describe the pure glory of Shri Ram, which grants the four fruits of life.",
          "ଗୁରୁଙ୍କ ପାଦପଦ୍ମର ଧୂଳିରେ ନିଜ ମନରୂପୀ ଦର୍ପଣକୁ ପରିଷ୍କାର କରି, ମୁଁ ଶ୍ରୀରାମଙ୍କ ନିର୍ମଳ ଯଶ ବର୍ଣ୍ଣନା କରୁଛି, ଯାହା ଜୀବନର ଚାରି ଫଳ ଦିଏ।",
          "गुरु के चरण-कमलों की धूल से अपने मन रूपी दर्पण को स्वच्छ करके, मैं श्रीराम के निर्मल यश का वर्णन करता हूँ, जो जीवन के चारों फल देने वाला है।",
        ),
      },
      {
        id: "chalisa-1",
        title: L("First chaupai", "ପ୍ରଥମ ଚୌପାଈ", "पहली चौपाई"),
        original: "जय हनुमान ज्ञान गुन सागर।\nजय कपीस तिहुँ लोक उजागर॥",
        meaning: L(
          "Victory to Hanuman, ocean of wisdom and virtue. Victory to the lord of the monkeys, who illumines the three worlds.",
          "ଜ୍ଞାନ ଓ ଗୁଣର ସାଗର ହନୁମାନଙ୍କ ଜୟ ହେଉ। ତିନି ଲୋକକୁ ଆଲୋକିତ କରୁଥିବା କପୀଶଙ୍କ ଜୟ ହେଉ।",
          "ज्ञान और गुणों के सागर हनुमान जी की जय हो। तीनों लोकों को प्रकाशित करने वाले कपीश की जय हो।",
        ),
      },
    ],
  },
  {
    id: "jagdish-aarti", kind: "aarti", icon: "sunny",
    title: L("Om Jai Jagdish Hare", "ଓଁ ଜୟ ଜଗଦୀଶ ହରେ", "ॐ जय जगदीश हरे"),
    sections: [{
      id: "aarti-1",
      title: L("Opening verse", "ପ୍ରଥମ ପଦ", "पहला पद"),
      original: "ॐ जय जगदीश हरे, स्वामी जय जगदीश हरे।\nभक्त जनों के संकट, दास जनों के संकट,\nक्षण में दूर करे॥",
      meaning: L(
        "Glory to the Lord of the universe, who removes the troubles of devotees in a moment.",
        "ଜଗତର ପ୍ରଭୁଙ୍କ ଜୟ ହେଉ, ଯିଏ ଭକ୍ତମାନଙ୍କ ସଙ୍କଟ କ୍ଷଣକରେ ଦୂର କରନ୍ତି।",
        "जगत के स्वामी की जय हो, जो भक्तों के संकट क्षण भर में दूर कर देते हैं।",
      ),
    }],
  },
  {
    id: "odia-bhagabata", kind: "bhagabata", icon: "library",
    title: L("Odia Bhagabata", "ଓଡ଼ିଆ ଭାଗବତ", "ओड़िया भागवत"),
    // Deliberately empty: the text is to be supplied and checked, not typed from memory.
    sections: [{ id: "bhagabata-pending", title: L("To be added", "ଯୋଡ଼ାଯିବ", "जोड़ा जाएगा"), original: "", meaning: L("", "", "") }],
  },
  {
    id: "ekadashi-katha", kind: "vrat_katha", icon: "moon", kathaFor: "ekadashi",
    title: L("Ekadashi Vrat Katha", "ଏକାଦଶୀ ବ୍ରତ କଥା", "एकादशी व्रत कथा"),
    // A neutral description, not the traditional katha, which is to be added after review.
    sections: [{
      id: "ekadashi-about",
      title: L("About the vrat", "ବ୍ରତ ବିଷୟରେ", "व्रत के बारे में"),
      original: "",
      meaning: L(
        "Ekadashi is the eleventh day of each lunar fortnight. Many devotees fast, pray and read sacred texts on this day. The traditional katha will be added here after review.",
        "ଏକାଦଶୀ ପ୍ରତି ପକ୍ଷର ଏକାଦଶ ଦିନ। ଅନେକ ଭକ୍ତ ଏହି ଦିନ ଉପବାସ, ପ୍ରାର୍ଥନା ଓ ଗ୍ରନ୍ଥ ପାଠ କରନ୍ତି। ସମୀକ୍ଷା ପରେ ପାରମ୍ପରିକ କଥା ଏଠାରେ ଯୋଡ଼ାଯିବ।",
        "एकादशी प्रत्येक पक्ष का ग्यारहवाँ दिन है। बहुत से भक्त इस दिन उपवास, प्रार्थना और ग्रंथ पाठ करते हैं। समीक्षा के बाद पारंपरिक कथा यहाँ जोड़ी जाएगी।",
      ),
    }],
  },
];

const workMap = new Map(works.map((w) => [w.id, w]));
export const workById = (id?: string) => (id ? workMap.get(id) : undefined);
