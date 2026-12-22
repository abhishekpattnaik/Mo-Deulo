-- Core schema (docs/01 section 3). Text that is shown to devotees is stored
-- as jsonb { "en": ..., "or": ..., "hi": ... }.

create table cities (
  id    text primary key,
  name  jsonb not null,
  state text not null
);

create table temples (
  id          text primary key,
  city_id     text not null references cities,
  name        jsonb not null,
  deity       jsonb not null,
  tagline     jsonb not null,
  image_key   text not null,
  lat         double precision,
  lng         double precision,
  is_flagship boolean not null default false
);

-- One row per Supabase Auth user. The id is the Auth user's id.
create table users (
  id           uuid primary key,
  is_anonymous boolean not null default true,
  created_at   timestamptz not null default now()
);

create table temple_memberships (
  user_id   uuid not null references users on delete cascade,
  temple_id text not null references temples,
  role      text not null check (role in ('admin', 'trust', 'pandit')),
  primary key (user_id, temple_id)
);

create table pandits (
  id               text primary key,
  temple_id        text not null references temples,
  name             jsonb not null,
  speciality       jsonb not null,
  years_experience integer not null check (years_experience >= 0),
  languages        text[] not null default '{}'
);

create table seva_offerings (
  id          text primary key,
  temple_id   text not null references temples,
  kind        text not null check (kind in ('seva', 'grah_pravesh')),
  name        jsonb not null,
  description jsonb not null,
  price_paise integer not null check (price_paise >= 0),
  active      boolean not null default true
);

create table seva_slots (
  id        uuid primary key default gen_random_uuid(),
  seva_id   text not null references seva_offerings,
  starts_at timestamptz not null,
  capacity  integer not null check (capacity > 0),
  booked    integer not null default 0 check (booked >= 0),
  unique (seva_id, starts_at),
  check (booked <= capacity)
);
create index seva_slots_by_seva on seva_slots (seva_id, starts_at);

create table muhurats (
  id        text primary key,
  starts_at timestamptz not null,
  ends_at   timestamptz not null,
  is_mock   boolean not null default false
);

create table bookings (
  id                text primary key,
  user_id           uuid not null references users,
  seva_id           text not null references seva_offerings,
  temple_id         text not null references temples,
  kind              text not null check (kind in ('seva', 'grah_pravesh')),
  slot_id           uuid references seva_slots,
  muhurat_id        text references muhurats,
  slot_at           timestamptz not null,
  amount_paise      integer not null check (amount_paise >= 0),
  -- Snapshot of the sankalp details at booking time; later edits to a family
  -- member never change a past booking.
  devotee_name      text not null,
  gotra             text,
  address           text,
  pandit_id         text references pandits,
  -- Two independent state machines (docs/01 section 5).
  payment_status    text not null check (payment_status in ('pending', 'paid', 'refund_pending', 'refunded', 'failed')),
  fulfilment_status text check (fulfilment_status in ('awaiting_trust', 'accepted', 'assigned_to_pandit', 'completed', 'missed')),
  expires_at        timestamptz,
  created_at        timestamptz not null default now(),
  -- The ritual track starts only after payment.
  check (fulfilment_status is null or payment_status <> 'pending')
);
create index bookings_by_user on bookings (user_id, slot_at desc);
create index bookings_pending on bookings (expires_at) where payment_status = 'pending';

create table payments (
  id                  uuid primary key default gen_random_uuid(),
  booking_id          text not null unique references bookings on delete cascade,
  provider            text not null,
  provider_order_id   text not null,
  provider_payment_id text,
  idempotency_key     text not null unique,
  amount_paise        integer not null,
  status              text not null check (status in ('created', 'paid', 'failed', 'refunded')),
  created_at          timestamptz not null default now(),
  paid_at             timestamptz
);

create table fulfilment_events (
  id              uuid primary key default gen_random_uuid(),
  booking_id      text not null references bookings on delete cascade,
  status          text not null,
  actor_id        uuid references users,
  note            text,
  -- Transparent fulfilment proof.
  verified_at     timestamptz,
  pandit_name     text,
  proof_media_url text,
  created_at      timestamptz not null default now()
);
create index fulfilment_events_by_booking on fulfilment_events (booking_id, created_at);

create table panji_entries (
  city_id      text not null references cities,
  date         date not null,
  tithi        jsonb not null,
  paksha       jsonb not null,
  nakshatra    jsonb not null,
  yoga         jsonb not null,
  lucky_colour text check (lucky_colour in ('sunday','monday','tuesday','wednesday','thursday','friday','saturday')),
  sunrise      text not null,
  sunset       text not null,
  festivals    jsonb not null default '[]',
  source_id    text not null,
  is_mock      boolean not null default false,
  primary key (city_id, date)
);

-- The channel is the durable key; the current video is found by polling (docs/01 section 4b).
create table youtube_sources (
  id            uuid primary key default gen_random_uuid(),
  temple_id     text not null references temples,
  channel_id    text not null,
  channel_title text not null,
  embeddable    boolean not null default true,
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  approved_by   uuid references users,
  approved_at   timestamptz,
  unique (temple_id, channel_id)
);

create table darshan_schedules (
  id                text primary key,
  temple_id         text not null references temples,
  youtube_source_id uuid references youtube_sources,
  title             jsonb not null,
  state             text not null check (state in ('upcoming', 'awaiting_broadcast', 'live', 'replay', 'unavailable')),
  scheduled_at      timestamptz,
  current_video_id  text,
  fallback_url      text,
  updated_at        timestamptz not null default now()
);
create index darshan_by_temple on darshan_schedules (temple_id);

create table notifications (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references users on delete cascade,
  ref_type     text not null,
  ref_id       text not null,
  type         text not null,
  scheduled_at timestamptz not null,
  sent_at      timestamptz,
  unique (user_id, ref_id, type)
);
