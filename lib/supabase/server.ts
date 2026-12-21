import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getConfiguredSecret } from "../env";
import type { Profile, UserRole } from "../types";

export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const url = await getConfiguredSecret("NEXT_PUBLIC_SUPABASE_URL");
  const anonKey = await getConfiguredSecret("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!url || !anonKey) return null;

  const cookieStore = await cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component where cookie mutation is ignored.
        }
      },
    },
  });
}

export async function getSessionUser(): Promise<{
  supabase: SupabaseClient | null;
  user: User | null;
  profile: Profile | null;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { supabase: null, user: null, profile: null };
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { supabase, user: null, profile: null };
  }
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return {
    supabase,
    user,
    profile: (profile as Profile | null) ?? null,
  };
}

export function hasRole(profile: Profile | null, allowed: UserRole[]): boolean {
  if (!profile) return false;
  return allowed.includes(profile.role);
}
