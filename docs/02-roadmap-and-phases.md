# Mo Deula (`ମୋ ଦେଉଳ`) — Phased Build Roadmap

> **Revision 3.** Revision 2 folded in the finalized product additions (marked **[NEW]**). Revision 3 fixes the local infrastructure and AI strategy (marked **[REV 3]**): every Phase 2 backend service runs in Docker with no cloud account, and the assistant uses a pluggable model provider, starting with a local Llama. Both revisions are additive: nothing already built is redesigned. Schemas, the service diagram, ports, environment keys and the provider design are in `docs/01-architecture-and-diagrams.md`.

## Status at a glance

| Phase | Goal | Status |
| :--- | :--- | :--- |
| 1 | Complete clickable app on sample data | Built and tried on a phone |
| 1B | **[NEW]** Product additions on sample data (interface only) | Built, and now backed by the server (profile with consent, routine, bookmarks, alerts) |
| 2 | Local backend: Supabase, Redis, Fastify API | Built, running in Docker, with an automated test suite; phone-number sign-in pending |
| 3 | Real payments, slot locking, settlement | Slot locking and settlement built on a mock gateway; the real gateway is a placeholder |
| 4 | Live YouTube darshan and notifications | Working locally: official player, alerts as local notifications. Live status from YouTube and real push need keys |
| 5 | Cloud pilot with two temples in Odisha | Not started |
| 6 | Post-pilot expansion | Text assistant, astrology engine with Dasha and transits, and the guide built; voice, photo-to-3D and WhatsApp not started |

## Rules every phase follows

These restate `CLAUDE.md`. Every item below is planned to fit them.

- **No hardcoded values.** Behaviour constants go in `apps/mobile/src/config/` (portal: `apps/web/src/config.ts`). Design values go in `packages/ui-tokens/tokens.json`. Interface text goes in locale files for `or`, `hi` and `en`.
- **Isolated features.** Each new capability is its own folder under `apps/mobile/src/features/` and never imports another feature.
- **One registry, one flag each.** New features are listed in `apps/mobile/src/registry.ts` and gated by a flag in `config/features.ts`. Switching a flag off must need no other change.
- **Lucky Colour safety.** `freezeTheme={true}` stays on UPI checkout, payment receipts, refund and error states, and the YouTube Darshan player. New screens that show money, receipts or errors follow the same rule.
- **`pnpm lint` passes** before any step is called finished.

## Branding

- **Identity:** a pearl-white **Shankha** (conch) at the centre of an antique-brass **Chakra** (wheel). There is no lotus in the identity.
- **Assets in the app:** icon, Android adaptive icon layers, favicon and the in-app mark are generated from that artwork (`apps/mobile/assets/`), and exposed through `core/ui/Logo`.
- **Startup animation:** the 9:16 (720 × 1280) logo video plays once per cold start. It is controlled by `STARTUP` in `apps/mobile/src/config/app.ts` and the `startupAnimation` flag in `config/features.ts`, and lives in `features/startup`. The native splash is blank in the video's background colour so the video takes over without a jump.
- **Footer:** receipts and share cards end with `Booked via Mo Deula (ମୋ ଦେଉଳ)`; non-booking share cards (Tithi, Lucky Colour, Festival) use `Mo Deula (ମୋ ଦେଉଳ)`. Both strings live in `APP` in config.

---

## Phase 1: Complete Clickable App (Hardcoded Mock Data Only) — built

**Goal:** Preview the full Mo Deula experience on phone/simulator with zero backend, zero Docker, and zero external accounts.
- Scaffold monorepo: `apps/mobile` (Expo + TypeScript), `apps/web` (Next.js + Tailwind), `packages/shared-types`, `packages/ui-tokens`.
- Sample data for 2 Odisha temples (*Lingaraj Temple, Bhubaneswar* & *Cuttack Chandi Temple*), 30 days of Panji data, all 5 Darshan states, pandit profiles (*Grah Pravesh*), and booking history. Each feature keeps its own sample data in its `data/` folder.
- Mobile screens: `Today`, `Panji`, `Darshan`, `Book Seva / Grah Pravesh`, `My Bookings`, `Settings`.
- **My Mandir** (was the 2D *Create Your Temple* playground): a 3D home mandir built with three.js and React Three Fiber on Expo GL. Shelves, tap-to-place items, framed photos from the photo library, on-demand rendering. The original plan named a 2D Skia canvas; that was replaced and Skia is no longer a dependency.
- Web Portal stub (`apps/web`): Tier 1 Admin queue & Tier 2 Trust printable worklist UI.
- Structure: central `config/`, shared `core/`, isolated `features/`, one `registry.ts`, and a convention check run by `pnpm lint`.
- **Exit Criteria:** Switch Odia/Hindi/English mid-checkout without losing data, toggle Lucky Colour theme, swipe smoothly through every screen.

## Phase 1B: Product Additions on Sample Data (interface only) **[NEW]**

**Goal:** Add the interface for every finalized product decision on bundled sample data, with no backend and no change to Phase 1 behaviour. Each item is a new feature folder behind its own flag, so any of them can be switched off.

### 1B.1 Profile and Family Sankalp Vault — `features/profile`
- Optional birth details: date of birth, time of birth, place of birth. Every field can be skipped.
- Current location: device location (latitude and longitude, coarse is enough) **or** a manual city, which already exists as the city preference. The manual city always overrides the device location.
- Derived values shown on the profile: Rashi, Nakshatra, Lagna, local sunrise and sunset. In this phase they come from sample data; real calculation arrives in Phase 6.
- **Family vault:** 4 to 6 family members, each with name, gotra, rashi, nakshatra, and a birthday or tithi. The limit is a config value.
- **One-tap autofill:** booking forms and readings can be filled from a family member. See "Cross-feature wiring" below for how this works without features importing each other.
- Stored on the device only in this phase. Screens state plainly that the details are optional and what they are used for.

