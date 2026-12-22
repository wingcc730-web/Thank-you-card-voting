-- Run in Supabase SQL Editor. Replace committee email examples below before launch.
create table if not exists public.committee_allowlist(email text primary key);
create table if not exists public.ballots(voter_id uuid primary key references auth.users(id), created_at timestamptz not null default now());
create table if not exists public.ballot_choices(voter_id uuid not null references public.ballots(voter_id) on delete cascade, work_id int not null check(work_id between 2 and 50), primary key(voter_id,work_id));
alter table public.committee_allowlist enable row level security;
alter table public.ballots enable row level security;
alter table public.ballot_choices enable row level security;
revoke all on public.committee_allowlist, public.ballots, public.ballot_choices from anon, authenticated;
-- Example only. Replace with real committee company emails:
-- insert into public.committee_allowlist(email) values ('committee1@company.com'),('committee2@company.com') on conflict do nothing;
create or replace function public.my_vote_status() returns jsonb language plpgsql security definer set search_path = '' as $$
declare allowed boolean; voted boolean;
begin
 if auth.uid() is null then return jsonb_build_object('allowed',false,'voted',false); end if;
 select exists(select 1 from public.committee_allowlist where lower(email)=lower(auth.jwt()->>'email')) into allowed;
 select exists(select 1 from public.ballots where voter_id=auth.uid()) into voted;
 return jsonb_build_object('allowed',allowed,'voted',voted);
end $$;
create or replace function public.submit_ballot(selected_ids int[]) returns void language plpgsql security definer set search_path = '' as $$
begin
 if auth.uid() is null then raise exception 'Please sign in'; end if;
 if not exists(select 1 from public.committee_allowlist where lower(email)=lower(auth.jwt()->>'email')) then raise exception 'Not an authorized committee member'; end if;
 if selected_ids is null or cardinality(selected_ids)=0 then raise exception 'Select at least one work'; end if;
 if exists(select 1 from unnest(selected_ids) as x where x<2 or x>50 or x is null) then raise exception 'Invalid work ID'; end if;
 if (select count(distinct x) from unnest(selected_ids) as x)<>cardinality(selected_ids) then raise exception 'Duplicate work ID'; end if;
 insert into public.ballots(voter_id) values(auth.uid()); -- PK prevents repeat, including simultaneous requests
 insert into public.ballot_choices(voter_id,work_id) select auth.uid(), x from unnest(selected_ids) as x;
end $$;
create or replace function public.public_results() returns jsonb language sql security definer set search_path = '' as $$
 select jsonb_build_object('ballots',(select count(*) from public.ballots),'counts',coalesce((select jsonb_object_agg(work_id,n) from (select work_id,count(*) n from public.ballot_choices group by work_id) c),'{}'::jsonb));
$$;
revoke all on function public.my_vote_status(), public.submit_ballot(int[]), public.public_results() from public;
grant execute on function public.my_vote_status(), public.submit_ballot(int[]) to authenticated;
grant execute on function public.public_results() to anon,authenticated;
