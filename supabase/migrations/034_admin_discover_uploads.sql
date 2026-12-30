-- 034: admins upload their own "Discover" videos, and removed files really leave the bucket.
-- Requires 028 (discover-videos bucket).

-- Site videos live in site/, owner videos stay in owners/<uid>/
DROP POLICY IF EXISTS "discover_upload_admin" ON storage.objects;
CREATE POLICY "discover_upload_admin" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'discover-videos'
    AND (storage.foldername(name))[1] = 'site'
    AND public.is_admin()
  );

-- Storage can only delete files the caller is also allowed to select
DROP POLICY IF EXISTS "discover_select_own_or_admin" ON storage.objects;
CREATE POLICY "discover_select_own_or_admin" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'discover-videos'
    AND (public.is_admin() OR (
      (storage.foldername(name))[1] = 'owners' AND (storage.foldername(name))[2] = auth.uid()::text))
  );
