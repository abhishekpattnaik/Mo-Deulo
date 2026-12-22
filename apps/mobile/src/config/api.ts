/**
 * Where the app gets its data.
 *
 * The three EXPO_PUBLIC_* values are written to apps/mobile/.env.local by
 * `pnpm dev:env`. When they are absent the app runs entirely on its bundled
 * sample data, exactly as it did before the backend existed.
 */
const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? "";
const authUrl = process.env.EXPO_PUBLIC_SUPABASE_AUTH_URL ?? "";
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const API = {
  /** True when a server is configured. False = bundled sample data only. */
  enabled: apiUrl !== "" && authUrl !== "" && anonKey !== "",
  baseUrl: `${apiUrl}/v1`,
  healthUrl: `${apiUrl}/health`,
  authUrl,
  anonKey,
  /** Give up on a request after this long and keep showing saved data. */
  timeoutMs: 8000,
  /** Sending photos takes longer than a plain request. */
  uploadTimeoutMs: 45_000,
  /** The assistant waits on a language model, so it gets longer. */
  assistantTimeoutMs: 60_000,
  /** Renew the sign-in token this long before it expires. */
  tokenRefreshSkewMs: 60_000,
  /** Refresh server data when the app returns to the foreground after this long. */
  staleAfterMs: 5 * 60_000,
} as const;

/** Server paths, relative to API.baseUrl. */
export const ENDPOINTS = {
  cities: "/cities",
  temples: "/temples",
  panji: (cityId: string) => `/panji?city_id=${encodeURIComponent(cityId)}`,
  darshans: (templeId: string) => `/temples/${encodeURIComponent(templeId)}/darshans`,
  sevas: "/sevas",
  slots: (sevaId: string) => `/sevas/${encodeURIComponent(sevaId)}/slots`,
  muhurats: "/muhurats",
  pandits: "/pandits",
  bookings: "/bookings",
  booking: (id: string) => `/bookings/${encodeURIComponent(id)}`,
  reserve: "/bookings/reserve",
  pay: (id: string) => `/bookings/${encodeURIComponent(id)}/pay`,
  assistantChat: "/assistant/chat",
  chart: "/astrology/chart",
  alertPrefs: "/notifications/prefs",
  myProfile: "/me/profile",
  myRoutine: "/me/routine",
  myBookmarks: "/me/bookmarks",
  feed: "/feed",
  myFollows: "/me/follows",
  follow: (templeId: string) => `/temples/${encodeURIComponent(templeId)}/follow`,
  templePandits: (templeId: string) => `/temples/${encodeURIComponent(templeId)}/pandits`,
  mySocial: "/me/social",
  myAvatar: "/me/social/avatar",
  myFollowing: "/me/following",
  people: (search: string) => `/people?q=${encodeURIComponent(search)}`,
  person: (userId: string) => `/people/${encodeURIComponent(userId)}`,
  followPerson: (userId: string) => `/people/${encodeURIComponent(userId)}/follow`,
  posts: "/posts",
  post: (postId: string) => `/posts/${encodeURIComponent(postId)}`,
  postLike: (postId: string) => `/posts/${encodeURIComponent(postId)}/like`,
  postReport: (postId: string) => `/posts/${encodeURIComponent(postId)}/report`,
  postBookmark: (postId: string) => `/posts/${encodeURIComponent(postId)}/bookmark`,
  postLikes: (postId: string) => `/posts/${encodeURIComponent(postId)}/likes`,
  postComments: (postId: string) => `/posts/${encodeURIComponent(postId)}/comments`,
  comment: (commentId: string) => `/comments/${encodeURIComponent(commentId)}`,
  mySaved: "/me/saved",
  templePosts: (templeId: string) => `/temples/${encodeURIComponent(templeId)}/posts`,
  feedBar: "/feed/bar",
  explore: (category: string | null, cityId: string) => `/explore?city_id=${encodeURIComponent(cityId)}${category ? `&category=${encodeURIComponent(category)}` : ""}`,
  search: (text: string) => `/search?q=${encodeURIComponent(text)}`,
  tagPosts: (tag: string) => `/tags/${encodeURIComponent(tag)}/posts`,
  myActivity: "/me/activity",
  myActivityRead: "/me/activity/read",
  personFollowers: (userId: string) => `/people/${encodeURIComponent(userId)}/followers`,
  personFollowing: (userId: string) => `/people/${encodeURIComponent(userId)}/following`,
  myPandit: "/me/pandit",
  myPanditRequests: "/me/pandit/requests",
  myPanditRequest: (requestId: string) => `/me/pandit/requests/${encodeURIComponent(requestId)}`,
  dayGuide: "/astrology/day",
  transits: "/astrology/transits",
  astroAsk: "/astrology/ask",
} as const;

/** Supabase Auth paths, relative to API.authUrl. */
export const AUTH_ENDPOINTS = {
  signUp: "/signup",
  refresh: "/token?grant_type=refresh_token",
} as const;
