"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ProposalSchema, today } from "@/lib/proposal";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { currentUser, supabaseServer } from "@/lib/supabase/server";

const SLUG = /^[0-9a-f]{32}$/;
const Credentials = z.object({ email: z.email().max(200), password: z.string().min(8).max(200) });
const CommentBody = z.string().trim().min(1).max(2000);
const MAX_CLIENT_COMMENTS = 100;

/* ---------- Auth ---------- */

export async function signIn(form: FormData) {
  const creds = Credentials.safeParse(Object.fromEntries(form));
  if (!creds.success) redirect("/login?error=invalid");
  const { error } = await (await supabaseServer()).auth.signInWithPassword(creds.data);
  if (error) redirect("/login?error=invalid");
  redirect("/");
}

export async function signUp(form: FormData) {
  const creds = Credentials.safeParse(Object.fromEntries(form));
  if (!creds.success) redirect("/login?mode=signup&error=weak");
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signUp(creds.data);
  if (error?.code === "user_already_exists") {
    // Same email + right password: just log them in.
    const { error: loginError } = await supabase.auth.signInWithPassword(creds.data);
    redirect(loginError ? "/login?error=exists" : "/");
  }
  if (error) redirect(`/login?mode=signup&error=${error.status === 429 ? "busy" : "signup"}`);
  if (!data.session) redirect("/login?notice=confirm");
  redirect("/");
}

export async function signOut() {
  await (await supabaseServer()).auth.signOut();
  redirect("/");
}

/* ---------- Owner (RLS-scoped through the user's session) ---------- */

export async function newProposal() {
  const { supabase, user } = await currentUser();
  if (!user) redirect("/login");
  const { data, error } = await supabase
    .from("proposals")
    .insert({ user_id: user.id, title: "Untitled proposal", client_name: "Client name" })
    .select("id")
    .single();
  if (error) throw new Error("Could not create the proposal.");
  redirect(`/p/${data.id}`);
}

export async function saveProposal(id: string, input: unknown): Promise<{ error?: string }> {
  const parsed = ProposalSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: `${issue.path.join(" › ") || "Proposal"}: ${issue.message}` };
  }
  const { supabase, user } = await currentUser();
  if (!user) return { error: "You were signed out. Log in again." };
  const { data, error } = await supabase
    .from("proposals")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .neq("status", "accepted")
    .select("id")
    .maybeSingle();
  if (error) return { error: "Could not save. Try again." };
  if (!data) return { error: "This proposal is signed and locked." };
  revalidatePath(`/p/${id}`);
  return {};
}

export async function publishProposal(id: string) {
  const { supabase } = await currentUser();
  await supabase
    .from("proposals")
    .update({ status: "sent", declined_at: null, updated_at: new Date().toISOString() })
    .eq("id", id)
    .in("status", ["draft", "declined"]);
  revalidatePath(`/p/${id}`);
}

/** RLS blocks deleting signed proposals; comments cascade. */
export async function deleteProposal(id: string) {
  const { supabase } = await currentUser();
  await supabase.from("proposals").delete().eq("id", id).neq("status", "accepted");
  redirect("/");
}

export async function ownerComment(id: string, form: FormData) {
  const body = CommentBody.safeParse(form.get("body"));
  if (!body.success) return;
  const { supabase } = await currentUser();
  await supabase.from("comments").insert({ proposal_id: id, author: "owner", body: body.data });
  revalidatePath(`/p/${id}`);
}

/* ---------- Client (public, by unguessable slug, service role) ---------- */

/** Called from the browser after render, so link-preview bots don't count as views. */
export async function markViewed(slug: string) {
  if (!SLUG.test(slug)) return;
  const { user } = await currentUser();
  let q = supabaseAdmin()
    .from("proposals")
    .update({ status: "viewed", viewed_at: new Date().toISOString() })
    .eq("slug", slug)
    .eq("status", "sent");
  if (user) q = q.neq("user_id", user.id); // the owner previewing their own link is not a view
  await q;
}

export async function respond(slug: string, form: FormData) {
  if (!SLUG.test(slug)) return;
  const now = new Date().toISOString();
  let changes;
  if (form.get("decision") === "accept") {
    const name = z.string().trim().min(2).max(200).safeParse(form.get("name"));
    if (!name.success || form.get("agree") !== "on") return;
    changes = { status: "accepted", accepted_at: now, accepted_name: name.data };
  } else {
    changes = { status: "declined", declined_at: now };
  }
  // One atomic update: only open, unexpired proposals change state.
  await supabaseAdmin()
    .from("proposals")
    .update({ ...changes, updated_at: now })
    .eq("slug", slug)
    .in("status", ["sent", "viewed"])
    .or(`valid_until.is.null,valid_until.gte.${today()}`);
  revalidatePath(`/c/${slug}`);
}

export async function clientComment(slug: string, form: FormData) {
  const body = CommentBody.safeParse(form.get("body"));
  if (!SLUG.test(slug) || !body.success) return;
  const db = supabaseAdmin();
  const { data: p } = await db
    .from("proposals")
    .select("id, comments(count)")
    .eq("slug", slug)
    .neq("status", "draft")
    .maybeSingle();
  // ponytail: per-proposal cap instead of IP rate limiting; add Vercel WAF rules if spam appears.
  const count = (p?.comments as { count: number }[] | undefined)?.[0]?.count ?? 0;
  if (!p || count >= MAX_CLIENT_COMMENTS) return;
  await db.from("comments").insert({ proposal_id: p.id, author: "client", body: body.data });
  revalidatePath(`/c/${slug}`);
}
