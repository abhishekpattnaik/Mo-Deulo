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
- **Architecture:** Modular monolith backend (`Node.js + TypeScript + Fastify/NestJS`) with isolated modules (`auth`, `panji`, `darshan`, `bookings`, `payments`, `grah-pravesh`, `notifications`, `admin`). Do NOT split into microservices.
- **Mobile Stack:** `React Native (Expo) + TypeScript` (Android & iOS).
- **Web Stack (Tiers 1 & 2):** `Next.js (App Router) + TypeScript + Tailwind CSS`.
- **Database & Infra (Phase 2+):** **Supabase** (PostgreSQL + Auth + Storage + RLS) + **Redis 7** (caching, slot locks, BullMQ queues).
- **Animations & Gestures:** Use **React Native Gesture Handler + Reanimated** worklets on the UI thread for all swipes, sheets, and *Create Your Temple* drags. Animate `transform` and `opacity` only.
- **Lucky Colour Theme Safety Rule:** Dynamic lucky colour tints **only** `accent_primary`, `accent_soft_bg`, `accent_border`, and `active_tab_icon`. **ALWAYS** wrap UPI Checkout, Payment Receipts, Refund/Error States, and the YouTube Darshan player in `freezeTheme={true}` (neutral accessible colors).
- **Localization (`i18next`):** Support `or` (Odia), `hi` (Hindi), and `en` (English) using `Noto Sans Oriya` and `Noto Sans Devanagari`. Switching language must persist and **never** clear an in-progress booking or selected city/temple.
- **YouTube Compliance:** Official IFrame Player only, tap-to-play, native controls intact, minimum `200×200` CSS px. No audio-only toggle, no downloading, no background playback, no app-inserted player ads.