-- A devotee's own data kept on the server: profile and family vault (only with
-- recorded consent), Library bookmarks and the Morning Darshan log.

-- The phone gives each family member its own id; it is kept so the phone and
-- the server always mean the same person.
alter table family_members add column client_id text;
alter table family_members add constraint family_members_client unique (user_id, client_id);

-- The Library ships with the app, so a bookmark is the app's own key for a
-- passage, not a row in library_sections.
create table user_library_bookmarks (
  user_id    uuid not null references users on delete cascade,
  bookmark   text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, bookmark)
);
alter table user_library_bookmarks enable row level security;
create policy user_library_bookmarks_own on user_library_bookmarks for all to authenticated
  using (user_id = app.user_id()) with check (user_id = app.user_id());
grant select, insert, update, delete on user_library_bookmarks to authenticated;
