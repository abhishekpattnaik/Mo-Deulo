/**
 * Alert wording, per language. Every value printed comes from a database row.
 * (Odia and Hindi are drafts awaiting native-speaker review.)
 */
import type { Locale } from "../../config/constants.js";

interface Values { ritual: string; temple: string; minutes: number; sample: boolean }
interface Templates { sample: string; title(v: Values): string; body(v: Values): string }

const title = (v: Values, sample: string) => `${v.ritual} · ${v.temple}${v.sample ? sample : ""}`;

const TEMPLATES: Record<Locale, Templates> = {
  en: {
    sample: " (sample timing)",
    title: (v) => title(v, TEMPLATES.en.sample),
    body: (v) => `Starts in ${v.minutes} min. Tap to open Darshan.`,
  },
  or: {
    sample: " (ନମୁନା ସମୟ)",
    title: (v) => title(v, TEMPLATES.or.sample),
    body: (v) => `${v.minutes} ମିନିଟ୍‌ରେ ଆରମ୍ଭ ହେବ। ଦର୍ଶନ ଖୋଲିବାକୁ ଟ୍ୟାପ୍ କରନ୍ତୁ।`,
  },
  hi: {
    sample: " (नमूना समय)",
    title: (v) => title(v, TEMPLATES.hi.sample),
    body: (v) => `${v.minutes} मिनट में आरंभ। दर्शन खोलने के लिए टैप करें।`,
  },
};

export const alertText = (locale: Locale, values: Values) => ({
  title: TEMPLATES[locale].title(values),
  body: TEMPLATES[locale].body(values),
});
