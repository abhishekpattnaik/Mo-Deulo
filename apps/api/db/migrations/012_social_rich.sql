-- The richer social layer: usernames, multi-photo posts, comments, saved posts,
-- an activity list, and the pieces Search needs to rank posts.

-- ---- Profiles: a unique @username ----
alter table public_profiles
  add column username text,
  add column is_mock  boolean not null default false;
update public_profiles set username = 'devotee_' || substr(replace(user_id::text, '-', ''), 1, 10) where username is null;
alter table public_profiles alter column username set not null;
alter table public_profiles add constraint public_profiles_username_format check (username ~ '^[a-z0-9_.]{3,24}$');
create unique index public_profiles_username on public_profiles (username);

-- Who follows whom is now shown on a profile (as lists of public profiles), so it is readable by signed-in devotees.
drop policy user_follows_read on user_follows;
create policy user_follows_read on user_follows for select to authenticated using (true);

-- ---- Posts: a category, an optional temple tag, hashtags and up to five images ----
alter table user_posts
  add column category  text check (category in ('darshan', 'festivals', 'prasad', 'shlokas', 'devotion')),
  add column temple_id text references temples on delete set null,
  add column hashtags  text[] not null default '{}',
  add column is_mock   boolean not null default false;
alter table feed_posts add column hashtags text[] not null default '{}';
create index user_posts_hashtags on user_posts using gin (hashtags);
create index feed_posts_hashtags on feed_posts using gin (hashtags);

-- Images belong to a devotee's post (user_posts) or a temple's post (feed_posts).
-- Post ids are UUIDs in both tables, so one id identifies a post of either kind;
-- the tables below are keyed by it and cleaned up by the trigger at the end.
create table post_images (
  post_id  uuid not null,
  position integer not null check (position between 0 and 4),
  path     text not null,
  primary key (post_id, position)
);
insert into post_images (post_id, position, path) select id, 0, image_path from user_posts where image_path is not null;
alter table user_posts drop column image_path;

-- ---- Likes now cover temple posts too ----
alter table post_likes drop constraint post_likes_post_id_fkey;

create table post_comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null,
  user_id    uuid not null references users on delete cascade,
  body       text not null check (length(trim(body)) > 0),
  created_at timestamptz not null default now()
);
create index post_comments_by_post on post_comments (post_id, created_at);

create table post_bookmarks (
  user_id    uuid not null references users on delete cascade,
  post_id    uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

-- ---- Activity: what happened that concerns a devotee ----
create table social_notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users on delete cascade,
  kind       text not null check (kind in ('like', 'comment', 'follow', 'temple_live', 'pandit_approved', 'pandit_rejected')),
  actor_id   uuid references users on delete cascade,
  temple_id  text references temples on delete cascade,
  post_id    uuid,
  created_at timestamptz not null default now(),
  read_at    timestamptz
);
create index social_notifications_by_user on social_notifications (user_id, created_at desc);
-- A like or a follow is announced once, however often it is undone and redone.
create unique index social_notifications_like_once on social_notifications (user_id, actor_id, post_id) where kind = 'like';
create unique index social_notifications_follow_once on social_notifications (user_id, actor_id) where kind = 'follow';

-- ---- Row-level security ----
alter table post_images enable row level security;
create policy post_images_read on post_images for select to anon, authenticated using (true);
grant select on post_images to anon, authenticated;

alter table post_comments enable row level security;
create policy post_comments_read on post_comments for select to authenticated using (true);
create policy post_comments_insert on post_comments for insert to authenticated with check (user_id = app.user_id());
create policy post_comments_delete on post_comments for delete to authenticated using (user_id = app.user_id());
grant select, insert, delete on post_comments to authenticated;

-- Saved posts are private: nobody sees what another devotee saved.
alter table post_bookmarks enable row level security;
create policy post_bookmarks_own on post_bookmarks for all to authenticated
  using (user_id = app.user_id()) with check (user_id = app.user_id());
grant select, insert, delete on post_bookmarks to authenticated;

-- A devotee reads their own activity. It is written only by the API.
alter table social_notifications enable row level security;
create policy social_notifications_own on social_notifications for select to authenticated using (user_id = app.user_id());
grant select on social_notifications to authenticated;

-- ---- Clean-up: when a post of either kind is deleted, what hangs off it goes too ----
create function app.drop_post_children() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from post_likes where post_id = old.id;
  delete from post_comments where post_id = old.id;
  delete from post_bookmarks where post_id = old.id;
  delete from post_images where post_id = old.id;
  delete from social_notifications where post_id = old.id;
  return old;
end $$;
create trigger user_posts_children after delete on user_posts for each row execute function app.drop_post_children();
create trigger feed_posts_children after delete on feed_posts for each row execute function app.drop_post_children();
