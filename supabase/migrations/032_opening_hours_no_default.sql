-- New places without known hours were stored as open 24/7. Leave the hours empty instead.
-- Already applied to the live database on 2026-12-30.
ALTER TABLE public.places ALTER COLUMN opening_hours DROP DEFAULT;
