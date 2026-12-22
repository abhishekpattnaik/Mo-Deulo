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
- [Where to change things](#where-to-change-things)
- [Adding or removing a feature](#adding-or-removing-a-feature)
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

- A **mobile app** (Android and iOS) for devotees. They can read the day's Panji (almanac), watch temple darshan, book a seva or a Grah Pravesh puja, track their bookings, and set up a 3D home mandir of their own.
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

**The app, the portal and a local backend are built.** The mobile app and the portal run either on bundled sample data or against the backend in Docker on the development machine. With the backend connected, bookings, the trust worklist, the Panji, the Kundli, the assistant and temple alerts use real server logic. Payments, live video, push delivery and voice are placeholders behind adapters, waiting for keys and accounts. Screens and data that are placeholders carry a "Sample data" badge.

Nothing is deployed to the cloud yet. See the [Roadmap](#roadmap) for the state of each phase and [Limits of the sample build](#limits-of-the-sample-build) for what is deliberately missing.

## Screens

### Mobile app

The five tabs, and what a post opens:

<table>
  <tr>
    <td align="center"><img src="docs/images/dashboard.png" width="200" alt="Dashboard with the darshan card, today's Panji and Book a seva" /><br /><sub>Dashboard</sub></td>
    <td align="center"><img src="docs/images/feed.png" width="200" alt="Feed with the bar of circles and a photo post" /><br /><sub>Feed</sub></td>
    <td align="center"><img src="docs/images/search.png" width="200" alt="Explore: a three-column grid of posts" /><br /><sub>Search and Explore</sub></td>
    <td align="center"><img src="docs/images/astrology.png" width="200" alt="Astrology tab on the Today page" /><br /><sub>Astrology</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/profile.png" width="200" alt="A devotee's public page with counts and a grid of posts" /><br /><sub>A devotee's page</sub></td>
    <td align="center"><img src="docs/images/search-results.png" width="200" alt="Search results for a hashtag: a temple, a tag and posts" /><br /><sub>Search results</sub></td>
    <td align="center"><img src="docs/images/comments.png" width="200" alt="Comments sheet over a post" /><br /><sub>Comments sheet</sub></td>
    <td align="center"><img src="docs/images/compose.png" width="200" alt="New post: photos, caption, kind and temple" /><br /><sub>New post</sub></td>
  </tr>
</table>

The pictures in sample posts are illustrations drawn by `scripts/make-sample-media.mjs`, not photographs, and sample posts and accounts are labelled "Sample". The screens below are reached from the tabs:

<table>
  <tr>
    <td align="center"><img src="docs/images/startup.png" width="200" alt="Startup animation showing the logo" /><br /><sub>Startup animation</sub></td>
    <td align="center"><img src="docs/images/today.png" width="200" alt="The earlier Today screen" /><br /><sub>Today (before the five-tab design)</sub></td>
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
    <td align="center"><img src="docs/images/create-your-temple.png" width="200" alt="A 3D home mandir with three shelves holding an idol, bell, kalash, diyas, flowers and a photo frame" /><br /><sub>My Mandir (3D)</sub></td>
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
| Dashboard | The first tab. A serif header with the activity bell (a saffron dot when something is unread) and the settings gear. Then: the darshan card (a temple the devotee follows that is live now, else their city's temple; a 16:9 still with a play button and a LIVE mark, and a Follow prompt for someone who does not follow it yet), today's Panji in two columns with the day's observance, Book a seva, "What do you need?", shortcuts to every feature, the temples card with the ways to the temple directory and upcoming alerts, and the lucky colour. |
| Panji | 30 days of tithi, paksha, nakshatra, yoga, sunrise and sunset. Swipe between days. Lists upcoming festivals. |
| Darshan | The official YouTube player and a schedule for each temple, covering all five broadcast states (upcoming, awaiting broadcast, live, replay, unavailable). When YouTube will not show a video embedded, the frame links to YouTube instead. Opens on a named temple from a feed post or an alert. |
| Book Seva / Grah Pravesh | Pick a seva, a date and a time slot (or a muhurat and address for Grah Pravesh), then pay through a mock UPI checkout. |
| My Bookings | Upcoming and past bookings, each with separate payment and ritual statuses, a ritual progress timeline and a receipt. A completed ritual shows its proof: the verified time, the priest and the photo the temple attached. |
| My Mandir | A 3D home mandir you can rotate and zoom. Add or remove shelves, tap a place and keep an idol, diya, bell, kalash, flowers or one of your own photos in a frame there. |
| Assistant | A floating chat button on every screen. Answers questions about Panji, darshan, seva prices and your bookings, built only from database rows, in three languages. |
| Astrology tab | Its own tab with five pages behind pill tabs: Today, Ask, Panji, Rashifal, Kundli. **Today:** the day's guidance calculated for the city: what is favourable right now, the best times by kind of decision, a day and night Choghadiya timeline, Rahu Kaal and the other special times, Chandra bala and Tara bala for the devotee, and the day's grah shanti observance. **Ask:** a chat with the guide, answered by the language model from those calculated facts and, when birth details exist, the Kundli. **Rashifal:** sample readings for 12 signs across daily to yearly periods. **Kundli:** the calculated birth chart. Today and Ask need the backend. |
| Temples and following | A directory of temples to browse and follow, and each temple's own page: its photos and description, a Follow button, its follower count, whether it is live now, and its available pandits. Following a temple is what unlocks its live darshan link, its feed posts, its ritual alerts and its list of pandits; until then each of those shows "Follow this temple to unlock live darshan, alerts and updates". |
| For pandits | Opened from Settings: a pandit makes a profile (marked verified for now) and asks temples to list them. The temple's trust approves or rejects in the portal. |
| Feed | The second tab. A bar of circles (the devotee's own, the temples they follow with a red ring and LIVE mark on one that is live, and devotees who posted lately), then posts from followed temples and devotees. A post shows its author with a verified tick for temples and checked pandits, up to five photos to swipe through or a framed card for a shloka or a text post, and an action bar: like (also by double tap, with a heart), comment, share, save. Likes and saves show at once and go back if the server refuses. Tapping the like count lists who liked it, with Follow pills; comments open in a sheet above the keyboard; the post's menu has Copy link, Share, Unfollow, Report or Delete. When the following feed is short, suggested posts follow under their own heading. The + opens New post: up to five photos from the gallery or camera, a caption with #hashtags, a kind and a temple to tag. |
| Search | The third tab. With nothing typed it is Explore: pills (For You, Darshan, Festivals, Prasad, Shlokas, Pandits, Temples) over a three-column grid of posts, edge to edge, with marks for several photos, a video, a verse or a live darshan. The server ranks the grid for each devotee from what they follow, their city, what they liked or saved, and how recent and how liked a post is; no outside service is involved. Typing searches temples, pandits, devotees and #hashtags a moment after the typing stops, with tabs Top, Accounts, Temples and Tags, and recent searches kept on the phone. Tapping a tile opens the posts as a full-screen list starting there. |
| Profile | The fifth tab: the devotee's own public page with @username, photo, counts (tap Followers or Following for a searchable list), place, bio, Edit profile and Share profile, and icon tabs for their posts as a grid, as a list, what they saved, and My Bookings. Saved posts and bookings are shown only to the devotee. Other devotees' pages have Follow, and Book for a verified pandit. A public profile never shows birth details, Kundli, gotra, the family vault or bookings: those live in separate tables that only their owner can read. |
| Tab bar | The phone's own tab bar: on an iPhone the floating glass bar with its sliding selection. Exactly five tabs: Dashboard, Feed, Search, Astrology, Profile. Panji, Darshan and My Bookings open as screens with a back button; every scrolling screen leaves room so its last card clears the bar. |
| Profile and family vault | Optional birth details and up to 6 family members, for one-tap name and gotra on bookings. Kept on the phone; a switch, off by default, also saves them on the server, and turning it off erases the server's copy. |
| Life needs and rituals | On Today: sevas suggested for five life needs and for coming observances. |
| Sacred Library | A reader with text size and bookmarks, holding a few short sample passages. |
| Morning Darshan | A one-tap daily card on Today with a quiet streak. |
| Temple alerts | Alerts before aarti and live chants: turn them on, choose temples to follow, lead time and quiet hours. With the backend connected the server plans each alert and the screen lists the next ones. No notification reaches the phone yet (see limits). |
| Settings | Language, city, the Lucky Colour theme switch, and a preview of all seven palettes. |

**Web portal**

| Page | What it does |
| :--- | :--- |
| `/admin` | Reported posts (devotee posts that others have reported, to remove or leave up; who reported is never shown), the stream approval queue, and payment reconciliation alerts. |
| `/trust` | Daily worklist per temple: accept a paid booking, assign a pandit, mark it completed or missed, and print the pandit day list. |
| `/trust/profile` | The temple's own page: its name, presiding deity, short line and description in English, Odia and Hindi, its city, up to 12 photos with one as the cover, and a Live darshan card where the trust posts a YouTube link that its followers see as live at once. |
| `/trust/pandits` | Requests from pandits to be listed at the temple, to approve or reject, and the pandits already approved, who can be removed. |
| `/trust/feed` | Write, schedule, change and remove posts for the app's feed, with text in English, Odia and Hindi and up to five photos. A trust posts for its own temple; an admin can also post for all temples. |
| `/trust/rituals` | The temple's daily aarti and live chant times, with names in English, Odia and Hindi and the days they run. Devotees' alerts are planned from these, and re-planned as soon as one changes. |

## Tech stack

| Layer | Technology | In this repo today? |
| :--- | :--- | :--- |
| Mobile app | React Native (Expo SDK 58), TypeScript, Expo Router | Yes |
| Animations and gestures | Reanimated, Gesture Handler | Yes |
| 3D | three.js with React Three Fiber, on Expo GL | Yes |
| Web portal | Next.js 16 (App Router), TypeScript, Tailwind CSS 4 | Yes |
| Shared contracts | Zod schemas in `packages/shared-types` | Yes |
| Design tokens | `packages/ui-tokens/tokens.json` | Yes |
| Monorepo | pnpm workspaces, Turborepo | Yes |
| Backend API | Node.js, TypeScript, Fastify (modular monolith) | Yes (`apps/api`); the apps are not connected to it yet |
| Database, auth, storage | Supabase (PostgreSQL, Auth, Storage, row-level security) | Yes, in Docker for development |
| Cache and queues | Redis 7, BullMQ | Yes, in Docker for development |
| Payments | Mock provider (always succeeds); Razorpay placeholder | Mock only; real payments deferred |
| Video | The official YouTube IFrame Player (in use); YouTube Data API v3 for live status | Player in use. The live-status adapter is written but needs a key and has not been run |
| Notifications | Local notifications on the phone (in use); Firebase Cloud Messaging for push | Local in use; push is a placeholder that needs a Firebase project |

## Getting started

You need Node.js 20.9 or newer and pnpm 12.

```bash
pnpm install

pnpm dev:mobile   # Expo dev server. Scan the QR code with Expo Go, or press i (iOS) or a (Android).
pnpm dev:web      # Portal at http://localhost:3000

pnpm typecheck    # Type-check every package
pnpm lint         # Structure rules for the app, ESLint for the portal
pnpm test         # Automated tests, run against the Docker stack (start it first)
pnpm build:web    # Production build of the portal
```

### Run it live on your iPhone (Expo Go + Docker)

Everything runs on this machine: the backend in Docker and the app in Expo Go on a phone on the same Wi-Fi. No cloud account or paid key is needed.

```bash
# First time only
pnpm install
pnpm dev:env --lan      # creates .env and points the app at this machine's Wi-Fi address

# Every time
open -a Docker          # Docker Desktop must be running
pnpm dev:stack          # database, Auth, Storage, Redis, API and worker
pnpm dev:mobile         # then scan the QR code with the iPhone's Camera; it opens in Expo Go
pnpm dev:web            # optional: the portal at http://localhost:3000
ollama serve            # optional: only the assistant and the astrology guide need it
```

- **The one line that matters for a phone is `pnpm dev:env --lan`.** It writes this machine's network address into `.env` and `apps/mobile/.env.local` (as `EXPO_PUBLIC_API_URL` and two Supabase addresses). Run it again, then `pnpm dev:stack` and restart `pnpm dev:mobile`, whenever the Wi-Fi network or the machine's address changes.
- The phone and the Mac must be on the same Wi-Fi, and Expo Go must be signed in to the same Expo account as the terminal, or signed out of both.
- `pnpm dev:stack` starts seven lean containers. The database browser (Supabase Studio) is not started unless you ask for it with `pnpm dev:stack:studio`.
- Check the backend with `curl http://localhost:4000/health`, and the whole system with `pnpm test`.

What works locally, and what stands in for each outside service:

| Service | Locally | When its key is supplied |
| :--- | :--- | :--- |
| Payments | Mock gateway: every payment succeeds; slot locking, holds, idempotent settlement and receipts are the real logic | `PAYMENT_PROVIDER=razorpay` (adapter is a placeholder) |
| Live video | The official YouTube player with a demonstration video on the sample live darshan; a link to YouTube when a video cannot be embedded | `YOUTUBE_PROVIDER=youtube` with `YOUTUBE_API_KEY` and approved channel ids (adapter written, not yet run) |
| Alerts | Planned on the server, logged by the worker, and shown on the phone as local notifications | `PUSH_PROVIDER=fcm` (adapter is a placeholder) |
| Voice | The assistant's mic opens the keyboard's own dictation; `/v1/assistant/voice` answers "not switched on" | `STT_PROVIDER` / `TTS_PROVIDER` (Sarvam adapter is a placeholder) |
| Files | Supabase Storage in Docker, for fulfilment proof photos | Hosted Supabase Storage; only the URLs change |
| Language model | Ollama on this machine, answering in English | Any OpenAI-compatible model; add languages with `LLM_ANSWER_LOCALES` |

### Automated tests

`pnpm test` runs the suite inside the API container against the running stack, in a few seconds. It covers booking (the last place is sold once, paying twice changes nothing, the mock payment always succeeds), access (devotees isolated from each other, a trust limited to its own temple, the admin across both), alerts following ritual changes, feed scheduling and the one-shloka rule, photos, likes, comments and saves (each a switch that can be sent twice safely), activity, the Explore ranking and search, the privacy of public profiles, fulfilment proof, the devotee's own data and consent, the astrology engine, and the guide's answer checks. Each test file removes what it created. `pnpm test bookings` runs one file.

### Backend (Docker, development)

Every backend service runs in Docker from one file, `docker/docker-compose.dev.yml`. You need Docker Desktop running. No cloud account is needed.

```bash
pnpm dev:env            # once: create .env with generated secrets
pnpm dev:stack          # build and start the database, Auth, Storage, Redis, API and worker
pnpm dev:stack:logs     # follow the API and worker logs
pnpm dev:stack:down     # stop (data is kept)
```

- The API is at `http://localhost:4000` (`/health` shows the state of each dependency).
- Payments are mocked: every payment succeeds and no money moves.
- The assistant uses a Llama server on your machine (Ollama, `ollama serve`). If it isn't running, only the assistant is unavailable.

### Connecting the portal to the backend

`pnpm dev:env` also writes `apps/web/.env.local`. With it, the portal asks staff to sign in and reads and writes through the API; without it, the portal runs on its bundled sample data with no sign-in.

```bash
pnpm dev:env            # writes the portal's values and adds DEV_STAFF_PASSWORD if missing
pnpm dev:stack          # creates the sample staff accounts
pnpm dev:web            # restart the portal so it reads the new values
```

Sample staff accounts (development only). The password for all three is `DEV_STAFF_PASSWORD` in `.env`:

| Email | Role | Can work on |
| :--- | :--- | :--- |
| `admin@modeula.example` | Platform admin | Admin queue, and the worklist of every temple |
| `trust.lingaraj@modeula.example` | Temple trust | Lingaraj Temple's worklist only |
| `trust.chandi@modeula.example` | Temple trust | Cuttack Chandi Temple's worklist only |

Accepting, assigning or completing a booking in the portal changes its status in the devotee's app. Completing it records the fulfilment proof the devotee sees.

### Connecting the mobile app to the backend

```bash
pnpm dev:env --lan      # point the public URLs at this machine's network address
pnpm dev:stack          # apply it to the running stack
pnpm dev:mobile         # restart the Expo dev server so it reads the new values
```

`pnpm dev:env` writes `apps/mobile/.env.local` with the three public values the app needs. With that file present the app uses the server for temples, Panji, darshan, sevas, slots and bookings; without it the app runs on its bundled sample data exactly as before. Settings shows which one is in use.

The app is offline-first: it shows bundled or previously saved data at once, then refreshes from the server. If the server cannot be reached it keeps showing what it has. Bookings always need the server.

The mobile app runs in **Expo Go**; no development build is needed yet. Expo Go always shows its own icon and splash screen, so the Mo Deula app icon and native splash only appear in a real build.

## Repository layout

```text
.
├── CLAUDE.md                     Engineering rules for this project
├── docs/                         Architecture, roadmap, README images
├── docker/                       docker-compose.dev.yml and database init scripts
├── .env.example                  Every environment key, documented
├── apps/
│   ├── mobile/
│   │   ├── assets/               Logo, icons, startup animation
│   │   ├── scripts/              check-conventions.mjs (structure rules)
│   │   └── src/
│   │       ├── config/           Behaviour settings: keys, routes, limits, timings, feature switches
│   │       ├── core/             Shared foundation every feature may use
│   │       │   ├── ui/           Buttons, cards, text, gradients, screen shell
│   │       │   ├── theme/        Theme provider, typography, shadows
│   │       │   ├── i18n/         Translation setup and shared strings
│   │       │   ├── prefs/        Language, city and theme preferences
│   │       │   ├── catalog/      Cities and temples
│   │       │   ├── data/         Server client, stores, offline-first sync
│   │       │   ├── contracts/    Shared stores through which features exchange data
│   │       │   └── format/       Money and date formatting
│   │       ├── features/         One folder per feature; features never import each other
│   │       │   ├── today/        Home screen shell
│   │       │   ├── panji/
│   │       │   ├── darshan/
│   │       │   ├── booking/      Book Seva, checkout, receipt, My Bookings
│   │       │   ├── temple/       My Mandir (3D home mandir)
│   │       │   ├── settings/
│   │       │   ├── assistant/  profile/  rashifal/  guidance/
│   │       │   ├── library/  routine/  alerts/
│   │       │   └── startup/      Startup animation
│   │       ├── registry.ts       The one file that lists the features
│   │       └── app/              Route files: thin wrappers around feature screens
│   ├── api/                      Fastify API and BullMQ worker
│   │   ├── db/migrations/        SQL schema and row-level security
│   │   └── src/                  config, core, modules, providers
│   └── web/
│       └── src/
│           ├── config.ts         Portal settings
│           ├── features/         admin/ and trust/
│           ├── shared/           Formatting, status pill, shared sample data
│           └── app/              Home, /admin, /trust
└── packages/
    ├── shared-types/             Zod schemas and TypeScript types
    └── ui-tokens/                tokens.json: every colour, gradient, shadow, size
```

Inside a feature folder the layout is always the same: `data/` (sample data and its access functions), `components/`, `screens/` or a single screen file, `locales/` (its own Odia, Hindi and English strings), and an `index.ts` that is the only file other code may import.

## Where to change things

There are three places, and nothing else should hold a literal value.

| You want to change | Edit | Examples |
| :--- | :--- | :--- |
| How the app behaves | [`apps/mobile/src/config/`](apps/mobile/src/config) | Storage keys, routes, tab order, the 10-minute slot hold, slot times and capacity, swipe thresholds, mandir shelf limits and camera settings, startup timings, feature switches |
| How the app looks | [`packages/ui-tokens/tokens.json`](packages/ui-tokens/tokens.json) | Colours, gradients, shadows, type sizes, spacing, corner radii, the seven Lucky Colour palettes, illustration colours |
| What the app says | `locales/` inside each feature, and [`core/i18n/locales`](apps/mobile/src/core/i18n/locales) for shared strings | Every label, in three languages |

The portal has the same split: [`apps/web/src/config.ts`](apps/web/src/config.ts) for behaviour and the same `tokens.json` for looks.

Sample data (temples, Panji entries, sevas, bookings) lives in each feature's `data/` folder and is replaced by the real API in Phase 2.

`pnpm lint` fails the build if a hardcoded colour, storage key or route string appears outside these places.

## Adding or removing a feature

**To switch a feature off,** set its flag to `false` in [`config/features.ts`](apps/mobile/src/config/features.ts). Its tab, its Today shortcut and its Today card disappear, and its screens redirect home. No other file changes.

**To add a feature:**

1. Create `src/features/<name>/` with its screens, data and `locales/`.
2. Export a module from its `index.ts` describing what it offers: its translations, and optionally a Today shortcut, a Today card and a state provider.
3. Add a flag in `config/features.ts` and routes in `config/routes.ts`.
4. List the module in [`registry.ts`](apps/mobile/src/registry.ts) and add a thin route file under `src/app/`.

A feature may import from `config`, `core` and the shared packages, and from nothing else. `pnpm lint` fails if one feature imports another.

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

Features sit side by side and never reference each other. The registry collects what each one offers, and the app shell composes the result.

```mermaid
flowchart TB
  subgraph Shell["App shell"]
    Routes["Route files<br/>src/app"]
    Registry["registry.ts<br/>lists enabled features"]
  end

  subgraph Features["Features: isolated, never import each other"]
    Today["today"]
    Panji["panji"]
    Darshan["darshan"]
    Booking["booking"]
    Temple["temple"]
    Settings["settings"]
  end

  subgraph Core["core: shared foundation"]
    UI["ui"]
    Theme["theme"]
    I18n["i18n"]
    Prefs["prefs"]
    Catalog["catalog"]
  end

  Config["config<br/>keys, routes, limits, flags"]
  Tokens["ui-tokens<br/>colours, gradients, shadows"]
  Types["shared-types<br/>Zod schemas"]

  Routes --> Registry
  Routes --> Features
  Registry --> Features
  Features --> Core
  Features --> Config
  Core --> Config
  Core --> Tokens
  Features --> Types
```

What a feature hands to the registry:

| It offers | Used for |
| :--- | :--- |
| Translations | Registered under the feature's own key, for example `t("panji.title")` |
| A Today shortcut | A coloured tile on the home screen |
| A Today card | A card on the home screen, such as today's Panji |
| A state provider | State that must outlive a single screen, such as the booking in progress |

The Today screen renders whatever shortcuts and cards it is handed. It does not know which features exist.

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
| **Central configuration** | Behaviour values live in one config folder, design values in one tokens file. Nothing else holds a literal key, route, limit, timing or colour. | [`config/`](apps/mobile/src/config), [`tokens.json`](packages/ui-tokens/tokens.json) |
| **Feature modules with a registry** | Each feature is a self-contained folder that exports one module. A single registry lists them, and the shell composes tabs, shortcuts, cards and providers from that list. | [`registry.ts`](apps/mobile/src/registry.ts), [`core/feature.ts`](apps/mobile/src/core/feature.ts) |
| **Feature switches** | One flag per feature removes it from the app without touching other code. | [`config/features.ts`](apps/mobile/src/config/features.ts) |
| **Enforced boundaries** | A script fails the build when a feature imports another feature, or when a hardcoded colour, storage key or route appears. | [`check-conventions.mjs`](apps/mobile/scripts/check-conventions.mjs) |
| **Dependency injection** | The theme needs the Panji's lucky colour but must not depend on the Panji feature, so the shell passes it in as a function. | [`ThemeProvider.tsx`](apps/mobile/src/core/theme/ThemeProvider.tsx) |
| **One contract, shared everywhere** | Zod schemas are the single definition of every data shape. Mobile, web and the future API import the same schemas. | [`packages/shared-types`](packages/shared-types/src) |
| **Data access shaped like the API** | Screens call functions named after the future REST endpoints. Phase 2 swaps the function bodies for `fetch` calls and leaves the screens alone. | [`panji/data/api.ts`](apps/mobile/src/features/panji/data/api.ts) |
| **Scoped theme override** | The lucky colour tints only four accent values. Wrapping a subtree in `<ThemeScope freezeTheme>` replaces those with neutral colours. | [`ThemeProvider.tsx`](apps/mobile/src/core/theme/ThemeProvider.tsx) |
| **State above navigation** | The booking draft lives in a provider above the router. Changing language, or moving between screens, never clears a booking in progress. | [`BookingProvider.tsx`](apps/mobile/src/features/booking/state/BookingProvider.tsx) |
| **Two state machines, not one** | `payment_status` and `fulfilment_status` are separate fields with separate transitions. | [`booking.ts`](packages/shared-types/src/booking.ts) |
| **Reserve, then pay** | A slot is held for 10 minutes before payment starts. A failed or expired payment releases the hold. | [`booking/data/sevas.ts`](apps/mobile/src/features/booking/data/sevas.ts) |
| **Content and interface text kept apart** | Interface strings live in locale files. Content from data carries its own translations, with English as the fallback. | [`common.ts`](packages/shared-types/src/common.ts) |
| **Animation on the UI thread** | Gestures and animations run as Reanimated worklets and change only `transform` and `opacity`. | [`PanjiScreen.tsx`](apps/mobile/src/features/panji/PanjiScreen.tsx) |
| **3D drawn on demand** | The mandir redraws only when something changes (a drag, a new item), not sixty times a second, which saves battery. Items sit in fixed places on each shelf, so placement is a tap, not a 3D drag. | [`MandirScene.tsx`](apps/mobile/src/features/temple/scene/MandirScene.tsx) |
| **Modular monolith** (planned) | One backend service, split into isolated modules with `Controller → Service → Repository` layers. | [`docs/01`](docs/01-architecture-and-diagrams.md) |

### Performance choices

- **Lookups are indexed once.** Temples, sevas, pandits and Panji entries are read through maps built at start-up, not searched on every render.
- **Lists re-render one row at a time.** Row components are memoised, and long lists use a virtualised list.
- **State is split by how often it changes.** The booking form and the bookings list use separate contexts, so typing a name does not redraw the list.
- **The checkout timer redraws only itself.** The countdown owns its own clock, so the rest of the screen stays still each second.
- **Off-screen tabs are frozen** and do no work until they are shown again.
- **Text styles are built once** for every script and size, so drawing text allocates nothing.
- **The in-app logo is sized for the screen** (192 px), not the 512 px original.

## Design tokens and the Lucky Colour theme

Each day has a lucky colour. It changes four values only: the primary accent, the soft accent background, the accent border and the active tab icon.

| Day | Colour | Accent |
| :--- | :--- | :--- |
| Sunday | Crimson / Sindoor | `#B91C1C` |
| Monday | Pearl White / Silver | `#475569` |
| Tuesday | Saffron | `#C85A17` |
| Wednesday | Emerald Green | `#15803D` |
| Thursday | Turmeric Yellow | `#A16207` |
| Friday | Rose | `#BE185D` |
| Saturday | Royal Indigo / Blue | `#1D4ED8` |

**Which colour wins.** If the devotee has chosen a city and that day's Panji entry names a lucky colour, the Panji colour is used. Otherwise the app falls back to the weekday colour above.

**Gradients.** The hero header and the shortcut tiles use fixed brand gradients from `tokens.json`, so they look the same every day. Accent buttons keep the day's colour and add a fixed light-to-dark sheen for depth, which introduces no new tinted colour.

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
| 1 | Complete clickable app on sample data | Built and tried on a phone |
| 2 | Local backend: Supabase, Redis, Fastify API, row-level security | Built, running in Docker; phone sign-in and profile storage pending |
| 3 | Real payments, slot locking and settlement | Slot locking and settlement built on a mock gateway; the real gateway is a placeholder |
| 4 | Live YouTube darshan and push notifications | Alert scheduling built; live video and real push need keys |
| 5 | Cloud pilot with two temples in Odisha | Not started |
| 6 | Expansion: AI temple images, Grah Pravesh dispatch, assistant, WhatsApp alerts | Text assistant and astrology engine built; the rest not started |

The full plan is in [`docs/02-roadmap-and-phases.md`](docs/02-roadmap-and-phases.md).

## Limits of the sample build

- **Panji values are calculated, not taken from a published Panji.** With the backend connected, tithi, paksha, nakshatra, yoga, sunrise and sunset are calculated astronomically for each city (sidereal zodiac, Lahiri ayanamsa, values at local sunrise), along with Ekadashi, Pradosh, Purnima, Amavasya and Sankashti. They have not been checked against a printed Odia Panji, which may follow different conventions. Without the backend, the bundled Panji is placeholder data.
- **Temple alerts are planned but not delivered.** The server plans an alert for each ritual and, when it is due, writes it to the worker log (`pnpm dev:stack:logs`) in place of a push notification. Real delivery needs a Firebase project. The seeded ritual times are samples, not the temples' own schedules, and are marked as such until a trust confirms or replaces them on the portal's Ritual times page.
- **The day's guidance is calculated but not reviewed.** Rahu Kaal, Yamaganda, Gulika, Abhijit, Brahma Muhurta, Choghadiya, Chandra bala and Tara bala follow the standard definitions from sunrise and sunset. The grah shanti observances are draft wording of the common weekday associations; regional practice in Odisha may differ. A pandit should review both before launch.
- **The guide's answers come from a small local model.** Every clock time, rashi name and price in an answer is checked against the calculated facts, questions outside astrology are turned away, and the model may only suggest the day's listed observance. It still interprets, so it can be wrong in judgement. With the local model it answers in English only (`LLM_ANSWER_LOCALES`); its Hindi and Odia were not reliable. Birth details are sent to the model for each answer and are not stored: with a cloud model that means sending them to a third party, which falls under the privacy gate.
- **The Kundli is calculated but not reviewed.** Rashi, nakshatra, lagna and whole-sign houses come from the same engine. An astrologer should validate it before launch.
- **No real payment.** Checkout is simulated, and you choose whether it succeeds or fails.
- **No real video.** The darshan player is a shell. The YouTube player is connected in Phase 4.
- **No sign-in or roles.** The portal lets anyone open either workspace.
- **Without the backend, the app and the portal do not share data** and portal changes reset when the page reloads. With it connected, a booking made in the app appears on the trust worklist and portal changes reach the app.
- **Devotee posts are moderated after the fact.** There is no review before a post appears. Any devotee can report a post; three open reports hide it from everyone but its author until an admin reviews it in the portal. A devotee may make at most 30 posts a day. There is no blocking of one devotee by another, no comments, and no automatic screening of text or images.
- **Posts are visible to any signed-in devotee** who opens the author's page; the feed shows only those of followed devotees. Post images and profile photos are in public storage buckets, reachable by anyone who has the address.
- **Sample social content is illustration, not photography.** The sample accounts, posts, likes and comments are seeded so the Feed and Search are not bare; each is marked as a sample, and the pictures are drawn by a script. The sample accounts cannot sign in. Real temple and devotee photos replace them as they are posted.
- **Explore ranks by simple weights**, set in `EXPLORE` in the API's constants. It is not a trained recommender, and it only sees posts from the last few hundred.
- **Voice search opens the keyboard's own dictation**; no speech service is connected.
- **Sign-in is still anonymous**, so a public profile belongs to a device's session, not to a verified person. Phone-number sign-in is needed before this is opened to the public.
- **Following is the gate, not a login wall.** Anyone can open a temple's page, see its schedule and book a seva. The video link, the temple's posts, its alerts and its pandit list need a follow. The booking screens still show a temple's pandit for a home ritual without a follow, through the older pandit list.
- **A live darshan link posted by a trust is shown without admin approval.** The admin's channel approval queue still exists, but a link a trust posts for its own temple goes straight to its followers. Only YouTube links are accepted.
- **Every pandit is marked verified.** There is no identity check yet; the field is in place for one.
- **Local notifications cover a day at a time.** The phone sets the next day's alerts each time the app opens or returns to the foreground. An alert planned after the app was last opened is not shown until it is opened again; real push removes this limit.
- **The sample live darshan plays a demonstration video**, the one from YouTube's own embedded-player documentation, not a temple's stream. Temple channel ids are still placeholders.
- **Storing a profile on the server is by the devotee's consent only**, recorded with its time. The consent wording has not had a legal review, which is still required before a public launch.
- **Dasha and transits are calculated but not reviewed** by an astrologer, like the rest of the astrology engine.
- **Prices, slot times, muhurats, pandit profiles and artwork are placeholders.**
- **3D items in My Mandir are placeholder shapes.** Proper idol and decoration models need a 3D artist or licensed assets.
- **Save / Share card** and **Make a 3D idol from a photo** in My Mandir are mock buttons. Photo-to-3D needs the backend and a cloud service.
- **Photos added to My Mandir stay on the device.**

## Further reading

- [`CLAUDE.md`](CLAUDE.md): the engineering rules this project follows.
- [`docs/01-architecture-and-diagrams.md`](docs/01-architecture-and-diagrams.md): tech stack, data model and state machines.
- [`docs/02-roadmap-and-phases.md`](docs/02-roadmap-and-phases.md): the phase-by-phase build order.
