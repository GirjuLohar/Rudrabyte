import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  logAuthEvent,
  listAuditLogs,
  getIntegrationStatus,
} from "@backend/functions/admin.functions";
import { googleAnalyticsId, clarityId } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const [email, setEmail] = useState("");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const logEvent = useServerFn(logAuthEvent);
  const fetchLogs = useServerFn(listAuditLogs);
  const fetchIntegrations = useServerFn(getIntegrationStatus);

  const { data: integrations } = useQuery({
    queryKey: ["integration-status"],
    queryFn: () => fetchIntegrations(),
  });

  const integrationRows = [
    {
      label: "Production web address",
      ready: Boolean(integrations?.siteUrl ?? import.meta.env["VITE_SITE_URL"]),
      pending: "Using the current host",
    },
    {
      label: "Turnstile spam check",
      ready: Boolean(integrations?.turnstileSecret),
      pending: "Pending keys — honeypot, validation, rate limiting and duplicate checks still run",
    },
    {
      label: "Google Analytics",
      ready: Boolean(googleAnalyticsId),
      pending: "Pending measurement ID",
    },
    { label: "Microsoft Clarity", ready: Boolean(clarityId), pending: "Pending project ID" },
    {
      label: "Enquiry emails",
      ready: false,
      pending: "Pending a verified sending domain",
    },
  ];

  const { data: logs } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: () => fetchLogs(),
  });

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? "");
    });
  }, []);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (next.length < 10) {
      setError("Use at least 10 characters.");
      return;
    }
    if (next !== confirm) {
      setError("Both new passwords must match.");
      return;
    }
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({
      password: next,
      // Required by the account security policy for signed-in changes.
      ...({ current_password: current } as Record<string, string>),
    });
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setCurrent("");
    setNext("");
    setConfirm("");
    setNotice("Password updated.");
    try {
      await logEvent({ data: { action: "PASSWORD_CHANGED" } });
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-foreground">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          This is a single shared admin account, so activity records show what happened — not which
          team member did it.
        </p>
      </div>

      <section className="rounded-lg border border-border bg-card p-5">
        <h2 className="font-display text-base font-semibold text-foreground">Account</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Signed in as <span className="text-foreground">{email || "—"}</span>
        </p>
      </section>

      <section className="rounded-lg border border-border bg-card p-5">
        <h2 className="font-display text-base font-semibold text-foreground">Change password</h2>
        <form onSubmit={changePassword} className="mt-4 max-w-sm space-y-4">
          <div className="space-y-2">
            <Label htmlFor="current">Current password</Label>
            <Input
              id="current"
              type="password"
              autoComplete="current-password"
              required
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="next">New password</Label>
            <Input
              id="next"
              type="password"
              autoComplete="new-password"
              required
              value={next}
              onChange={(e) => setNext(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Confirm new password</Label>
            <Input
              id="confirm"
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
          {notice && (
            <p role="status" className="text-sm text-primary">
              {notice}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
            Update password
          </Button>
        </form>
      </section>

      <section className="rounded-lg border border-border bg-card p-5">
        <h2 className="font-display text-base font-semibold text-foreground">Integration status</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Optional integrations stay switched off until their details are supplied. Nothing below
          affects enquiries — they are saved either way.
        </p>
        <ul className="mt-4 space-y-2 text-sm">
          {integrationRows.map((row) => (
            <li key={row.label} className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-foreground">{row.label}</span>
              <span className={row.ready ? "text-primary" : "text-muted-foreground"}>
                {row.ready ? "Configured" : row.pending}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-lg border border-border bg-card p-5">
        <h2 className="font-display text-base font-semibold text-foreground">Recent activity</h2>
        {!logs || logs.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No activity recorded yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border text-sm">
            {logs.slice(0, 25).map((log) => (
              <li key={log.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span className="text-foreground">
                  {log.action.replace(/_/g, " ").toLowerCase()}
                </span>
                <span className="text-muted-foreground">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
