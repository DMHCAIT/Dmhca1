BEGIN;

-- Only the service role or a database owner may change the admin allowlist.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.admin_users FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.can_manage_courses()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users AS admin
    JOIN auth.users AS account ON lower(account.email) = lower(admin.email)
    WHERE account.id = auth.uid()
      AND account.email_confirmed_at IS NOT NULL
      AND admin.role IN ('admin', 'moderator')
  );
$$;

REVOKE ALL ON FUNCTION public.can_manage_courses() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_courses() TO authenticated;

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

-- A permissive FOR ALL policy also grants writes, so remove those as well.
DO $$
DECLARE
  policy_name text;
BEGIN
  FOR policy_name IN
    SELECT policyname FROM pg_catalog.pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'courses'
      AND cmd IN ('ALL', 'INSERT', 'UPDATE', 'DELETE')
  LOOP
    EXECUTE format('DROP POLICY %I ON public.courses', policy_name);
  END LOOP;
END;
$$;

CREATE POLICY "courses_insert_verified_admin" ON public.courses
  FOR INSERT TO authenticated WITH CHECK (public.can_manage_courses());
CREATE POLICY "courses_update_verified_admin" ON public.courses
  FOR UPDATE TO authenticated
  USING (public.can_manage_courses()) WITH CHECK (public.can_manage_courses());
CREATE POLICY "courses_delete_verified_admin" ON public.courses
  FOR DELETE TO authenticated USING (public.can_manage_courses());

NOTIFY pgrst, 'reload schema';
COMMIT;
