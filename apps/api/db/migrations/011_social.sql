-- The devotee social layer: public profiles, following each other, posts,
-- likes and reports.
--
-- Privacy boundary: everything a devotee shows to others lives in the tables
-- below and nowhere else. Birth details, the family vault, Kundli data and
-- bookings stay in their own tables, readable only by their owner, and nothing
-- here refers to them.

-- What a devotee chooses to show. A devotee has no public page until they make one.
create table public_profiles (
  user_id      uuid primary key references users on delete cascade,
  display_name text not null check (length(trim(display_name)) > 0),
  bio          text,
  city_id      text references cities,
  avatar_path  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table user_follows (
  follower_id uuid not null references users on delete cascade,
  followee_id uuid not null references users on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index user_follows_by_followee on user_follows (followee_id);

create table user_posts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users on delete cascade,
  body       text not null check (length(trim(body)) > 0),
  image_path text,
  created_at timestamptz not null default now(),
  -- Set when an admin removes the post after a report. The author deleting their own post removes the row.
  removed_at timestamptz,
  removed_by uuid references users
);
create index user_posts_by_user on user_posts (user_id, created_at desc);
create index user_posts_by_time on user_posts (created_at desc) where removed_at is null;

create table post_likes (
  post_id    uuid not null references user_posts on delete cascade,
  user_id    uuid not null references users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- One report per devotee per post. An admin reviews open reports in the portal.
create table post_reports (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references user_posts on delete cascade,
  reporter_id uuid not null references users on delete cascade,
  reason      text,
  status      text not null default 'open' check (status in ('open', 'dismissed', 'removed')),
  created_at  timestamptz not null default now(),
  resolved_by uuid references users,
  resolved_at timestamptz,
  unique (post_id, reporter_id)
);
create index post_reports_open on post_reports (post_id) where status = 'open';

-- ---- Row-level security ----
-- Public profiles, posts and likes are readable by any signed-in devotee;
-- each devotee changes only their own.
alter table public_profiles enable row level security;
create policy public_profiles_read on public_profiles for select to authenticated using (true);
create policy public_profiles_own on public_profiles for all to authenticated
  using (user_id = app.user_id()) with check (user_id = app.user_id());
grant select, insert, update, delete on public_profiles to authenticated;

alter table user_posts enable row level security;
create policy user_posts_read on user_posts for select to authenticated using (removed_at is null or user_id = app.user_id());
create policy user_posts_insert on user_posts for insert to authenticated with check (user_id = app.user_id() and removed_at is null);
create policy user_posts_delete on user_posts for delete to authenticated using (user_id = app.user_id());
grant select, insert, delete on user_posts to authenticated;

alter table post_likes enable row level security;
create policy post_likes_read on post_likes for select to authenticated using (true);
create policy post_likes_insert on post_likes for insert to authenticated with check (user_id = app.user_id());
create policy post_likes_delete on post_likes for delete to authenticated using (user_id = app.user_id());
grant select, insert, delete on post_likes to authenticated;

-- A devotee sees the follows they are part of. Counts are given by the API.
alter table user_follows enable row level security;
create policy user_follows_read on user_follows for select to authenticated
  using (follower_id = app.user_id() or followee_id = app.user_id());
create policy user_follows_insert on user_follows for insert to authenticated with check (follower_id = app.user_id());
create policy user_follows_delete on user_follows for delete to authenticated using (follower_id = app.user_id());
grant select, insert, delete on user_follows to authenticated;

-- A devotee can file a report and see their own; nobody else's, and never who reported them.
alter table post_reports enable row level security;
create policy post_reports_read on post_reports for select to authenticated using (reporter_id = app.user_id());
create policy post_reports_insert on post_reports for insert to authenticated with check (reporter_id = app.user_id() and status = 'open');
grant select, insert on post_reports to authenticated;