### 1B.2 Rashifal and Kundli — `features/rashifal`
- A segmented control on the Panji screen: **Panji | Rashifal | Kundli**. The segments are contributed through the registry; the Panji feature does not import the Rashifal feature.
- A compact **"Your Day · [Rashi]"** card on Today, contributed as a Today card.
- Rashifal for all 12 Vedic signs across **Daily, Weekly, Monthly and Yearly** periods, each with:
  - four score bars: Career/Finance, Family, Health/Peace, Spiritual Focus;
  - Lucky Colour, Lucky Number and a Muhurat.
- **Kundli** segment: an interface shell with a sample chart and a clear "add your birth details" state. Real charts arrive in Phase 6.
- Wording is calm and never fear-mongering. Every piece of sample content is marked as sample data.
- The Rashifal lucky colour is displayed as a swatch. It does **not** re-theme the app; the app theme stays governed by the Lucky Colour rule (see Open decisions).

### 1B.3 Life-Need Cards and Tithi-Linked Rituals — `features/guidance`
- **Life-need cards:** Financial Stability, Career/Study, Health/Peace, Dosha/Protection, Home & Milestones. Each maps to transparent temple or pandit seva cards showing what is done, by whom, and the price.
- **Tithi-linked rituals:** upcoming Panji days (Ekadashi, Pradosh, Amavasya, Purnima, Sankashti, Shani, Ratha Yatra, Kartika Masa) map to recommended rituals. A recommendation appears automatically **7 days ahead**; the lead time is a config value.
- Recommendation cards link to the booking flow by route. Prices are always shown before the devotee taps through.

### 1B.4 Voice-Enabled Assistant — `features/assistant`
- A floating mic and chat button that opens a Reanimated bottom sheet.
- Inside the sheet: a voice waveform, a text input, and tappable action chips that navigate to screens.
- Works in `or`, `hi` and `en`.
- **This phase is mock question-and-answer only.** No microphone audio leaves the device and no model is called.

### 1B.5 Sacred Library (`ଗ୍ରନ୍ଥାଳୟ`) — `features/library`
- A multilingual text reader for the *Bhagavad Gita*, *Odia Bhagabata*, *Hanuman Chalisa*, *Stotras*, *Aartis* and *Vrat Kathas*.
- Font-size control, bookmarks, and offline reading of bookmarked texts.
- **"Read Vrat Katha"** links from Panji festival cards, wired through the registry.
- Content model is ready for audio from day one: `audio_url` and `transcript_segments` (`{ start_ms, end_ms, text }`). Audio playback and highlighting arrive in Phase 6.
- Only sample excerpts ship in this phase. Full texts need a rights check first (see Open decisions).

### 1B.6 Retention and Trust
- **Morning Darshan Mode** — `features/routine`: a one-tap daily routine card on Today, with a quiet streak. The streak is shown gently and never as a loss.
- **Share cards** — `features/share`: one-tap cards for Tithi, Lucky Colour and Festival, sent through the phone's share sheet (which includes WhatsApp), with the `Mo Deula (ମୋ ଦେଉଳ)` footer. No WhatsApp Business account is needed for this.
- **Transparent Fulfilment Proof:** a card on My Bookings showing a verified timestamp, priest and temple name, a receipt PDF link, and an optional clip or photo. This is an addition inside the existing `features/booking`, on sample data. It is a receipt surface, so it renders under `freezeTheme`.

### 1B.7 Darshan and notification interface
- A **followed temples** picker (1 to 3 flagship temples plus the nearest one) and a **notification preferences** screen: lead time of 5, 10 or 15 minutes (default 10), and quiet hours. Preferences are stored on the device; no notification is sent in this phase.

### 1B as built

| Feature folder | Flag | What it adds |
| :--- | :--- | :--- |
| `features/assistant` | `assistant` | Floating button and chat sheet on every screen except payment and the 3D mandir. Uses the server's grounded assistant when connected, fixed sample replies otherwise. Voice shows an animation and a "coming later" note. |
| `features/profile` | `profile` | Optional birth details, rashi, and a family sankalp vault of up to 6 members. Kept on the phone. Opened from Settings. |
| `features/rashifal` | `rashifal` | The Astrology tab's four pages (Today's guidance, Ask the guide, Rashifal, Kundli) and a "Your Day" card on Today. Guidance and Kundli are calculated; Rashifal readings are sample text. |
| `features/guidance` | `guidance` | On Today: a ritual suggested for a coming observance within 7 days, and five life needs with the sevas the devotee's temple offers. |
| `features/library` | `library` | Sacred Library list and reader with text size and bookmarks. A few short public-domain sample passages. |
| `features/routine` | `routine` | Morning Darshan card on Today with a quiet streak. |
| `features/temples` | `temples` | A directory of real temples to follow, and each temple's page: gallery, description, Follow, live status and available pandits. |
| `features/social` | `social` | Devotees' public profiles and following each other: My public profile, the people directory, a devotee's page. Opened from Settings. |
| `features/pandit` | `pandit` | For pandits: their profile and their requests to be listed at temples. Opened from Settings. |
| `features/feed` | `feed` | One feed of posts from followed temples and followed devotees: the last section of Today, and its own screen with the box to post. |
| `features/alerts` | `alerts` | Temple alert choices: on or off (off until the devotee turns them on), followed temples, lead time, quiet hours. Saved on the phone and sent to the server, which plans the alerts; the screen lists the next ones. Opened from Settings. |
| inside `features/booking` | n/a | One-tap name and gotra from the family vault on the booking form, and a Fulfilment Proof card on completed bookings. |
| `core/share.ts` | n/a | Text share cards (Panji day, Lucky Colour, Rashifal) through the phone's share sheet. |

