-- Marks opening hours that came without a source, so the site can say they were not verified.
-- The mark clears itself as soon as someone changes the hours.
ALTER TABLE public.places ADD COLUMN IF NOT EXISTS hours_unverified BOOLEAN NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.clear_hours_unverified()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF new.opening_hours IS DISTINCT FROM old.opening_hours
     OR new.opening_schedule IS DISTINCT FROM old.opening_schedule THEN
    new.hours_unverified := false;
  END IF;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS places_clear_hours_unverified ON public.places;
CREATE TRIGGER places_clear_hours_unverified BEFORE UPDATE ON public.places
  FOR EACH ROW EXECUTE FUNCTION public.clear_hours_unverified();

-- The first batches of places (October 2026) were added by hand without recording where the hours came from.
UPDATE public.places SET hours_unverified = true
WHERE source IS NULL AND created_at < '2026-11-01'
  AND (opening_hours IS NOT NULL OR opening_schedule IS NOT NULL);
