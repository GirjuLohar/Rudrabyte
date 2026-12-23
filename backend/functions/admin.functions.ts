import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { leadStatusLabels } from "@backend/shared/lead-schema";
import { requireSupabaseAuth } from "@backend/integrations/supabase/auth-middleware";
import type { Database } from "@backend/shared/supabase-types";

export type Lead = Database["public"]["Tables"]["leads"]["Row"];
export type LeadStatus = Database["public"]["Enums"]["lead_status"];
export type LeadNote = Database["public"]["Tables"]["lead_notes"]["Row"];

const statusValues = ["NEW", "CONTACTED", "DISCUSSION", "PROPOSAL", "WON", "LOST"] as const;

import { audit, requireStaff, type StaffContext } from "@backend/lib/audit.server";
import { ALL_ROLES, LEAD_ROLES, type Role } from "@backend/shared/cms/schema";

/** Enquiries are limited to Super Admin, Admin and CRM Manager. */
const assertAdmin = (context: StaffContext, roles: readonly Role[] = LEAD_ROLES) =>
  requireStaff(context, roles);

/* ---------------------------------- leads --------------------------------- */

export const listLeads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Lead[]> => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Lead[];
  });

export const getLeadNotes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { leadId: string }) => z.object({ leadId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }): Promise<LeadNote[]> => {
    await assertAdmin(context);
    const { data: notes, error } = await context.supabase
      .from("lead_notes")
      .select("*")
      .eq("lead_id", data.leadId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (notes ?? []) as LeadNote[];
  });

export const addLeadNote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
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
    const { data: note, error } = await context.supabase
      .from("lead_notes")
      .insert({ lead_id: data.leadId, note: data.note, kind: data.kind })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    await audit("NOTE_ADDED", "lead", data.leadId, {}, context.userId);
    return note as LeadNote;
  });

export const updateLeadStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { leadId: string; status: LeadStatus }) =>
    z.object({ leadId: z.string().uuid(), status: z.enum(statusValues) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("leads")
      .update({ status: data.status })
      .eq("id", data.leadId);
    if (error) throw new Error(error.message);
    await context.supabase.from("lead_notes").insert({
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
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.input<typeof editSchema>) => editSchema.parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const { leadId, ...fields } = data;
    const { error } = await context.supabase.from("leads").update(fields).eq("id", leadId);
    if (error) throw new Error(error.message);
    await audit("LEAD_EDITED", "lead", leadId, { fields: Object.keys(fields) }, context.userId);
    return { ok: true as const };
  });

export const deleteLead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { leadId: string }) => z.object({ leadId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    await context.supabase.from("lead_notes").delete().eq("lead_id", data.leadId);
    const { error } = await context.supabase.from("leads").delete().eq("id", data.leadId);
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
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ csv: string; count: number }> => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Lead[];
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
  .middleware([requireSupabaseAuth])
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
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context, ALL_ROLES);
    const has = (key: string) => Boolean(process.env[key]?.trim());
    return {
      siteUrl: process.env["SITE_URL"]?.trim() || null,
      turnstileSecret: has("TURNSTILE_SECRET_KEY"),
      turnstileSiteKey: has("VITE_TURNSTILE_SITE_KEY"),
    };
  });

export const listAuditLogs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) throw new Error(error.message);
    return data ?? [];
  });
