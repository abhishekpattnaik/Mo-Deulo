-- A temple's own page, kept by its trust: a description and photos.

alter table temples
  add column about      jsonb,
  add column updated_at timestamptz not null default now();

-- Photos a trust adds to its temple. One of them may be the cover, shown
-- wherever the temple appears. The files are in a public storage bucket:
-- a temple's photos are for everyone to see.
create table temple_photos (
  id         uuid primary key default gen_random_uuid(),
  temple_id  text not null references temples on delete cascade,
  path       text not null,
  caption    jsonb,
  is_cover   boolean not null default false,
  sort_order integer not null default 0,
  created_by uuid references users,
  created_at timestamptz not null default now()
);
create index temple_photos_by_temple on temple_photos (temple_id, sort_order, created_at);
-- At most one cover per temple.
create unique index temple_photos_one_cover on temple_photos (temple_id) where is_cover;

-- Anyone may see a temple's photos. They are added and removed only through the API's staff endpoints.
alter table temple_photos enable row level security;
create policy temple_photos_read on temple_photos for select to anon, authenticated using (true);
grant select on temple_photos to anon, authenticated;
