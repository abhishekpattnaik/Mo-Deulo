/** Behaviour constants that are not environment-specific. */
export const API = {
  prefix: "/v1",
  /** Largest request body accepted, in bytes. */
  bodyLimit: 1024 * 1024,
  /** Methods a browser client may call from another origin. */
  corsMethods: ["GET", "HEAD", "POST", "PUT", "DELETE"],
} as const;

export const BOOKING = {
  idPrefix: "MD-",
  /** How long a Redis slot lock is held while the database row is updated. */
  lockTtlMs: 5000,
  lockRetries: 5,
  lockRetryDelayMs: 120,
  /** How often the worker looks for expired holds. */
  expirySweepSeconds: 60,
} as const;

export const SAMPLE = {
  panjiDaysAhead: 30,
  slotDaysAhead: 7,
  slotTimes: [[6, 30], [10, 0], [18, 30]] as const,
  slotCapacity: 5,
  /** India Standard Time offset, used to build sample timestamps. */
  timeZoneOffsetMinutes: 330,
  /**
   * The video shown for the sample live and replay darshans, so the player can
   * be tried before any temple channel is approved. It is the demonstration
   * video from YouTube's own embedded-player documentation, not temple content.
   */
  demoVideoId: "M7lc1UVf-VE",
  /** Marks Panji rows calculated by the astrology engine (as opposed to licensed or sample rows). */
  calculatedPanjiSource: "calculated-v1",
} as const;

