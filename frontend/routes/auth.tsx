import { createFileRoute, useNavigate, useRouter, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  getAuthStatus,
  loginWithPassword,
  requestPasswordReset,
} from "@backend/functions/auth.functions";
import { checkLoginAllowed, recordLoginAttempt } from "@backend/functions/login-guard.functions";
import { logAuthEvent } from "@backend/functions/admin.functions";
import { hasSupabaseClientEnv } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/site/Logo";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Admin sign in — Rudrabyte" },
      {
        name: "description",
        content: "Private administration sign in for the Rudrabyte team.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Admin sign in — Rudrabyte" },
      {
        property: "og:description",
        content: "Private administration sign in for the Rudrabyte team.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "forgot";

function AuthPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [authMode, setAuthMode] = useState<"mysql" | "supabase">("mysql");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fetchStatus = useServerFn(getAuthStatus);
  const loginLocal = useServerFn(loginWithPassword);
  const requestReset = useServerFn(requestPasswordReset);
  const guard = useServerFn(checkLoginAllowed);
  const record = useServerFn(recordLoginAttempt);
  const logEvent = useServerFn(logAuthEvent);

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    let cancelled = false;
    void fetchStatus()
      .then(async (status) => {
        if (cancelled) return;
        setAuthMode(status.mode);
        if (status.user) {
          void navigate({ to: "/dashboard", replace: true });
          return;
        }
        if (status.mode === "supabase" && hasSupabaseClientEnv()) {
          const { supabase } = await import("@/integrations/supabase/client");
          const { data } = await supabase.auth.getUser();
          if (!cancelled && data.user) void navigate({ to: "/dashboard", replace: true });
        }
      })
      .catch(() => {
        /* stay on sign-in form */
      });
    return () => {
      cancelled = true;
      mounted.current = false;
    };
  }, [fetchStatus, navigate]);

  async function onSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (authMode === "mysql") {
        const res = await loginLocal({ data: { email, password } });
        if (!res.ok) {
          setError(res.message);
          return;
        }
        await router.invalidate();
        await navigate({ to: "/dashboard", replace: true });
        return;
      }

      const allowed = await guard({ data: { email } });
      if (!allowed.allowed) {
        setError(allowed.message ?? "Too many attempts. Please try again later.");
        return;
      }
      const { supabase } = await import("@/integrations/supabase/client");
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      await record({ data: { email, successful: !signInError } });
      if (signInError) {
        setError("Incorrect email or password.");
        return;
      }
      try {
        await logEvent({ data: { action: "LOGIN" } });
      } catch {
        /* audit failure must not block sign in */
      }
      await router.invalidate();
      await navigate({ to: "/dashboard", replace: true });
    } catch {
      if (mounted.current) setError("We couldn't sign you in. Please try again.");
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  async function onForgot(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (authMode === "mysql") {
        const res = await requestReset({ data: { email } });
        setNotice(res.message);
      } else {
        const { supabase } = await import("@/integrations/supabase/client");
        await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        setNotice(
          "If that address has an admin account, a reset link is on its way. Check spam too.",
        );
      }
    } catch {
      setNotice(
        "If that address has an admin account, a reset link is on its way. Check spam too.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo size="lg" />
        </div>
        <div className="rounded-lg border border-border bg-card p-6">
          <h1 className="font-display text-xl font-semibold text-foreground">
            {mode === "signin" ? "Admin sign in" : "Reset your password"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "signin"
              ? "This area is private to the Rudrabyte team."
              : "We'll email a link to set a new password."}
          </p>

          <form onSubmit={mode === "signin" ? onSignIn : onForgot} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {mode === "signin" && (
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="text-sm text-muted-foreground">
                {notice}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={busy}>
              {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
              {mode === "signin" ? "Sign in" : "Send reset link"}
            </Button>
          </form>

          <div className="mt-4 text-center text-sm">
            <button
              type="button"
              className="text-primary underline-offset-4 hover:underline"
              onClick={() => {
                setMode(mode === "signin" ? "forgot" : "signin");
                setError(null);
                setNotice(null);
              }}
            >
              {mode === "signin" ? "Forgot your password?" : "Back to sign in"}
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link to="/" className="underline-offset-4 hover:underline">
            Return to the website
          </Link>
        </p>
      </div>
    </div>
  );
}
