# Mo Deula (`ମୋ ଦେଉଳ`) — Architecture, Diagrams & Flows

> **Revision 3.** Sections 1 to 6 describe the original design. Sections 7 to 12 (revision 2) cover the finalized product additions. Sections 13 and 14 (revision 3) define the all-Docker local stack and the pluggable AI providers, and section 8 is updated to match. Build order is in `docs/02-roadmap-and-phases.md`.

## 1. Tech Stack Summary

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Mobile App (Tiers 4 & 3 Lite)** | React Native (Expo) + TypeScript | Android & iOS from one codebase; smooth Gesture Handler + Reanimated UI |
| **3D (My Mandir)** | three.js + React Three Fiber on Expo GL | 3D home mandir with shelves, placeable items and framed photos; drawn on demand |
| **Admin / Trust Portal (Tiers 1 & 2)** | Next.js + TypeScript + Tailwind CSS | Worklists, printable pandit day lists, payout reconciliation, YouTube approvals |
| **Backend API** | Node.js + TypeScript (Fastify / NestJS) | Modular monolith with strict `Controller → Service → Repository` boundaries |
| **Database, Auth & Storage** | Supabase (PostgreSQL 16 + Auth + Storage + RLS) | ACID bookings, multi-tenant `temple_id` isolation, voice notes & receipts |
| **Cache & Queues** | Redis 7 + BullMQ (Upstash in cloud) | Checkout slot TTL locks, 2-min YouTube live-status cache, deduped reminders |
| **Payments** | Razorpay (UPI + Webhooks) | Server-verified payment orders, idempotent webhooks, automated refunds |
| **Video Streaming** | YouTube Data API v3 + Official IFrame Player | Free, approved live darshan, replays, and recorded uploads |
| **Notifications** | Firebase Cloud Messaging (FCM) | Push alerts for devotees; optional WhatsApp Business API bridge post-pilot |
| **Location** *(rev 2)* | Device location, or manual city | Nearest temple, local sunrise and sunset; manual city always overrides |
| **Astrology engine** *(rev 2, Phase 6)* | Server-side ephemeris, sidereal zodiac, Lahiri ayanamsa | Janam Kundli, Dasha, Transits; never calculated on the device |
| **Assistant reasoning** *(rev 3)* | Pluggable LLM provider: local Llama on the host in development; local or cloud model in production | Chat and other AI tasks, always grounded in PostgreSQL rows. Provider, endpoint and model come from environment config |
| **Voice input and output** *(rev 3, Phase 6)* | Separate speech-to-text and text-to-speech adapters (Sarvam AI `saaras:v4` and `Bulbul` as the planned first provider) | Voice in Odia, Hindi and English. Independent of which model does the reasoning |
| **Local development stack** *(rev 3)* | Docker only: Supabase local stack, Redis 7, API and worker containers | No cloud account or paid server is needed in Phase 2. See section 13 |
| **Sharing** *(rev 2)* | Phone share sheet | One-tap Tithi, Lucky Colour and Festival cards, including to WhatsApp |

## 2. System Architecture Diagram

```text
+-----------------------------------------------------------------------+
|                           CLIENTS (UI Layer)                          |
|  +---------------------------+      +------------------------------+  |
|  | Mobile App (Expo / RN)    |      | Web Portal (Next.js)         |  |
|  | Devotee (T4) & Pandit (T3)|      | Trust (T2) & Admin (T1)      |  |
|  | • i18n: Odia / HI / EN    |      | • Worklists & Print Views    |  |
|  | • Lucky Colour Theme      |      | • Payout Reconciliation      |  |
|  | • YouTube IFrame Player   |      | • Stream Approval Queue      |  |
|  | • 3D Mandir (three.js)    |      | • Ritual Schedules (rev 2)   |  |
|  | • Profile, Rashifal,      |      | • Fulfilment Proof (rev 2)   |  |
|  |   Library, Assistant      |      |                              |  |
|  |   (rev 2)                 |      |                              |  |
|  +-------------+-------------+      +---------------+--------------+  |
+----------------|------------------------------------|-----------------+
                 | HTTPS / REST (JSON + JWT)          |
                 v                                    v
+-----------------------------------------------------------------------+
|                      API GATEWAY / MODULAR MONOLITH                   |
|                     Node.js + TypeScript (Fastify/NestJS)             |
|  [Auth/RBAC]  [Panji]  [Darshan]  [Bookings]  [Grah Pravesh]  [Admin] |
|  [Payments]   [Notifications]     [LLM Assistant - Phase 6]           |
|  rev 2:  [Profile]  [Astrology]  [Guidance]  [Library]                |
+-------+-------------------------+-------------------------+-----------+
        |                         |                         |
        v                         v                         v
+----------------+      +-------------------+      +--------------------+
| Supabase       |      |  Redis 7 + BullMQ |      |  Supabase Storage  |
| PostgreSQL 16  |      | • Slot TTL Locks  |      |  (S3-compatible)   |
| • Bookings     |      | • YT Status Cache |      | • Voice Notes      |
| • Payments     |      | • Dedup Reminders |      | • PDF Receipts     |
| • Panji Data   |      | • Polling Workers |      | • Temple Media     |
| • RLS Policies |      | • Nightly ritual  |      | • Fulfilment proof |
| • Profiles,    |      |   scheduler       |      |   photos and clips |
|   Library,     |      |   (rev 2)         |      | • Library audio    |
|   Rashifal     |      +-------------------+      |   (rev 2)          |
|   (rev 2)      |                                 +--------------------+
+----------------+
                                  |
     +---------------+------------+-----------+----------------+
     v               v                        v                v
+-------------+ +--------------+ +-------------------+ +----------------+
| YouTube     | | Razorpay     | | FCM / WhatsApp    | | Sarvam AI      |
| Data API v3 | | (UPI)        | | API               | | speech in/out  |
| (channel    | | Webhooks &   | | Push & Staff      | | (rev 2,        |
|  polling)   | | Refunds      | | Alerts            | |  Phase 6)      |
+-------------+ +--------------+ +-------------------+ +----------------+
```

