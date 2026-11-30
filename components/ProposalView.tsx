import { formatMoney, total, type Currency, type LineItem } from "@/lib/money";

type Props = {
  title: string;
  client_name: string;
  sections: { heading: string; body: string }[];
  line_items: LineItem[];
  currency: Currency;
  valid_until: string | null;
};

/** Plain text only: React escapes everything, and pre-wrap keeps line breaks. */
export function ProposalView(p: Props) {
  const money = (n: number) => formatMoney(n, p.currency);
  return (
    <article className="space-y-8">
      <header>
        <p className="text-sm text-stone-500">Proposal for {p.client_name}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{p.title}</h1>
        {p.valid_until && <p className="mt-2 text-sm text-stone-500">Valid until {p.valid_until}</p>}
      </header>

      {p.sections.map((s, i) => (
        <section key={i}>
          <h2 className="text-lg font-semibold">{s.heading}</h2>
          <p className="mt-2 whitespace-pre-wrap leading-relaxed text-stone-700">{s.body}</p>
        </section>
      ))}

      {p.line_items.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Pricing</h2>
          <table className="mt-3 w-full text-sm">
            <thead className="border-b border-stone-200 text-left text-stone-500">
              <tr>
                <th className="py-2 font-medium">Item</th>
                <th className="py-2 text-right font-medium">Qty</th>
                <th className="py-2 text-right font-medium">Price</th>
                <th className="py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {p.line_items.map((i, k) => (
                <tr key={k} className="border-b border-stone-100">
                  <td className="py-2">{i.desc}</td>
                  <td className="py-2 text-right">{i.qty}</td>
                  <td className="py-2 text-right">{money(i.unit_price)}</td>
                  <td className="py-2 text-right">{money(total([i]))}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3} className="pt-3 text-right font-semibold">Total</td>
                <td className="pt-3 text-right text-lg font-semibold">{money(total(p.line_items))}</td>
              </tr>
            </tfoot>
          </table>
        </section>
      )}
    </article>
  );
}
