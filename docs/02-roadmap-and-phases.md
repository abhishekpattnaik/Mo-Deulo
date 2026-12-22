# Mo Deula (`ମୋ ଦେଉଳ`) — Phased Build Roadmap

## Phase 1: Complete Clickable App (Hardcoded Mock Data Only)
**Goal:** Preview the full Mo Deula experience on phone/simulator with zero backend, zero Docker, and zero external accounts.
- Scaffold monorepo: `apps/mobile` (Expo + TypeScript), `apps/web` (Next.js + Tailwind), `packages/shared-types`, `packages/ui-tokens`.
- Create `src/mocks/` with realistic JSON for 2 Odisha temples (*Lingaraj Temple, Bhubaneswar* & *Cuttack Chandi Temple*), 30 days of Panji data, all 5 Darshan states, pandit profiles (*Grah Pravesh*), and booking history.
- Build all mobile screens: `Today`, `Panji`, `Darshan`, `Book Seva / Grah Pravesh`, `My Bookings`, `Settings`, and a 2D **`Create Your Temple`** playground prototype using `@shopify/react-native-skia`.
- Build Web Portal stub (`apps/web`): Tier 1 Admin queue & Tier 2 Trust printable worklist UI.
- **Exit Criteria:** Switch Odia/Hindi/English mid-checkout without losing data, toggle Lucky Colour theme, swipe smoothly through every screen.

## Phase 2: Docker Compose & Local Backend Infrastructure
**Goal:** Replace mock data with real local APIs on your Mac Mini.
- Run **Supabase CLI locally** (`supabase start`) for PostgreSQL, Auth, Storage, and Studio (`localhost:54323`).
- Run **Redis 7** (`redis:7-alpine` on port `6379`) alongside the `apps/api` container in `docker-compose.yml`, exposed on LAN IP for physical test phones.
- Run SQL migrations + Row-Level Security (RLS) policies enforcing `temple_id` isolation across Tiers 1–4.
- Seed Phase 1 mock JSON into PostgreSQL and swap mobile/web hooks to real REST endpoints.
- Wire Supabase Storage buckets for pronunciation voice notes (`.m4a`/`.opus`) and PDF receipts.

## Phase 3: Real Payments, Slot Locking & Settlement Logic
**Goal:** Production-safe paid bookings with zero double-bookings or duplicate refunds.
- Implement Redis TTL + Postgres `SELECT ... FOR UPDATE` last-slot locking.
- Integrate Razorpay UPI (Test Mode first) with server-side order creation and idempotent webhook verification (`idempotency_key`).
- Enforce separate `payment_status` and `fulfilment_status` state machines.
- Build payout reconciliation ledger with actor/reason/timestamp audit logs.

## Phase 4: Live YouTube Darshan & Notifications
**Goal:** Verified live broadcasts and deduplicated reminders.
- Integrate YouTube Data API v3 with Admin channel/video approval queue.
- Add BullMQ worker polling active streams (2-minute freshness target, cached in Redis).
- Handle IFrame player errors `100`, `101`, `150`, and `153` with clean fallback links.
- Connect Firebase Cloud Messaging (FCM) with `(user_id, ref_id, notif_type)` deduplication.

## Phase 5: Cloud Pilot Launch (Odisha — 2 Temples)
**Goal:** Go live with real devotees and partner temples.
- Deploy to **Supabase Cloud** (Pro tier when live), **Upstash Redis**, **Vercel** (web), and **Render / Railway / Fly.io** (API).
- Build signed Android AAB via **Expo EAS Build** and publish to Google Play Console.
- Load licensed Odia Panji data, switch Razorpay to Live KYC keys, add YouTube Terms & Google Privacy disclosures in Settings, and connect **Sentry**.

## Phase 6: Post-Pilot Expansion
**Goal:** Scale retention and revenue after pilot validation.
- Connect **Create Your Temple** Skia canvas to a cloud AI image-generation backend (never heavy on-device ML).
- Roll out **Grah Pravesh** home-ritual dispatch with muhurat lookup and independent Tier 3 pandit scheduling.
- Add RAG-backed multilingual **LLM Assistant** grounded strictly in PostgreSQL with citations & human handoff.
- Add WhatsApp Business API staff alerts and shareable public festival/darshan/Lucky Colour cards.