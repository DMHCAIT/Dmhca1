BEGIN;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS meta_description text
  CHECK (meta_description IS NULL OR length(meta_description) <= 500);

ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS meta_title text
    CHECK (meta_title IS NULL OR length(meta_title) <= 250),
  ADD COLUMN IF NOT EXISTS meta_description text
    CHECK (meta_description IS NULL OR length(meta_description) <= 500);

NOTIFY pgrst, 'reload schema';
COMMIT;
