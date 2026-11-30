// Dependency-free so client components can import it without pulling in zod.
export type Currency = "USD" | "INR";
export type LineItem = { desc: string; qty: number; unit_price: number };

/** Sum in cents so 0.1 + 0.2 style float errors never reach a client. */
export function total(items: LineItem[]): number {
  const cents = items.reduce((sum, i) => sum + Math.round(i.qty * i.unit_price * 100), 0);
  return cents / 100;
}

const formatters = {
  USD: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }),
  INR: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }),
};

export function formatMoney(amount: number, currency: Currency): string {
  return formatters[currency].format(amount);
}
