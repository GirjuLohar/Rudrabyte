import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { leadStatusLabels } from "@backend/shared/lead-schema";
import { requireAuth } from "@backend/lib/auth-middleware.server";
import type { Database } from "@backend/shared/supabase-types";
import { audit, requireStaff, type StaffContext } from "@backend/lib/audit.server";
import { ALL_ROLES, LEAD_ROLES, type Role } from "@backend/shared/cms/schema";

export type Lead = Database["public"]["Tables"]["leads"]["Row"];
export type LeadStatus = Database["public"]["Enums"]["lead_status"];
export type LeadNote = Database["public"]["Tables"]["lead_notes"]["Row"];
export type AuditLogRow = Database["public"]["Tables"]["audit_logs"]["Row"];

const statusValues = ["NEW", "CONTACTED", "DISCUSSION", "PROPOSAL", "WON", "LOST"] as const;

/** Enquiries are limited to Super Admin, Admin and CRM Manager. */
const assertAdmin = (context: StaffContext, roles: readonly Role[] = LEAD_ROLES) =>
  requireStaff(context, roles);

/* ---------------------------------- leads --------------------------------- */

export const listLeads = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }): Promise<Lead[]> => {
    await assertAdmin(context);
    if (context.driver === "mysql") {
      const { mysqlListLeads } = await import("@backend/db/mysql-queries.server");
      return (await mysqlListLeads()) as unknown as Lead[];
    }
    const { data, error } = await context
      .supabase!.from("leads")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Lead[];
  });

export const getLeadNotes = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { leadId: string }) => z.object({ leadId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }): Promise<LeadNote[]> => {
    await assertAdmin(context);
    if (context.driver === "mysql") {
      const { mysqlListLeadNotes } = await import("@backend/db/mysql-queries.server");
      return (await mysqlListLeadNotes(data.leadId)) as unknown as LeadNote[];
    }
    const { data: notes, error } = await context
      .supabase!.from("lead_notes")
      .select("*")
      .eq("lead_id", data.leadId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (notes ?? []) as LeadNote[];
  });

export const addLeadNote = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { leadId: string; note: string; kind?: "note" | "follow_up" }) =>
    z
      .object({
        leadId: z.string().uuid(),
        note: z.string().trim().min(1).max(4000),
        kind: z.enum(["note", "follow_up"]).default("note"),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    if (context.driver === "mysql") {
      const { mysqlAddLeadNote } = await import("@backend/db/mysql-queries.server");
      const note = await mysqlAddLeadNote(data.leadId, data.note, data.kind);
      await audit("NOTE_ADDED", "lead", data.leadId, {}, context.userId);
      return note as unknown as LeadNote;
    }
    const { data: note, error } = await context
      .supabase!.from("lead_notes")
      .insert({ lead_id: data.leadId, note: data.note, kind: data.kind })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    await audit("NOTE_ADDED", "lead", data.leadId, {}, context.userId);
    return note as LeadNote;
  });

export const updateLeadStatus = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { leadId: string; status: LeadStatus }) =>
    z.object({ leadId: z.string().uuid(), status: z.enum(statusValues) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    if (context.driver === "mysql") {
      const { mysqlAddLeadNote, mysqlUpdateLeadStatus } =
        await import("@backend/db/mysql-queries.server");
      await mysqlUpdateLeadStatus(data.leadId, data.status);
      await mysqlAddLeadNote(
        data.leadId,
        `Status changed to ${leadStatusLabels[data.status]}`,
        "history",
      );
      await audit(
        "LEAD_STATUS_CHANGED",
        "lead",
        data.leadId,
        { status: data.status },
        context.userId,
      );
      return { ok: true as const };
    }
    const { error } = await context
      .supabase!.from("leads")
      .update({ status: data.status })
      .eq("id", data.leadId);
    if (error) throw new Error(error.message);
    await context.supabase!.from("lead_notes").insert({
      lead_id: data.leadId,
      note: `Status changed to ${leadStatusLabels[data.status]}`,
      kind: "history",
    });
    await audit(
      "LEAD_STATUS_CHANGED",
      "lead",
      data.leadId,
      { status: data.status },
      context.userId,
    );
    return { ok: true as const };
  });

const editSchema = z.object({
  leadId: z.string().uuid(),
  name: z.string().trim().min(2).max(100),
  company: z.string().trim().max(120).nullable(),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(30).nullable(),
  service: z.string().trim().min(1).max(120),
  budget: z.string().trim().max(120).nullable(),
  project_type: z.string().trim().max(120).nullable(),
  preferred_contact_method: z.string().trim().max(120).nullable(),
  timeline: z.string().trim().max(120).nullable(),
  referral_source: z.string().trim().max(120).nullable(),
  message: z.string().trim().min(1).max(4000),
  source: z.string().trim().min(1).max(120),
  assigned_to: z.string().trim().max(120).nullable(),
  follow_up_at: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
});

