import { createClient } from '@supabase/supabase-js';

/**
 * Supabase browser client.
 * Values come from NEXT_PUBLIC_ env vars (.env). The fallbacks are the
 * project's public URL + anon key, so the app also works in environments
 * where the env vars were added after the dev server started.
 */
const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://ltsaqhaufnqjfnjmvhdm.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0c2FxaGF1Zm5xamZuam12aGRtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxMTU3MzUsImV4cCI6MjExMjY5MTczNX0.tgmGq-oCrYNUIxbcOkw481PtibDoRYb_mTKLI377Xx0';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