## 3. Core ER Diagram (PostgreSQL / Supabase)

```text
users (1) ──────< (N) temple_memberships >────── (1) temples
  |                                                   |
  | (1)                                           (1) |
  v                                                   v
bookings (N) ────< (1) seva_offerings          youtube_sources (N)
  |   |                                               |
  |   +── (1) payments (idempotency_key)              v
  |   +── (N) fulfilment_events                 darshan_schedules (N)
  |   +── (0..1) voice_recordings
  v
payout_settlements (linked to temples & bookings)

panji_entries (date, city_id, tithi, nakshatra, yoga, lucky_colour, source_id)
notifications (user_id, ref_type, ref_id, type, scheduled_at, sent_at, UNIQUE dedup key)
```

### 3b. Schema additions (revision 2)

These tables are added to the core schema above. Nothing in section 3 is removed.

```text
users (1) ── (0..1) user_profiles
  |                    dob, birth_time, birth_place        (all optional)
  |                    lat, lng, city_id_override          (override wins)
  |                    rashi, nakshatra, lagna             (derived or entered)
  |
  +──< (N, max 6) family_members
  |                    name, gotra, rashi, nakshatra, birthday, birth_tithi
  |
  +── (0..1) user_notification_prefs
  |                    lead_minutes (5 | 10 | 15, default 10)
  |                    quiet_start, quiet_end, enabled
  |
  +──< (N, 1..3) user_temple_follows >── temples
  |
  +──< (N) library_bookmarks >── library_sections
  |
  +──< (N) routine_log          (date, completed_at)   Morning Darshan streak

temples (1) ──< (N) temple_ritual_schedules
                       ritual_type (aarti | live_chant), starts_at_local,
                       days_of_week, youtube_source_id (optional)

temples (1) ──< (N) youtube_sources
                       channel_id   (the durable key; see section 4b)
                       channel_title, approved_by, approved_at, embeddable
                 └──< (N) darshan_schedules
                       current_video_id  (filled by the polling worker)

rashifal_entries (rashi, period, period_start, locale)
                       period: daily | weekly | monthly | yearly
                       score_career_finance, score_family,
                       score_health_peace, score_spiritual   (0..100)
                       lucky_colour, lucky_number, muhurat, body, source_id

kundli_charts (user_id or family_member_id, computed_at, ayanamsa, payload)
                       Phase 6. Server-calculated; never trusted from the client.

life_needs (key, title, description)                    5 fixed needs
  └──< life_need_sevas >── seva_offerings

tithi_ritual_recommendations
                       match_kind  (tithi | weekday | festival | month)
                       match_value (ekadashi, pradosh, amavasya, purnima,
                                    sankashti, shani, ratha_yatra, kartika_masa)
                       seva_offering_id, surface_days_before (default 7)

library_works (id, title, kind, languages, rights_status)
                       kind: gita | bhagabata | chalisa | stotra | aarti | vrat_katha
  └──< library_sections (order, title, body, locale,
                       audio_url, transcript_segments)
                       transcript_segments: [{ start_ms, end_ms, text }]
  └──< vrat_katha_links (festival_key -> library_section_id)

fulfilment_events  (existing table, new columns)
                       verified_at, verified_by, pandit_name,
                       proof_media_url (optional photo or clip)

bookings           (existing table, new columns)
                       sankalp_name, sankalp_gotra   (snapshot at booking time)
                       family_member_id (optional reference)
```

Rules that go with these tables:

- **Personal data.** `user_profiles` and `family_members` are readable and writable only by their owner (RLS). Birth details and coordinates are never written to logs or analytics.
- **Sankalp snapshot.** A booking copies the name and gotra it was made with. Editing or deleting a family member later does not change past bookings.
- **Recommendations** are derived at read time by joining `panji_entries` to `tithi_ritual_recommendations`; they are not stored per user.
- **`rights_status`** on `library_works` must be `cleared` before a work is served.

