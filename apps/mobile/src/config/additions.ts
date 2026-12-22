/** Settings for the Phase 1B features. */

export const PROFILE = {
  /** Most family members that can be kept in the sankalp vault. */
  maxFamilyMembers: 6,
  /** Location accuracy asked of the device: coarse is enough to find a temple. */
  nameMaxLength: 80,
} as const;

/**
 * Places offered for "place of birth". A Kundli needs coordinates, and the app
 * has no address search yet, so the devotee picks the nearest listed city.
 */
export const BIRTH_PLACES = [
  { id: "bhubaneswar", name: "Bhubaneswar", lat: 20.2961, lng: 85.8245 },
  { id: "cuttack", name: "Cuttack", lat: 20.4625, lng: 85.883 },
  { id: "puri", name: "Puri", lat: 19.8135, lng: 85.8312 },
  { id: "rourkela", name: "Rourkela", lat: 22.2604, lng: 84.8536 },
  { id: "sambalpur", name: "Sambalpur", lat: 21.4669, lng: 83.9812 },
  { id: "berhampur", name: "Berhampur", lat: 19.315, lng: 84.7941 },
  { id: "kolkata", name: "Kolkata", lat: 22.5726, lng: 88.3639 },
  { id: "delhi", name: "Delhi", lat: 28.6139, lng: 77.209 },
  { id: "mumbai", name: "Mumbai", lat: 19.076, lng: 72.8777 },
  { id: "chennai", name: "Chennai", lat: 13.0827, lng: 80.2707 },
  { id: "bengaluru", name: "Bengaluru", lat: 12.9716, lng: 77.5946 },
  { id: "hyderabad", name: "Hyderabad", lat: 17.385, lng: 78.4867 },
] as const;
/** All listed places are in India, which has one time zone. */
export const BIRTH_UTC_OFFSET_MINUTES = 330;
/** Panji rows whose source starts with this were calculated, not taken from a published Panji. */
export const CALCULATED_PANJI_PREFIX = "calculated";

export const RASHIFAL = {
  periods: ["daily", "weekly", "monthly", "yearly"] as const,
  /** Highest score a bar can show. */
  maxScore: 100,
  scoreBarHeight: 8,
} as const;

export const GUIDANCE = {
  /** A ritual is suggested this many days before the day it is linked to. */
  surfaceDaysBefore: 7,
  /** Most sevas shown under one life need. */
  maxSevasPerNeed: 3,
} as const;

export const ASSISTANT = {
  maxQuestionLength: 500,
  /** Screens where the floating button is hidden so it never covers payment, the 3D view, the Astrology tab (which has its own guide), or posts and their action bars. */
  hiddenOnRoutes: ["/book/checkout", "/book/confirmation", "/temple", "/astrology", "/feed", "/search", "/me", "/compose", "/posts", "/post/", "/people", "/social"] as const,
  buttonSize: 56,
  /** How far above the bottom edge the button sits, clear of the tab bar. */
  buttonBottomOffset: 96,
  sheetHeightFraction: 0.72,
  sheetOpenMs: 260,
} as const;

export const LIBRARY = {
  fontSizes: [15, 18, 21, 25] as const,
  defaultFontSizeIndex: 1,
  lineHeightFactor: 1.7,
} as const;

export const ROUTINE = {
  /** The card is offered from this hour until noon, local time. */
  morningStartsAtHour: 4,
  morningEndsAtHour: 12,
} as const;

export const ALERTS = {
  leadMinuteOptions: [5, 10, 15] as const,
  defaultLeadMinutes: 10,
  /** Quiet hours offered as one switch: no alerts between these local hours. */
  quietStartHour: 22,
  quietEndHour: 6,
  /** Alerts are off until the devotee turns them on. */
  defaultEnabled: false,
  /** Key under which a notification carries its temple, so a tap can open Darshan there. */
  templeDataKey: "temple",
} as const;

/** The Astrology tab: the day's guidance and the guide's chat. */
export const ASTRO = {
  maxQuestionLength: 400,
  /** How many of the day's favourable slots the "Best times" card lists. */
  bestSlotsShown: 8,
  /** The chat keeps this many messages for the session; older ones drop off. Nothing is saved. */
  chatHistory: 30,
} as const;

/** The feed of temple posts on the Today screen. */
export const FEED = {
  /** Most posts shown on Today. */
  todayLimit: 8,
  /** Lines of a post shown before "Read more". */
  collapsedLines: 4,
} as const;

/** The Dashboard, the first tab. */
export const DASHBOARD = {
  /** Cards whose order is below this are shown first, above the shortcuts; the rest follow below. */
  firstBelow: 50,
} as const;

/** A real temple's own page. */
export const TEMPLE_PAGE = {
  /** Width to height of a photo in the gallery and of the cover on Today. */
  photoAspectRatio: 4 / 3,
  /** Size of the cover photo on the Today card. */
  coverThumbSize: 72,
} as const;

/** A pandit's own profile. The limits match the server's. */
export const PANDIT = {
  nameMaxLength: 120,
  bioMaxLength: 1000,
  maxYears: 80,
} as const;

/** The devotee social layer. The limits match the server's. */
export const SOCIAL = {
  displayNameMaxLength: 60,
  usernameMaxLength: 24,
  /** What a username may be: 3 to 24 lower-case letters, digits, dots or underscores. */
  usernamePattern: /^[a-z0-9_.]{3,24}$/,
  bioMaxLength: 150,
  postMaxLength: 1000,
  commentMaxLength: 500,
  /** Most photos on one post. */
  maxImages: 5,
  /** The kinds a devotee can file a post under. */
  categories: ["darshan", "festivals", "prasad", "shlokas", "devotion"] as const,
  /** JPEG quality of a photo picked for a post or an avatar: small enough to send quickly. */
  imageQuality: 0.5,
  avatarSize: 40,
  avatarSmallSize: 32,
  avatarLargeSize: 88,
  /** The circles in the bar at the top of the feed. */
  storySize: 68,
  storyRing: 3,
  /** Width to height of the picture on a post. */
  postImageAspectRatio: 1,
  /** Lines of a caption shown before "more". */
  captionLines: 2,
  /** Two taps this close together on a picture are a like. */
  doubleTapMs: 280,
  /** How long the heart stays on a picture after a double tap. */
  heartBurstMs: 700,
  heartBurstSize: 96,
  /** When the following feed has fewer posts than this, suggested posts are added below it. */
  suggestBelow: 12,
  /** How often the unread dot on the bell is checked while the app is open. */
  activityPollMs: 60_000,
} as const;

/** Search and Explore. */
export const EXPLORE = {
  /** The grid: three across, with a hairline gap, edge to edge. */
  columns: 3,
  gap: 2,
  /** The pills above the grid. "for_you", "pandits" and "temples" are views; the rest are post categories. */
  pills: ["for_you", "darshan", "festivals", "prasad", "shlokas", "pandits", "temples"] as const,
  /** The tabs of a search's results. */
  resultTabs: ["top", "accounts", "temples", "tags"] as const,
  /** Wait this long after typing stops before searching. */
  searchDelayMs: 350,
  maxQueryLength: 60,
  /** How many past searches are remembered on the phone. */
  recentSearches: 8,
  /** How many of each kind the "Top" tab shows. */
  topCount: 3,
  /** Placeholder tiles shown while the grid loads. */
  skeletonTiles: 18,
} as const;

/** Light touches of feedback. */
export const FEEDBACK = {
  haptics: true,
} as const;
