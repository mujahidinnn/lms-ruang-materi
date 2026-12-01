-- The project runs on the Nano compute: a cheap read (getTopic, ~20 ms) now
-- and then waits seconds for CPU/IO, and the default 3s anon limit turned
-- that into error pages right after deploys. Same limit as authenticated.
alter role anon set statement_timeout = '8s';
-- PostgREST applies per-role settings it has loaded; reload them.
notify pgrst, 'reload config';
