-- Temple alerts: what the scheduler needs on top of the revision 2 tables.

alter table user_notification_prefs
  -- The language the alert is written in.
  add column locale text not null default 'en' check (locale in ('or', 'hi', 'en')),
  -- The phone's offset from UTC, so quiet hours are compared in the devotee's own time.
  add column utc_offset_minutes integer check (utc_offset_minutes between -720 and 840),
  add column updated_at timestamptz not null default now();

-- Ritual times entered as samples are marked, so they are never mistaken for a temple's real timings.
alter table temple_ritual_schedules add column is_mock boolean not null default false;
alter table temple_ritual_schedules
  add constraint temple_ritual_schedules_slot unique (temple_id, ritual_type, starts_at_local);

create index notifications_unsent on notifications (scheduled_at) where sent_at is null;

-- Alerts are planned and marked as sent only by the API's scheduler.
-- A devotee can read their own, and nothing more.
drop policy notifications_own on notifications;
revoke insert, update, delete on notifications from authenticated;
create policy notifications_own on notifications for select to authenticated using (user_id = app.user_id());
