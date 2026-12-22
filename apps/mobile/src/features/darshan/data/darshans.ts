import type { Darshan } from "@modeula/shared-types";

const at = (h: number, m = 0) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

/** Covers all 5 Darshan states. Video IDs are placeholders until Phase 4. */
export const sampleDarshans: Darshan[] = [
  { id: "d1", temple_id: "lingaraj", state: "live", scheduled_at: at(6),
    title: { en: "Mangala Aarti", or: "ମଙ୍ଗଳ ଆରତି", hi: "मंगला आरती" } },
  { id: "d2", temple_id: "lingaraj", state: "upcoming", scheduled_at: at(19),
    title: { en: "Sandhya Aarti", or: "ସନ୍ଧ୍ୟା ଆରତି", hi: "संध्या आरती" } },
  { id: "d3", temple_id: "cuttack-chandi", state: "upcoming", scheduled_at: at(18, 30),
    title: { en: "Sandhya Aarti", or: "ସନ୍ଧ୍ୟା ଆରତି", hi: "संध्या आरती" } },
  { id: "d4", temple_id: "cuttack-chandi", state: "awaiting_broadcast", scheduled_at: at(5, 30),
    title: { en: "Morning Darshan", or: "ପ୍ରଭାତ ଦର୍ଶନ", hi: "प्रातः दर्शन" } },
  { id: "d5", temple_id: "lingaraj", state: "replay",
    title: { en: "Yesterday's Bhoga Aarti", or: "ଗତକାଲିର ଭୋଗ ଆରତି", hi: "कल की भोग आरती" } },
  { id: "d6", temple_id: "cuttack-chandi", state: "unavailable",
    title: { en: "Special Puja", or: "ବିଶେଷ ପୂଜା", hi: "विशेष पूजा" } },
];
