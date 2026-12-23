import { z } from "zod";
import {
  budgetOptions,
  contactMethodOptions,
  projectTypeOptions,
  referralOptions,
  timelineOptions,
} from "./site";

const oneOf = (values: string[], message: string) =>
  z.string().refine((v) => values.includes(v), { message });

export const leadSources = ["Contact form", "Quote request", "Service page"] as const;

export const leadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Please enter your name" })
    .max(100, { message: "Name must be under 100 characters" }),
  company: z
    .string()
    .trim()
    .max(120, { message: "Company must be under 120 characters" })
    .optional()
    .or(z.literal("")),
  email: z
    .string()
    .trim()
    .email({ message: "Enter a valid email address" })
    .max(255, { message: "Email must be under 255 characters" }),
  phone: z
    .string()
    .trim()
    .max(30, { message: "Phone must be under 30 characters" })
    .optional()
    .or(z.literal("")),
  /** Checked against the live service catalogue on the server. */
  service: z.string().trim().min(1, { message: "Please choose a service" }).max(120),
  source: z.enum(leadSources).optional(),
  message: z
    .string()
    .trim()
    .min(20, { message: "Please give us at least a couple of sentences" })
    .max(4000, { message: "Message must be under 4000 characters" }),
  budget: oneOf(budgetOptions, "Please choose a budget range"),
  projectType: oneOf(projectTypeOptions, "Please choose a project type"),
  preferredContactMethod: oneOf(contactMethodOptions, "Please choose how we should reply"),
  timeline: oneOf(timelineOptions, "Please choose a timeline"),
  referralSource: oneOf(referralOptions, "Please let us know how you found us"),
  consent: z.boolean().refine((v) => v === true, {
    message: "Please confirm you're happy for us to reply",
  }),
  /** Honeypot — must stay empty. */
  website: z.string().max(0).optional().or(z.literal("")),
  turnstileToken: z.string().optional(),
});

export type LeadInput = z.infer<typeof leadSchema>;

/** CRM stage names shown to the team for each stored status. */
export const leadStatusLabels = {
  NEW: "New",
  CONTACTED: "Contacted",
  DISCUSSION: "Qualified",
  PROPOSAL: "Proposal Sent",
  WON: "Converted",
  LOST: "Closed",
} as const;
