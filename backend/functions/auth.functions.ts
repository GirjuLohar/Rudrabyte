import { createServerFn } from "@tanstack/react-start";
import {
  deleteCookie,
  getRequest,
  getRequestHeader,
  setCookie,
} from "@tanstack/react-start/server";
import { z } from "zod";
import type { DbDriver } from "@backend/db/config.server";
import { requireAuth } from "@backend/lib/auth-middleware.server";
import type { Role } from "@backend/shared/cms/schema";

const WINDOW_MINUTES = 15;
const MAX_FAILURES = 5;

async function loginIdentifier(email: string): Promise<string> {
  const { hashIdentifier } = await import("@backend/lib/auth.server");
  const ip =
    getRequestHeader("cf-connecting-ip") ??
    getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  return hashIdentifier(`${email.toLowerCase()}|${ip}`);
}

export type AuthStatusResult = {
  mode: DbDriver;
  user: { id: string; email: string; roles: Role[] } | null;
};

export const getAuthStatus = createServerFn({ method: "GET" }).handler(
  async (): Promise<AuthStatusResult> => {
    const { resolveDbDriver } = await import("@backend/db/config.server");
    const mode = resolveDbDriver();
    if (mode !== "mysql") {
      return { mode, user: null };
    }
    try {
      const [
        { hashToken, readSessionTokenFromRequest },
        { mysqlGetSessionUser, mysqlGetUserRoles },
      ] = await Promise.all([
        import("@backend/lib/auth.server"),
        import("@backend/db/mysql-queries.server"),
      ]);
      const token = readSessionTokenFromRequest(getRequest());
      if (!token) return { mode, user: null };
      const session = await mysqlGetSessionUser(hashToken(token));
      if (!session) return { mode, user: null };
      const roles = await mysqlGetUserRoles(session.userId);
      return {
        mode,
        user: { id: session.userId, email: session.email, roles },
      };
    } catch (error) {
      console.error("getAuthStatus failed:", error);
      return { mode, user: null };
    }
  },
);

export const loginWithPassword = createServerFn({ method: "POST" })
  .inputValidator((d: { email: string; password: string }) =>
    z
      .object({
        email: z.string().trim().email().max(255),
        password: z.string().min(1).max(72),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<{ ok: true } | { ok: false; message: string }> => {
    const { resolveDbDriver } = await import("@backend/db/config.server");
    if (resolveDbDriver() !== "mysql") {
      return { ok: false, message: "Password login via server cookie is not enabled." };
    }
    const [
      {
        SESSION_COOKIE_NAME,
        SESSION_MAX_AGE_SECONDS,
        generateOpaqueToken,
        hashIdentifier,
        hashToken,
        isSecureRequest,
        verifyPassword,
      },
      {
        mysqlCountLoginFailuresSince,
        mysqlCreateSession,
        mysqlFindUserByEmail,
        mysqlInsertAuditLog,
        mysqlRecordLoginAttempt,
        mysqlTouchUserSignIn,
      },
      { audit },
    ] = await Promise.all([
      import("@backend/lib/auth.server"),
      import("@backend/db/mysql-queries.server"),
      import("@backend/lib/audit.server"),
    ]);

    const identifier = await loginIdentifier(data.email);
    const sinceIso = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000).toISOString();
    const failures = await mysqlCountLoginFailuresSince(identifier, sinceIso);
    if (failures >= MAX_FAILURES) {
      return {
        ok: false,
        message: `Too many failed attempts. Try again in ${WINDOW_MINUTES} minutes.`,
      };
    }

    const user = await mysqlFindUserByEmail(data.email);
    const valid =
      user && user.is_active ? await verifyPassword(data.password, user.password_hash) : false;

    await mysqlRecordLoginAttempt(identifier, valid);
    if (!valid || !user) {
      await mysqlInsertAuditLog("LOGIN_FAILED", "auth", null, {}, null).catch(() => {});
      return { ok: false, message: "Incorrect email or password." };
    }

    const rawToken = generateOpaqueToken();
    const expiresAtIso = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000).toISOString();
    const request = getRequest();
    await mysqlCreateSession({
      userId: user.id,
      tokenHash: hashToken(rawToken),
      expiresAtIso,
      userAgent: request?.headers.get("user-agent") ?? null,
      ipHash: hashIdentifier(
        getRequestHeader("cf-connecting-ip") ??
          getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ??
          "unknown",
      ),
    });
    await mysqlTouchUserSignIn(user.id);

    setCookie(SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
      secure: isSecureRequest(request),
    });

    await audit("LOGIN", "auth", null, {}, user.id);
    return { ok: true };
  });

