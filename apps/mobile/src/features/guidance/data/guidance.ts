/**
 * ⚠️ SAMPLE mappings. Which sevas suit which need, and which rituals suit
 * which observance, are placeholders to be set by the temples.
 */
import type { IconName } from "@/core/feature";

export const LIFE_NEEDS: { key: string; icon: IconName; sevaIds: string[] }[] = [
  { key: "financial_stability", icon: "wallet", sevaIds: ["lingaraj-rudrabhishek", "chandi-kumkum"] },
  { key: "career_study", icon: "school", sevaIds: ["lingaraj-archana", "chandi-archana"] },
  { key: "health_peace", icon: "leaf", sevaIds: ["lingaraj-deepa", "chandi-path"] },
  { key: "dosha_protection", icon: "shield-checkmark", sevaIds: ["lingaraj-rudrabhishek", "chandi-path"] },
  { key: "home_milestones", icon: "home", sevaIds: ["lingaraj-grah-pravesh", "chandi-grah-pravesh"] },
];

/** Observance key → sevas recommended for that day. */
export const RITUALS_FOR: Record<string, string[]> = {
  ekadashi: ["lingaraj-archana", "chandi-archana"],
  purnima: ["lingaraj-deepa", "chandi-kumkum"],
  amavasya: ["lingaraj-deepa", "chandi-path"],
  pradosh: ["lingaraj-rudrabhishek"],
};