export const updateLead = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: z.input<typeof editSchema>) => editSchema.parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { leadId, ...fields } = data;
    if (context.driver === "mysql") {
      const { mysqlUpdateLead } = await import("@backend/db/mysql-queries.server");
      await mysqlUpdateLead(leadId, fields);
      await audit("LEAD_EDITED", "lead", leadId, { fields: Object.keys(fields) }, context.userId);
      return { ok: true as const };
    }
    const { error } = await context.supabase!.from("leads").update(fields).eq("id", leadId);
    if (error) throw new Error(error.message);
    await audit("LEAD_EDITED", "lead", leadId, { fields: Object.keys(fields) }, context.userId);
    return { ok: true as const };
  });

export const deleteLead = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { leadId: string }) => z.object({ leadId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    if (context.driver === "mysql") {
      const { mysqlDeleteLead } = await import("@backend/db/mysql-queries.server");
      await mysqlDeleteLead(data.leadId);
      await audit("LEAD_DELETED", "lead", data.leadId, {}, context.userId);
      return { ok: true as const };
    }
    await context.supabase!.from("lead_notes").delete().eq("lead_id", data.leadId);
    const { error } = await context.supabase!.from("leads").delete().eq("id", data.leadId);
    if (error) throw new Error(error.message);
    await audit("LEAD_DELETED", "lead", data.leadId, {}, context.userId);
    return { ok: true as const };
  });

/* --------------------------------- export --------------------------------- */

function csvCell(value: unknown) {
  const s = value == null ? "" : String(value);
  // Prevent spreadsheet formula injection.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const exportLeadsCsv = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .handler(async ({ context }): Promise<{ csv: string; count: number }> => {
    await assertAdmin(context);
    const rows =
      context.driver === "mysql"
        ? await (async () => {
            const { mysqlListLeads } = await import("@backend/db/mysql-queries.server");
            return (await mysqlListLeads()) as unknown as Lead[];
          })()
        : await (async () => {
            const { data, error } = await context
              .supabase!.from("leads")
              .select("*")
              .order("created_at", { ascending: false });
            if (error) throw new Error(error.message);
            return (data ?? []) as Lead[];
          })();
    const columns: (keyof Lead)[] = [
      "id",
      "created_at",
      "updated_at",
      "status",
      "name",
      "company",
      "email",
      "phone",
      "service",
      "budget",
      "project_type",
      "preferred_contact_method",
      "timeline",
      "referral_source",
      "source",
      "assigned_to",
      "follow_up_at",
      "message",
    ];
    const csv = [
      columns.join(","),
      ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(",")),
    ].join("\n");
    await audit("CSV_EXPORTED", "lead", null, { count: rows.length }, context.userId);
    return { csv, count: rows.length };
  });

/* ---------------------------------- audit --------------------------------- */

export const logAuthEvent = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { action: "LOGIN" | "LOGOUT" | "PASSWORD_CHANGED" }) =>
    z.object({ action: z.enum(["LOGIN", "LOGOUT", "PASSWORD_CHANGED"]) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context, ALL_ROLES);
    await audit(data.action, "auth", null, {}, context.userId);
    return { ok: true as const };
  });

/**
 * Reports which optional integrations are configured. Returns booleans only —
 * never the values themselves — and is admin-gated like every other action.
 */
export const getIntegrationStatus = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context, ALL_ROLES);
    const { isMysqlConfigured, isSupabaseConfigured, resolveDbDriver } =
      await import("@backend/db/config.server");
    const has = (key: string) => Boolean(process.env[key]?.trim());
    const dbDriver = resolveDbDriver();
    return {
      siteUrl: process.env["SITE_URL"]?.trim() || null,
      dbDriver,
      dbConfigured: dbDriver === "mysql" ? isMysqlConfigured() : isSupabaseConfigured(),
      turnstileSecret: has("TURNSTILE_SECRET_KEY"),
      turnstileSiteKey: has("VITE_TURNSTILE_SITE_KEY"),
    };
  });

export const listAuditLogs = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }): Promise<AuditLogRow[]> => {
    await assertAdmin(context);
    if (context.driver === "mysql") {
      const { mysqlListAuditLogs } = await import("@backend/db/mysql-queries.server");
      return (await mysqlListAuditLogs(300)) as unknown as AuditLogRow[];
    }
    const { data, error } = await context
      .supabase!.from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) throw new Error(error.message);
    return (data ?? []) as AuditLogRow[];
  });
