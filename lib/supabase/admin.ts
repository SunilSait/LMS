import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getConfiguredSecret } from "../env";

export async function createSupabaseAdminClient(): Promise<SupabaseClient | null> {
  const url = await getConfiguredSecret("NEXT_PUBLIC_SUPABASE_URL");
  const serviceKey = await getConfiguredSecret("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return null;

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
