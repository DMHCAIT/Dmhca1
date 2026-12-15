BEGIN;

DO $$
DECLARE
  article text;
  old_nav text;
  nav_start integer;
  nav_end integer;
  old_ids text[];
  expected_old_ids constant text[] := ARRAY[
    'what-is-the-difference-between-a-fellowship-and-a-pg-diploma-for-doctors-in-india',
    'fellowship-vs-pg-diploma',
    'fellowship-and-pg-diploma',
    'which-is-better',
    'is-a-fellowship-or-pg-diploma-equal-to-md-ms-or-dnb',
    'how-to-check-a-course-before-you-enrol',
    'frequently-asked-questions',
    'next-step'
  ];
  new_ids constant text[] := ARRAY[
    'fellowship-vs-pg-diploma',
    'which-is-better',
    'is-a-fellowship-or-pg-diploma-equal-to-md-ms-or-dnb',
    'how-to-check-a-course-before-you-enrol',
    'next-step',
    'frequently-asked-questions'
  ];
  new_nav constant text := $nav$<nav aria-label="Table of contents" class="custom-guide-toc not-prose mb-8 rounded-xl border border-border bg-white p-5 sm:p-7">
    <h2>Table of Contents</h2>
    <ul class="grid gap-2 sm:grid-cols-2">
      <li><a href="#fellowship-vs-pg-diploma">Fellowship vs PG diploma</a></li>
      <li><a href="#which-is-better">Which Is Better ?</a></li>
      <li><a href="#is-a-fellowship-or-pg-diploma-equal-to-md-ms-or-dnb">Is a Fellowship or PG Diploma Equal to MD, MS or DNB?</a></li>
      <li><a href="#how-to-check-a-course-before-you-enrol">How to check a course before you enrol</a></li>
      <li><a href="#next-step">Next step</a></li>
      <li><a href="#frequently-asked-questions">Frequently asked questions</a></li>
    </ul>
  </nav>$nav$;
BEGIN
  SELECT content INTO article FROM public.blog_posts
    WHERE slug = 'difference-between-fellowship-pg-diploma-for-doctors-india'
    FOR UPDATE;
  IF NOT FOUND THEN
    RAISE NOTICE 'Fellowship article not found; no table of contents updated.';
    RETURN;
  END IF;

  nav_start := strpos(article, '<nav aria-label="Table of contents"');
  nav_end := strpos(substr(article, nav_start), '</nav>');
  IF nav_start = 0 OR nav_end = 0 THEN
    RAISE EXCEPTION 'Fellowship article table of contents not found.';
  END IF;
  old_nav := substr(article, nav_start, nav_end + length('</nav>') - 1);
  SELECT array_agg(match[1]) INTO old_ids
    FROM regexp_matches(old_nav, 'href="#([^"]+)"', 'g') AS match;
  IF old_ids = new_ids AND strpos(old_nav, 'custom-guide-toc') > 0 THEN
    RETURN;
  END IF;
  IF old_ids IS DISTINCT FROM expected_old_ids THEN
    RAISE EXCEPTION 'Fellowship article table of contents has changed; update it manually.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM unnest(new_ids) AS id
    WHERE strpos(article, 'id="' || id || '"') = 0
  ) THEN
    RAISE EXCEPTION 'A fellowship article table of contents heading is missing.';
  END IF;

  UPDATE public.blog_posts
    SET content = substr(article, 1, nav_start - 1) || new_nav ||
      substr(article, nav_start + length(old_nav))
    WHERE slug = 'difference-between-fellowship-pg-diploma-for-doctors-india';
END $$;

COMMIT;
