# CLAUDE.md — Mo Deula (`ମୋ ଦେଉଳ`)

You are building **Mo Deula** (`ମୋ ଦେଉଳ` in Odia / `मो देउल` in Hindi — *"My Temple"*), a multilingual devotional platform launching first in **Odisha, India**.

## Official Branding
- **App Name:** `Mo Deula` (`ମୋ ଦେଉଳ` / `मो देउल`)
- **Bundle / Package ID:** `in.modeula.app`
- **Web / API Slug:** `modeula`
- **Receipt & Share Card Footer:** `Booked via Mo Deula (ମୋ ଦେଉଳ)`

## Read These Files First
1. `docs/01-architecture-and-diagrams.md` — Tech stack, modular monolith layout, ER schema, and all state machines.
2. `docs/02-roadmap-and-phases.md` — Exact phase-by-phase build order (start strictly at **Phase 1** unless told otherwise).
3. `packages/ui-tokens/tokens.json` — Colors, typography, spacing, and the 7 **Lucky Colour of the Day** palettes.
4. `claude_code_master_spec.md` — Detailed screen-by-screen UX specs, REST API contracts, and edge-case acceptance criteria.

## Non-Negotiable Engineering Rules
- **Architecture:** Modular monolith backend (`Node.js + TypeScript + Fastify/NestJS`) with isolated modules (`auth`, `panji`, `darshan`, `bookings`, `payments`, `grah-pravesh`, `notifications`, `admin`, `profile`, `astrology`, `guidance`, `library`, `assistant`, `feed`, `temples`, `pandits`, `social`). Do NOT split into microservices.
- **Mobile Stack:** `React Native (Expo) + TypeScript` (Android & iOS).
- **Tabs:** exactly five, defined by `TABS` in `apps/mobile/src/config/routes.ts`: Dashboard, Feed, Search, Astrology, Profile. Pages inside Astrology and Profile are contributed by features through `segments` and ordered by `ASTRO_PAGES` and `PROFILE_PAGES`. What Feed, Search and Profile share (posts, sheets, follow state) lives in `apps/mobile/src/core/social`.
- **Web Stack (Tiers 1 & 2):** `Next.js (App Router) + TypeScript + Tailwind CSS`.
- **Database & Infra (Phase 2+):** **Supabase** (PostgreSQL + Auth + Storage + RLS) + **Redis 7** (caching, slot locks, BullMQ queues).
- **Animations & Gestures:** Use **React Native Gesture Handler + Reanimated** worklets on the UI thread for all swipes and sheets, and for the orbit and pinch gestures of the 3D *My Mandir*. Animate `transform` and `opacity` only. The 3D mandir is drawn with three.js on demand (a new frame only when something changes), and items are placed by tapping a fixed place on a shelf, not by dragging.
- **Lucky Colour Theme Safety Rule:** Dynamic lucky colour tints **only** `accent_primary`, `accent_soft_bg`, `accent_border`, and `active_tab_icon`. **ALWAYS** wrap UPI Checkout, Payment Receipts, Refund/Error States, and the YouTube Darshan player in `freezeTheme={true}` (neutral accessible colors).
- **Localization (`i18next`):** Support `or` (Odia), `hi` (Hindi), and `en` (English) using `Noto Sans Oriya` and `Noto Sans Devanagari`. Switching language must persist and **never** clear an in-progress booking or selected city/temple.
- **YouTube Compliance:** Official IFrame Player only, tap-to-play, native controls intact, minimum `200×200` CSS px. No audio-only toggle, no downloading, no background playback, no app-inserted player ads.
## Code Structure Rules
- **No hardcoded values.** Behaviour constants (storage keys, routes, limits, timings, feature switches) live in `apps/mobile/src/config/` (portal: `apps/web/src/config.ts`). Design values (colours, gradients, shadows, sizes) live in `packages/ui-tokens/tokens.json`. Interface text lives in locale files.
- **Features are isolated.** Each feature is a folder under `apps/mobile/src/features/` with its own screens, data and `locales/`. A feature imports only from `config`, `core` and the shared packages, never from another feature.
- **One registry.** `apps/mobile/src/registry.ts` is the only file that lists features. Route files under `src/app/` are thin wrappers around feature screens.
- **Feature switches.** Every feature has a flag in `config/features.ts`; turning it off must not require any other change.
- **Run `pnpm lint` before finishing.** It fails on cross-feature imports and on hardcoded colours, storage keys or route strings.
- **Gradients** come from named entries in `tokens.json`. Lucky-tinted surfaces may add the fixed `sheen` overlay but must not introduce new tinted colours.
