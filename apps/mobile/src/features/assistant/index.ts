import type { FeatureModule } from "@/core/feature";
import { AssistantOverlay } from "./AssistantOverlay";
import { locales } from "./locales";

export const assistantFeature: FeatureModule = { key: "assistant", locales, Overlay: AssistantOverlay };
