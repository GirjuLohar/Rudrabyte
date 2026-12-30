import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";

const WINDOW_MINUTES = 15;
const MAX_FAILURES = 5;

async function identifierFor(email: string) {
  const { createHash } = await import("node:crypto");
  const ip =
    getRequestHeader("cf-connecting-ip") ??
    getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  return createHash("sha256").update(`${email.toLowerCase()}|${ip}`).digest("hex").slice(0, 64);
}

async function failuresInWindow(identifier: string) {
  const { resolveDbDriver } = await import("@backend/db/config.server");
  const since = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000).toISOString();
  if (resolveDbDriver() === "mysql") {
    const { mysqlCountLoginFailuresSince } = await import("@backend/db/mysql-queries.server");
    return mysqlCountLoginFailuresSince(identifier, since);
  }
  const { supabaseAdmin } = await import("@backend/integrations/supabase/client.server");
  const { count } = await supabaseAdmin
    .from("login_attempts")
    .select("id", { count: "exact", head: true })
    .eq("identifier", identifier)
    .eq("successful", false)
    .gte("created_at", since);
  return count ?? 0;
}

const emailInput = z.object({ email: z.string().trim().email().max(255) });

/** Called before a sign-in attempt; blocks brute force without revealing accounts. */
export const checkLoginAllowed = createServerFn({ method: "POST" })
  .inputValidator((d: { email: string }) => emailInput.parse(d))
  .handler(async ({ data }): Promise<{ allowed: boolean; message?: string }> => {
    const failures = await failuresInWindow(await identifierFor(data.email));
    if (failures >= MAX_FAILURES) {
      return {
        allowed: false,
        message: `Too many failed attempts. Try again in ${WINDOW_MINUTES} minutes.`,
      };
    }
    return { allowed: true };
  });

/** Records the outcome of a sign-in attempt. Never stores the password or email. */
export const recordLoginAttempt = createServerFn({ method: "POST" })
  .inputValidator((d: { email: string; successful: boolean }) =>
    emailInput.extend({ successful: z.boolean() }).parse(d),
  )
  .handler(async ({ data }) => {
    const { resolveDbDriver } = await import("@backend/db/config.server");
    const identifier = await identifierFor(data.email);
    if (resolveDbDriver() === "mysql") {
      const { mysqlInsertAuditLog, mysqlRecordLoginAttempt } =
        await import("@backend/db/mysql-queries.server");
      await mysqlRecordLoginAttempt(identifier, data.successful);
      if (!data.successful) {
        await mysqlInsertAuditLog("LOGIN_FAILED", "auth", null, {}, null);
      }
      return { ok: true as const };
    }
    const { supabaseAdmin } = await import("@backend/integrations/supabase/client.server");
    await supabaseAdmin.from("login_attempts").insert({ identifier, successful: data.successful });
    if (data.successful) {
      await supabaseAdmin
        .from("login_attempts")
        .delete()
        .eq("identifier", identifier)
        .eq("successful", false);
    } else {
      await supabaseAdmin.from("audit_logs").insert({
        action: "LOGIN_FAILED",
        entity_type: "auth",
        metadata: {} as never,
      });
    }
    return { ok: true as const };
  });
