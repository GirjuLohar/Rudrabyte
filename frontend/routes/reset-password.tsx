import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { completePasswordReset, getAuthStatus } from "@backend/functions/auth.functions";
import { hasSupabaseClientEnv } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/site/Logo";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Set a new password — Rudrabyte" },
      {
        name: "description",
        content: "Choose a new password for the Rudrabyte admin account.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Set a new password — Rudrabyte" },
      {
        property: "og:description",
        content: "Choose a new password for the Rudrabyte admin account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [authMode, setAuthMode] = useState<"mysql" | "supabase">("mysql");
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const fetchStatus = useServerFn(getAuthStatus);
  const finishReset = useServerFn(completePasswordReset);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    const urlToken = new URLSearchParams(window.location.search).get("token")?.trim() || null;

    void fetchStatus()
      .then(async (status) => {
        if (cancelled) return;
        setAuthMode(status.mode);
        if (status.mode === "mysql") {
          if (urlToken) {
            setToken(urlToken);
            setReady(true);
          }
          return;
        }
        if (hasSupabaseClientEnv()) {
          const { supabase } = await import("@/integrations/supabase/client");
          const { data: sub } = supabase.auth.onAuthStateChange((event) => {
            if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
          });
          cleanup = () => sub.subscription.unsubscribe();
          const { data } = await supabase.auth.getSession();
          if (!cancelled && data.session) setReady(true);
        }
      })
      .catch(() => {
        if (urlToken && !cancelled) {
          setToken(urlToken);
          setReady(true);
        }
      });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [fetchStatus]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 10) {
      setError("Use at least 10 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Both passwords must match.");
      return;
    }
    setBusy(true);
    try {
      if (authMode === "mysql") {
        if (!token) {
          setError("Reset token is missing.");
          return;
        }
        const res = await finishReset({ data: { token, newPassword: password } });
        if (!res.ok) {
          setError(res.message);
          return;
        }
        setDone(true);
        setTimeout(() => void navigate({ to: "/auth", replace: true }), 1200);
        return;
      }

      const { supabase } = await import("@/integrations/supabase/client");
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setDone(true);
      setTimeout(() => void navigate({ to: "/dashboard", replace: true }), 1200);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-lg border border-border bg-card p-6">
          <h1 className="font-display text-xl font-semibold text-foreground">Set a new password</h1>
          {!ready && !done && (
            <p className="mt-2 text-sm text-muted-foreground">
              Open this page from the reset link in your email. If the link has expired,{" "}
              <Link to="/auth" className="text-primary hover:underline">
                request a new one
              </Link>
              .
            </p>
          )}
          {done ? (
            <p className="mt-4 text-sm text-muted-foreground">
              {authMode === "mysql"
                ? "Password updated. Taking you to sign in…"
                : "Password updated. Taking you to the dashboard…"}
            </p>
          ) : (
            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">New password</Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" className="w-full" disabled={busy || !ready}>
                {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
                Update password
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