## 4. YouTube Darshan State Machine

```text
  [Admin Approves Channel + Video ID]
                  |
                  v
            (UPCOMING)  ---- scheduled time passes, not live ----> [AWAITING BROADCAST]
                  |
        API confirms live = true
                  |
                  v
             (LIVE NOW)  ---- API stale (>2m) / quota hit ----> [Clear "Live" badge; keep schedule]
                  |
       Stream ends, archive playable
                  |
                  v
              (REPLAY)   ---- video removed / private / revoked ---> [UNAVAILABLE / HIDDEN]
                                                                     (Cancel unsent reminders)
```

### 4b. Live polling rules (revision 2)

The state machine above is unchanged. This section fixes how the states are driven.

```text
Admin approves a CHANNEL (channel_id) in the portal
        |
        v
BullMQ repeatable job (every 2 min per approved channel)
        |
        +--> YouTube Data API v3: live and upcoming broadcasts for channel_id
        |         |
        |         +-- upcoming found ----> state UPCOMING, store scheduled time
        |         +-- live found --------> state LIVE,     store current_video_id
        |         +-- was live, now ended, archive playable -> state REPLAY
        |         +-- removed / private / embedding off ----> state UNAVAILABLE
        |         +-- scheduled time passed, nothing live --> AWAITING_BROADCAST
        |
        +--> cache result in Redis (2 min freshness)
        |
        +--> on quota error or stale result (> 2 min):
                 clear the "Live" badge, keep the schedule,
                 show the /live fallback link
```

- **Why `channel_id`:** a completed live stream turns into a static replay with the same video ID. Storing only video IDs means yesterday's stream is offered as today's. The channel is the durable key; the current video ID is discovered by polling.
- **`/live` fallback:** a link to the channel's own live page on YouTube, opened outside the embedded player. It is offered when polling cannot confirm the state, and for IFrame errors `100`, `101`, `150` and `153`.
- **Label note (decided):** the five built states are kept. The interface may show "Live now"; the stored state value remains `live`.
- **Pilot channels:** *Jay Jagannath TV*, *Maa Cuttack Chandi*, and *OTV* festival streams. Their channel IDs are entered in the approval queue. A channel that does not permit embedding is listed with the fallback link only.
- **Compliance is unchanged:** official IFrame player, tap-to-play, native controls, minimum 200 × 200 CSS px, no audio-only, no download, no background playback, no inserted ads. The player stays inside `freezeTheme`.

## 5. Booking & Fulfilment Dual State Machine

```text
Payment Track:
  [PENDING] --webhook verified--> [PAID] --cancel/dispute--> [REFUND_PENDING] --> [REFUNDED]
      |
      +--timeout/error--> [FAILED] (release Redis slot lock)

Ritual Track (starts only after Payment = PAID):
  [AWAITING_TRUST] --> [ACCEPTED] --> [ASSIGNED_TO_PANDIT] --> [COMPLETED] (Receipt + Payout)
                                                |
                                                +--> [MISSED] --> Reschedule (needs user OK)
                                                               or Refund
```

## 6. Concurrency & Checkout Flow

```text
Devotee taps "Proceed to Pay via UPI"
  │
  ├─► POST /v1/bookings/reserve
  │     ├─► Redis TTL lock + Postgres `SELECT ... FOR UPDATE` on `seva_slots`
  │     ├─► If remaining capacity > 0 → create PENDING booking (expires in 10 min)
  │     └─► Else → return 409 Slot Full (no debit created)
  │
  ├─► Razorpay UPI payment initiated on mobile (freezeTheme={true})
  │
  └─► POST /v1/webhooks/razorpay (server-verified signature + idempotency_key)
        ├─► If already processed → return 200 OK (no duplicate)
        ├─► If within window → mark PAID, advance ritual track to AWAITING_TRUST
        └─► If slot expired / late debit → mark REFUND_PENDING + alert reconciliation
```

## 7. Pre-Event Temple Notifications (revision 2)

```text
Nightly BullMQ cron (once per day, per region)
  │
  ├─► Load tomorrow's rows from temple_ritual_schedules (aarti, live_chant)
  │
  ├─► For each user with user_notification_prefs.enabled:
  │     ├─► temples = nearest temple (lat/lng, or manual city override)
  │     │             + followed flagship temples (1 to 3)
  │     ├─► For each ritual at those temples:
  │     │     send_at = ritual start − lead_minutes (5 | 10 | 15, default 10)
  │     │     ├─► inside quiet hours?  → drop (do not delay)
  │     │     ├─► Redis SETNX (user_id, temple_id, ritual_type, date)
  │     │     │        already set?    → skip (duplicate)
  │     │     └─► enqueue delayed FCM job at send_at
  │
  └─► At send_at: FCM push with deep link  modeula://darshan?temple=<id>
          └─► If the ritual was cancelled or the stream is UNAVAILABLE
              by send time → cancel the job
```

