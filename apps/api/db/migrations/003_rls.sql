-- Row-level security. The API connects as a privileged role and switches to
-- `authenticated` with the user's id for user-owned rows (see core/db.ts), so
-- these policies apply to the API and to any direct Supabase client alike.

create schema if not exists app;

-- The signed-in user's id, from the JWT claims set for the transaction.
create or replace function app.user_id() returns uuid
language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid
$$;
grant usage on schema app to anon, authenticated;
grant execute on function app.user_id() to anon, authenticated;

-- Reference data: readable by everyone, writable by nobody through the API roles.
do $$
declare t text;
begin
  foreach t in array array[
    'cities', 'temples', 'pandits', 'seva_offerings', 'seva_slots', 'muhurats',
    'panji_entries', 'darshan_schedules', 'temple_ritual_schedules', 'rashifal_entries',
    'life_needs', 'life_need_sevas', 'tithi_ritual_recommendations',
    'library_works', 'library_sections', 'vrat_katha_links'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for select to anon, authenticated using (true)', t || '_read', t);
    execute format('grant select on %I to anon, authenticated', t);
  end loop;
end $$;

-- Library works are visible only once their rights are cleared (or marked as a sample).
drop policy library_works_read on library_works;
create policy library_works_read on library_works for select to anon, authenticated
  using (rights_status in ('cleared', 'sample'));

-- User-owned rows: each user sees and changes only their own.
do $$
declare t text;
begin
  foreach t in array array[
    'user_profiles', 'family_members', 'user_notification_prefs',
    'user_temple_follows', 'library_bookmarks', 'routine_log', 'notifications'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format(
      'create policy %I on %I for all to authenticated using (user_id = app.user_id()) with check (user_id = app.user_id())',
      t || '_own', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;

alter table users enable row level security;
create policy users_own on users for select to authenticated using (id = app.user_id());
grant select on users to authenticated;

-- Bookings: a devotee reads their own. Rows are created and changed only by
-- the API's booking logic, never directly by a client.
alter table bookings enable row level security;
create policy bookings_own on bookings for select to authenticated using (user_id = app.user_id());
grant select on bookings to authenticated;

alter table payments enable row level security;
create policy payments_own on payments for select to authenticated
  using (exists (select 1 from bookings b where b.id = payments.booking_id and b.user_id = app.user_id()));
grant select on payments to authenticated;

alter table fulfilment_events enable row level security;
create policy fulfilment_events_own on fulfilment_events for select to authenticated
  using (exists (select 1 from bookings b where b.id = fulfilment_events.booking_id and b.user_id = app.user_id()));
grant select on fulfilment_events to authenticated;

alter table kundli_charts enable row level security;
create policy kundli_charts_own on kundli_charts for select to authenticated using (user_id = app.user_id());
grant select on kundli_charts to authenticated;

-- No policies for the API roles: reachable only by the API's privileged connection.
alter table temple_memberships enable row level security;
alter table youtube_sources enable row level security;
