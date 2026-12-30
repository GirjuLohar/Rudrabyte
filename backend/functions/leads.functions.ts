import { createServerFn } from "@tanstack/react-start";
import { getRequest, getRequestHeader } from "@tanstack/react-start/server";
import { leadSchema, type LeadInput } from "@backend/shared/lead-schema";

export type SubmitLeadResult =
  | { ok: true; id: string }
  | {
      ok: false;
      code: "validation" | "spam" | "rate_limited" | "duplicate" | "server";
      message: string;
    };

const MAX_BODY_CHARS = 20_000;

async function hashIp(ip: string) {
  const { createHash } = await import("node:crypto");
  return createHash("sha256").update(ip).digest("hex").slice(0, 64);
}

async function verifyTurnstile(token: string | undefined, ip: string) {
  const secret = process.env["TURNSTILE_SECRET_KEY"];
  // Not configured yet — the honeypot, validation and rate limiting still apply.
  if (!secret) return true;
  if (!token) return false;

  const body = new URLSearchParams({ secret, response: token, remoteip: ip });
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
  });
  if (!res.ok) return false;
  const data = (await res.json()) as { success?: boolean };
  return data.success === true;
}

export const submitLead = createServerFn({ method: "POST" })
  .inputValidator((data: LeadInput) => data)
  .handler(async ({ data }): Promise<SubmitLeadResult> => {
    try {
      if (JSON.stringify(data ?? {}).length > MAX_BODY_CHARS) {
        return { ok: false, code: "validation", message: "Your message is too long." };
      }

      const parsed = leadSchema.safeParse(data);
      if (!parsed.success) {
        return {
          ok: false,
          code: "validation",
          message: parsed.error.issues[0]?.message ?? "Please check the form and try again.",
        };
      }
      const lead = parsed.data;
      const { resolveDbDriver } = await import("@backend/db/config.server");
      const driver = resolveDbDriver();

      // The chosen service must exist in the published catalogue.
      if (lead.service !== "Not sure yet") {
        if (driver === "mysql") {
          const { mysqlServiceTitleExists } = await import("@backend/db/mysql-queries.server");
          const exists = await mysqlServiceTitleExists(lead.service);
          if (!exists) {
            return { ok: false, code: "validation", message: "Please choose a service." };
          }
        } else {
          const { publicDb } = await import("@backend/lib/cms/public.server");
          const { data: match } = await publicDb()
            .from("services")
            .select("id")
            .eq("title", lead.service)
            .eq("is_published", true)
            .limit(1);
          if (!match?.length) {
            return { ok: false, code: "validation", message: "Please choose a service." };
          }
        }
      }

      // Honeypot
      if (lead.website) {
        return { ok: false, code: "spam", message: "Submission rejected." };
      }

      const request = getRequest();
      const ip =
        getRequestHeader("cf-connecting-ip") ??
        getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ??
        "unknown";
      void request;

      if (!(await verifyTurnstile(lead.turnstileToken, ip))) {
        return {
          ok: false,
          code: "spam",
          message: "We couldn't verify that you're human. Please try again.",
        };
      }

      const ipHash = await hashIp(ip);
      const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();

      if (driver === "mysql") {
        const {
          mysqlCountLeadsByIpSince,
          mysqlHasDuplicateLeadSince,
          mysqlInsertAuditLog,
          mysqlInsertLead,
        } = await import("@backend/db/mysql-queries.server");
        const recentCount = await mysqlCountLeadsByIpSince(ipHash, hourAgo);
        if (recentCount >= 5) {
          return {
            ok: false,
            code: "rate_limited",
            message:
              "You've sent several enquiries recently. Please try again later or email us directly.",
          };
        }
        const isDuplicate = await mysqlHasDuplicateLeadSince(lead.email, lead.message, tenMinAgo);
        if (isDuplicate) {
          return {
            ok: false,
            code: "duplicate",
            message: "We've already received this enquiry — we'll be in touch shortly.",
          };
        }
        const insertedId = await mysqlInsertLead({
          name: lead.name,
          company: lead.company || null,
          email: lead.email,
          phone: lead.phone || null,
          service: lead.service,
          message: lead.message,
          budget: lead.budget ?? null,
          project_type: lead.projectType ?? null,
          preferred_contact_method: lead.preferredContactMethod ?? null,
          timeline: lead.timeline ?? null,
          referral_source: lead.referralSource ?? null,
          source: lead.source ?? "Contact form",
          ip_hash: ipHash,
        });
        await mysqlInsertAuditLog(
          "LEAD_CREATED",
          "lead",
          insertedId,
          { service: lead.service, source: lead.source ?? "Contact form" },
          null,
        ).catch((err) => console.error("lead audit failed:", err));
        return { ok: true, id: insertedId };
      }

      const { supabaseAdmin } = await import("@backend/integrations/supabase/client.server");

      // Rate limit: max 5 submissions per IP per hour.
      const { count } = await supabaseAdmin
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .gte("created_at", hourAgo);

      if ((count ?? 0) >= 5) {
        return {
          ok: false,
          code: "rate_limited",
          message:
            "You've sent several enquiries recently. Please try again later or email us directly.",
        };
      }

      // Duplicate protection: same email + message within 10 minutes.
      const { data: dupes } = await supabaseAdmin
        .from("leads")
        .select("id")
        .eq("email", lead.email)
        .eq("message", lead.message)
        .gte("created_at", tenMinAgo)
        .limit(1);

      if (dupes && dupes.length > 0) {
        return {
          ok: false,
          code: "duplicate",
          message: "We've already received this enquiry — we'll be in touch shortly.",
        };
      }

      const { data: inserted, error } = await supabaseAdmin
        .from("leads")
        .insert({
          name: lead.name,
          company: lead.company || null,
          email: lead.email,
          phone: lead.phone || null,
          service: lead.service,
          message: lead.message,
          budget: lead.budget,
          project_type: lead.projectType,
          preferred_contact_method: lead.preferredContactMethod,
          timeline: lead.timeline,
          referral_source: lead.referralSource,
          status: "NEW",
          source: lead.source ?? "Contact form",
          ip_hash: ipHash,
        })
        .select("id")
        .single();

      if (error || !inserted) {
        console.error("Lead insert failed:", error);
        return {
          ok: false,
          code: "server",
          message: "We couldn't save your enquiry. Please email us directly.",
        };
      }

      await supabaseAdmin.from("audit_logs").insert({
        action: "LEAD_CREATED",
        entity_type: "lead",
        entity_id: inserted.id,
        metadata: { service: lead.service, source: lead.source ?? "Contact form" },
      });

      return { ok: true, id: inserted.id };
    } catch (err) {
      console.error("submitLead error:", err);
      return {
        ok: false,
        code: "server",
        message: "Something went wrong. Please email us directly.",
      };
    }
  });