Differences from the plan above:
- **Sharing is a shared utility, not a feature folder.** Every feature needs to call it, so it lives in `core/share.ts`. Cards are shared as text; image cards are not built.
- **Notification preferences became their own feature**, `features/alerts`.
- **Cross-feature data moves through contracts in `core/contracts`**, not through props passed by the shell. One feature publishes to a small shared store and others read it: the family vault to booking, seva names and prices to guidance, coming observances to guidance, Vrat Katha links to Panji, and whether a Kundli is possible to Rashifal. Features still never import each other, and a reader behaves normally when the publishing feature is off.
- **Location is the manual city only.** Device location was not added.
- **The registry gained three contribution types:** a Settings row, tabs inside a host screen, and an overlay.

**Exit Criteria for 1B:** every Phase 1 exit criterion still passes; each new feature can be switched off by its flag with no other change; `pnpm lint` passes; all new text exists in `or`, `hi` and `en`; nothing in the 3D mandir, existing screens, animations, theme tokens or routes is altered.

---

## Phase 2: Docker Compose & Local Backend Infrastructure
**Goal:** Replace mock data with real local APIs on your Mac Mini.
- Run **Supabase CLI locally** (`supabase start`) for PostgreSQL, Auth, Storage, and Studio (`localhost:54323`).
- Run **Redis 7** (`redis:7-alpine` on port `6379`) alongside the `apps/api` container in `docker-compose.yml`, exposed on LAN IP for physical test phones.
- Run SQL migrations + Row-Level Security (RLS) policies enforcing `temple_id` isolation across Tiers 1–4.
- Seed Phase 1 mock JSON into PostgreSQL and swap mobile/web hooks to real REST endpoints.
- Wire Supabase Storage buckets for pronunciation voice notes (`.m4a`/`.opus`) and PDF receipts.

**[REV 3] All-Docker local stack — built**
- **Every backend service runs in Docker, from one file: `docker/docker-compose.dev.yml`.** No cloud account, no paid server, and no Supabase CLI.
- Containers: `db` (Supabase PostgreSQL), `auth` (Supabase Auth), `rest` (PostgREST), `storage` (Supabase Storage), `redis`, `api` (Fastify) and `worker` (BullMQ). The database browser (`meta`, `studio`) starts only with `--profile studio`.
- The local Llama server is the one thing outside Docker; containers reach it at `host.docker.internal`.
- **One `.env` file** at the repository root holds every URL, port, secret and model name. `pnpm dev:env` generates it; `.env.example` is committed. The API validates it in one module at start-up.
- `apps/api` is a new workspace package holding the Fastify modular monolith. The worker is the same codebase started with a different command.
- Commands: `pnpm dev:env`, `pnpm dev:stack`, `pnpm dev:stack:logs`, `pnpm dev:stack:down`, `pnpm dev:stack:reset`.

**[REV 3] What the API does today — built and tested with real requests**
- Reference data: cities, temples, sevas, slots, muhurats, pandits, Panji, darshan schedules, life needs.
- Sign-in: Supabase anonymous sign-in. The API verifies the token and creates the user row.
- Bookings: reserve with a Redis lock and `SELECT ... FOR UPDATE`, a 10-minute hold, pay, list and read. The worker fails unpaid holds and returns their places.
- Row-level security on every table, applied to the API's own queries on user-owned rows as well as to direct Supabase clients.
- All revision 2 tables exist in the schema (profile, family, Rashifal, Library, notifications, recommendations), ready for their endpoints.

**[REV 3] Local assistant, text only — built**
- `POST /v1/assistant/chat` answers in `or`, `hi` and `en` using the **Llama server installed on the host**, through an `LlmProvider` interface with `ollama` and `openai_compatible` adapters.
- **Strict grounding, by construction:** the model only decides what is being asked. Facts come from typed PostgreSQL queries and the server writes the answer from fixed templates, so the model never writes a date or a price. Unknown questions get a fixed "I don't have that information" reply; an unreachable model gets a fixed "not available" reply.
- Not yet done: the mobile assistant sheet (Phase 1B) and connecting it to this endpoint.

**[REV 3] Mobile app connected to the API — built**
- A shared data layer in `apps/mobile/src/core/data`: a server client with anonymous sign-in and token renewal, observable stores, and an offline-first sync that shows bundled data, then a saved copy, then fresh server data.
- Temples, cities, Panji, darshan schedules, sevas, pandits and muhurats refresh from the server on start, on city change and on return to the app. Slots are always read live.
- Bookings go through a gateway with two interchangeable implementations: the server, and the on-device sample. Reserve, pay and list use the server when one is configured.
- Without `apps/mobile/.env.local` the app runs on bundled sample data exactly as before. Settings shows which source is in use.
- Each feature registers its own `sync` with the registry; features still do not import each other.

**[REV 3] Portal connected to the API — built**
- Staff sign in with email and password through Supabase Auth. Three sample accounts are created with the sample data: one platform admin and one trust user per temple. Their password is `DEV_STAFF_PASSWORD` in `.env`.
- `temple_memberships` decides access. Every staff endpoint checks the caller's role for the temple concerned: a trust user of one temple is refused on another temple's bookings, and only an admin reaches the admin queue.
- Trust worklist: paid bookings for a temple and day, with accept, assign or unassign a pandit, mark completed and mark missed. The server enforces the ritual track, so steps cannot be skipped.
- Completing a booking records the verified time and the pandit's name. The devotee's app shows this as the Fulfilment Proof.
- Admin queue: approve or reject YouTube channels, and mark waiting refunds as refunded. Each decision records who made it.
- Without `apps/web/.env.local` the portal runs on bundled sample data with no sign-in, as before.

