"use client";

import { useState, useTransition } from "react";
import { saveProposal } from "@/app/actions";
import { formatMoney, total, type Currency, type LineItem } from "@/lib/money";

type Draft = {
  title: string;
  client_name: string;
  client_email: string | null;
  sections: { heading: string; body: string }[];
  line_items: LineItem[];
  currency: Currency;
  valid_until: string | null;
};

export function Editor({ id, initial }: { id: string; initial: Draft }) {
  const [d, setD] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const setSection = (i: number, k: "heading" | "body", v: string) =>
    set("sections", d.sections.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  const setItem = (i: number, k: keyof LineItem, v: string) =>
    set("line_items", d.line_items.map((it, j) => (j === i ? { ...it, [k]: k === "desc" ? v : Number(v) } : it)));

  const save = () =>
    start(async () => {
      const res = await saveProposal(id, {
        ...d,
        client_email: d.client_email?.trim() || null,
        valid_until: d.valid_until || null,
      });
      setMsg(res.error ? { ok: false, text: res.error } : { ok: true, text: "Saved" });
    });

  return (
    <div className="space-y-6">
      <div className="card grid gap-4 sm:grid-cols-2">
        <label className="text-sm sm:col-span-2">Title
          <input className="input mt-1" value={d.title} onChange={(e) => set("title", e.target.value)} />
        </label>
        <label className="text-sm">Client name
          <input className="input mt-1" value={d.client_name} onChange={(e) => set("client_name", e.target.value)} />
        </label>
        <label className="text-sm">Client email (optional)
          <input type="email" className="input mt-1" value={d.client_email ?? ""} onChange={(e) => set("client_email", e.target.value)} />
        </label>
        <label className="text-sm">Currency
          <select className="input mt-1" value={d.currency} onChange={(e) => set("currency", e.target.value as Currency)}>
            <option value="USD">USD ($)</option>
            <option value="INR">INR (₹)</option>
          </select>
        </label>
        <label className="text-sm">Valid until (optional)
          <input type="date" className="input mt-1" value={d.valid_until ?? ""} onChange={(e) => set("valid_until", e.target.value)} />
        </label>
      </div>

      <div className="card space-y-4">
        <h2 className="font-semibold">Sections</h2>
        {d.sections.map((s, i) => (
          <div key={i} className="space-y-2 border-b border-stone-100 pb-4">
            <div className="flex gap-2">
              <input aria-label={`Section ${i + 1} heading`} className="input font-medium" value={s.heading}
                onChange={(e) => setSection(i, "heading", e.target.value)} />
              <button type="button" className="btn-ghost" aria-label={`Remove section ${i + 1}`}
                onClick={() => set("sections", d.sections.filter((_, j) => j !== i))}>Remove</button>
            </div>
            <textarea aria-label={`Section ${i + 1} text`} rows={5} className="input" value={s.body}
              onChange={(e) => setSection(i, "body", e.target.value)} />
          </div>
        ))}
        <button type="button" className="btn-ghost"
          onClick={() => set("sections", [...d.sections, { heading: "New section", body: "" }])}>Add section</button>
      </div>

      <div className="card space-y-3">
        <h2 className="font-semibold">Pricing</h2>
        {d.line_items.map((it, i) => (
          <div key={i} className="grid grid-cols-[1fr_5rem_8rem_auto] gap-2">
            <input aria-label={`Item ${i + 1} description`} className="input" value={it.desc}
              onChange={(e) => setItem(i, "desc", e.target.value)} />
            <input aria-label={`Item ${i + 1} quantity`} type="number" min="0" step="any" className="input" value={it.qty}
              onChange={(e) => setItem(i, "qty", e.target.value)} />
            <input aria-label={`Item ${i + 1} unit price`} type="number" min="0" step="any" className="input" value={it.unit_price}
              onChange={(e) => setItem(i, "unit_price", e.target.value)} />
            <button type="button" className="btn-ghost" aria-label={`Remove item ${i + 1}`}
              onClick={() => set("line_items", d.line_items.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
        <div className="flex items-center justify-between">
          <button type="button" className="btn-ghost"
            onClick={() => set("line_items", [...d.line_items, { desc: "New item", qty: 1, unit_price: 0 }])}>Add item</button>
          <p className="text-lg font-semibold">Total {formatMoney(total(d.line_items), d.currency)}</p>
        </div>
      </div>

      <div className="sticky bottom-4 flex items-center gap-3">
        <button type="button" className="btn" onClick={save} disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
        {msg && <p role="status" className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</p>}
      </div>
    </div>
  );
}