- **Nearest temple** is resolved once per night from the profile's coordinates, or from the manual city when one is set.
- **Deduplication** covers the case where the nearest temple is also a followed temple: one push, not two.
- **Quiet hours** are compared in the user's local time.
- This sits beside the existing booking reminders, which keep their own `(user_id, ref_id, notif_type)` key.

**As built.** The flow above is implemented in `apps/api/src/modules/notifications`, with four deliberate differences: the phone sends the nearest temple with the followed ones, so the server stores no location; alerts are planned every hour for the next 24 hours instead of once a night; the `notifications` row is the schedule and the delayed job only its timer, so a change cancels an alert without touching the queue; and the deduplication key is the scheduled ritual and the date. `docs/02-roadmap-and-phases.md` (Phase 4) lists the endpoints and what remains.

## 8. Assistant Flow (revision 3)

Reasoning (the language model) and voice (speech in and out) are separate, swappable parts. Section 14 defines the adapters.

```text
Phase 1B (interface only)
  Devotee taps mic/chat button → bottom sheet → canned question → canned answer
  + action chips that navigate (Panji, Darshan, Book a seva, Library, ...)
  No audio leaves the device. No model is called.

Phase 2 (text chat, local model)
  Devotee types a question
    │
    ├─► POST /v1/assistant/chat   (text, locale: or | hi | en)
    │     ├─► 1. Understand: LLM provider classifies the question and
    │     │        extracts what is being asked (which temple, which date)
    │     ├─► 2. Look up: typed PostgreSQL queries fetch the facts
    │     │        panji_entries, darshan_schedules, seva_offerings,
    │     │        bookings (the asker's own only), temple_ritual_schedules
    │     ├─► 3. Compose: the SERVER words the answer from fixed templates
    │     │        in the devotee's language (the model writes no answer text)
    │     ├─► 4. Render: the server inserts dates, times, prices and
    │     │        statuses from the rows, and attaches citations
    │     ├─► 5. Verify: holds by construction, since every value in the
    │     │        answer came from a row
    │     └─► Return { text, citations, action_chips }
    │
    └─► Nothing found, low confidence, or provider unreachable
          → "I don't have that information" + human handoff. Never a guess.

Phase 6 (voice added around the same core)
  audio in ─► speech-to-text adapter ─► [steps 1 to 5 above] ─► text-to-speech adapter ─► audio out
  POST /v1/assistant/voice
```

- The same five steps run whichever model is plugged in. As built, the model is used for step 1 only: it decides what is being asked. A weak model can pick the wrong topic, but it cannot invent a date or a price, because it never writes the answer.
- A devotee's own bookings are looked up with their identity, under the same row-level security as the rest of the API.

## 9. Astrology Data Flow (revision 2)

```text
Profile (optional birth details, location)
        │
        ├─► Phase 1B / 2: Rashi is ENTERED or picked by the devotee.
        │     Rashifal = rashifal_entries looked up by (rashi, period, date, locale)
        │     Content is written or licensed, reviewed, and calm in tone.
        │
        └─► Phase 6: server-side ephemeris
              sidereal zodiac, Lahiri ayanamsa
              inputs: dob, birth_time, birth_place (lat/lng, time zone)
              outputs: Rashi, Nakshatra, Lagna, Janam Kundli, Dasha, Transits
              stored in kundli_charts; the device only displays results
```

- **Decided:** the Rashifal lucky colour is a data value shown as a swatch. It does not change the app's theme, which stays under the existing rule (Panji entry when a city or rashi is selected, otherwise the weekday palette).
- Sunrise, sunset, Tithi and Muhurat for the devotee's location come from Panji data for the nearest supported city until the ephemeris exists.

## 10. Mobile Module Structure (revision 2)

```text
apps/mobile/src/
├── config/          keys, routes, limits, timings, feature flags
├── core/            ui, theme, i18n, prefs, catalog, format, feature.ts
├── features/
│   ├── today  panji  darshan  booking  temple  settings  startup   (built)
│   └── profile  rashifal  guidance  assistant  library  routine  share   (rev 2)
├── registry.ts      the only file that lists features
└── app/             thin route files
```

A feature may import `config`, `core` and the shared packages only. What a feature can hand to the registry:

| Contribution | Exists today | Added in revision 2 | Used by |
| :--- | :---: | :---: | :--- |
| Translations | ✓ | | every feature |
| State provider | ✓ | | booking, profile |
| Today shortcut tile | ✓ | | library |
| Today card | ✓ | | rashifal, guidance, routine |
| Lucky colour source | ✓ | | panji → theme |
| Screen segments for a host screen | | ✓ | rashifal → Panji |
| Sankalp source | | ✓ | profile → booking forms |
| Link source keyed by festival | | ✓ | library → Panji cards |
| Share action | | ✓ | share → Panji, Today |
| Floating overlay | | ✓ | assistant |

Each new contribution is an optional field on `FeatureModule`. A host screen renders it only when a feature supplies it, so switching the supplying feature off returns the host to its current behaviour.

