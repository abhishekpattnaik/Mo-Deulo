-- Following temples, follow-gated access, and pandits who ask to serve a temple.

-- ---- Following ----
-- One notion of following a temple, for everything: its feed posts, its live
-- darshan link, its ritual alerts and its list of pandits. It was first built
-- for alerts alone, under the name user_temple_follows.
alter table user_temple_follows rename to temple_follows;
alter policy user_temple_follows_own on temple_follows rename to temple_follows_own;
alter table temple_follows add column created_at timestamptz not null default now();
create index temple_follows_by_temple on temple_follows (temple_id);

-- ---- Follow-gated reads, enforced in the database as well as in the API ----
-- A temple's darshan schedule (with its video link) is readable only by its followers.
drop policy darshan_schedules_read on darshan_schedules;
revoke select on darshan_schedules from anon;
create policy darshan_schedules_followers on darshan_schedules for select to authenticated
  using (exists (select 1 from temple_follows f where f.temple_id = darshan_schedules.temple_id and f.user_id = app.user_id()));

-- A live feed post is readable by everyone if it is from the platform, and by a temple's followers if it is from a temple.
drop policy feed_posts_read on feed_posts;
create policy feed_posts_platform on feed_posts for select to anon, authenticated
  using (temple_id is null and publish_at <= now() and (expires_at is null or expires_at > now()));
create policy feed_posts_followed on feed_posts for select to authenticated
  using (publish_at <= now() and (expires_at is null or expires_at > now())
         and exists (select 1 from temple_follows f where f.temple_id = feed_posts.temple_id and f.user_id = app.user_id()));

-- Pandit profiles are served by the API only, which applies the follow rule.
drop policy pandits_read on pandits;
revoke select on pandits from anon, authenticated;

-- ---- Pandits ----
-- A pandit is now a person with an account who asks temples to list them. The
-- sample pandits have no account. `temple_id` is kept only as the sample
-- pandits' original temple; who serves where is decided by the requests below.
alter table pandits alter column temple_id drop not null;
alter table pandits
  add column user_id    uuid unique references users on delete cascade,
  -- Identity check. Every pandit is marked verified for now; a real check will set this.
  add column kyc_status text not null default 'verified' check (kyc_status in ('pending', 'verified', 'rejected')),
  add column bio        jsonb,
  add column created_at timestamptz not null default now();

-- A pandit's request to be listed at a temple, decided by that temple's trust.
create table pandit_temple_requests (
  id         uuid primary key default gen_random_uuid(),
  pandit_id  text not null references pandits on delete cascade,
  temple_id  text not null references temples,
  status     text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  message    text,
  decided_by uuid references users,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  unique (pandit_id, temple_id)
);
create index pandit_requests_by_temple on pandit_temple_requests (temple_id, status);
-- No policies: reachable only through the API.
alter table pandit_temple_requests enable row level security;

-- The pandits already attached to a temple are its approved pandits.
insert into pandit_temple_requests (pandit_id, temple_id, status, decided_at)
select id, temple_id, 'approved', now() from pandits where temple_id is not null;
