# Mo Deula (`ମୋ ଦେଉଳ`) — Architecture, Diagrams & Flows

## 1. Tech Stack Summary

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Mobile App (Tiers 4 & 3 Lite)** | React Native (Expo) + TypeScript | Android & iOS from one codebase; smooth Gesture Handler + Reanimated + Skia UI |
| **Admin / Trust Portal (Tiers 1 & 2)** | Next.js + TypeScript + Tailwind CSS | Worklists, printable pandit day lists, payout reconciliation, YouTube approvals |
| **Backend API** | Node.js + TypeScript (Fastify / NestJS) | Modular monolith with strict `Controller → Service → Repository` boundaries |
| **Database, Auth & Storage** | Supabase (PostgreSQL 16 + Auth + Storage + RLS) | ACID bookings, multi-tenant `temple_id` isolation, voice notes & receipts |
| **Cache & Queues** | Redis 7 + BullMQ (Upstash in cloud) | Checkout slot TTL locks, 2-min YouTube live-status cache, deduped reminders |
| **Payments** | Razorpay (UPI + Webhooks) | Server-verified payment orders, idempotent webhooks, automated refunds |
| **Video Streaming** | YouTube Data API v3 + Official IFrame Player | Free, approved live darshan, replays, and recorded uploads |
| **Notifications** | Firebase Cloud Messaging (FCM) | Push alerts for devotees; optional WhatsApp Business API bridge post-pilot |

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
|  | • Skia Temple Playground  |      |                              |  |
|  +-------------+-------------+      +---------------+--------------+  |
+----------------|------------------------------------|-----------------+
                 | HTTPS / REST (JSON + JWT)          |
                 v                                    v
+-----------------------------------------------------------------------+
|                      API GATEWAY / MODULAR MONOLITH                   |
|                     Node.js + TypeScript (Fastify/NestJS)             |
|  [Auth/RBAC]  [Panji]  [Darshan]  [Bookings]  [Grah Pravesh]  [Admin] |
|  [Payments]   [Notifications]     [LLM Assistant - Phase 6]           |
+-------+-------------------------+-------------------------+-----------+
        |                         |                         |
        v                         v                         v
+----------------+      +-------------------+      +--------------------+
| Supabase       |      |  Redis 7 + BullMQ |      |  Supabase Storage  |
| PostgreSQL 16  |      | • Slot TTL Locks  |      |  (S3-compatible)   |
| • Bookings     |      | • YT Status Cache |      | • Voice Notes      |
| • Payments     |      | • Dedup Reminders |      | • PDF Receipts     |
| • Panji Data   |      | • Polling Workers |      | • Temple Media     |
| • RLS Policies |      +-------------------+      +--------------------+
+----------------+
                                  |
         +------------------------+------------------------+
         v                        v                        v
+-----------------+     +------------------+     +--------------------+
| YouTube Data    |     | Razorpay (UPI)   |     | FCM / WhatsApp API |
| API v3          |     | Webhooks &       |     | Push & Staff       |
| (Metadata Poll) |     | Refunds          |     | Alerts             |
+-----------------+     +------------------+     +--------------------+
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