/** YouTube addresses used by the live-video adapter. */
export const YOUTUBE = {
  searchUrl: "https://www.googleapis.com/youtube/v3/search",
  /** A channel's own live page: where a devotee is sent when the video cannot be shown in the app. */
  channelLiveUrl: (channelId: string) => `https://www.youtube.com/channel/${encodeURIComponent(channelId)}/live`,
  watchUrl: (videoId: string) => `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
  timeoutMs: 8000,
} as const;

/** Limits on the data a devotee keeps on the server. */
export const MY_DATA = {
  nameMaxLength: 120,
  maxFamilyMembers: 12,
  maxBookmarks: 500,
  bookmarkMaxLength: 200,
  /** About ten years of daily entries. */
  maxRoutineDays: 3700,
} as const;

/** The name posts from the platform are shown under. */
export const APP_NAME = { en: "Mo Deula", or: "ମୋ ଦେଉଳ", hi: "मो देउल" } as const;

/** The devotee social layer. */
export const SOCIAL = {
  displayNameMaxLength: 60,
  bioMaxLength: 150,
  postMaxLength: 1000,
  reasonMaxLength: 300,
  /** Most posts one devotee may make in a day. */
  maxPostsPerDay: 30,
  /** A post with this many open reports is hidden from everyone but its author until an admin reviews it. */
  autoHideReports: 3,
  /** Most posts returned for a profile or added to a feed, and most people returned by a search. */
  pageSize: 30,
  usernamePattern: /^[a-z0-9_.]{3,24}$/,
  commentMaxLength: 500,
  /** Most photos on one post, and the request size that allows for them as base64. */
  maxImages: 5,
  postBodyLimit: 24 * 1024 * 1024,
  categories: ["darshan", "festivals", "prasad", "shlokas", "devotion"] as const,
  /** Most hashtags kept from one post. */
  maxHashtags: 12,
  /** Most comments, likers, followers or notifications returned in one list. */
  listSize: 100,
  /** A devotee who posted within this many days appears in the bar at the top of the feed. */
  recentPosterDays: 14,
} as const;

/** How Search ranks posts for a devotee. Each weight is added when its condition holds. */
export const EXPLORE = {
  /** How many recent posts are considered before ranking, and how many are returned. */
  candidates: 400,
  pageSize: 60,
  weights: {
    /** The post is from, or tagged with, a temple the devotee follows. */
    followedTemple: 6,
    /** The post's author, or its temple, is in the devotee's city. */
    sameCity: 4,
    /** The devotee has liked or saved a post in this category. */
    likedCategory: 5,
    /** Per hashtag the post shares with posts the devotee liked or saved (capped at three). */
    sharedHashtag: 2,
    /** The author is someone the devotee follows. */
    followedAuthor: 3,
  },
  /** Engagement counts as log2(1 + likes + 2 x comments), times this. */
  engagementWeight: 1.5,
  /** Freshness: this many points at the moment of posting, halving every `halfLifeHours`. */
  recencyWeight: 8,
  halfLifeHours: 48,
} as const;

/** Following temples. */
export const FOLLOWS = {
  /** Most temples one devotee may follow. */
  maxTemples: 200,
} as const;

/** Limits on a pandit's profile and requests. */
export const PANDIT = {
  nameMaxLength: 120,
  bioMaxLength: 1000,
  messageMaxLength: 400,
  maxYears: 80,
} as const;

/** A live darshan link a trust posts from the portal. */
export const LIVE_DARSHAN = {
  /** Only YouTube addresses are accepted: darshan plays in the official YouTube player. */
  hosts: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"] as readonly string[],
  /** The id of the schedule row a temple's posted link lives in. */
  rowId: (templeId: string) => `live-${templeId}`,
  titleMaxLength: 120,
} as const;

/** Limits on what a trust enters for its temple's page. */
export const TEMPLE = {
  nameMaxLength: 120,
  aboutMaxLength: 2000,
  captionMaxLength: 160,
} as const;

/** Files kept in storage. */
export const STORAGE = {
  /** Private bucket for the photo a temple attaches to a completed ritual. */
  proofBucket: "fulfilment-proofs",
  /** Public bucket for the photos on a temple's own page. */
  templeBucket: "temple-photos",
  /** Buckets whose files anyone may read by address. Every other bucket is private. */
  publicBuckets: ["temple-photos", "avatars", "post-images"] as readonly string[],
  /** Public buckets for a devotee's avatar and for the image on a post. */
  avatarBucket: "avatars",
  postImageBucket: "post-images",
  /** Most photos a temple may keep on its page. */
  maxTemplePhotos: 12,
  /** How long a link to a private file works. */
  signedUrlSeconds: 60 * 60,
  /** Largest proof photo accepted, in bytes, and the request size that allows for its base64 form. */
  proofMaxBytes: 5 * 1024 * 1024,
  proofBodyLimit: 8 * 1024 * 1024,
  proofTypes: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>,
} as const;

export const QUEUES = {
  maintenance: "maintenance",
  darshan: "darshan",
  notifications: "notifications",
} as const;

/** Alerts before aarti and live chants (docs/01 section 7). */
export const ALERTS = {
  /** Values of notifications.type and notifications.ref_type for these alerts. */
  type: "ritual_alert",
  refType: "temple_ritual",
  /** Ritual times are stored as local clock times in the temples' time zone. */
  timeZone: "Asia/Kolkata",
  leadMinuteOptions: [5, 10, 15] as readonly number[],
  /** The nearest temple plus up to three followed ones. */
  maxTemples: 4,
  /** How far ahead alerts are planned, and how often the plan is refreshed. */
  planAheadHours: 24,
  planEverySeconds: 60 * 60,
  /** An alert this late is dropped. Shorter than the smallest lead time, so none arrives after the ritual starts. */
  maxLateSeconds: 4 * 60,
  sendAttempts: 3,
  sendRetryDelayMs: 5000,
  /** Redis key that guarantees one alert per devotee, ritual and day. */
  dedupKeyPrefix: "alert:sent:",
  dedupTtlSeconds: 2 * 24 * 60 * 60,
  /** Old alert rows are deleted after this many days. */
  keepDays: 7,
  upcomingLimit: 10,
  /** Longest ritual name a trust may enter, per language. */
  ritualTitleMaxLength: 80,
  /** Opens Darshan for the temple when the alert is tapped. */
  deepLink: (templeId: string) => `modeula://darshan?temple=${encodeURIComponent(templeId)}`,
} as const;

/** Job names on the queues. */
export const JOBS = {
  planAlerts: "plan-alerts",
  sendAlert: "send-alert",
} as const;

/** The astrology guide: daily guidance and questions answered from calculated facts. */
export const ASTROLOGY = {
  /** Clock times in the facts and the guidance are for this zone (the launch region). */
  timeZone: "Asia/Kolkata",
  utcOffsetMinutes: 330,
  maxQuestionLength: 400,
  /** Upper bound asked of the model, in words, so answers stay readable on a phone. */
  answerWords: 140,
} as const;

/** The feed on the Today screen. */
export const FEED = {
  /** Most posts sent to the app in one request. */
  pageSize: 20,
  /** Most posts listed for a temple in the portal. */
  staffPageSize: 100,
  titleMaxLength: 120,
  bodyMaxLength: 1000,
  verseMaxLength: 600,
  sourceMaxLength: 120,
} as const;

export const ASSISTANT = {
  /** Most seva or booking rows quoted in one answer. */
  maxRows: 5,
  maxQuestionLength: 500,
  /** Largest voice request, in bytes: a short recording as base64. */
  voiceBodyLimit: 6 * 1024 * 1024,
} as const;

export const LOCALES = ["or", "hi", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
