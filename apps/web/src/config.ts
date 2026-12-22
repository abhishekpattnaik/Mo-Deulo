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
