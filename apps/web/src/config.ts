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

export const ROUTES = { home: "/", admin: "/admin", trust: "/trust" } as const;

/** Workspaces shown in the header and on the home page. */
export const WORKSPACES = [
  {
    href: ROUTES.admin,
    nav: "Admin",
    tier: "Tier 1",
    title: "Platform Admin",
    body: "Approve temple YouTube channels and videos before they appear in the app, and clear payment reconciliation alerts.",
    gradient: "feature_darshan",
  },
  {
    href: ROUTES.trust,
    nav: "Temple Trust",
    tier: "Tier 2",
    title: "Temple Trust",
    body: "Accept paid seva bookings, assign pandits and print the pandit day list.",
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
  /** Browser storage key for the signed-in session. */
  sessionKey: "modeula.portal.session.v1",
  /** Renew the sign-in token this long before it expires. */
  tokenRefreshSkewMs: 60_000,
  /** Days of worklist offered, starting today. */
  worklistDays: 7,
} as const;

export const ENDPOINTS = {
  me: "/staff/me",
  worklist: (templeId: string, date: string) => `/staff/worklist?temple_id=${encodeURIComponent(templeId)}&date=${date}`,
  fulfilment: (bookingId: string) => `/staff/bookings/${encodeURIComponent(bookingId)}/fulfilment`,
  streams: "/staff/streams",
  streamDecision: (id: string) => `/staff/streams/${encodeURIComponent(id)}/decision`,
  reconciliation: "/staff/reconciliation",
  refunded: (bookingId: string) => `/staff/bookings/${encodeURIComponent(bookingId)}/refunded`,
  temples: "/temples",
  pandits: "/pandits",
} as const;

export const AUTH_ENDPOINTS = {
  signIn: "/token?grant_type=password",
  refresh: "/token?grant_type=refresh_token",
} as const;

