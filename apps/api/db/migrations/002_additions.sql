-- Revision 2 additions (docs/01 section 3b).

create table user_profiles (
  user_id          uuid primary key references users on delete cascade,
  dob              date,
  birth_time       time,
  birth_place      text,
  lat              double precision,
  lng              double precision,
  city_id_override text references cities,
  rashi            text,
  nakshatra        text,
  lagna            text,
  -- Consent must be recorded before any of the above is stored (privacy gate).
  consent_at       timestamptz,
  updated_at       timestamptz not null default now()
);

create table family_members (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users on delete cascade,
  name        text not null,
  gotra       text,
  rashi       text,
  nakshatra   text,
  birthday    date,
  birth_tithi text,
  created_at  timestamptz not null default now()
);
create index family_members_by_user on family_members (user_id);

alter table bookings add column family_member_id uuid references family_members on delete set null;

create table user_notification_prefs (
  user_id      uuid primary key references users on delete cascade,
  enabled      boolean not null default true,
  lead_minutes integer not null default 10 check (lead_minutes in (5, 10, 15)),
  quiet_start  time,
  quiet_end    time,
  push_token   text
);

create table user_temple_follows (
  user_id   uuid not null references users on delete cascade,
  temple_id text not null references temples,
  primary key (user_id, temple_id)
);

create table temple_ritual_schedules (
  id                uuid primary key default gen_random_uuid(),
  temple_id         text not null references temples,
  ritual_type       text not null check (ritual_type in ('aarti', 'live_chant')),
  title             jsonb not null,
  starts_at_local   time not null,
  days_of_week      integer[] not null default '{0,1,2,3,4,5,6}',
  youtube_source_id uuid references youtube_sources
);

create table rashifal_entries (
  rashi                text not null,
  period               text not null check (period in ('daily', 'weekly', 'monthly', 'yearly')),
  period_start         date not null,
  locale               text not null check (locale in ('or', 'hi', 'en')),
  score_career_finance integer not null check (score_career_finance between 0 and 100),
  score_family         integer not null check (score_family between 0 and 100),
  score_health_peace   integer not null check (score_health_peace between 0 and 100),
  score_spiritual      integer not null check (score_spiritual between 0 and 100),
  lucky_colour         text,
  lucky_number         integer,
  muhurat              text,
  body                 text not null,
  source_id            text not null,
  is_mock              boolean not null default false,
  primary key (rashi, period, period_start, locale)
);

create table kundli_charts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid references users on delete cascade,
  family_member_id uuid references family_members on delete cascade,
  ayanamsa         text not null default 'lahiri',
  payload          jsonb not null,
  computed_at      timestamptz not null default now()
);

create table life_needs (
  key         text primary key,
  title       jsonb not null,
  description jsonb not null,
  sort_order  integer not null default 0
);

create table life_need_sevas (
  need_key text not null references life_needs,
  seva_id  text not null references seva_offerings,
  primary key (need_key, seva_id)
);

create table tithi_ritual_recommendations (
  id                  uuid primary key default gen_random_uuid(),
  match_kind          text not null check (match_kind in ('tithi', 'weekday', 'festival', 'month')),
  match_value         text not null,
  seva_id             text not null references seva_offerings,
  surface_days_before integer not null default 7
);

create table library_works (
  id            text primary key,
  title         jsonb not null,
  kind          text not null check (kind in ('gita', 'bhagabata', 'chalisa', 'stotra', 'aarti', 'vrat_katha')),
  languages     text[] not null,
  -- A work is served only when its rights are cleared.
  rights_status text not null default 'pending' check (rights_status in ('pending', 'cleared', 'sample')),
  sort_order    integer not null default 0
);

create table library_sections (
  id                  uuid primary key default gen_random_uuid(),
  work_id             text not null references library_works on delete cascade,
  locale              text not null check (locale in ('or', 'hi', 'en')),
  sort_order          integer not null,
  title               text not null,
  body                text not null,
  audio_url           text,
  -- [{ "start_ms": 0, "end_ms": 1200, "text": "..." }]
  transcript_segments jsonb,
  unique (work_id, locale, sort_order)
);

create table library_bookmarks (
  user_id    uuid not null references users on delete cascade,
  section_id uuid not null references library_sections on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, section_id)
);

create table vrat_katha_links (
  festival_key text not null,
  section_id   uuid not null references library_sections on delete cascade,
  primary key (festival_key, section_id)
);

create table routine_log (
  user_id      uuid not null references users on delete cascade,
  date         date not null,
  completed_at timestamptz not null default now(),
  primary key (user_id, date)
);
