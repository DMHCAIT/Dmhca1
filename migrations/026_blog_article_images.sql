BEGIN;

-- NULL keeps a legacy article's existing image. An empty string uses the listing image.
ALTER TABLE public.blog_posts
  ADD COLUMN article_image_url text CHECK (length(article_image_url) <= 2048);

NOTIFY pgrst, 'reload schema';
COMMIT;
