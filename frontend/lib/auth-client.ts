export function hasSupabaseClientEnv(): boolean {
  const env = import.meta.env as Record<string, string | undefined>;
  return Boolean(env["VITE_SUPABASE_URL"]?.trim() && env["VITE_SUPABASE_PUBLISHABLE_KEY"]?.trim());
}
