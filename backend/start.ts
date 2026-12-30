import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { securityHeaders } from "./lib/security-headers";

// Optional Supabase browser token attacher.
// In MilesWeb MySQL mode, authentication uses the HttpOnly `rb_session` cookie
// automatically sent on same-origin requests, and VITE_SUPABASE_* vars are absent.
const ssrSafeSupabaseAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  if (typeof window === "undefined") {
    return next();
  }
  const viteEnv = import.meta.env as Record<string, string | undefined>;
  if (!viteEnv["VITE_SUPABASE_URL"]?.trim() || !viteEnv["VITE_SUPABASE_PUBLISHABLE_KEY"]?.trim()) {
    return next();
  }
  try {
    const { supabase } = await import("@/integrations/supabase/client");
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    return next({
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch (error) {
    console.error("Failed to attach Supabase auth session:", error);
    return next();
  }
});

// Applies CSP and the other hardening headers to every server response.
const securityHeadersMiddleware = createMiddleware().server(async ({ next }) => {
  const result = await next();
  const isDev = process.env["NODE_ENV"] !== "production";
  const response = (result as { response?: Response }).response;
  if (response?.headers) {
    for (const [key, value] of Object.entries(securityHeaders(isDev))) {
      if (!response.headers.has(key)) response.headers.set(key, value);
    }
  }
  return result;
});

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

export const startInstance = createStart(() => ({
  functionMiddleware: [ssrSafeSupabaseAuth],
  requestMiddleware: [securityHeadersMiddleware, errorMiddleware, csrfMiddleware],
}));
