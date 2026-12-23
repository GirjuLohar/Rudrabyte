import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@backend/shared/supabase-types";
import { canAccess, type Role } from "@backend/shared/cms/schema";

export type StaffContext = { supabase: SupabaseClient<Database>; userId: string };

/**
 * Confirms the signed-in user holds one of the allowed roles. The lookup runs
 * as that user under the database access rules — never with elevated rights.
 */
export async function requireStaff(context: StaffContext, allowed: readonly Role[]) {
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
