import { createClient } from "@supabase/supabase-js";
import { SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL } from "@/lib/env";

/**
 * Bypasses Row Level Security. Server-only: used by the Claude connector and the
 * public client page. Every query using it must be scoped by user_id or slug.
 */
export function supabaseAdmin() {
  return createClient(SUPABASE_URL(), SUPABASE_SERVICE_ROLE_KEY(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
