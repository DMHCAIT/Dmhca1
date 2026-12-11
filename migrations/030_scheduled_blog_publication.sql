BEGIN;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS publish_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS image_alt text;

DROP POLICY IF EXISTS "blogs_public_read" ON public.blog_posts;
CREATE POLICY "blogs_public_read" ON public.blog_posts
  FOR SELECT TO anon, authenticated
  USING (publish_at <= now());

DROP POLICY IF EXISTS "blogs_admin_scheduled_read" ON public.blog_posts;
CREATE POLICY "blogs_admin_scheduled_read" ON public.blog_posts
  FOR SELECT TO authenticated
  USING (public.can_manage_courses());

NOTIFY pgrst, 'reload schema';
COMMIT;
