import type { FeatureKey } from "./features";

/** Every in-app route. Screens navigate with these, never with string literals. */
export const ROUTES = {
  today: "/",
  panji: "/panji",
  astrology: "/astrology",
  darshan: "/darshan",
  bookings: "/bookings",
  settings: "/settings",
  book: "/book",
  sevaDetails: "/book/[sevaId]",
  checkout: "/book/checkout",
  confirmation: "/book/confirmation",
  bookingDetails: "/booking/[bookingId]",
  temple: "/temple",
  /** A real temple's own page (not My Mandir, the devotee's home shrine, which is `temple`). */
  templePage: "/temples/[templeId]",
  /** Every temple, to browse and follow. */
  temples: "/temples",
  /** The whole feed, with the box to write a post. */
  feed: "/feed",
  /** The devotee's own public profile, other devotees, and one devotee's page. */
  myPublicProfile: "/social/me",
  people: "/people",
  person: "/people/[userId]",
  /** For pandits: their profile and their requests to temples. */
  pandit: "/pandit",
  profile: "/profile",
  library: "/library",
  libraryWork: "/library/[workId]",
  alerts: "/alerts",
} as const;

/**
 * Bottom tabs, in order (five at most: an iPhone folds any more into "More").
 * `feature` ties a tab to its switch in FEATURE_FLAGS. `sf` names are Apple's
 * SF Symbols for the native iOS tab bar; `icon` names are the Ionicons used elsewhere.
 */
export const TABS = [
  { name: "index", labelKey: "tabs.today", icon: "sunny-outline", iconActive: "sunny", sf: "sun.max", sfActive: "sun.max.fill", feature: null },
  { name: "panji", labelKey: "tabs.panji", icon: "calendar-outline", iconActive: "calendar", sf: "calendar", sfActive: "calendar", feature: "panji" },
  { name: "astrology", labelKey: "tabs.astrology", icon: "moon-outline", iconActive: "moon", sf: "moon.stars", sfActive: "moon.stars.fill", feature: "rashifal" },
  { name: "darshan", labelKey: "tabs.darshan", icon: "videocam-outline", iconActive: "videocam", sf: "video", sfActive: "video.fill", feature: "darshan" },
  { name: "bookings", labelKey: "tabs.bookings", icon: "receipt-outline", iconActive: "receipt", sf: "doc.text", sfActive: "doc.text.fill", feature: "booking" },
] as const satisfies readonly { name: string; labelKey: string; icon: string; iconActive: string; sf: string; sfActive: string; feature: FeatureKey | null }[];

export const TAB_BAR = {
  labelFontSize: 11,
  /** iOS: the bar shrinks out of the way while a page is scrolled down. */
  minimizeBehavior: "onScrollDown",
} as const;
