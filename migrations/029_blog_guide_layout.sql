BEGIN;

ALTER TABLE public.blog_posts DROP CONSTRAINT IF EXISTS blog_posts_layout_check;
ALTER TABLE public.blog_posts
  ADD CONSTRAINT blog_posts_layout_check CHECK (layout IN ('standard', 'legacy', 'guide'));

NOTIFY pgrst, 'reload schema';
COMMIT;