**Still to do in Phase 2**
- Endpoints for profile, family vault, Rashifal, Library, notification preferences and the portal's worklist and approval queue.
- Storage buckets for receipts and proof media.
- 30-day offline caching in the app.

**[NEW] Additions**
- **Profile tables:** `user_profiles` and `family_members`, with RLS so a user can read and write only their own rows. Birth details and location are personal data: collect them only with explicit consent, keep them out of logs, and support deletion on request.
- **Content tables:** `rashifal_entries`, `life_needs`, `life_need_sevas`, `tithi_ritual_recommendations`, `library_works`, `library_sections`, `library_bookmarks`.
- **Offline-first caching:** the app keeps 30 days of Panji and every bookmarked Library text available without a connection, refreshing in the background. The 30-day window is a config value.
- New API modules: `profile`, `astrology` (Rashifal content now, calculation later), `guidance`, `library`. These are now named in `CLAUDE.md`.
- Seed the Phase 1B sample data into these tables.

## Phase 3: Real Payments, Slot Locking & Settlement Logic
**Goal:** Production-safe paid bookings with zero double-bookings or duplicate refunds.

> **Decision (revision 3): real payments are deferred.** Payments stay mocked for now: every payment succeeds and no money moves (`PAYMENT_PROVIDER=mock`). A placeholder adapter, `apps/api/src/providers/payments/razorpay.ts`, lists the steps to implement later. Booking logic talks only to the `PaymentProvider` interface, so adding Razorpay will not change it.

- **Built:** Redis TTL lock + Postgres `SELECT ... FOR UPDATE` last-slot locking.
- **Built:** separate `payment_status` and `fulfilment_status` state machines, enforced by database constraints.
- **Built:** idempotent settlement. Applying the same payment result twice changes nothing, and a webhook route is wired for the provider to use.
- **Built:** the late-debit path. A payment that arrives after the hold has ended becomes `refund_pending`.
- **Deferred:** Razorpay UPI (order creation, signature and webhook verification), refunds, and the payout reconciliation ledger with actor/reason/timestamp audit logs.

**[NEW] Additions**
- **Sankalp from the family vault:** a booking stores a snapshot of the chosen family member's name and gotra, so later edits to the vault never change a past booking.
- **Fulfilment proof:** the trust or pandit records completion with a verified timestamp and optional photo or clip (Supabase Storage). The devotee sees it on My Bookings alongside the receipt PDF.
- **Life-need and tithi recommendations** book through the same reserve-then-pay flow. No separate payment path.

## Phase 4: Live YouTube Darshan & Notifications
**Goal:** Verified live broadcasts and deduplicated reminders.
- Integrate YouTube Data API v3 with Admin channel/video approval queue.
- Add BullMQ worker polling active streams (2-minute freshness target, cached in Redis).
- Handle IFrame player errors `100`, `101`, `150`, and `153` with clean fallback links.
- Connect Firebase Cloud Messaging (FCM) with `(user_id, ref_id, notif_type)` deduplication.

**[NEW] YouTube channel polling rules**
- Store the **`channel_id`**, not only single `video_id`s. A finished live stream becomes a static replay, so a stored video ID goes stale; the channel is what stays valid.
- For each approved channel the worker asks the YouTube Data API v3 for the channel's current and upcoming live broadcasts, and records the active `video_id` against the schedule.
- State changes follow the existing machine: `UPCOMING → LIVE → REPLAY → UNAVAILABLE`, with `AWAITING_BROADCAST` when the scheduled time passes and the channel is not yet live.
- **`/live` fallback:** when the API is stale or over quota, the app clears the Live badge, keeps the schedule, and offers a link to the channel's own live page so the devotee can still reach the stream on YouTube.
- **Pilot channels (Odisha):** *Jay Jagannath TV*, *Maa Cuttack Chandi*, and *OTV* festival streams. Channel IDs are entered through the Admin approval queue; none is hardcoded. Each must be approved, and must permit embedding, before it appears.
- IFrame compliance is unchanged: official player only, tap-to-play, native controls, minimum 200 × 200, no audio-only, no download, no background playback.

**[NEW] Nearest and famous temple pre-event notifications**
- New tables: `temple_ritual_schedules` and `user_notification_prefs` (plus `user_temple_follows`).
- A **nightly BullMQ job** reads the next day's *Aarti* and *Live Chant* times and schedules FCM pushes **5, 10 or 15 minutes before** (default 10), for:
  - the user's **nearest** temple, matched by location or manual city; and
  - **1 to 3 followed flagship temples** (for example Jagannath Puri, Lingaraj, Cuttack Chandi).
- **Quiet hours** are enforced per user: a push that falls inside them is dropped, not delayed.
- Each push **deep-links straight to Darshan** for that temple.
- **Deduplication:** a Redis key of `(user_id, temple_id, ritual_type, date)` guarantees at most one push per ritual per day, even when a temple is both nearest and followed.

**[BUILT] Alert scheduling** (`apps/api/src/modules/notifications`, migration `004_alerts.sql`)
- `PUT /v1/notifications/prefs` saves the devotee's choices and re-plans their alerts at once. `GET /v1/notifications/prefs` and `GET /v1/notifications/upcoming` read them back.
- The `notifications` table is the schedule: one row per devotee, ritual and day, with the time the alert is due. The worker's `plan-alerts` job brings it in line with the ritual times and everyone's choices for the next 24 hours, every hour. A delayed job on the `notifications` queue is the timer for each row.
- When a timer fires the row is read again. The alert is skipped if alerts were turned off, the temple was unfollowed, the ritual was removed, the time was moved, the linked stream is unavailable, or the alert is more than four minutes late.
- A Redis key per devotee, ritual and day guarantees one alert, and the wording comes from fixed templates in Odia, Hindi and English.
- Delivery goes through the push adapter. `PUSH_PROVIDER=log` writes the alert to the worker log; `fcm` is the placeholder for Firebase.

