import { z } from "zod";
import type { Currency } from "./money.ts";

export { formatMoney, total, type Currency, type LineItem } from "./money.ts";

export const CURRENCIES = ["USD", "INR"] as const satisfies readonly Currency[];
export type Status = "draft" | "sent" | "viewed" | "accepted" | "declined";

export const SectionSchema = z.object({
  heading: z.string().trim().min(1).max(200).describe("Section heading, e.g. Overview, Scope, Timeline, Terms"),
  body: z.string().max(10000).describe("Plain text. No markdown or HTML. Use '- ' for bullet lines."),
});

export const LineItemSchema = z.object({
  desc: z.string().trim().min(1).max(300).describe("What is being delivered"),
  qty: z.number().positive().max(1_000_000),
  unit_price: z.number().nonnegative().max(1_000_000_000).describe("Price per unit in the proposal currency"),
});

export const ProposalSchema = z.object({
  title: z.string().trim().min(1).max(200),
  client_name: z.string().trim().min(1).max(200),
  client_email: z.email().max(200).nullish(),
  sections: z.array(SectionSchema).max(30),
  line_items: z.array(LineItemSchema).max(100),
  currency: z.enum(CURRENCIES),
  valid_until: z.iso.date().nullish().describe("Last day the client can accept, YYYY-MM-DD"),
});

export type Section = z.infer<typeof SectionSchema>;
export type ProposalInput = z.infer<typeof ProposalSchema>;

/** Signed proposals are a record: nobody edits them. */
export function canEdit(status: Status): boolean {
  return status !== "accepted";
}

export function canPublish(status: Status): boolean {
  return status === "draft" || status === "declined";
}

// ponytail: "today" is UTC, so a proposal can expire up to a day early/late for
// far-from-UTC users. Store the owner's timezone if that ever matters.
export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function canRespond(status: Status, validUntil: string | null, onDate: string = today()): boolean {
  const open = status === "sent" || status === "viewed";
  return open && (!validUntil || validUntil >= onDate);
}
