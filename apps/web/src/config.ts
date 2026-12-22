/**
 * Central configuration for the portal: the one place to change its behaviour.
 * Design values (colours, gradients) come from packages/ui-tokens/tokens.json.
 */
export const PORTAL = {
  name: "Mo Deula",
  suffix: "Portal",
  title: "Mo Deula Portal",
  description: "Admin and temple trust portal for Mo Deula (sample build).",
  footer: "Mo Deula (ମୋ ଦେଉଳ) · sample data",
  logoSrc: "/logo-emblem.png",
  logoSize: 40,
} as const;

export const ROUTES = { home: "/", admin: "/admin", trust: "/trust", trustRituals: "/trust/rituals", trustFeed: "/trust/feed", trustProfile: "/trust/profile", trustPandits: "/trust/pandits" } as const;

/** Pages inside the Temple Trust workspace. */
export const TRUST_PAGES = [
  { href: ROUTES.trust, label: "Daily worklist" },
  { href: ROUTES.trustRituals, label: "Ritual times" },
  { href: ROUTES.trustFeed, label: "Feed" },
  { href: ROUTES.trustProfile, label: "Temple profile" },
  { href: ROUTES.trustPandits, label: "Pandits" },
] as const;

/** A temple's own page: what a trust may enter, and the limits the server applies. */
export const TEMPLE = {
  nameMaxLength: 120,
  aboutMaxLength: 2000,
  captionMaxLength: 160,
  maxPhotos: 12,
} as const;

/** Posts for the feed on the app's Today screen. */
export const FEED = {
  /** Most photos on one post. The same limit the server keeps. */
  maxImages: 5,
  kinds: [
    { value: "announcement", label: "Announcement" },
    { value: "festival", label: "Festival reminder" },
    { value: "shloka", label: "Shloka of the day" },
    { value: "darshan", label: "Darshan highlight" },
  ],
  /** Stands for "from the platform, to every city" in the temple picker. Admins only. */
  platform: { id: "platform", name: "All temples (from Mo Deula)" },
  titleMaxLength: 120,
  bodyMaxLength: 1000,
  verseMaxLength: 600,
  sourceMaxLength: 120,
} as const;

/** Ritual times a trust enters, which devotees' alerts are planned from. */
export const RITUALS = {
  types: [
    { value: "aarti", label: "Aarti" },
    { value: "live_chant", label: "Live chant" },
  ],
  /** Index 0 is Sunday, matching the server's days_of_week. */
  weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  titleMaxLength: 80,
  defaultTime: "06:00",
} as const;

/** Workspaces shown in the header and on the home page. */
export const WORKSPACES = [
  {
    href: ROUTES.admin,
    nav: "Admin",
    tier: "Tier 1",
    title: "Platform Admin",
    body: "Approve temple YouTube channels and videos before they appear in the app, clear payment reconciliation alerts, and review devotee posts that have been reported.",
    gradient: "feature_darshan",
  },
  {
    href: ROUTES.trust,
    nav: "Temple Trust",
    tier: "Tier 2",
    title: "Temple Trust",
    body: "Accept paid seva bookings, assign pandits, print the pandit day list, keep the temple's profile, photos, live darshan link and ritual times, approve pandits, and post to the app's feed.",
    gradient: "feature_booking",
  },
] as const;

export const FORMAT = {
  currencySymbol: "₹",
  paisePerRupee: 100,
  /** All portal times are shown in India time, whatever the viewer's time zone. */
  timeZoneOffsetMs: 5.5 * 60 * 60 * 1000,
  timeZoneSuffix: "+05:30",
} as const;

/** Sample days offered on the trust worklist. Fixed dates, so server and browser render the same page. */
export const SAMPLE_DAYS = ["2026-12-23", "2026-12-24"] as const;
export const DEFAULT_TEMPLE_ID = "lingaraj";

/**
 * Where the portal gets its data. The three NEXT_PUBLIC_* values are written
 * to apps/web/.env.local by `pnpm dev:env`. Without them the portal runs on
 * its bundled sample data, exactly as it did before the backend existed.
 */
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "";
const authUrl = process.env.NEXT_PUBLIC_SUPABASE_AUTH_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const API = {
  /** True when a server is configured. False = bundled sample data, no sign-in. */
  enabled: apiUrl !== "" && authUrl !== "" && anonKey !== "",
  baseUrl: `${apiUrl}/v1`,
  authUrl,
  anonKey,
  /** Browser storage key for the signed-in session. It lives in this tab only and ends when the tab closes. */
  sessionKey: "modeula.portal.session.v1",
  /** A portal left untouched for this long signs itself out: it is often open on a shared office computer. */
  idleSignOutMs: 30 * 60_000,
  /** Renew the sign-in token this long before it expires. */
  tokenRefreshSkewMs: 60_000,
  /** Days of worklist offered, starting today. */
  worklistDays: 7,
  /** A proof photo is shrunk in the browser to this longest edge and JPEG quality before it is sent. */
  proofMaxEdge: 1600,
  proofQuality: 0.85,
} as const;

export const ENDPOINTS = {
  me: "/staff/me",
  worklist: (templeId: string, date: string) => `/staff/worklist?temple_id=${encodeURIComponent(templeId)}&date=${date}`,
  fulfilment: (bookingId: string) => `/staff/bookings/${encodeURIComponent(bookingId)}/fulfilment`,
  proof: (bookingId: string) => `/staff/bookings/${encodeURIComponent(bookingId)}/proof`,
  reports: "/staff/reports",
  reportDecision: (postId: string) => `/staff/reports/${encodeURIComponent(postId)}/decision`,
  streams: "/staff/streams",
  streamDecision: (id: string) => `/staff/streams/${encodeURIComponent(id)}/decision`,
  reconciliation: "/staff/reconciliation",
  refunded: (bookingId: string) => `/staff/bookings/${encodeURIComponent(bookingId)}/refunded`,
  rituals: (templeId: string) => `/staff/rituals?temple_id=${encodeURIComponent(templeId)}`,
  ritualCreate: "/staff/rituals",
  ritual: (id: string) => `/staff/rituals/${encodeURIComponent(id)}`,
  templeLive: (templeId: string) => `/staff/temples/${encodeURIComponent(templeId)}/live`,
  panditRequests: (templeId: string) => `/staff/pandit-requests?temple_id=${encodeURIComponent(templeId)}`,
  panditDecision: (requestId: string) => `/staff/pandit-requests/${encodeURIComponent(requestId)}/decision`,
  cities: "/cities",
  staffTemple: (templeId: string) => `/staff/temples/${encodeURIComponent(templeId)}`,
  templePhotos: (templeId: string) => `/staff/temples/${encodeURIComponent(templeId)}/photos`,
  templePhoto: (photoId: string) => `/staff/temple-photos/${encodeURIComponent(photoId)}`,
  staffFeed: (templeId: string) => `/staff/feed?temple_id=${encodeURIComponent(templeId)}`,
  staffFeedCreate: "/staff/feed",
  staffPost: (id: string) => `/staff/feed/${encodeURIComponent(id)}`,
  darshans: (templeId: string) => `/temples/${encodeURIComponent(templeId)}/darshans`,
  temples: "/temples",
  pandits: "/pandits",
} as const;

export const AUTH_ENDPOINTS = {
  signIn: "/token?grant_type=password",
  refresh: "/token?grant_type=refresh_token",
  /** Ends the session on the server, so its refresh token stops working. */
  signOut: "/logout?scope=local",
} as const;

