import type { FeatureKey } from "./features";

/** Every in-app route. Screens navigate with these, never with string literals. */
export const ROUTES = {
  today: "/",
  panji: "/panji",
  darshan: "/darshan",
  bookings: "/bookings",
  settings: "/settings",
  book: "/book",
  sevaDetails: "/book/[sevaId]",
  checkout: "/book/checkout",
  confirmation: "/book/confirmation",
  bookingDetails: "/booking/[bookingId]",
  temple: "/temple",
  profile: "/profile",
  library: "/library",
  libraryWork: "/library/[workId]",
  alerts: "/alerts",
} as const;

/** Bottom tabs, in order. `feature` ties a tab to its switch in FEATURE_FLAGS. */
export const TABS = [
  { name: "index", labelKey: "tabs.today", icon: "sunny-outline", iconActive: "sunny", feature: null },
  { name: "panji", labelKey: "tabs.panji", icon: "calendar-outline", iconActive: "calendar", feature: "panji" },
  { name: "darshan", labelKey: "tabs.darshan", icon: "videocam-outline", iconActive: "videocam", feature: "darshan" },
  { name: "bookings", labelKey: "tabs.bookings", icon: "receipt-outline", iconActive: "receipt", feature: "booking" },
  { name: "settings", labelKey: "tabs.settings", icon: "settings-outline", iconActive: "settings", feature: "settings" },
] as const satisfies readonly { name: string; labelKey: string; icon: string; iconActive: string; feature: FeatureKey | null }[];

export const TAB_BAR = { labelFontSize: 11 } as const;
