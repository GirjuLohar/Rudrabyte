-- Phase 7 hardening: no table in this app is readable or writable by anonymous
-- visitors. RLS already blocks them (no anon policies exist), but the default
-- broad grants are removed so the Data API rejects anon requests outright.
REVOKE ALL ON public.leads FROM anon;
REVOKE ALL ON public.lead_notes FROM anon;
REVOKE ALL ON public.audit_logs FROM anon;
REVOKE ALL ON public.user_roles FROM anon;
REVOKE ALL ON public.login_attempts FROM anon;

-- login_attempts is written only by trusted server code (service role).
REVOKE ALL ON public.login_attempts FROM authenticated;

-- Admin-facing tables stay reachable for signed-in admins; RLS scopes the rows.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lead_notes TO authenticated;
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;

GRANT ALL ON public.leads TO service_role;
GRANT ALL ON public.lead_notes TO service_role;
GRANT ALL ON public.audit_logs TO service_role;
GRANT ALL ON public.user_roles TO service_role;
GRANT ALL ON public.login_attempts TO service_role;