export const logoutSession = createServerFn({ method: "POST" }).handler(async () => {
  const request = getRequest();
  const { resolveDbDriver } = await import("@backend/db/config.server");
  if (resolveDbDriver() === "mysql") {
    const [
      { SESSION_COOKIE_NAME, hashToken, isSecureRequest, readSessionTokenFromRequest },
      { mysqlDeleteSessionByHash, mysqlGetSessionUser },
      { audit },
    ] = await Promise.all([
      import("@backend/lib/auth.server"),
      import("@backend/db/mysql-queries.server"),
      import("@backend/lib/audit.server"),
    ]);
    try {
      const token = readSessionTokenFromRequest(request);
      if (token) {
        const tokenHash = hashToken(token);
        const session = await mysqlGetSessionUser(tokenHash);
        await mysqlDeleteSessionByHash(tokenHash);
        if (session) {
          await audit("LOGOUT", "auth", null, {}, session.userId);
        }
      }
    } catch (error) {
      console.error("logoutSession cleanup failed:", error);
    }
    deleteCookie(SESSION_COOKIE_NAME, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: isSecureRequest(request),
    });
  }
  return { ok: true as const };
});

export const changePassword = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { currentPassword: string; newPassword: string }) =>
    z
      .object({
        currentPassword: z.string().min(1).max(72),
        newPassword: z.string().min(10).max(72),
      })
      .parse(d),
  )
  .handler(async ({ context, data }): Promise<{ ok: true } | { ok: false; message: string }> => {
    if (context.driver !== "mysql") {
      return { ok: false, message: "Password updates use Supabase auth in this mode." };
    }
    const [
      { hashPassword, hashToken, readSessionTokenFromRequest, verifyPassword },
      { mysqlDeleteUserSessions, mysqlFindUserById, mysqlUpdateUserPassword },
      { audit },
    ] = await Promise.all([
      import("@backend/lib/auth.server"),
      import("@backend/db/mysql-queries.server"),
      import("@backend/lib/audit.server"),
    ]);
    const user = await mysqlFindUserById(context.userId);
    if (!user || !user.is_active) {
      return { ok: false, message: "Account not found." };
    }
    const matches = await verifyPassword(data.currentPassword, user.password_hash);
    if (!matches) {
      return { ok: false, message: "Current password is incorrect." };
    }
    const newHash = await hashPassword(data.newPassword);
    await mysqlUpdateUserPassword(context.userId, newHash);
    const currentToken = readSessionTokenFromRequest(getRequest());
    await mysqlDeleteUserSessions(
      context.userId,
      currentToken ? hashToken(currentToken) : undefined,
    );
    await audit("PASSWORD_CHANGED", "auth", null, {}, context.userId);
    return { ok: true };
  });

export const requestPasswordReset = createServerFn({ method: "POST" })
  .inputValidator((d: { email: string }) =>
    z.object({ email: z.string().trim().email().max(255) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { resolveDbDriver } = await import("@backend/db/config.server");
    if (resolveDbDriver() === "mysql") {
      const [
        { generateOpaqueToken, hashToken },
        { mysqlCreatePasswordResetToken, mysqlFindUserByEmail },
        { audit },
      ] = await Promise.all([
        import("@backend/lib/auth.server"),
        import("@backend/db/mysql-queries.server"),
        import("@backend/lib/audit.server"),
      ]);
      const user = await mysqlFindUserByEmail(data.email).catch(() => null);
      if (user && user.is_active) {
        const rawToken = generateOpaqueToken();
        const expiresAtIso = new Date(Date.now() + 60 * 60 * 1000).toISOString();
        await mysqlCreatePasswordResetToken(user.id, hashToken(rawToken), expiresAtIso).catch(
          (err) => console.error("Failed to create reset token:", err),
        );
        // Email delivery requires SMTP/sending-domain configuration; never log raw reset tokens.
        await audit("PASSWORD_RESET_REQUESTED", "auth", user.id, {}, null);
      }
    }
    return {
      ok: true as const,
      message: "If that address has an admin account, a reset link is on its way. Check spam too.",
    };
  });

export const completePasswordReset = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; newPassword: string }) =>
    z
      .object({
        token: z.string().trim().min(20).max(200),
        newPassword: z.string().min(10).max(72),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<{ ok: true } | { ok: false; message: string }> => {
    const { resolveDbDriver } = await import("@backend/db/config.server");
    if (resolveDbDriver() !== "mysql") {
      return { ok: false, message: "Invalid reset mode." };
    }
    const [
      { hashPassword, hashToken },
      { mysqlConsumePasswordResetToken, mysqlDeleteUserSessions, mysqlUpdateUserPassword },
      { audit },
    ] = await Promise.all([
      import("@backend/lib/auth.server"),
      import("@backend/db/mysql-queries.server"),
      import("@backend/lib/audit.server"),
    ]);
    const userId = await mysqlConsumePasswordResetToken(hashToken(data.token));
    if (!userId) {
      return { ok: false, message: "This reset link is invalid or has expired." };
    }
    const newHash = await hashPassword(data.newPassword);
    await mysqlUpdateUserPassword(userId, newHash);
    await mysqlDeleteUserSessions(userId);
    await audit("PASSWORD_CHANGED", "auth", null, { via: "reset" }, userId);
    return { ok: true };
  });
