import { createMcpHandler, getPublicOrigin, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { ProposalSchema, total, type Currency, type LineItem } from "@/lib/proposal";
import { supabaseAdmin } from "@/lib/supabase/admin";

type Ctx = { http?: { authInfo?: { extra?: Record<string, unknown> } } };
type Who = { userId: string; origin: string };

const who = (ctx: Ctx) => ctx.http?.authInfo?.extra as Who;
const ok = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] });
const fail = (text: string) => ({ content: [{ type: "text" as const, text }], isError: true });

const LIST_COLUMNS = "id, title, client_name, currency, line_items, status, viewed_at, accepted_at, accepted_name, updated_at";

function summary(p: { id: string; currency: Currency; line_items: LineItem[]; slug?: string }, origin: string) {
  return {
    ...p,
    total: total(p.line_items),
    edit_url: `${origin}/p/${p.id}`,
    ...(p.slug ? { client_url: `${origin}/c/${p.slug}` } : {}),
  };
}

// Built once per server instance; each request carries its user in authInfo.
const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "create_proposal",
      {
        title: "Create proposal",
        description:
          "Create a draft client proposal in Pakka from the user's notes. Write complete, persuasive content: " +
          "sections such as Overview, Scope, Timeline, Terms (plain text only, no markdown or HTML; '- ' for bullets) " +
          "and priced line items. Pakka computes the total. The draft is private until the user reviews it at " +
          "edit_url and clicks Publish; then the client can open client_url to comment and accept.",
        inputSchema: ProposalSchema,
      },
      async (input, ctx) => {
        const { userId, origin } = who(ctx);
        const { data, error } = await supabaseAdmin()
          .from("proposals")
          .insert({ ...input, user_id: userId })
          .select("id, slug, title, client_name, currency, line_items, status")
          .single();
        if (error) return fail(`Could not save the proposal: ${error.message}`);
        return ok({ ...summary(data, origin), next_step: "Ask the user to open edit_url, review, then Publish." });
      },
    );

    server.registerTool(
      "update_proposal",
      {
        title: "Update proposal",
        description:
          "Change fields of an existing proposal. Send only the fields to change; sections and line_items " +
          "replace the whole list. Signed (accepted) proposals are locked.",
        inputSchema: ProposalSchema.partial().extend({ id: z.uuid() }),
      },
      async ({ id, ...changes }, ctx) => {
        const { userId, origin } = who(ctx);
        const { data, error } = await supabaseAdmin()
          .from("proposals")
          .update({ ...changes, updated_at: new Date().toISOString() })
          .eq("id", id)
          .eq("user_id", userId)
          .neq("status", "accepted")
          .select("id, slug, title, client_name, currency, line_items, status")
          .maybeSingle();
        if (error) return fail(`Could not update: ${error.message}`);
        if (!data) return fail("Not found, or already accepted by the client (signed proposals are locked).");
        return ok(summary(data, origin));
      },
    );

    server.registerTool(
      "list_proposals",
      {
        title: "List proposals",
        description:
          "List the user's proposals, newest first, with status (draft, sent, viewed, accepted, declined), " +
          "when the client viewed or accepted, and totals. Use it to answer questions like 'what got signed this week?'",
        inputSchema: z.object({
          status: z.enum(["draft", "sent", "viewed", "accepted", "declined"]).optional(),
        }),
        annotations: { readOnlyHint: true },
      },
      async ({ status }, ctx) => {
        const { userId, origin } = who(ctx);
        let q = supabaseAdmin()
          .from("proposals")
          .select(LIST_COLUMNS)
          .eq("user_id", userId)
          .order("updated_at", { ascending: false })
          .limit(50);
        if (status) q = q.eq("status", status);
        const { data, error } = await q;
        if (error) return fail(`Could not list proposals: ${error.message}`);
        return ok(data.map(({ line_items, ...p }) => ({ ...summary({ ...p, line_items }, origin), line_items: undefined })));
      },
    );

    server.registerTool(
      "get_proposal",
      {
        title: "Get proposal",
        description: "Get one proposal in full, including the client's comments.",
        inputSchema: z.object({ id: z.uuid() }),
        annotations: { readOnlyHint: true },
      },
      async ({ id }, ctx) => {
        const { userId, origin } = who(ctx);
        const { data, error } = await supabaseAdmin()
          .from("proposals")
          .select("*, comments(author, body, created_at)")
          .eq("id", id)
          .eq("user_id", userId)
          .order("created_at", { referencedTable: "comments" })
          .maybeSingle();
        if (error) return fail(`Could not load: ${error.message}`);
        if (!data) return fail("Proposal not found.");
        return ok(summary(data, origin));
      },
    );
  },
  { serverInfo: { name: "pakka", version: "0.1.0" } },
);

// Connector URL: /api/mcp?key=<secret>. Key -> user lookups are cached per warm instance.
// ponytail: in-memory cache, one per serverless instance; move to OAuth before a directory listing.
const keyCache = new Map<string, { userId: string; until: number }>();
const KEY_TTL_MS = 5 * 60_000;

async function verify(req: Request) {
  const key = new URL(req.url).searchParams.get("key") ?? "";
  if (!/^[0-9a-f]{64}$/.test(key)) return undefined;

  let hit = keyCache.get(key);
  if (!hit || hit.until < Date.now()) {
    const { data } = await supabaseAdmin().from("profiles").select("id").eq("mcp_key", key).maybeSingle();
    if (!data) return undefined;
    hit = { userId: data.id, until: Date.now() + KEY_TTL_MS };
    keyCache.set(key, hit);
  }
  return {
    token: key,
    clientId: "pakka-key",
    scopes: [],
    extra: { userId: hit.userId, origin: getPublicOrigin(req) } satisfies Who,
  };
}

const authed = withMcpAuth(handler, verify, { required: true });
export { authed as GET, authed as POST, authed as DELETE };
