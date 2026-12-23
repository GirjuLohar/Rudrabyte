import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, AlertCircle, Loader2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { leadSchema, type LeadInput } from "@backend/shared/lead-schema";
import { submitLead } from "@backend/functions/leads.functions";
import {
  budgetOptions,
  contactMethodOptions,
  projectTypeOptions,
  referralOptions,
  site,
  timelineOptions,
  whatsappLink,
  mailtoLink,
} from "@backend/shared/site";
import { track } from "@/lib/analytics";
import { useSite } from "@/lib/cms/queries";
import type { LeadInput as Lead } from "@backend/shared/lead-schema";

const turnstileSiteKey = import.meta.env["VITE_TURNSTILE_SITE_KEY"] as string | undefined;

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
    };
  }
}

function Field({
  id,
  label,
  error,
  required,
  children,
  className,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label htmlFor={id} className="mb-2 block">
        {label}
        {required ? (
          <span className="text-gold" aria-hidden="true">
            {" "}
            *
          </span>
        ) : null}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-destructive mt-1.5 text-xs">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Links a field to its error message for screen readers. */
function a11y(id: string, error?: string | undefined) {
  return error
    ? ({ "aria-invalid": true, "aria-describedby": `${id}-error` } as const)
    : ({} as Record<string, never>);
}

function selectClass() {
  return "border-input bg-background focus-visible:ring-ring h-10 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none";
}

export function ContactForm({
  defaultService,
  source = "Contact form",
}: {
  defaultService?: string | undefined;
  source?: NonNullable<Lead["source"]>;
}) {
  const serviceOptions = [...useSite().services.map((s) => s.title), "Not sure yet"];
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [startedTracked, setStartedTracked] = useState(false);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const run = useServerFn(submitLead);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LeadInput>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      name: "",
      company: "",
      email: "",
      phone: "",
      service:
        defaultService && serviceOptions.includes(defaultService) ? defaultService : "Not sure yet",
      message: "",
      budget: budgetOptions[0]!,
      projectType: projectTypeOptions[0]!,
      preferredContactMethod: contactMethodOptions[0]!,
      timeline: timelineOptions[0]!,
      referralSource: referralOptions[0]!,
      website: "",
      source,
    },
  });

  useEffect(() => {
    if (!turnstileSiteKey) return;
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = () => {
      if (turnstileRef.current && window.turnstile) {
        window.turnstile.render(turnstileRef.current, { sitekey: turnstileSiteKey });
      }
    };
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, []);

  function onFirstInput() {
    if (startedTracked) return;
    setStartedTracked(true);
    track("contact_form_started");
  }

  async function onSubmit(values: LeadInput) {
    setFormError(null);
    const token =
      (document.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]')?.value ??
        undefined) ||
      undefined;

    try {
      const result = await run({ data: { ...values, turnstileToken: token } });
      if (result.ok) {
        track("contact_form_submitted", { service: values.service });
        setSubmitted(true);
        return;
      }
      track("contact_form_failed", { reason: result.code });
      setFormError(result.message);
    } catch {
      track("contact_form_failed", { reason: "network" });
      setFormError(
        "We couldn't reach the server. Check your connection and try again, or email us directly.",
      );
    }
  }

  if (submitted) {
    return (
      <div className="bg-card rounded-xl border p-8 text-center" role="status">
        <CheckCircle2 className="text-gold mx-auto size-10" aria-hidden="true" />
        <h2 className="font-display mt-4 text-2xl font-semibold">Thank you — your enquiry is in</h2>
        <p className="text-muted-foreground mx-auto mt-3 max-w-md text-sm leading-relaxed">
          We've received your message and will reply from {site.email}. If it's urgent, WhatsApp is
          the fastest way to reach us.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <a
              href={whatsappLink()}
              target="_blank"
              rel="noreferrer noopener"
              onClick={() => track("whatsapp_clicked", { location: "form_success" })}
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              Continue on WhatsApp
            </a>
          </Button>
          <Button variant="outline" onClick={() => setSubmitted(false)}>
            Send another enquiry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      onInput={onFirstInput}
      noValidate
      className="bg-card space-y-5 rounded-xl border p-6 md:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" label="Your name" required error={errors.name?.message}>
          <Input
            id="name"
            autoComplete="name"
            {...a11y("name", errors.name?.message)}
            {...register("name")}
          />
        </Field>
        <Field id="company" label="Company" error={errors.company?.message}>
          <Input
            id="company"
            autoComplete="organization"
            {...a11y("company", errors.company?.message)}
            {...register("company")}
          />
        </Field>
        <Field id="email" label="Email" required error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            {...a11y("email", errors.email?.message)}
            {...register("email")}
          />
        </Field>
        <Field id="phone" label="Phone / WhatsApp" error={errors.phone?.message}>
          <Input
            id="phone"
            type="tel"
            autoComplete="tel"
            {...a11y("phone", errors.phone?.message)}
            {...register("phone")}
          />
        </Field>

        <Field id="service" label="Service" required error={errors.service?.message}>
          <select
            id="service"
            className={selectClass()}
            {...a11y("service", errors.service?.message)}
            {...register("service")}
          >
            {serviceOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
        <Field id="projectType" label="Project type" required error={errors.projectType?.message}>
          <select
            id="projectType"
            className={selectClass()}
            {...a11y("projectType", errors.projectType?.message)}
            {...register("projectType")}
          >
            {projectTypeOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </Field>
        <Field id="budget" label="Budget range" required error={errors.budget?.message}>
          <select
            id="budget"
            className={selectClass()}
            {...a11y("budget", errors.budget?.message)}
            {...register("budget")}
          >
            {budgetOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </Field>
        <Field id="timeline" label="Timeline" required error={errors.timeline?.message}>
          <select
            id="timeline"
            className={selectClass()}
            {...a11y("timeline", errors.timeline?.message)}
            {...register("timeline")}
          >
            {timelineOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </Field>
        <Field
          id="preferredContactMethod"
          label="Preferred contact method"
          required
          error={errors.preferredContactMethod?.message}
        >
          <select
            id="preferredContactMethod"
            className={selectClass()}
            {...a11y("preferredContactMethod", errors.preferredContactMethod?.message)}
            {...register("preferredContactMethod")}
          >
            {contactMethodOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </Field>
        <Field
          id="referralSource"
          label="How did you hear about us?"
          required
          error={errors.referralSource?.message}
        >
          <select
            id="referralSource"
            className={selectClass()}
            {...a11y("referralSource", errors.referralSource?.message)}
            {...register("referralSource")}
          >
            {referralOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field
        id="message"
        label="What are you trying to build?"
        required
        error={errors.message?.message}
      >
        <Textarea
          id="message"
          rows={6}
          placeholder="Tell us about the problem, who it's for, and anything you've already tried."
          {...a11y("message", errors.message?.message)}
          {...register("message")}
        />
      </Field>

      {/* Honeypot — hidden from humans */}
      <div aria-hidden="true" className="hidden">
        <label htmlFor="website">Website</label>
        <input id="website" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>

      {turnstileSiteKey ? <div ref={turnstileRef} className="min-h-[65px]" /> : null}

      <div className="flex items-start gap-3">
        <input
          id="consent"
          type="checkbox"
          className="accent-gold border-input mt-0.5 size-4 rounded border"
          {...register("consent")}
        />
        <Label htmlFor="consent" className="text-muted-foreground text-sm leading-snug">
          I'm happy for Rudrabyte to store this enquiry and reply to me about it.
        </Label>
      </div>
      {errors.consent ? (
        <p role="alert" className="text-destructive text-xs">
          {errors.consent.message}
        </p>
      ) : null}

      {formError ? (
        <div
          role="alert"
          className="border-destructive/40 bg-destructive/10 text-destructive flex gap-3 rounded-md border p-4 text-sm"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div>
            <p>{formError}</p>
            <p className="mt-1">
              You can also email{" "}
              <a className="underline" href={mailtoLink}>
                {site.email}
              </a>
              .
            </p>
          </div>
        </div>
      ) : null}

      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Sending…
          </>
        ) : (
          "Send enquiry"
        )}
      </Button>
    </form>
  );
}