## 11. Offline-First Caching (revision 2)

```text
App start / foreground
  ├─► Read from the on-device cache first → screen renders immediately
  └─► Refresh in the background when online
        ├─► Panji: keep a rolling 30 days for the selected city
        ├─► Library: keep every bookmarked section in full
        └─► Stale and offline? show cached data with its "as of" date
```

- The 30-day window and cache keys are config values.
- Bookings, payments and live darshan state are never served from this cache.

## 12. Branding and Startup (revision 2)

- **Identity:** a pearl-white Shankha at the centre of an antique-brass Chakra. No lotus.
- **Startup animation:** a 9:16 video played once per cold start by `features/startup`, configured by `STARTUP` in `config/app.ts` and gated by the `startupAnimation` flag. The native splash is a blank screen in the video's background colour.
- **Theme safety:** brand artwork keeps its own colours and is never lucky-tinted. `freezeTheme` remains on UPI checkout, payment receipts, refund and error states, the YouTube Darshan player, and now the Fulfilment Proof card.

## 13. Local Development Stack: all Docker (revision 3, as built)

Development runs entirely on one machine. Every backend service is a container defined in **one file, `docker/docker-compose.dev.yml`**. No cloud account and no paid server is used. The Supabase CLI is not used.

### 13.1 Containers

| Service | Image | What it is | Always on |
| :--- | :--- | :--- | :---: |
| `db` | `supabase/postgres` | PostgreSQL with Supabase's roles and row-level security | ✓ |
| `auth` | `supabase/gotrue` | Supabase Auth: sign-in and access tokens. Anonymous sign-in is enabled | ✓ |
| `rest` | `postgrest/postgrest` | Supabase's REST layer over the database, under the same RLS | ✓ |
| `storage` | `supabase/storage-api` | Supabase Storage for receipts, voice notes and proof media | ✓ |
| `redis` | `redis:7-alpine` | Cache, slot locks, BullMQ queues | ✓ |
| `api` | built from `apps/api/Dockerfile.dev` | Fastify API. Runs migrations and seeds on start | ✓ |
| `worker` | same image as `api` | BullMQ worker: expires unpaid holds, tops up sample data, polls live video | ✓ |
| `meta`, `studio` | `supabase/postgres-meta`, `supabase/studio` | Database browser | only with `--profile studio` |

- The **local Llama server is the one thing outside Docker**. It runs on the host so it can use the machine's GPU, which containers on a Mac cannot.
- Supabase's API gateway, realtime, edge functions, image proxy, analytics and connection pooler are **not** run: nothing in the app uses them yet, and leaving them out keeps the stack small. Each Supabase service is therefore reached on its own port.
- Database initialisation scripts are in `docker/db/init/`, adapted from Supabase's self-hosting setup.

### 13.2 Service diagram

```text
 Phone (Expo Go)                 Browser (portal)            Browser (Studio, optional)
   |        |                          |                              |
   |        | sign-in                  |                              |
   |        v                          v                              v
   |   AUTH_PORT 54321           API_PORT 4000                 STUDIO_PORT 54323
   v
 API_PORT 4000
+----------------------------------- HOST MACHINE -----------------------------------+
|                                                                                    |
|  +---------------------- docker/docker-compose.dev.yml ------------------------+   |
|  |  network: modeula                                                           |   |
|  |                                                                             |   |
|  |   +--------+      +---------+        +--------+       +---------+           |   |
|  |   |  api   |----->|   db    |<-------|  auth  |       |  redis  |           |   |
|  |   | :4000  |      |  :5432  |<---+   | :9999  |       |  :6379  |           |   |
|  |   +---+----+      +----+----+    |   +--------+       +----+----+           |   |
|  |       |                ^         |                         ^                |   |
|  |       |                |         +---+--------+            |                |   |
|  |       |           +----+----+        |  rest  |            |                |   |
|  |       +---------->| worker  |        | :3000  |            |                |   |
|  |       |           | (no     |        +--------+            |                |   |
|  |       |           |  port)  |        +---------+           |                |   |
|  |       |           +----+----+        | storage |           |                |   |
|  |       |                |             |  :5000  |           |                |   |
|  |       +----------------+-------------+---------+-----------+                |   |
|  |       |                |      api and worker use db, redis, auth, storage   |   |
|  +-------|----------------|----------------------------------------------------+   |
|          |                |                                                        |
|          +----------------+--> host.docker.internal:11434                          |
|                                Local Llama server (Ollama, on the host)            |
+------------------------------------------------------------------------------------+
```

### 13.3 Networking and ports

