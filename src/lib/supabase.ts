import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export function ensureSupabaseConfigured() {
  if (
    !supabaseUrl.trim() ||
    !supabaseAnonKey.trim() ||
    /placeholder/i.test(supabaseUrl) ||
    /placeholder/i.test(supabaseAnonKey)
  ) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file, then restart the Vite server.'
    );
  }
}

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey
);
