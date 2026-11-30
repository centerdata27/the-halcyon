-- The Halcyon — cloud database for the shared ticket history and leaderboard (Supabase / Postgres)
-- Run this once in your Supabase project's SQL editor.

create table if not exists public.tickets (
  id            bigint generated always as identity primary key,
  player_name   text    not null check (char_length(player_name) between 1 and 40),
  dept          text    not null check (dept in ('it','eng','hk','fo','fb','sec','hr')),
  ticket_ref    text,
  scenario_key  text,
  title         text    check (char_length(title) <= 120),
  category      text    check (char_length(category) <= 60),
  priority      smallint check (priority between 1 and 4),
  vip           boolean not null default false,
  minutes       integer check (minutes between 0 and 100000),
  in_sla        boolean not null default false,
  first_time    boolean not null default false,
  automated     boolean not null default false,
  created_at    timestamptz not null default now()
);
create index if not exists tickets_dept_idx   on public.tickets (dept);
create index if not exists tickets_player_idx on public.tickets (player_name);

-- Anyone playing can add resolved tickets and read the board, but nobody can edit or delete through the public key.
alter table public.tickets enable row level security;
drop policy if exists "players add tickets" on public.tickets;
create policy "players add tickets" on public.tickets for insert to anon with check (true);
drop policy if exists "everyone reads tickets" on public.tickets;
create policy "everyone reads tickets" on public.tickets for select to anon using (true);

-- Leaderboard: points for every fix, more for meeting the SLA, fixing it right the first time by hand, and VIP tickets.
create or replace view public.leaderboard with (security_invoker = true) as
select
  player_name,
  dept,
  count(*)                                                                             as resolved,
  round(avg(minutes))                                                                  as avg_minutes,
  round(100.0 * avg(case when in_sla then 1 else 0 end))                               as sla_pct,
  round(100.0 * avg(case when first_time and not automated then 1 else 0 end))         as first_time_pct,
  sum(2 + case when in_sla then 3 else 0 end
        + case when first_time and not automated then 5 else 0 end
        + case when vip then 2 else 0 end)                                             as score,
  max(created_at)                                                                      as last_played
from public.tickets
group by player_name, dept;

grant select on public.leaderboard to anon;
