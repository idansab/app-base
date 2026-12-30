-- The community chat listens for new messages over Realtime, but its table was never published, so nothing arrived
-- until the page was reloaded. Row level security still applies: only signed-in users receive live messages.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'community_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.community_messages;
  END IF;
END $$;
