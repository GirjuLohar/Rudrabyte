import type { AuthContext } from "./auth-middleware.server";
import { canAccess, type Role } from "@backend/shared/cms/schema";

export type StaffContext = AuthContext;

/**
 * Confirms the signed-in user holds one of the allowed roles.
 * In MySQL mode, checks `user_roles` directly via parameterized SQL.
 * In Supabase mode, checks `user_roles` as the authenticated user under RLS.
 */
export async function requireStaff(context: StaffContext, allowed: readonly Role[]) {
  if (context.driver === "mysql") {
    const { mysqlGetUserRoles } = await import("@backend/db/mysql-queries.server");
    const roles = await mysqlGetUserRoles(context.userId);
    if (!canAccess(roles, allowed)) throw new Error("Forbidden");
    return roles as string[];
  }
  if (!context.supabase) throw new Error("Unauthorized");
  const { data, error } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", context.userId);
  const roles = (data ?? []).map((r) => r.role as string);
  if (error || !canAccess(roles, allowed)) throw new Error("Forbidden");
  return roles;
}

/** Records a sensitive action. One shared trail; failures never block the action. */
export async function audit(
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: Record<string, unknown>,
  userId: string | null,
) {
  try {
    const { resolveDbDriver } = await import("@backend/db/config.server");
    if (resolveDbDriver() === "mysql") {
      const { mysqlInsertAuditLog } = await import("@backend/db/mysql-queries.server");
      await mysqlInsertAuditLog(action, entityType, entityId, metadata, userId);
      return;
    }
    const { supabaseAdmin } = await import("@backend/integrations/supabase/client.server");
    await supabaseAdmin.from("audit_logs").insert({
      action,
      entity_type: entityType,
      entity_id: entityId,
      metadata: metadata as never,
      user_id: userId,
    });
  } catch (e) {
    console.error("audit failed", e);
  }
}
