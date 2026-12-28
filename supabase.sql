-- Kotoba Nikki - exécuter dans le SQL Editor du projet Supabase.
begin;
create table if not exists public.kotoba_progress (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision uuid not null,
 snapshot jsonb not null check (jsonb_typeof(snapshot)='object' and snapshot->>'v'='1'),
 updated_at timestamptz not null default now()
);
alter table public.kotoba_progress enable row level security;
revoke all on table public.kotoba_progress from public, anon, authenticated;
grant select,insert,update on public.kotoba_progress to authenticated;
drop policy if exists kotoba_owner on public.kotoba_progress;
create policy kotoba_owner on public.kotoba_progress for all to authenticated
 using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
commit;