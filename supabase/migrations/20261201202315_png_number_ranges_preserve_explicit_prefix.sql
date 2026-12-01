-- Prefix is part of the original train number. Empty prefix preserves legacy rows.
-- Reference bands only; no PNG publication or actual-vehicle authorization.
-- Keep the existing primary key: the canonical segment key carries the prefix.
ALTER TABLE public.published_train_png_number_ranges
  ADD COLUMN prefix text NOT NULL DEFAULT '';
ALTER TABLE public.published_train_png_number_ranges
  ADD CONSTRAINT published_train_png_number_ranges_prefix_check
  CHECK (
    prefix = '' OR (
      prefix ~ '^[A-Z]+$'
      AND suffix ~ '^[A-Z]*$'
      AND max_number <= 999999
      AND segment_key = 'png_band/' || line_key || '/' ||
        prefix || min_number::text || '-' || prefix || max_number::text || suffix
    )
  );
COMMENT ON COLUMN public.published_train_png_number_ranges.prefix IS
  'Original alphabetic train-number prefix. Empty string = legacy/no explicit prefix. For nonempty prefix, segment_key contains both prefixed bounds. Reference only; consumers must match exact line, prefix, bounds and suffix, never strip prefix.';
