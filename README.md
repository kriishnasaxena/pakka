# Pakka

Claude writes the proposal. Pakka gets it signed.

No AI runs inside Pakka. The user's own Claude writes proposals through a
remote MCP connector; Pakka stores them, hosts the client link, tracks views
and records the signature.

## Setup (about 10 minutes)

1. **Supabase:** create a project at supabase.com.
   - SQL Editor → New query → paste `supabase/schema.sql` → Run.
   - Authentication → Sign In / Providers → Email: turn **Confirm email** off
     for the demo (otherwise new users must click an email link first).
2. **Env:** copy `.env.example` to `.env.local` and fill in the three values
   from Project Settings → API.
3. **Run locally:** `npm install && npm run dev`, then open http://localhost:3000.
4. **Deploy:** import the folder into Vercel and add the same three env vars.

## Connect Claude

1. Sign up in Pakka. The dashboard shows your personal connector URL
   (`https://<app>/api/mcp?key=…`).
2. In Claude: Settings → Connectors → Add custom connector → paste the URL.
3. Ask: "Write a proposal in Pakka for Acme: website redesign, $3,000, 6 weeks."

Claude gets four tools: `create_proposal`, `update_proposal`,
`list_proposals`, `get_proposal`.

## Flow

Claude creates a **draft** → owner reviews and clicks **Publish** → client
opens the link (status **viewed**) → comments, then **accepts** with a typed
name or declines → Claude's `list_proposals` shows who signed. Signed
proposals are locked.

## Checks

- `npm test`: totals, money formatting, status rules, input validation.
- `npm run build`: types and bundling.
