-- A booking outlives the pandit's account. If a pandit's profile is removed,
-- past bookings keep their record (the proof already stores the pandit's name)
-- and simply stop pointing at the profile.
alter table bookings drop constraint bookings_pandit_id_fkey;
alter table bookings add constraint bookings_pandit_id_fkey foreign key (pandit_id) references pandits on delete set null;
