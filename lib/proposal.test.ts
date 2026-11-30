import { test } from "node:test";
import assert from "node:assert/strict";
import { canEdit, canPublish, canRespond, formatMoney, ProposalSchema, total } from "./proposal.ts";

test("total adds line items without float drift", () => {
  assert.equal(total([]), 0);
  assert.equal(total([{ desc: "a", qty: 3, unit_price: 0.1 }, { desc: "b", qty: 1, unit_price: 0.2 }]), 0.5);
  assert.equal(total([{ desc: "Design", qty: 2, unit_price: 1500 }, { desc: "Build", qty: 1, unit_price: 2999.99 }]), 5999.99);
});

test("money formats per currency", () => {
  assert.equal(formatMoney(200000, "INR"), "₹2,00,000.00");
  assert.equal(formatMoney(3000, "USD"), "$3,000.00");
});

test("accepted proposals are locked", () => {
  assert.equal(canEdit("accepted"), false);
  for (const s of ["draft", "sent", "viewed", "declined"] as const) assert.equal(canEdit(s), true);
  assert.equal(canPublish("draft"), true);
  assert.equal(canPublish("declined"), true);
  assert.equal(canPublish("sent"), false);
  assert.equal(canPublish("accepted"), false);
});

test("client can respond only while open and unexpired", () => {
  assert.equal(canRespond("sent", null, "2026-11-28"), true);
  assert.equal(canRespond("viewed", "2026-11-28", "2026-11-28"), true);
  assert.equal(canRespond("viewed", "2026-11-27", "2026-11-28"), false);
  assert.equal(canRespond("draft", null, "2026-11-28"), false);
  assert.equal(canRespond("accepted", null, "2026-11-28"), false);
  assert.equal(canRespond("declined", null, "2026-11-28"), false);
});

test("schema rejects bad input", () => {
  const ok = {
    title: "Website redesign",
    client_name: "Acme",
    sections: [{ heading: "Scope", body: "- Home page" }],
    line_items: [{ desc: "Design", qty: 1, unit_price: 3000 }],
    currency: "USD",
  };
  assert.equal(ProposalSchema.safeParse(ok).success, true);
  assert.equal(ProposalSchema.safeParse({ ...ok, currency: "EUR" }).success, false);
  assert.equal(ProposalSchema.safeParse({ ...ok, line_items: [{ desc: "x", qty: -1, unit_price: 5 }] }).success, false);
  assert.equal(ProposalSchema.safeParse({ ...ok, valid_until: "next week" }).success, false);
  assert.equal(ProposalSchema.safeParse({ ...ok, title: "  " }).success, false);
});