| Service | Inside the Docker network | Published on the host | Who uses the host port |
| :--- | :--- | :--- | :--- |
| `api` | `http://api:4000` | `API_PORT` (4000) | Phone and portal |
| `auth` | `http://auth:9999` | `AUTH_PORT` (54321) | Phone, for sign-in |
| `db` | `db:5432` | `DB_PORT` (54322) | Database tools on the host |
| `studio` (optional) | n/a | `STUDIO_PORT` (54323) | Browser |
| `rest` | `http://rest:3000` | `REST_PORT` (54324) | Optional direct Supabase clients |
| `storage` | `http://storage:5000` | `STORAGE_PORT` (54325) | Uploads and downloads |
| `redis` | `redis://redis:6379` | `REDIS_PORT` (6379) | Debugging only |
| `worker` | no port | none | n/a |
| Llama (host) | `http://host.docker.internal:11434` | n/a | `api` and `worker` |

- Containers reach each other by **service name**. Only the Llama server is reached through `host.docker.internal`; the compose file also sets `extra_hosts` so that works on Linux.
- A phone on the same Wi-Fi needs the machine's LAN address in the public URLs. `pnpm dev:env --force --lan` writes it into `.env`.
- Nothing is exposed to the internet.

### 13.4 Commands and start order

```text
pnpm dev:env            create .env with generated secrets (once)
pnpm dev:stack          build and start everything
pnpm dev:stack:studio   also start the database browser
pnpm dev:stack:logs     follow the api and worker logs
pnpm dev:stack:down     stop; data is kept
pnpm dev:stack:reset    stop and delete all data
pnpm test               run the automated tests inside the api container, against the running stack

Start order (handled by health checks in the compose file):
  db, redis  →  auth, rest, storage  →  api (runs migrations, then seeds)  →  worker
```

- Migrations are plain SQL files in `apps/api/db/migrations/`, applied once each in name order.
- The Llama server is started separately on the host. If it is not running, the assistant reports itself unavailable and everything else works.

### 13.5 Environment keys

One `.env` file at the repository root is the single source for every URL, port, secret and model name. It is in `.gitignore`; `.env.example` is committed and documents every key. `pnpm dev:env` creates `.env` with freshly generated secrets. The compose file passes it to `api` and `worker`, and adds the in-network addresses. The API reads the environment in exactly one place, `apps/api/src/config/env.ts`, which validates every key at start-up and stops with a message naming any that is missing.

| Group | Keys |
| :--- | :--- |
| Ports | `API_PORT`, `DB_PORT`, `AUTH_PORT`, `REST_PORT`, `STORAGE_PORT`, `STUDIO_PORT`, `REDIS_PORT` |
| Public addresses (for devices) | `API_PUBLIC_URL`, `SUPABASE_AUTH_PUBLIC_URL`, `SUPABASE_REST_PUBLIC_URL`, `SUPABASE_STORAGE_PUBLIC_URL` |
| Secrets (generated) | `POSTGRES_PASSWORD`, `JWT_SECRET`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `PG_META_CRYPTO_KEY`, plus `JWT_EXPIRY` |
| In-network addresses (set by the compose file) | `DATABASE_URL`, `REDIS_URL`, `SUPABASE_AUTH_URL`, `SUPABASE_STORAGE_URL` |
| Payments | `PAYMENT_PROVIDER` (`mock` or `razorpay`), `RAZORPAY_*`, `BOOKING_HOLD_MINUTES` |
| Assistant reasoning | `ASSISTANT_ENABLED`, `LLM_PROVIDER`, `LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY`, `LLM_TIMEOUT_MS`, `LLM_MAX_OUTPUT_TOKENS`, `LLM_TEMPERATURE` |
| Embeddings | `EMBEDDING_PROVIDER`, `EMBEDDING_BASE_URL`, `EMBEDDING_MODEL` |
| Voice | `STT_PROVIDER`, `TTS_PROVIDER` and their `_MODEL`, `_API_KEY`, `_BASE_URL` |
| Live video | `YOUTUBE_PROVIDER` (`mock` or `youtube`), `YOUTUBE_API_KEY`, `YOUTUBE_POLL_SECONDS` |
| Push | `PUSH_PROVIDER` (`log` or `fcm`), `FCM_SERVICE_ACCOUNT_JSON` |
| Sample data | `SEED_SAMPLE_DATA` |

### 13.6 Swappable providers

Every outside service sits behind an interface in `apps/api/src/providers/`, chosen by one `.env` key. Development uses the first option in each row.

| Concern | Key | Development | Later |
| :--- | :--- | :--- | :--- |
| Payments | `PAYMENT_PROVIDER` | `mock`: every payment succeeds, no money moves | `razorpay`: placeholder file with the steps to implement |
| Reasoning model | `LLM_PROVIDER` | `ollama`: local Llama on the host | `openai_compatible`: llama.cpp or a cloud API |
| Live video | `YOUTUBE_PROVIDER` | `mock`: seeded darshan states stay as they are; the sample live darshan carries a demonstration video | `youtube`: Data API adapter, written but not yet run (no key) |
| Push | `PUSH_PROVIDER` | `log`: writes the notification to the log. The phone also shows each planned alert as a local notification | `fcm`: placeholder for Firebase |
| Speech | `STT_PROVIDER`, `TTS_PROVIDER` | `none`: `/v1/assistant/voice` answers "not switched on" and the app uses the keyboard's dictation | `sarvam`: placeholder |
| Files | (URLs only) | Supabase Storage in Docker: private buckets, short-lived signed links | Hosted Supabase Storage |

