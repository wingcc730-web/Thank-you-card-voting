-- Run ONCE in your existing Supabase SQL Editor. This creates a separate public-voting system.
-- Your existing committee_allowlist and original ballots remain untouched.
create table if not exists public.public_ballots (
 voter_token uuid primary key,
 created_at timestamptz not null default now()
);
create table if not exists public.public_ballot_choices (
 voter_token uuid not null references public.public_ballots(voter_token) on delete cascade,
 work_id integer not null check (work_id between 2 and 50),
 primary key (voter_token,work_id)
);
alter table public.public_ballots enable row level security;
alter table public.public_ballot_choices enable row level security;
revoke all on public.public_ballots, public.public_ballot_choices from anon,authenticated;
create or replace function public.submit_public_ballot(voter_token uuid, selected_ids integer[])
returns void language plpgsql security definer set search_path = '' as $$
begin
 if voter_token is null or selected_ids is null or cardinality(selected_ids) = 0 or cardinality(selected_ids)>49 then raise exception 'Invalid ballot'; end if;
 if exists (select 1 from unnest(selected_ids) as x where x is null or x < 2 or x > 50) then raise exception 'Invalid work'; end if;
 if (select count(distinct x) from unnest(selected_ids) as x) <> cardinality(selected_ids) then raise exception 'Duplicate choice'; end if;
 insert into public.public_ballots(voter_token) values(voter_token);
 insert into public.public_ballot_choices(voter_token,work_id) select voter_token,x from unnest(selected_ids) as x;
end $$;
create or replace function public.public_results() returns jsonb language sql security definer set search_path = '' as $$
 select jsonb_build_object('ballots',(select count(*) from public.public_ballots),'counts',coalesce((select jsonb_object_agg(work_id,n) from (select work_id,count(*) n from public.public_ballot_choices group by work_id) c),'{}'::jsonb));
$$;
revoke all on function public.submit_public_ballot(uuid,integer[]), public.public_results() from public;
grant execute on function public.submit_public_ballot(uuid,integer[]), public.public_results() to anon, authenticated;
-- WARNING: no-login public voting is self-policed, not identity-secure. Public callers can submit multiple tokens.