Differences from the plan above, and why:
- **The phone names the temples.** It sends the nearest temple (from the chosen city) with the followed ones, so the server stores temple ids and no coordinates or city. This keeps the privacy gate on storing location. The list of temples does imply a rough area.
- **Planned every hour for the next 24 hours, not once a night,** so a devotee who turns alerts on gets today's alerts, and a changed ritual time is picked up within the hour.
- **One alert per scheduled ritual per day.** The key is the schedule row and the date, not the ritual type, so a temple's morning and evening aarti each get an alert.
- **Alerts are off until the devotee turns them on.**

**[BUILT] Local-first completion** (everything below runs on Expo Go against the Docker stack with no outside key)
- **Darshan player.** The official YouTube IFrame Player in a web view, tap-to-play with native controls, inside `freezeTheme`. Errors 100, 101, 150 and 153 and a missing video fall back to a link. The sample live darshan carries a demonstration video. `GET` darshans is unchanged; the worker keeps each channel's live page as the fallback link.
- **Temple deep link.** Darshan takes a `temple` parameter, used by the feed's Watch darshan button and by a tapped alert.
- **Alerts on the phone.** Each planned alert is set as a local notification with the server's wording. The worker still logs each alert through the push adapter.
- **Fulfilment proof photo.** `POST /v1/staff/bookings/:id/proof` stores a photo in a private bucket; the devotee's booking carries a signed link.
- **The devotee's own data.** `/v1/me/profile` (consent required), `/v1/me/routine`, `/v1/me/bookmarks`, mirrored from the phone.
- **Sessions.** Keychain or keystore on the phone; tab-only, server-ended and idle-limited in the portal.
- **Voice fallback.** Speech adapters and a real `/v1/assistant/voice` that reports "not switched on"; the app's mic opens keyboard dictation.
- **Tests.** `pnpm test`, described in `docs/01` section 13.7. No CI pipeline, by decision.