### 13.7 Automated tests

`pnpm test` (`scripts/test.mjs`) runs `apps/api/src/tests/*.test.ts` with Node's built-in test runner inside the `api` container, so the tests use the same code, database, Redis and Auth as the running stack and need no outside service. Each file creates its own devotees through the Auth admin API and removes everything it created. The language model is replaced by a stand-in where the guide's answer checks are tested, so those tests do not depend on Ollama.

### 13.9 Following, and what it unlocks

A devotee follows temples; the list is `temple_follows`. It is the single gate for four things, each enforced twice: by the API, and by a row-level security policy so a direct database client is held to the same rule.

| Unlocked by a follow | API | In the database |
| :--- | :--- | :--- |
| Live darshan video and link | Stripped from the schedule for non-followers | `darshan_schedules` readable by followers only |
| The temple's feed posts | Left out of the feed | `feed_posts` policy: platform posts, or a followed temple's |
| Ritual alerts | Planned only for followed temples | `notifications` readable by their owner only |
| Available pandits | `403 FOLLOW_REQUIRED` | `pandits` not readable by clients at all |

The app keeps the follow list in `core/catalog/follows.ts`, since Darshan, the feed, alerts and the temple pages all depend on it. A tap takes effect at once and is undone if the server refuses.

### 13.10 The devotee social layer and its privacy boundary

```text
PRIVATE, owner-only (row-level security)        PUBLIC to signed-in devotees
  user_profiles      birth details                 public_profiles   name, username, bio, city, avatar
  family_members     family vault, gotra           user_posts        text, up to five images
  kundli_charts                                    post_likes, post_comments
  post_bookmarks     what someone saved
  social_notifications  their activity
  bookings, payments, fulfilment_events          Counted, never listed
  routine_log, user_library_bookmarks              user_follows      who follows whom
  user_notification_prefs, notifications           temple_follows    which temples
                                                 Reporter only, and the admin through the API
                                                   post_reports
```

- The social module (`apps/api/src/modules/social`) reads the right-hand tables only. One constant, `PUBLIC_PROFILE`, lists every field of a public profile.
- Images for posts and avatars go to public storage buckets; fulfilment proofs stay private.
- A post is hidden from everyone but its author while it has three open reports, and for everyone once an admin removes it.
- In the app, `core/social` holds the state the feed and the social screens share, so neither feature imports the other.

### 13.11 Posts, engagement and Explore

- **One shape for a post.** A temple's post (`feed_posts`) and a devotee's (`user_posts`) are read by one function, `modules/social/posts.ts`, which also decides what a viewer may see: a devotee's post unless it is removed or hidden for review, a temple's post only while it is live and only for its followers. Their ids are UUIDs, so likes, comments, saves and images are keyed by post id for both kinds (migration `012_social_rich.sql`).
- **Tables added:** `post_images` (up to five, ordered), `post_comments`, `post_bookmarks`, `social_notifications`. Comments are public and written or deleted only as oneself; saved posts are private to their owner; activity is written only by the API and read only by the devotee it is for. Deleting a post of either kind removes what hangs off it (a trigger).
- **Usernames.** `public_profiles.username` is unique, lower case, 3 to 24 characters.
- **Activity** is recorded for a like, a comment, a new follower, a followed temple going live, and a trust's decision on a pandit's request. A like or a follow is announced once however often it is undone and redone.
- **Explore** (`modules/social/explore.ts`) scores each recent visible post for the viewer: relevance (a followed temple, the viewer's city, a category or hashtags they liked or saved, a followed author) plus `log2(1 + likes + 2 x comments)` plus freshness that halves every 48 hours. The weights are in `EXPLORE` in `config/constants.ts`. No outside service is involved.
- **In the app** `core/social` holds one copy of each post's counts, so a like in the Feed shows in Search and on a profile; the sheets (comments, likers, followers, activity, a post's menu) are drawn once above every screen. `core/ui` gained the bottom sheet, the shimmer placeholder, the mandala watermark, pill tabs and icon tabs. The five tabs are `TABS` in `config/routes.ts`; the pages inside Astrology and Profile are contributed by features and ordered by `ASTRO_PAGES` and `PROFILE_PAGES`.

### 13.8 A devotee's data and sessions

- **Phone-first, mirrored.** Profile and family, routine days, Library bookmarks and alert choices live on the phone and work offline. `core/data/mirror.ts` sends each to the server after a change and on every sync; the server's copy is brought in only on a phone that has none. Routine days merge by union on the server.
- **Consent.** The profile and family vault are sent only when the devotee turns on the switch in Profile. The API refuses them without `consent: true`, records `consent_at`, and erases them on `DELETE /v1/me/profile`.
- **Sessions.** The phone keeps its session in the keychain or keystore (`expo-secure-store`). The portal keeps its session in the browser tab only, ends it on the server at sign-out, and signs out after 30 idle minutes.
- **Files.** A fulfilment proof photo goes to a private bucket; the devotee's booking carries a signed link that works for an hour.

