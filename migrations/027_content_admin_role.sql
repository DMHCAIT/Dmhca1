BEGIN;

ALTER TABLE public.admin_users
  DROP CONSTRAINT IF EXISTS admin_users_role_check;
ALTER TABLE public.admin_users
  ADD CONSTRAINT admin_users_role_check CHECK (role IN ('admin', 'moderator', 'content'));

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
      AND admin.role IN ('admin', 'moderator', 'content')
  );
$$;

REVOKE ALL ON FUNCTION public.can_manage_courses() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_courses() TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