**[BUILT] Follow-based social layer, Phase B: devotee profiles, peer following, posts and moderation** (migration `011_social.sql`, `apps/api/src/modules/social`)
- **Privacy boundary.** What a devotee shows to others lives only in `public_profiles` (display name, bio, city, avatar). Birth details, the family vault, Kundli data and bookings stay in their own owner-only tables, and nothing in the social module reads or joins them. A test plants a recognisable value in every private table and asserts that none appears in any public response, and that another devotee's database session reads none of those tables.
- **Profiles.** `GET`, `PUT` and `DELETE /v1/me/social`, `PUT` and `DELETE /v1/me/social/avatar`. A devotee has no public page until they make one; removing it deletes their posts and follows.
- **People.** `GET /v1/people?q=` (by name, never listing the searcher), `GET /v1/people/:id` (profile, counts, posts), `PUT` and `DELETE /v1/people/:id/follow`, `GET /v1/me/following`. Counts are public; who follows whom, and which temples someone follows, are not.
- **Posts.** `POST /v1/posts` (text and an optional image, public profile required, at most 30 a day), `DELETE /v1/posts/:id` (author only), `PUT` and `DELETE /v1/posts/:id/like`, `POST /v1/posts/:id/report` (once per devotee per post, never one's own).
- **One feed.** `GET /v1/feed` now returns temple and platform posts (`type: "temple"`) together with the devotee's own posts and those of devotees they follow (`type: "devotee"`), newest first.
- **Moderation.** Three open reports hide a post from everyone but its author. An admin reviews `GET /v1/staff/reports` in the portal and removes the post or dismisses the reports (`POST /v1/staff/reports/:id/decision`). The queue counts reporters and never names them.
- **App.** `core/social` holds what the feed and the social screens share (the devotee's own profile, who they follow, post actions, the post card). `features/social` has My public profile, the people directory and a devotee's page; `features/feed` shows the one feed and the box to post.
- **Change to an earlier decision:** devotee posts were ruled out to avoid moderation; they are now in, with reporting and the admin queue.
- **Not done:** comments, blocking, likes on temple posts, automatic screening of text or images, notifications for a new follower or like, and phone-number sign-in (a public profile is tied to an anonymous device session today).

**[BUILT] Follow-based social layer, Phase A: following, follow-gated access and pandit requests** (migrations `009`, `010`)
- **Following.** One table, `temple_follows` (renamed from the alerts-only `user_temple_follows`). `PUT` and `DELETE /v1/temples/:id/follow`, `GET /v1/me/follows`. `GET /v1/temples` carries follower and pandit counts.
- **What a follow unlocks,** enforced in the API and again by row-level security:
  - the temple's **live darshan link**: `GET /v1/temples/:id/darshans` gives everyone the schedule, and the video and link only to followers (others get `locked: true`);
  - its **feed posts**: `GET /v1/feed` returns the platform's posts plus those of followed temples;
  - its **ritual alerts**: alerts are planned for followed temples, and following or unfollowing re-plans at once;
  - its **available pandits**: `GET /v1/temples/:id/pandits`, refused with `FOLLOW_REQUIRED` otherwise.
- **Live darshan link from the trust.** `PUT` and `DELETE /v1/staff/temples/:id/live`: a YouTube address (watch, youtu.be, live, embed, or a channel's live page) becomes a LIVE entry at once; ending it leaves a replay.
- **Pandits.** A pandit is a person with an account: `GET` and `PUT /v1/me/pandit` for the profile, with `kyc_status` set to `verified` until a real identity check exists; `POST` and `DELETE /v1/me/pandit/requests` to ask a temple or withdraw. The trust decides through `GET /v1/staff/pandit-requests` and `POST /v1/staff/pandit-requests/:id/decision`. A booking can be assigned only to a pandit the temple has approved, and a booking outlives a pandit's account.
- **Portal.** `/trust/profile` (was `/trust/temple`) gains the city and the Live darshan card; `/trust/pandits` is new.
- **App.** Follow state lives in `core/catalog` because several features read it; each feature refetches what a follow unlocks when it changes. New `features/pandit`; `features/temples` gains the directory, the Follow button, live status and the pandit list; Darshan and the feed show a locked or prompt state.
- **Changes to earlier decisions:** the feed was scoped by city and is now scoped by follow; alerts had their own temple picker (nearest plus up to three) and now simply follow the follows; there is no "nearest temple is always included" rule any more.

**[BUILT] Temple profile and photos** (`apps/api/src/modules/temples`, migration `008_temple_profile.sql`, portal `/trust/temple`)
- A trust edits its temple's name, deity, short line and description in three languages (`GET` and `PUT /v1/staff/temples/:id`), and adds, captions, reorders the cover of and removes up to 12 photos (`POST /v1/staff/temples/:id/photos`, `PUT` and `DELETE /v1/staff/temple-photos/:id`). Each call checks the caller's role at that temple.
- Photos go to a public storage bucket, since a temple's page is for everyone; fulfilment proofs stay in a private one. `GET /v1/temples` now carries each temple's description, cover and photos.
- The app shows the cover on the Today card and has a temple page (`features/temples`, route `/temples/[templeId]`) with the gallery, the description, and buttons to Darshan and to booking.
- The seed no longer overwrites a temple that exists, so a trust's edits survive a restart.
- **Not done:** editing sevas, prices, slots and pandits in the portal (these touch bookings and are a separate step); reordering photos; a check that the temple holds the rights to a photo.

**[BUILT] Feed** (`apps/api/src/modules/feed`, migration `006_feed.sql`, portal `/trust/feed`)
- Four kinds of post: announcement, festival reminder (with its day), shloka of the day (verse, meaning and source) and darshan highlight (optionally pointing at one of the temple's darshans, whose live state the card shows).
- `GET /v1/feed?city_id=` returns the live posts for a devotee: those from the platform and from the temples of that city, newest first, with only the latest shloka. A post can be scheduled and can be given an end time.
- Staff write posts through `GET`, `POST`, `PUT` and `DELETE /v1/staff/feed`. A trust posts for its own temple; only an admin posts for the platform. Devotees cannot post, so there is nothing to moderate.
- The seeded posts are samples, marked `is_mock`, and are added only while the feed is empty.
- **Not done:** images on posts, push alerts for new posts, and opening Darshan on the post's own temple.

**[BUILT] Five-tab redesign and richer posts** (migration `012_social_rich.sql`, `modules/social/{posts,explore,notifications}.ts`)
- **Tabs:** Dashboard, Feed, Search, Astrology, Profile. Darshan, Panji and My Bookings moved off the tab bar: Darshan is the Dashboard's first card and its own pushed screen, Panji is a page of Astrology, My Bookings is a tab of Profile.
- **Posts:** up to five photos, a category, a tagged temple, hashtags; likes, comments and saves on temple and devotee posts alike (`PUT`/`DELETE /v1/posts/:id/like` and `/bookmark`, `GET`/`POST /v1/posts/:id/comments`, `DELETE /v1/comments/:id`, `GET /v1/posts/:id/likes`, `GET /v1/me/saved`).
- **Search and Explore:** `GET /v1/explore` (ranked for the viewer), `GET /v1/search?q=`, `GET /v1/tags/:tag/posts`, `GET /v1/feed/bar`, `GET /v1/people/:id/followers` and `/following`.
- **Activity:** `GET /v1/me/activity`, `POST /v1/me/activity/read`.
- **Usernames** on public profiles; a taken one answers 409 `USERNAME_TAKEN`.
- **Portal:** `/trust/feed` posts carry up to five photos.
- **Sample content:** eight sample accounts and 31 sample posts with illustrated pictures, seeded once and marked `is_mock`.
- **Tests:** 75 in all; the new ones cover the Explore score and ranking, search, likes, comments and saves as repeatable switches, activity, and what a public profile and everything around it never reveal.

**[BUILT] Ritual times in the portal** (`/trust/rituals`, `apps/api/src/modules/notifications/rituals.ts`)
- A trust lists, adds, changes and removes its temple's ritual times through `GET`, `POST`, `PUT` and `DELETE /v1/staff/rituals`. Each call checks the caller's role at that temple.
- Every change re-plans the alerts at once, so a devotee is never alerted for a time that has moved or gone.
- The seeded times are samples, marked `is_mock`. Saving one confirms it. The seed adds samples only to a temple that has no ritual times, so a trust's entries are never overwritten.

Still to do: Firebase delivery and the phone's push token; opening Darshan for the named temple when an alert is tapped; linking a ritual to its approved YouTube channel from the portal.

## Phase 5: Cloud Pilot Launch (Odisha — 2 Temples)
**Goal:** Go live with real devotees and partner temples.
- Deploy to **Supabase Cloud** (Pro tier when live), **Upstash Redis**, **Vercel** (web), and **Render / Railway / Fly.io** (API).
- Build signed Android AAB via **Expo EAS Build** and publish to Google Play Console.
- Load licensed Odia Panji data, switch Razorpay to Live KYC keys, add YouTube Terms & Google Privacy disclosures in Settings, and connect **Sentry**.

**[NEW] Additions**
- Load reviewed Rashifal content and the cleared Library texts.
- Add privacy disclosures for birth details, location and family members, with a way to export and delete them.
- Confirm the pilot YouTube channels with their owners.
- Native-speaker review of all Odia and Hindi text, including the new features.

## Phase 6: Post-Pilot Expansion
**Goal:** Scale retention and revenue after pilot validation.
- Connect **My Mandir** to a cloud backend that turns a photo into a 3D idol (never heavy on-device ML). This replaces the earlier plan of AI image generation for a 2D canvas.
- Roll out **Grah Pravesh** home-ritual dispatch with muhurat lookup and independent Tier 3 pandit scheduling.
- Add RAG-backed multilingual **LLM Assistant** grounded strictly in PostgreSQL with citations & human handoff.
- Add WhatsApp Business API staff alerts and shareable public festival/darshan/Lucky Colour cards.

**[NEW] Additions**
- **[BUILT] Astrology engine.** `apps/api/src/modules/astrology` calculates, with the MIT-licensed `astronomy-engine` library and the Lahiri ayanamsa:
  - the **Panji** for each city and day: tithi, paksha, nakshatra, yoga, sunrise and sunset at local sunrise, plus Ekadashi, Pradosh, Purnima, Amavasya and Sankashti. The seeded Panji rows are now calculated, not placeholders.
  - a **Janam Kundli** from a date, time and place: rashi, nakshatra, lagna and the nine grahas in whole-sign houses. `POST /v1/astrology/chart` is stateless: birth details are used for the calculation and are neither stored nor logged, so the privacy gate on storing them is not crossed.
  - Checked against known events: the Lahiri value for 2026, the full moon of 3 January 2026, Amavasya on 9 November 2026, the Sun entering sidereal Aries on 14 April 2026, realistic sunrise and sunset for Bhubaneswar, and the lagna matching the Sun's sign at sunrise.
  - **Not done:** validation by an astrologer or against a printed Odia Panji; Dasha; transits; Rashifal from transits (Rashifal readings are still sample text); the lucky colour, which has no astronomical definition here and is left to the weekday palette.
- **[BUILT] Day guidance and the astrology guide.**
  - `POST /v1/astrology/day` returns the day's guidance for a city: Brahma Muhurta, Abhijit, Rahu Kaal, Yamaganda and Gulika; the sixteen Choghadiya of day and night; the favourable slots by purpose with Rahu Kaal and Yamaganda removed; the day's grah shanti observance; and, when a rashi or nakshatra is sent, Chandra bala and Tara bala. Names and observances are held on the server in three languages (`guidance.ts`, draft content).
  - `POST /v1/astrology/ask` answers a question with the language model from a sheet of those calculated facts plus the Kundli when birth details are sent. A first step decides whether the question is in scope and translates it to English. The answer is shown only if every clock time and rashi it names is in the facts, it quotes no price, and it is in the expected script. `LLM_ANSWER_LOCALES` lists the languages the configured model may answer in; others are answered in English. Stateless: nothing is stored or logged.
  - The app gained an **Astrology tab** hosting these with Rashifal and Kundli, moved out of Panji. The tab bar is now the platform's native one (glass on iOS), with five tabs; Settings moved to a gear on the Today header.
  - **Not done:** a pandit's review of the definitions and observances; answers in Hindi and Odia (needs a stronger model); conversation memory (each question stands alone).
- **[BUILT] Dasha and transits.** The chart returns the Vimshottari Dasha (mahadashas, balance at birth, the running mahadasha and antardasha). `POST /v1/astrology/transits` returns where the grahas are now, retrograde flags, houses from the rashi and lagna, and the stage of Sade Sati. Both show on the Kundli page. Not reviewed by an astrologer.
- **Voice for the assistant:** add `POST /v1/assistant/voice` around the Phase 2 chat core. Speech-to-text and text-to-speech sit behind their own adapters (`SpeechToTextProvider`, `TextToSpeechProvider`), separate from the reasoning model, so a local Llama can keep doing the reasoning while voice is handled elsewhere. **Sarvam AI** (`saaras:v4` speech-to-text, `Bulbul` text-to-speech) is the planned first voice provider; the names must be checked against Sarvam's current API when this is built, and an alternative can be swapped in by configuration.
- **Production model choice [REV 3]:** decide between a self-hosted Llama and a cloud API for reasoning. Because of the provider interface this is a change to `.env`, not to business logic. The strict grounding rule applies to whichever is chosen.
- **Other AI tasks [REV 3]:** content summarisation and transcript clean-up run as background jobs through the same provider, and produce drafts that a person reviews before anything is published.
- **Library audio:** playback with synced transcript highlighting, using the `audio_url` and `transcript_segments` fields already in the schema.
- **Rashifal from real transits**, replacing editorial content where a calculated reading is available.

---

## Module map for the new features

Every new feature follows the layout already used in `apps/mobile/src/features/`: `data/`, `components/`, `screens/` (or one screen file), `locales/` for `or`, `hi`, `en`, and an `index.ts` that exports its module for the registry.

| Feature folder | Flag in `config/features.ts` | What it gives the registry | Config file | Entry point |
| :--- | :--- | :--- | :--- | :--- |
| `features/profile` | `profile` | Provider for profile and family vault; a sankalp source | `config/profile.ts` | Reached from Settings |
| `features/rashifal` | `rashifal` | Today card; four Astrology tab pages (Today, Ask, Rashifal, Kundli) | `config/rashifal.ts` | Panji segmented control |
| `features/guidance` | `guidance` | Today cards (life needs, upcoming ritual) | `config/guidance.ts` | Today |
| `features/assistant` | `assistant` | A floating overlay | `config/assistant.ts` | Floating button |
| `features/library` | `library` | Today shortcut; a Vrat Katha link source | `config/library.ts` | Today shortcut, own route |
| `features/routine` | `routine` | Today card (Morning Darshan Mode) | `config/routine.ts` | Today |
| `features/share` | `share` | A share action other screens can call through the registry | `config/share.ts` | Share buttons |

New design values (score-bar colours, sheet and waveform colours, reader paper tones, share-card backgrounds) go in `tokens.json`. New routes go in `config/routes.ts`. The bottom tab bar does not change.

## Cross-feature wiring

Several additions need one feature's data inside another feature's screen. Features still never import each other. The app shell passes the dependency in, exactly as it already passes the Panji lucky colour into the theme.

| Need | How it is wired |
| :--- | :--- |
| Booking form autofills from the family vault | `profile` registers a **sankalp source**; the shell hands it to the booking screens as a prop. With `profile` off, the form is filled by hand as today. |
| Rashifal and Kundli appear inside Panji | `rashifal` registers **Panji segments**; the Panji route renders the segmented control from the registry. With `rashifal` off, Panji looks as it does today. |
| "Read Vrat Katha" on Panji festival cards | `library` registers a **katha link source** keyed by festival; the Panji card shows the link only when one is returned. |
| Recommendations lead to booking | `guidance` navigates by `ROUTES`; it never imports `booking`. |
| Share buttons on Tithi, Lucky Colour and Festival | `share` registers a **share action**; screens call it through the shell. |
| Assistant chips navigate to screens | Chips carry `ROUTES` values only. |

This requires extending the `FeatureModule` type in `core/feature.ts` with the new optional contributions. That is the only change to existing shared code, and it is backwards compatible.

## Decisions made

These were open questions in the first draft of this revision. They are now settled.

| # | Question | Decision |
| :--- | :--- | :--- |
| 1 | Backend module list in `CLAUDE.md` | Updated to add `profile`, `astrology`, `guidance`, `library` and `assistant`. |
| 2 | "*Create Your Temple* drags" wording in `CLAUDE.md` | Updated to describe the 3D My Mandir: orbit and pinch gestures, tap-to-place, drawn on demand. |
| 3 | Darshan state names | Keep the five built states (`upcoming`, `awaiting_broadcast`, `live`, `replay`, `unavailable`). "Live now" is a display label for `live`. |
| 4 | Which lucky colour themes the app | Keep the existing rule: the Panji entry when a city or rashi is selected, otherwise the weekday palette. The Rashifal lucky colour is shown as a swatch only. |
| 5 | The Friday palette name | Renamed from "Lotus Pink / Rose" to "Rose" in `tokens.json`, the three locale files and the README. The colour values are unchanged. |
| 6 | Library and Rashifal content for Phase 1B | Use mock or public-domain sample content only. |
| 7 | Sarvam model names and YouTube channel IDs | Keep as documented placeholders until verified. |
| 8 | Where Phase 2 backend services run | All in Docker on the development machine: Supabase containers started by `supabase start`; `redis`, `api` and `worker` by `docker-compose.yml`. No cloud account or paid server. |
| 9 | Which model the assistant uses | A pluggable provider chosen by `.env`. Local Llama on the host for Phase 2 and testing; production choice made in Phase 5 or 6 without changing business logic. |
| 10 | How answers are kept truthful | Strict grounding in PostgreSQL for every provider: facts from typed queries, values inserted by the server, stray dates or prices rejected, fixed fallback when unsure. |
| 11 | Voice versus reasoning | Speech-to-text and text-to-speech are separate adapters from the reasoning model. Text chat arrives in Phase 2; voice in Phase 6. |

## Gates

Work that must be finished before the stage named, whatever else is ready.

| Gate | Must be done before | What it covers |
| :--- | :--- | :--- |
| **Hands-on device test** (done for the Phase 1 screens) | Starting Phase 1B | Exercise every existing screen by hand on a phone: swipes, the booking flow end to end, language switching mid-checkout, and the 3D mandir (rotate, zoom, place an item, add a shelf, add a photo). |
| **Privacy and consent** | A public or cloud launch stores birth details, location or family details | Built for local use: the profile and family vault are stored only when the devotee turns on a switch, the time of consent is recorded, and turning it off erases them. **Still required before launch:** a legal review of the consent wording, a retention period, and data export. No location is stored. |
| **Embed permission** | Phase 4 shows a third-party channel | Confirm with each owner that *Jay Jagannath TV*, *Maa Cuttack Chandi* and *OTV* allow embedding, and enter their real channel IDs through the approval queue. |
| **Content rights and sourcing** | Public launch (Phase 5) | Per-work rights check for every Library text, translation and recording; a named source and reviewer for Rashifal content in three languages. |
| **Native-speaker review** | Public launch (Phase 5) | All Odia and Hindi text, including the new features. |
| **Model and licence check** | Phase 6 builds the voice backend or Kundli | Verify Sarvam's current model IDs and pricing, and the ephemeris library's licence. |
| **Local model language check** | The assistant is shown to pilot users (Phase 5) | Test the chosen model's Odia, Hindi and English wording on real questions. Small local models are often weak in Odia. |
| **Cloud provider privacy check** | Any cloud model receives a devotee's question | Confirm what is sent, that birth and family details are excluded, and that the Phase 2 privacy gate is cleared. |

## Phase 2 choices, as built [REV 3]

1. **Supabase ownership:** all services are in one compose file, `docker/docker-compose.dev.yml`. The Supabase CLI is not used.
2. **Llama server:** Ollama on the host, port 11434, model `gemma3:4b` (set in `.env`; `qwen2:7b` is also installed).
3. **API port:** 4000.
4. **Assistant:** text chat is in Phase 2 and working. Voice remains in Phase 6.
5. **Payments:** mocked, always successful, with a placeholder for Razorpay.

