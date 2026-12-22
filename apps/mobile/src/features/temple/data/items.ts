import type { IconName } from "@/core/feature";

export const ITEM_KINDS = ["idol", "diya", "bell", "kalash", "flowers", "photo"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

/** Tray icons. The 3D models themselves are in scene/Models.tsx. */
export const ITEM_ICONS: Record<ItemKind, IconName> = {
  idol: "body",
  diya: "flame",
  bell: "notifications",
  kalash: "trophy",
  flowers: "flower",
  photo: "image",
};

/** What sits in one place on a shelf. `photoUri` is set only for kind "photo". */
export interface PlacedItem {
  kind: ItemKind;
  photoUri?: string;
}

export interface MandirLayout {
  shelves: number;
  /** Keyed by slotId(shelf, index). */
  slots: Record<string, PlacedItem>;
}

export const slotId = (shelf: number, index: number) => `${shelf}:${index}`;
export const shelfOf = (id: string) => Number(id.split(":")[0]);
export const indexOf = (id: string) => Number(id.split(":")[1]);

const isItemKind = (v: unknown): v is ItemKind => (ITEM_KINDS as readonly unknown[]).includes(v);

/** Checks saved data before trusting it; anything malformed is dropped. */
export function parseLayout(raw: unknown, limits: { min: number; max: number; fallback: number; slots: number }): MandirLayout {
  const data = (raw ?? {}) as Partial<MandirLayout>;
  const shelves = Number.isInteger(data.shelves) && data.shelves! >= limits.min && data.shelves! <= limits.max
    ? data.shelves!
    : limits.fallback;
  const slots: Record<string, PlacedItem> = {};
  for (const [id, item] of Object.entries(data.slots ?? {})) {
    const valid = /^\d+:\d+$/.test(id) && shelfOf(id) < shelves && indexOf(id) < limits.slots && isItemKind(item?.kind);
    if (!valid) continue;
    if (item.kind === "photo" && typeof item.photoUri !== "string") continue;
    slots[id] = item.kind === "photo" ? { kind: "photo", photoUri: item.photoUri } : { kind: item.kind };
  }
  return { shelves, slots };
}
