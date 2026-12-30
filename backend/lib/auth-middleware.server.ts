import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@backend/shared/supabase-types";
import type { DbDriver } from "@backend/db/config.server";

export type AuthContext = {
  driver: DbDriver;
  userId: string;
  email: string;
  supabase?: SupabaseClient<Database>;
  claims?: Record<string, unknown>;
};

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }
    if (
      (supabaseKey.startsWith("sb_publishable_") || supabaseKey.startsWith("sb_secret_")) &&
      headers.get("Authorization") === `Bearer ${supabaseKey}`
    ) {
      headers.delete("Authorization");
    }
    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

export async function authenticateRequest(request: Request | undefined): Promise<AuthContext> {
  if (!request?.headers) {
    throw new Error("Unauthorized: No request headers available");
  }

  const { resolveDbDriver } = await import("@backend/db/config.server");
  const driver = resolveDbDriver();
  if (driver === "mysql") {
    const [{ hashToken, readSessionTokenFromRequest }, { mysqlGetSessionUser }] = await Promise.all(
      [import("./auth.server"), import("@backend/db/mysql-queries.server")],
    );
    const token = readSessionTokenFromRequest(request);
    if (!token) {
      throw new Error("Unauthorized: Please sign in.");
    }
    const session = await mysqlGetSessionUser(hashToken(token));
    if (!session) {
      throw new Error("Unauthorized: Session expired. Please sign in again.");
    }
    return {
      driver: "mysql",
      userId: session.userId,
      email: session.email,
      claims: { sub: session.userId, email: session.email },
    };
  }

  const supabaseUrl =
    process.env["SUPABASE_URL"]?.trim() || process.env["VITE_SUPABASE_URL"]?.trim();
  const supabaseKey =
    process.env["SUPABASE_PUBLISHABLE_KEY"]?.trim() ||
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"]?.trim();
  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing database configuration.");
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    throw new Error("Unauthorized: No authorization header provided");
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token || token.split(".").length !== 3) {
    throw new Error("Unauthorized: Invalid token");
  }

  const { createClient } = await import("@supabase/supabase-js");
  const supabase = createClient<Database>(supabaseUrl, supabaseKey, {
    global: {
      fetch: createSupabaseFetch(supabaseKey),
      headers: { Authorization: `Bearer ${token}` },
    },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims?.sub) {
    throw new Error("Unauthorized: Invalid token");
  }
  return {
    driver: "supabase",
    userId: data.claims.sub,
    email: String((data.claims as Record<string, unknown>)["email"] ?? ""),
    supabase,
    claims: data.claims as Record<string, unknown>,
  };
}

export const requireAuth = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const auth = await authenticateRequest(getRequest());
  return next({ context: auth });
});
