import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { clientComment, respond } from "@/app/actions";
import { Comments } from "@/components/Comments";
import { LocalTime } from "@/components/LocalTime";
import { ProposalView } from "@/components/ProposalView";
import { ViewPing } from "@/components/ViewPing";
import { canRespond } from "@/lib/proposal";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Proposal · pakka.io", robots: { index: false, follow: false } };

export default async function ClientPage({ params }: PageProps<"/c/[slug]">) {
  const { slug } = await params;
  if (!/^[0-9a-f]{32}$/.test(slug)) notFound();

  // Only client-safe columns: no user_id, no client email.
  const { data: p } = await supabaseAdmin()
    .from("proposals")
    .select("title, client_name, sections, line_items, currency, valid_until, status, accepted_at, accepted_name, comments(author, body, created_at)")
    .eq("slug", slug)
    .neq("status", "draft")
    .order("created_at", { referencedTable: "comments" })
    .maybeSingle();
  if (!p) notFound();

  const open = canRespond(p.status, p.valid_until);

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      {p.status === "sent" && <ViewPing slug={slug} />}
      <div className="card"><ProposalView {...p} /></div>

      <section className="card mt-6">
        {p.status === "accepted" ? (
          <p className="font-medium text-emerald-700">
            ✓ Accepted by {p.accepted_name} on <LocalTime iso={p.accepted_at} dateOnly />.
          </p>
        ) : p.status === "declined" ? (
          <p className="text-stone-600">You declined this proposal. Leave a comment if anything should change.</p>
        ) : !open ? (
          <p className="text-stone-600">This proposal has expired. Leave a comment to ask for a new one.</p>
        ) : (
          <form action={respond.bind(null, slug)} className="space-y-3">
            <h2 className="font-semibold">Accept this proposal</h2>
            <label className="block text-sm">Type your full name to sign
              <input name="name" required minLength={2} maxLength={200} autoComplete="name" className="input mt-1" />
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="agree" required className="mt-0.5" />
              I agree to the scope and pricing above.
            </label>
            <div className="flex gap-2">
              <button name="decision" value="accept" className="btn">Accept & sign</button>
              <button name="decision" value="decline" formNoValidate className="btn-ghost">Decline</button>
            </div>
          </form>
        )}
      </section>

      <div className="mt-6">
        <Comments comments={p.comments} action={clientComment.bind(null, slug)} viewer="client" />
      </div>

      <p className="mt-10 text-center text-xs text-stone-400">
        Sent with <Link href="/" className="underline">pakka.io</Link>
      </p>
    </main>
  );
}
