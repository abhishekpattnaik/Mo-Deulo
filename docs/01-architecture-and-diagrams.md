# Mo Deula (`ମୋ ଦେଉଳ`) — Architecture, Diagrams & Flows

> **Revision 2.** Sections 1 to 6 describe the original design and are unchanged except for two corrections (the 3D mandir replaced the Skia canvas, and the module list grew). Sections 7 to 12 are additions for the finalized product decisions. Build order is in `docs/02-roadmap-and-phases.md`.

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
| **Voice assistant** *(rev 2, Phase 6)* | Sarvam AI (`saaras:v4` speech-to-text, `Bulbul` text-to-speech) + PostgreSQL retrieval | Voice and text answers in Odia, Hindi and English, grounded in database rows |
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

## 8. Voice Assistant Flow (revision 2)

```text
Phase 1B (interface only)
  Devotee taps mic/chat button → bottom sheet → canned question → canned answer
  + action chips that navigate (Panji, Darshan, Book a seva, Library, ...)
  No audio leaves the device. No model is called.

Phase 6 (real)
  Devotee speaks or types
    │
    ├─► POST /assistant/voice   (audio or text, locale: or | hi | en)
    │     ├─► Sarvam AI speech-to-text (saaras:v4)        [audio only]
    │     ├─► Retrieve from PostgreSQL: panji_entries, seva_offerings,
    │     │   darshan_schedules, temple_ritual_schedules, library_sections
    │     ├─► Compose an answer ONLY from retrieved rows, with citations
    │     │     ├─► dates and prices are copied from rows, never generated
    │     │     └─► nothing retrieved → say so, offer human handoff
    │     ├─► Sarvam AI text-to-speech (Bulbul)
    │     └─► Return { text, audio_url, citations, action_chips }
    │
    └─► Sheet shows the text, plays the audio, and renders action chips
        that carry route values only
```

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