## 14. Pluggable AI Providers (revision 3)

### 14.1 Four independent adapters

```text
                         assistant module (business logic)
                understand → look up → compose → render → verify
                      |                  |                   |
          +-----------+        +---------+---------+         +-----------+
          v                    v                   v                     v
 +------------------+  +----------------+  +----------------+  +------------------+
 | LlmProvider      |  | Embedding-     |  | SpeechToText-  |  | TextToSpeech-    |
 | (reasoning/chat) |  | Provider       |  | Provider       |  | Provider         |
 +--------+---------+  +-------+--------+  +-------+--------+  +--------+---------+
          |                    |                   |                    |
   picked by            picked by           picked by            picked by
   LLM_PROVIDER         EMBEDDING_PROVIDER  STT_PROVIDER         TTS_PROVIDER
          |                    |                   |                    |
  +-------+--------+   +-------+-------+   +-------+-------+    +-------+-------+
  | ollama         |   | ollama        |   | none          |    | none          |
  | openai_        |   | openai_       |   | sarvam        |    | sarvam        |
  |   compatible   |   |   compatible  |   | (others later)|    | (others later)|
  | (cloud later)  |   | (cloud later) |   +---------------+    +---------------+
  +----------------+   +---------------+
```

Each adapter is one small file implementing one interface. The business logic imports the interface only, never a specific provider.

| Interface | What it does | Shape (illustrative) |
| :--- | :--- | :--- |
| `LlmProvider` | Turns messages into text, optionally as structured JSON | `complete({ messages, jsonSchema?, maxTokens, temperature }) → { text }` |
| `EmbeddingProvider` | Turns text into vectors for Library search | `embed(texts[]) → number[][]` |
| `SpeechToTextProvider` | Audio in, text out | `transcribe({ audio, locale }) → { text }` |
| `TextToSpeechProvider` | Text in, audio out | `speak({ text, locale }) → { audioUrl }` |

### 14.2 Provider by environment

| Stage | Reasoning | Embeddings | Voice |
| :--- | :--- | :--- | :--- |
| Phase 2, local development and testing | Local Llama on the host (`ollama`, or `openai_compatible` for a llama.cpp server), reached at `host.docker.internal` | Local, same server | `none` (text only) |
| Phase 5 pilot | Decided at the time: self-hosted Llama or a cloud API, by changing `.env` | Same choice | `none`, or the Phase 6 adapter if ready |
| Phase 6 | As above | As above | `sarvam`, or an alternative behind the same interface |

- An **`openai_compatible`** adapter covers any server that speaks that request format, which includes Ollama, llama.cpp and several cloud services. This is what keeps the swap to production a configuration change.
- Switching provider never touches the five-step flow, the database queries, or the mobile app.

### 14.3 The strict grounding rule

This applies to every provider, local or cloud, and is enforced in code, not left to the prompt.

| Rule | How it is enforced |
| :--- | :--- |
| Facts come only from PostgreSQL | Panji dates, darshan status, seva prices and booking statuses are fetched by typed queries. The model is never asked to recall them. |
| The model does not write values | It refers to facts by id. The server inserts the date, time, price or status from the row when rendering the answer. |
| Stray values are rejected | A final check scans the answer for dates, times and amounts. Any that did not come from a retrieved row cause the answer to be discarded. |
| No answer beats a wrong answer | When nothing is found, the model is unsure, or the provider is down or slow, the reply is a fixed "I don't have that information" message with a human handoff. |
| Every answer is traceable | Each reply carries citations to the rows used. Questions, retrieved row ids and the outcome are logged, without personal details. |
| Personal data stays private | A devotee's bookings are queried with their own identity under row-level security. Birth and family details are not sent to a cloud provider without the Phase 2 privacy gate being cleared. |

### 14.4 Other AI tasks

Content summarisation, transcript clean-up and similar jobs use the same `LlmProvider`, with these limits:

- They run as BullMQ jobs in the `worker` container, never inside a devotee's request.
- Their output is a **draft**. A person reviews it in the portal before it is published. Nothing a model writes about scripture, rituals or Rashifal is shown to devotees unreviewed.
- Each task names its own model through config, so a small fast model can do clean-up while a larger one handles chat.

### 14.5 Known limits of a local model

- Small local models are often weak in Odia, and to a lesser extent Hindi. Because the server renders the facts and the fallback is a fixed message, a weak model produces clumsy wording, not wrong dates or prices. Wording quality in all three languages must be checked before the pilot.
- A local model on a development machine is slow compared with a cloud API. `LLM_TIMEOUT_MS` bounds the wait.
- If the Llama server is not running, the assistant reports itself unavailable and every other part of the API works normally.

