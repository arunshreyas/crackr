BEGIN;
SET LOCAL lock_timeout = '5s';
-- Clerk authorizes revision access through the server's Prisma connection.
ALTER TABLE public."RevisionNote" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."RevisionRecord" ENABLE ROW LEVEL SECURITY;
-- Hosted API roles should never modify migration history or revision data.
DO $$
DECLARE
  api_role text;
BEGIN
  FOR api_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('REVOKE ALL ON public."RevisionNote", public."RevisionRecord" FROM %I', api_role);
    IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
      EXECUTE format('REVOKE ALL ON public._prisma_migrations FROM %I', api_role);
    END IF;
  END LOOP;
END $$;
COMMIT;
