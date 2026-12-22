-- The feed on the Today screen: posts written by temple trusts and platform
-- admins in the portal. Devotees only read it; there are no devotee posts.

create table feed_posts (
  id          uuid primary key default gen_random_uuid(),
  -- The temple the post is from. Null = from the platform, shown to everyone (admins only).
  temple_id   text references temples,
  kind        text not null check (kind in ('announcement', 'festival', 'shloka', 'darshan')),
  title       jsonb not null,
  body        jsonb not null,
  -- A shloka's original verse, in its own script, and where it is from.
  verse       text,
  source      text,
  -- The day a festival reminder is about.
  event_date  date,
  -- The darshan a highlight card points at.
  darshan_id  text references darshan_schedules on delete set null,
  publish_at  timestamptz not null default now(),
  expires_at  timestamptz,
  is_mock     boolean not null default false,
  created_by  uuid references users,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index feed_posts_by_time on feed_posts (publish_at desc);

-- Anyone may read a post while it is live. Posts are written only through the
-- API's staff endpoints, never directly by a client.
alter table feed_posts enable row level security;
create policy feed_posts_read on feed_posts for select to anon, authenticated
  using (publish_at <= now() and (expires_at is null or expires_at > now()));
grant select on feed_posts to anon, authenticated;
