-- Pakka schema. Paste into Supabase: SQL Editor -> New query -> Run.

-- One profile per user, holding the secret key for their Claude connector link.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  mcp_key text not null unique
    default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  slug text not null unique default replace(gen_random_uuid()::text, '-', ''),
  title text not null check (char_length(title) between 1 and 200),
  client_name text not null check (char_length(client_name) between 1 and 200),
  client_email text,
  sections jsonb not null default '[]',
  line_items jsonb not null default '[]',
  currency text not null default 'USD' check (currency in ('USD', 'INR')),
  valid_until date,
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'viewed', 'accepted', 'declined')),
  viewed_at timestamptz,
  accepted_at timestamptz,
  accepted_name text,
  declined_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index proposals_user_updated on public.proposals (user_id, updated_at desc);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals on delete cascade,
  author text not null check (author in ('owner', 'client')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index comments_proposal on public.comments (proposal_id, created_at);

-- Row Level Security: signed-in owners only touch their own rows.
-- Client-facing actions and the Claude connector run on the server with the
-- service-role key and scope every query in code.
alter table public.profiles enable row level security;
alter table public.proposals enable row level security;
alter table public.comments enable row level security;

create policy "read own profile" on public.profiles
  for select using (id = (select auth.uid()));

create policy "read own proposals" on public.proposals
  for select using (user_id = (select auth.uid()));
create policy "create own drafts" on public.proposals
  for insert with check (user_id = (select auth.uid()) and status = 'draft');
-- Accepted proposals are locked; owners can never mark one accepted themselves.
create policy "edit own unless accepted" on public.proposals
  for update using (user_id = (select auth.uid()) and status <> 'accepted')
  with check (user_id = (select auth.uid()) and status <> 'accepted');
create policy "delete own unless accepted" on public.proposals
  for delete using (user_id = (select auth.uid()) and status <> 'accepted');

create policy "read comments on own proposals" on public.comments
  for select using (exists (
    select 1 from public.proposals p
    where p.id = proposal_id and p.user_id = (select auth.uid())));
create policy "owner replies on own proposals" on public.comments
  for insert with check (author = 'owner' and exists (
    select 1 from public.proposals p
    where p.id = proposal_id and p.user_id = (select auth.uid())));

grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.proposals to authenticated;
grant select, insert on public.comments to authenticated;
-- Newer Supabase projects don't auto-grant table access to the service role.
-- The Claude connector and public client page run as service_role.
grant select, insert, update, delete on public.profiles, public.proposals, public.comments to service_role;
