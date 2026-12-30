import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getAuthStatus } from "@backend/functions/auth.functions";
import { hasSupabaseClientEnv } from "@/lib/auth-client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const status = await getAuthStatus();
    if (status.mode === "mysql") {
      if (!status.user) throw redirect({ to: "/auth" });
      return { user: status.user, authMode: status.mode };
    }
    if (!hasSupabaseClientEnv()) throw redirect({ to: "/auth" });
    const { supabase } = await import("@/integrations/supabase/client");
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return {
      user: { id: data.user.id, email: data.user.email ?? "", roles: [] as string[] },
      authMode: status.mode,
    };
  },
  component: () => <Outlet />,
});
