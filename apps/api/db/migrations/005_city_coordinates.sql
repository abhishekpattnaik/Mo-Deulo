-- A city's coordinates, so the day's guidance (sunrise-based windows) can be
-- worked out for it on request. Reference data: not a devotee's location.
alter table cities
  add column lat double precision,
  add column lng double precision;
