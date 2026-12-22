-- Development only: give the Supabase service roles the password from .env.
-- Adapted from Supabase's self-hosting setup. Roles that this lean stack does
-- not run (pooler, edge functions) may not exist, so each one is checked
-- first: a missing role must not abort database initialisation.
\set pgpass `echo "$POSTGRES_PASSWORD"`
select set_config('modeula.pgpass', :'pgpass', false);

do $$
declare
  r text;
begin
  foreach r in array array['authenticator', 'pgbouncer', 'supabase_auth_admin', 'supabase_functions_admin', 'supabase_storage_admin'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('alter user %I with password %L', r, current_setting('modeula.pgpass'));
    end if;
  end loop;
end $$;
