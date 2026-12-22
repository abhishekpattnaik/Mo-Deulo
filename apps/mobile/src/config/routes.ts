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
  /** The Feed tab, the Search tab and the Profile tab. */
  feed: "/feed",
  search: "/search",
  me: "/me",
  /** Writing a post. */
  compose: "/compose",
  /** A list of posts opened at one of them (from a grid), and one post by its id (from a link or an activity). */
  posts: "/posts",
  post: "/post/[postId]",
  /** Editing the devotee's own public profile, the directory of devotees, and one devotee's page. */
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
 * Bottom tabs, in order: exactly five, which is what an iPhone's tab bar holds
 * before it folds the rest into "More". `feature` ties a tab to its switch in
 * FEATURE_FLAGS. `sf` names are Apple's SF Symbols for the native iOS tab bar;
 * `icon` names are the Ionicons used elsewhere.
 */
export const TABS = [
  { name: "index", labelKey: "tabs.dashboard", icon: "home-outline", iconActive: "home", sf: "house", sfActive: "house.fill", feature: null },
  { name: "feed", labelKey: "tabs.feed", icon: "albums-outline", iconActive: "albums", sf: "rectangle.stack", sfActive: "rectangle.stack.fill", feature: "feed" },
  { name: "search", labelKey: "tabs.search", icon: "search-outline", iconActive: "search", sf: "magnifyingglass", sfActive: "magnifyingglass", feature: "explore" },
  { name: "astrology", labelKey: "tabs.astrology", icon: "moon-outline", iconActive: "moon", sf: "moon.stars", sfActive: "moon.stars.fill", feature: "rashifal" },
  { name: "me", labelKey: "tabs.profile", icon: "person-outline", iconActive: "person", sf: "person", sfActive: "person.fill", feature: "social" },
] as const satisfies readonly { name: string; labelKey: string; icon: string; iconActive: string; sf: string; sfActive: string; feature: FeatureKey | null }[];

export const TAB_BAR = {
  labelFontSize: 11,
  /** iOS: the bar shrinks out of the way while a page is scrolled down. */
  minimizeBehavior: "onScrollDown",
} as const;

/**
 * The pages inside the Astrology tab, in the order they are shown. A feature
 * that contributes a page names it with one of these keys; another screen
 * opens a page by passing its key as SEGMENT_PARAM.
 */
export const ASTRO_PAGES = ["today", "ask", "panji", "rashifal", "kundli"] as const;
/** The tabs inside Profile. Grid, List and Saved are Profile's own; a feature may add more after them. */
export const PROFILE_PAGES = ["grid", "list", "saved", "bookings"] as const;
export const SEGMENT_PARAM = "segment";
/** Route parameter carrying a search to run, e.g. a tapped #hashtag. */
export const SEARCH_PARAM = "q";
/** Changes on every request, so asking for the same search a second time still runs it. */
export const SEARCH_AT_PARAM = "at";
/**
 * A hashtag travels in a route as "tag:name": a "#" in an address starts a
 * fragment and would be dropped on the way.
 */
const TAG_PREFIX = "tag:";
export const tagSearch = (hashtag: string) => `${TAG_PREFIX}${hashtag.replace(/^#/, "")}`;
export const readSearch = (param: string) => (param.startsWith(TAG_PREFIX) ? `#${param.slice(TAG_PREFIX.length)}` : param);

/** The in-app path of one post, for a link that is copied or shared. */
export const postPath = (postId: string) => ROUTES.post.replace("[postId]", encodeURIComponent(postId));
/** The in-app path of one devotee's page, for a link that is shared. */
export const personPath = (userId: string) => ROUTES.person.replace("[userId]", encodeURIComponent(userId));
