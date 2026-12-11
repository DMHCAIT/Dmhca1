BEGIN;

CREATE TABLE public.blog_posts (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 120),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
  seo_title text NOT NULL CHECK (length(trim(seo_title)) BETWEEN 1 AND 250),
  description text NOT NULL CHECK (length(description) <= 500),
  image_url text NOT NULL CHECK (length(image_url) <= 2048),
  content text NOT NULL CHECK (length(trim(content)) BETWEEN 1 AND 500000),
  layout text NOT NULL DEFAULT 'standard' CHECK (layout IN ('standard', 'legacy')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.blog_posts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.blog_posts TO anon, authenticated;
GRANT INSERT, UPDATE ON public.blog_posts TO authenticated;

CREATE POLICY "blogs_public_read" ON public.blog_posts
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "blogs_insert_verified_admin" ON public.blog_posts
  FOR INSERT TO authenticated WITH CHECK (public.can_manage_courses());
CREATE POLICY "blogs_update_verified_admin" ON public.blog_posts
  FOR UPDATE TO authenticated
  USING (public.can_manage_courses()) WITH CHECK (public.can_manage_courses());

NOTIFY pgrst, 'reload schema';
COMMIT;
