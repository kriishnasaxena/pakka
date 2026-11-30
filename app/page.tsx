import Link from "next/link";
import { newProposal, signOut } from "@/app/actions";
import { CopyButton } from "@/components/CopyButton";
import { LocalTime } from "@/components/LocalTime";
import { StatusBadge } from "@/components/StatusBadge";
import { formatMoney, total } from "@/lib/money";
import { origin } from "@/lib/origin";
import { currentUser } from "@/lib/supabase/server";

export default async function Home() {
  const { supabase, user } = await currentUser();
  if (!user) return <Landing />;

  const [{ data: profile }, { data: proposals }, base] = await Promise.all([
    supabase.from("profiles").select("mcp_key").single(),
    supabase
      .from("proposals")
      .select("id, title, client_name, currency, line_items, status, viewed_at, accepted_at")
      .order("updated_at", { ascending: false })
      .limit(100),
    origin(),
  ]);
  const mcpUrl = `${base}/api/mcp?key=${profile?.mcp_key}`;

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="flex items-center justify-between">
        <Link href="/" className="text-2xl font-semibold tracking-tight">pakka.io</Link>
        <div className="flex items-center gap-3 text-sm text-stone-500">
          {user.email}
          <form action={signOut}><button className="btn-ghost">Log out</button></form>
        </div>
      </header>

      <section className="card mt-8">
        <h2 className="font-semibold">Connect Claude</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-stone-600">
          <li>In Claude, open Settings → Connectors → Add custom connector.</li>
          <li>Name it pakka.io and paste this URL. Keep it private: it works like a password.</li>
          <li>Ask Claude: “Write a proposal for Acme in pakka.io from these notes…”</li>
        </ol>
        <div className="mt-4 flex gap-2">
          <input readOnly value={mcpUrl} aria-label="Your Claude connector URL" className="input font-mono text-xs" />
          <CopyButton text={mcpUrl} />
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Proposals</h2>
          <form action={newProposal}><button className="btn">New proposal</button></form>
        </div>
        {!proposals?.length ? (
          <p className="card mt-4 text-sm text-stone-500">No proposals yet. Ask Claude to write one.</p>
        ) : (
          <div className="card mt-4 overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-stone-200 text-left text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Proposal</th>
                  <th className="px-4 py-3 font-medium">Client</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Viewed</th>
                  <th className="px-4 py-3 font-medium">Signed</th>
                </tr>
              </thead>
              <tbody>
                {proposals.map((p) => (
                  <tr key={p.id} className="border-b border-stone-100 last:border-0 hover:bg-stone-50">
                    <td className="px-4 py-3"><Link className="font-medium hover:underline" href={`/p/${p.id}`}>{p.title}</Link></td>
                    <td className="px-4 py-3">{p.client_name}</td>
                    <td className="px-4 py-3 text-right">{formatMoney(total(p.line_items), p.currency)}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-4 py-3 text-stone-500"><LocalTime iso={p.viewed_at} /></td>
                    <td className="px-4 py-3 text-stone-500"><LocalTime iso={p.accepted_at} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

function Landing() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        Meet <span className="wave-text">pakka.io</span>
      </h1>
      <p className="mt-4 text-xl text-stone-700">A Claude connector to get your proposals signed.</p>
      <p className="mt-3 text-stone-600">
        Claude writes the proposal from your call notes. pakka.io gives your client a link to open,
        comment on and sign in one tap. You see when they view it. Claude sees when they sign.
      </p>
      <div className="mt-8 flex gap-3">
        <Link href="/login?mode=signup" className="btn">Start free</Link>
        <Link href="/login" className="btn-ghost">Log in</Link>
      </div>
    </main>
  );
}
