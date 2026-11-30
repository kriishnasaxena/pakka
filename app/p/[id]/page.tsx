import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { deleteProposal, ownerComment, publishProposal } from "@/app/actions";
import { Comments } from "@/components/Comments";
import { CopyButton } from "@/components/CopyButton";
import { DeleteButton } from "@/components/DeleteButton";
import { Editor } from "@/components/Editor";
import { LocalTime } from "@/components/LocalTime";
import { ProposalView } from "@/components/ProposalView";
import { StatusBadge } from "@/components/StatusBadge";
import { canEdit, canPublish } from "@/lib/proposal";
import { origin } from "@/lib/origin";
import { currentUser } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/;

export default async function ProposalPage({ params }: PageProps<"/p/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase, user } = await currentUser();
  if (!user) redirect("/login");

  const [{ data: p }, base] = await Promise.all([
    supabase
      .from("proposals")
      .select("*, comments(author, body, created_at)")
      .eq("id", id)
      .order("created_at", { referencedTable: "comments" })
      .maybeSingle(),
    origin(),
  ]);
  if (!p) notFound();
  const clientUrl = `${base}/c/${p.slug}`;

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <header className="flex items-center justify-between">
        <Link href="/" className="text-2xl font-semibold tracking-tight">pakka.io</Link>
        <Link href="/" className="text-sm text-stone-500 hover:underline">← All proposals</Link>
      </header>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{p.title}</h1>
        <StatusBadge status={p.status} />
        {canEdit(p.status) && <div className="ml-auto"><DeleteButton action={deleteProposal.bind(null, id)} /></div>}
      </div>

      <section className="card mt-6 space-y-3">
        {p.status === "draft" ? (
          <p className="text-sm text-stone-600">Draft: only you can see this. Publish to get the client link.</p>
        ) : (
          <div className="flex gap-2">
            <input readOnly value={clientUrl} aria-label="Client link" className="input font-mono text-xs" />
            <CopyButton text={clientUrl} label="Copy client link" />
          </div>
        )}
        {canPublish(p.status) && (
          <form action={publishProposal.bind(null, id)}>
            <button className="btn">{p.status === "declined" ? "Re-send to client" : "Publish"}</button>
          </form>
        )}
        <p className="text-xs text-stone-500">
          {p.viewed_at && <>Viewed <LocalTime iso={p.viewed_at} /> · </>}
          {p.accepted_at && <>Signed by {p.accepted_name} on <LocalTime iso={p.accepted_at} /></>}
          {p.declined_at && p.status === "declined" && <>Declined <LocalTime iso={p.declined_at} /></>}
        </p>
      </section>

      <div className="mt-6 space-y-6">
        {canEdit(p.status) ? (
          <Editor
            id={id}
            initial={{
              title: p.title,
              client_name: p.client_name,
              client_email: p.client_email,
              sections: p.sections,
              line_items: p.line_items,
              currency: p.currency,
              valid_until: p.valid_until,
            }}
          />
        ) : (
          <div className="card"><ProposalView {...p} /></div>
        )}
        <Comments comments={p.comments} action={ownerComment.bind(null, id)} viewer="owner" />
      </div>
    </main>
  );
}
