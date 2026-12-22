<p align="center">
  <img src="docs/images/logo.png" alt="Mo Deula logo: a temple wheel with a conch at its centre" width="220" />
</p>

<h1 align="center">Mo Deula · ମୋ ଦେଉଳ · मो देउल</h1>

<p align="center"><em>"My Temple"</em>: live darshan, Panji and seva bookings for temples in Odisha.</p>

---

## Contents

- [What is Mo Deula?](#what-is-mo-deula)
- [Status](#status)
- [Screens](#screens)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Repository layout](#repository-layout)
- [Architecture](#architecture)
- [State machines and flows](#state-machines-and-flows)
- [Design patterns](#design-patterns)
- [Design tokens and the Lucky Colour theme](#design-tokens-and-the-lucky-colour-theme)
- [Localisation](#localisation)
- [Roadmap](#roadmap)
- [Limits of the sample build](#limits-of-the-sample-build)
- [Further reading](#further-reading)

## What is Mo Deula?

Mo Deula is a multilingual devotional platform, launching first in Odisha, India. It has two parts:

- A **mobile app** (Android and iOS) for devotees. They can read the day's Panji (almanac), watch temple darshan, book a seva or a Grah Pravesh puja, track their bookings, and decorate a temple of their own.
- A **web portal** for the people who run the service. Platform admins approve darshan streams and clear payment alerts. Temple trusts accept bookings, assign pandits and print the pandit day list.

The app works in **Odia, Hindi and English**.

There are four kinds of user, called tiers throughout the docs:

| Tier | Who | Where |
| :--- | :--- | :--- |
| 1 | Platform admin | Web portal |
| 2 | Temple trust | Web portal |
| 3 | Pandit | Mobile app |
| 4 | Devotee | Mobile app |

## Status

**Phase 1 of 6 is built.** Everything in this repository runs on bundled sample data. There is no backend, no sign-in, no real payment and no real video yet. Screens and data that are placeholders carry a "Sample data" badge.

Phase 1 still needs a hands-on pass on a physical phone before it is signed off. See the [Roadmap](#roadmap) for what comes next and [Limits of the sample build](#limits-of-the-sample-build) for what is deliberately missing.

## Screens

### Mobile app

<table>
  <tr>
    <td align="center"><img src="docs/images/startup.png" width="200" alt="Startup animation showing the logo" /><br /><sub>Startup animation</sub></td>
    <td align="center"><img src="docs/images/today.png" width="200" alt="Today screen" /><br /><sub>Today</sub></td>
    <td align="center"><img src="docs/images/panji.png" width="200" alt="Panji screen with a 30-day strip" /><br /><sub>Panji</sub></td>
    <td align="center"><img src="docs/images/darshan.png" width="200" alt="Darshan screen with a live aarti" /><br /><sub>Darshan</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/book-seva.png" width="200" alt="List of sevas with prices" /><br /><sub>Book a seva</sub></td>
    <td align="center"><img src="docs/images/seva-details.png" width="200" alt="Date and time slot picker" /><br /><sub>Date and slot picker</sub></td>
    <td align="center"><img src="docs/images/checkout.png" width="200" alt="Payment screen in neutral colours" /><br /><sub>Checkout (neutral colours)</sub></td>
    <td align="center"><img src="docs/images/my-bookings.png" width="200" alt="My Bookings list" /><br /><sub>My Bookings</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/booking-details.png" width="200" alt="Booking details with ritual progress" /><br /><sub>Booking details</sub></td>
    <td align="center"><img src="docs/images/create-your-temple.png" width="200" alt="Create Your Temple canvas with decorations" /><br /><sub>Create Your Temple</sub></td>
    <td align="center"><img src="docs/images/settings.png" width="200" alt="Settings screen" /><br /><sub>Settings</sub></td>
    <td></td>
  </tr>
</table>

### The same app in Odia and Hindi

<table>
  <tr>
    <td align="center"><img src="docs/images/today-odia.png" width="200" alt="Today screen in Odia with a pink lucky colour" /><br /><sub>Today in Odia. A city is selected, so the lucky colour comes from the Panji.</sub></td>
    <td align="center"><img src="docs/images/panji-hindi.png" width="200" alt="Panji screen in Hindi" /><br /><sub>Panji in Hindi</sub></td>
  </tr>
</table>

### Web portal

| Admin queue (Tier 1) | Trust worklist (Tier 2) |
| :---: | :---: |
| ![Admin queue with stream approvals and reconciliation alerts](docs/images/web-admin.png) | ![Trust daily worklist with pandit assignment](docs/images/web-trust.png) |

## Features

**Mobile app**

| Screen | What it does |
| :--- | :--- |
| Today | The day at a glance: temple, lucky colour, Panji summary, today's darshan, and shortcuts to book a seva or decorate a temple. |
| Panji | 30 days of tithi, paksha, nakshatra, yoga, sunrise and sunset. Swipe between days. Lists upcoming festivals. |
| Darshan | A player area and schedule for each temple, covering all five broadcast states (upcoming, awaiting broadcast, live, replay, unavailable). |
| Book Seva / Grah Pravesh | Pick a seva, a date and a time slot (or a muhurat and address for Grah Pravesh), then pay through a mock UPI checkout. |
| My Bookings | Upcoming and past bookings, each with separate payment and ritual statuses, a ritual progress timeline and a receipt. |
| Create Your Temple | A 2D canvas. Place, drag and pinch six decorations (idol, diya, garland, bell, kalash, flag) on a temple backdrop. |
| Settings | Language, city, the Lucky Colour theme switch, and a preview of all seven palettes. |

**Web portal**

| Page | What it does |
| :--- | :--- |
| `/admin` | Stream approval queue (approve or reject a temple's channel and video) and payment reconciliation alerts. |
| `/trust` | Daily worklist per temple: accept a paid booking, assign a pandit, mark it completed or missed, and print the pandit day list. |

## Tech stack

| Layer | Technology | In this repo today? |
| :--- | :--- | :--- |
| Mobile app | React Native (Expo SDK 58), TypeScript, Expo Router | Yes |
| Animations and gestures | Reanimated, Gesture Handler, Skia | Yes |
| Web portal | Next.js 16 (App Router), TypeScript, Tailwind CSS 4 | Yes |
| Shared contracts | Zod schemas in `packages/shared-types` | Yes |
| Design tokens | `packages/ui-tokens/tokens.json` | Yes |
| Monorepo | pnpm workspaces, Turborepo | Yes |
| Backend API | Node.js, TypeScript, Fastify (modular monolith) | Phase 2 |
| Database, auth, storage | Supabase (PostgreSQL, Auth, Storage, row-level security) | Phase 2 |
| Cache and queues | Redis 7, BullMQ | Phase 2 and 3 |
| Payments | Razorpay UPI with verified webhooks | Phase 3 |
| Video | YouTube Data API v3 and the official IFrame Player | Phase 4 |
| Notifications | Firebase Cloud Messaging | Phase 4 |

## Getting started

You need Node.js 20.9 or newer and pnpm 12.

```bash
pnpm install

pnpm dev:mobile   # Expo dev server. Scan the QR code with Expo Go, or press i (iOS) or a (Android).
pnpm dev:web      # Portal at http://localhost:3000

pnpm typecheck    # Type-check every package
pnpm build:web    # Production build of the portal
```

The mobile app runs in **Expo Go**; no development build is needed yet. Expo Go always shows its own icon and splash screen, so the Mo Deula app icon and native splash only appear in a real build.

## Repository layout

```text
.
├── CLAUDE.md                     Engineering rules for this project
├── docs/
│   ├── 01-architecture-and-diagrams.md
│   ├── 02-roadmap-and-phases.md
│   └── images/                   Screenshots used in this README
├── apps/
│   ├── mobile/                   Expo app
│   │   ├── assets/               Logo, icons, startup animation
│   │   └── src/
│   │       ├── app/              Screens (file-based routes)
│   │       ├── components/       Shared UI pieces
│   │       ├── i18n/             Odia, Hindi and English strings
│   │       ├── mocks/            Sample data and the mock data-access layer
│   │       ├── state/            Preferences and booking providers
│   │       ├── temple/           Skia artwork for Create Your Temple
│   │       └── theme/            Theme provider and typography
│   └── web/                      Next.js portal
│       └── src/
│           ├── app/              Home, /admin, /trust
│           ├── components/       Admin queue, trust worklist
│           └── mocks/            Portal sample data
└── packages/
    ├── shared-types/             Zod schemas and TypeScript types
    └── ui-tokens/                tokens.json and Lucky Colour resolution
```

## Architecture

### Where the project is heading

Solid boxes exist today. Dashed boxes are planned for later phases.

```mermaid
flowchart TB
  subgraph Clients
    M["Mobile app<br/>Expo, React Native<br/>Devotee and Pandit"]
    W["Web portal<br/>Next.js<br/>Admin and Trust"]
  end

  subgraph Shared["Shared packages"]
    T["shared-types<br/>Zod schemas"]
    K["ui-tokens<br/>colours, type, spacing"]
  end

  MOCK["Mock data layer<br/>Phase 1 only"]

  API["API: modular monolith<br/>Node.js, Fastify<br/>auth, panji, darshan, bookings,<br/>payments, grah-pravesh,<br/>notifications, admin"]:::planned
  DB[("Supabase<br/>PostgreSQL, Auth,<br/>Storage, RLS")]:::planned
  R[("Redis and BullMQ<br/>slot locks, caches, queues")]:::planned
  YT["YouTube Data API<br/>and IFrame Player"]:::planned
  RZ["Razorpay UPI<br/>and webhooks"]:::planned
  FCM["Firebase Cloud<br/>Messaging"]:::planned

  M --> T
  M --> K
  W --> T
  W --> K
  M --> MOCK
  W --> MOCK
  M -. "HTTPS, REST, JWT" .-> API
  W -. "HTTPS, REST, JWT" .-> API
  API -.-> DB
  API -.-> R
  API -.-> YT
  API -.-> RZ
  API -.-> FCM

  classDef planned stroke-dasharray: 5 5
```

### How the mobile app is put together

State lives in providers above navigation, so screens can come and go without losing it.

```mermaid
flowchart TB
  Root["Root layout<br/>fonts, splash, startup animation"]
  Prefs["PrefsProvider<br/>language, city, lucky colour on or off<br/>saved on the device"]
  Booking["BookingProvider<br/>booking draft, bookings list"]
  Theme["ThemeProvider<br/>resolves today's accent colours"]
  Nav["Expo Router stack"]
  Tabs["Tabs: Today, Panji, Darshan,<br/>My Bookings, Settings"]
  Flow["Stack screens: Book Seva, Checkout,<br/>Receipt, Booking details,<br/>Create Your Temple"]
  Scope["ThemeScope freezeTheme<br/>neutral colours"]
  Mocks["mocks/api.ts<br/>same shapes as the future REST API"]
  Types["shared-types<br/>Zod validation"]

  Root --> Prefs --> Booking --> Theme --> Nav
  Nav --> Tabs
  Nav --> Flow
  Flow --> Scope
  Tabs --> Mocks
  Flow --> Mocks
  Mocks --> Types
```

### Data model (planned for Phase 2)

```mermaid
erDiagram
  USERS ||--o{ TEMPLE_MEMBERSHIPS : has
  TEMPLES ||--o{ TEMPLE_MEMBERSHIPS : has
  USERS ||--o{ BOOKINGS : makes
  SEVA_OFFERINGS ||--o{ BOOKINGS : "booked as"
  TEMPLES ||--o{ SEVA_OFFERINGS : offers
  TEMPLES ||--o{ YOUTUBE_SOURCES : owns
  YOUTUBE_SOURCES ||--o{ DARSHAN_SCHEDULES : schedules
  BOOKINGS ||--|| PAYMENTS : "paid by"
  BOOKINGS ||--o{ FULFILMENT_EVENTS : records
  BOOKINGS ||--o| VOICE_RECORDINGS : "may have"
  TEMPLES ||--o{ PAYOUT_SETTLEMENTS : receives
  BOOKINGS ||--o{ PAYOUT_SETTLEMENTS : "settled in"

  PAYMENTS {
    string idempotency_key
    string payment_status
  }
  PANJI_ENTRIES {
    date date
    string city_id
    string tithi
    string nakshatra
    string yoga
    string lucky_colour
    string source_id
  }
  NOTIFICATIONS {
    string user_id
    string ref_type
    string ref_id
    string type
    datetime scheduled_at
    datetime sent_at
  }
```

Every temple-owned row carries a `temple_id`. Row-level security will use it to keep one temple's data away from another's.

## State machines and flows

### A booking has two independent statuses

Payment and the ritual move on separate tracks. The ritual track only starts once payment is `PAID`.

```mermaid
stateDiagram-v2
  direction LR
  state "Payment track" as P {
    [*] --> PENDING
    PENDING --> PAID: webhook verified
    PENDING --> FAILED: timeout or error, slot released
    PAID --> REFUND_PENDING: cancel or dispute
    REFUND_PENDING --> REFUNDED
  }
```

```mermaid
stateDiagram-v2
  direction LR
  state "Ritual track (starts after PAID)" as F {
    [*] --> AWAITING_TRUST
    AWAITING_TRUST --> ACCEPTED: trust accepts
    ACCEPTED --> ASSIGNED_TO_PANDIT: pandit assigned
    ASSIGNED_TO_PANDIT --> COMPLETED: receipt and payout
    ASSIGNED_TO_PANDIT --> MISSED
    MISSED --> ACCEPTED: reschedule, devotee agrees
    MISSED --> [*]: refund
  }
```

### Checkout and slot locking

In Phase 1 this whole exchange is simulated on the device. The sequence below is the design the mock follows.

```mermaid
sequenceDiagram
  actor D as Devotee
  participant App as Mobile app
  participant API
  participant Redis
  participant PG as PostgreSQL
  participant RZ as Razorpay

  D->>App: Proceed to pay via UPI
  App->>API: POST /v1/bookings/reserve
  API->>Redis: Take slot lock (TTL)
  API->>PG: SELECT ... FOR UPDATE on the slot
  alt Capacity left
    PG-->>API: PENDING booking, expires in 10 minutes
    API-->>App: Reservation
    App->>RZ: UPI payment (neutral theme)
    RZ->>API: POST /v1/webhooks/razorpay (signed)
    alt Already processed
      API-->>RZ: 200 OK, nothing changes
    else Within the hold
      API->>PG: Mark PAID, ritual track to AWAITING_TRUST
    else Hold expired, late debit
      API->>PG: Mark REFUND_PENDING, alert reconciliation
    end
  else Slot full
    API-->>App: 409 Slot Full, nothing debited
  end
```

### Darshan broadcast states

```mermaid
stateDiagram-v2
  [*] --> UPCOMING: admin approves channel and video
  UPCOMING --> AWAITING_BROADCAST: scheduled time passes, not live
  UPCOMING --> LIVE: API confirms live
  AWAITING_BROADCAST --> LIVE: API confirms live
  LIVE --> REPLAY: stream ends, archive playable
  REPLAY --> UNAVAILABLE: removed, private or revoked
  UNAVAILABLE --> [*]: cancel unsent reminders
  note right of LIVE
    If the live status is stale (over 2 minutes)
    or the API quota is hit, the Live badge is
    cleared and the schedule stays.
  end note
```

## Design patterns

These are the patterns the code follows. Each one names the file to read first.

| Pattern | What it means here | Where |
| :--- | :--- | :--- |
| **One contract, shared everywhere** | Zod schemas are the single definition of every data shape. Mobile, web and the future API import the same schemas. Mock data is validated against them, so drift shows up now and not in Phase 2. | [`packages/shared-types`](packages/shared-types/src) |
| **Mock layer shaped like the API** | Screens never read sample data directly. They call functions named after the future REST endpoints. Phase 2 swaps the function bodies for `fetch` calls and leaves the screens alone. | [`mocks/api.ts`](apps/mobile/src/mocks/api.ts) |
| **Design tokens as the single source** | Colours, type sizes, spacing and the seven Lucky Colour palettes live in one JSON file that both apps read. | [`tokens.json`](packages/ui-tokens/tokens.json) |
| **Scoped theme override** | The lucky colour tints only four accent values. Wrapping a subtree in `<ThemeScope freezeTheme>` replaces those with neutral colours. Components inside need no special code. | [`ThemeProvider.tsx`](apps/mobile/src/theme/ThemeProvider.tsx) |
| **State above navigation** | The booking draft lives in a provider above the router. Changing language, or moving between screens, never clears a booking in progress. | [`state/booking.tsx`](apps/mobile/src/state/booking.tsx) |
| **Two state machines, not one** | `payment_status` and `fulfilment_status` are separate fields with separate transitions. A booking can be "Paid" and "Missed" at once, which a single status could not express. | [`booking.ts`](packages/shared-types/src/booking.ts) |
| **Reserve, then pay** | A slot is held for 10 minutes before payment starts. A failed or expired payment releases the hold. A full slot is refused before any money moves. | [`mocks/sevas.ts`](apps/mobile/src/mocks/sevas.ts) |
| **Content and interface text kept apart** | Interface strings live in locale files. Content that comes from data (temple names, tithis, seva names) carries its own translations, with English as the fallback. | [`common.ts`](packages/shared-types/src/common.ts) |
| **Animation on the UI thread** | Gestures and animations run as Reanimated worklets and change only `transform` and `opacity`, so they stay smooth while JavaScript is busy. | [`panji.tsx`](apps/mobile/src/app/(tabs)/panji.tsx) |
| **Drawing and touch as two layers** | On the temple canvas, Skia draws each decoration and an invisible view on top handles its touches. Both read the same shared position values. | [`temple/index.tsx`](apps/mobile/src/app/temple/index.tsx) |
| **File-based routing** | A file under `src/app` is a screen, in both the mobile app and the portal. | [`apps/mobile/src/app`](apps/mobile/src/app) |
| **Modular monolith** (planned) | One backend service, split into isolated modules with `Controller → Service → Repository` layers. No microservices. | [`docs/01`](docs/01-architecture-and-diagrams.md) |

## Design tokens and the Lucky Colour theme

Each day has a lucky colour. It changes four values only: the primary accent, the soft accent background, the accent border and the active tab icon.

| Day | Colour | Accent |
| :--- | :--- | :--- |
| Sunday | Crimson / Sindoor | `#B91C1C` |
| Monday | Pearl White / Silver | `#475569` |
| Tuesday | Saffron | `#C85A17` |
| Wednesday | Emerald Green | `#15803D` |
| Thursday | Turmeric Yellow | `#A16207` |
| Friday | Lotus Pink / Rose | `#BE185D` |
| Saturday | Royal Indigo / Blue | `#1D4ED8` |

**Which colour wins.** If the devotee has chosen a city and that day's Panji entry names a lucky colour, the Panji colour is used. Otherwise the app falls back to the weekday colour above.

**Where the colour never applies.** UPI checkout, payment receipts, refund and error states, and the darshan player always render in neutral colours. Status colours (live, success, warning, error) and the logo are never tinted either.

## Localisation

- Three languages: Odia (`or`), Hindi (`hi`) and English (`en`), using `i18next`.
- Fonts are bundled with the app, so all three scripts render offline: Noto Sans Oriya, Noto Sans Devanagari and Plus Jakarta Sans.
- The chosen language is saved on the device. Switching it changes nothing else: the selected city and any booking in progress stay as they are.
- The Odia and Hindi text is a first draft and has not yet been reviewed by a native speaker.
- The web portal is English only for now.

## Roadmap

| Phase | Goal | Status |
| :--- | :--- | :--- |
| 1 | Complete clickable app on sample data | Built; device testing pending |
| 2 | Local backend: Supabase, Redis, Fastify API, row-level security | Not started |
| 3 | Real payments, slot locking and settlement | Not started |
| 4 | Live YouTube darshan and push notifications | Not started |
| 5 | Cloud pilot with two temples in Odisha | Not started |
| 6 | Expansion: AI temple images, Grah Pravesh dispatch, assistant, WhatsApp alerts | Not started |

The full plan is in [`docs/02-roadmap-and-phases.md`](docs/02-roadmap-and-phases.md).

## Limits of the sample build

- **Panji values are placeholders.** They cycle through plausible names and are not astronomically accurate. Licensed Panji data arrives in Phase 5.
- **No real payment.** Checkout is simulated, and you choose whether it succeeds or fails.
- **No real video.** The darshan player is a shell. The YouTube player is connected in Phase 4.
- **No sign-in or roles.** The portal lets anyone open either workspace.
- **The app and the portal do not share data.** A booking made in the app does not appear on the trust worklist until Phase 2.
- **Portal changes are not saved.** They reset when the page reloads. Bookings made in the app are saved on the device.
- **Prices, slot times, muhurats, pandit profiles and artwork are placeholders.**
- **Save / Share card** in Create Your Temple is a mock button.

## Further reading

- [`CLAUDE.md`](CLAUDE.md): the engineering rules this project follows.
- [`docs/01-architecture-and-diagrams.md`](docs/01-architecture-and-diagrams.md): tech stack, data model and state machines.
- [`docs/02-roadmap-and-phases.md`](docs/02-roadmap-and-phases.md): the phase-by-phase build order.
