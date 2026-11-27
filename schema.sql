-- ============================================================
-- 2026 SAA Glory Moment · Supabase schema (IDEMPOTENT v2)
-- Adds: cutoff_at, winners table, lock_award RPC, time-checked voting
-- Safe to re-run. Run in Supabase SQL Editor.
-- ============================================================

-- Awards (cutoff_at = voting deadline; null = open)
create table if not exists awards (
  id text primary key,
  name text not null,
  pos int default 0,
  cutoff_at timestamptz
);
alter table awards add column if not exists cutoff_at timestamptz;

-- Candidates
create table if not exists candidates (
  id text primary key,
  award_id text references awards(id) on delete cascade,
  name text not null,
  votes int default 0
);

-- Votes log
create table if not exists votes (
  id bigserial primary key,
  award_id text not null,
  candidate_id text not null,
  voter text,
  created_at timestamptz default now()
);
create index if not exists idx_votes_award_voter on votes(award_id, voter);

-- Winners (snapshot when an award is locked)
create table if not exists winners (
  award_id text primary key,
  candidate_id text not null,
  candidate_name text not null,
  votes int not null,
  locked_at timestamptz default now()
);

-- RLS
alter table awards enable row level security;
alter table candidates enable row level security;
alter table votes enable row level security;
alter table winners enable row level security;

drop policy if exists "awards read"   on awards;
drop policy if exists "awards write"  on awards;
drop policy if exists "awards update" on awards;
drop policy if exists "awards delete" on awards;
create policy "awards read"   on awards for select using (true);
create policy "awards write"  on awards for insert with check (true);
create policy "awards update" on awards for update using (true);
create policy "awards delete" on awards for delete using (true);

drop policy if exists "cand read"   on candidates;
drop policy if exists "cand write"  on candidates;
drop policy if exists "cand update" on candidates;
drop policy if exists "cand delete" on candidates;
create policy "cand read"   on candidates for select using (true);
create policy "cand write"  on candidates for insert with check (true);
create policy "cand update" on candidates for update using (true);
create policy "cand delete" on candidates for delete using (true);

drop policy if exists "votes read"  on votes;
drop policy if exists "votes write" on votes;
drop policy if exists "votes delete" on votes;
create policy "votes read"    on votes for select using (true);
create policy "votes write"   on votes for insert with check (true);
create policy "votes delete"  on votes for delete using (true);

drop policy if exists "winners read"   on winners;
drop policy if exists "winners write"  on winners;
drop policy if exists "winners delete" on winners;
create policy "winners read"    on winners for select using (true);
create policy "winners write"   on winners for insert with check (true);
create policy "winners update"  on winners for update using (true);
create policy "winners delete"  on winners for delete using (true);

-- Grants
grant select, insert, update, delete on awards to anon, authenticated;
grant select, insert, update, delete on candidates to anon, authenticated;
grant select, insert, delete on votes to anon, authenticated;
grant usage, select on sequence votes_id_seq to anon, authenticated;
grant select, insert, update, delete on winners to anon, authenticated;

-- Real-time
do $$ begin alter publication supabase_realtime add table candidates; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table awards; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table winners; exception when duplicate_object then null; end $$;

-- Atomic vote: rejects if voting closed, award locked, or already voted
create or replace function vote_for(p_award_id text, p_candidate_id text, p_voter text)
returns void language plpgsql security definer as $$
declare cutoff timestamptz;
begin
  select cutoff_at into cutoff from awards where id = p_award_id;
  if cutoff is not null and now() > cutoff then raise exception 'VOTING_CLOSED'; end if;
  if exists (select 1 from winners where award_id = p_award_id) then raise exception 'AWARD_LOCKED'; end if;
  if exists (select 1 from votes where award_id = p_award_id and voter = p_voter) then raise exception 'ALREADY_VOTED'; end if;
  insert into votes (award_id, candidate_id, voter) values (p_award_id, p_candidate_id, p_voter);
  update candidates set votes = votes + 1 where id = p_candidate_id;
end;
$$;

-- Lock award: snapshot the top candidate into winners
create or replace function lock_award(p_award_id text)
returns void language plpgsql security definer as $$
declare wid text; wname text; wvotes int;
begin
  select id, name, votes into wid, wname, wvotes
  from candidates where award_id = p_award_id
  order by votes desc, name asc limit 1;
  if wid is null then raise exception 'NO_CANDIDATES'; end if;
  insert into winners (award_id, candidate_id, candidate_name, votes)
  values (p_award_id, wid, wname, wvotes)
  on conflict (award_id) do update
    set candidate_id = excluded.candidate_id,
        candidate_name = excluded.candidate_name,
        votes = excluded.votes,
        locked_at = now();
end;
$$;

grant execute on function vote_for(text, text, text) to anon, authenticated;
grant execute on function lock_award(text) to anon, authenticated;

-- Seed
insert into awards (id, name, pos) values
  ('new-management-welcome','New Management Welcome Award',1),
  ('sales-growth-excellence','Sales Growth Excellence Award',2),
  ('operational-excellence','Operational Excellence Award',3),
  ('innovation-excellence','Innovation Excellence Award',4),
  ('leadership-excellence','Leadership Excellence Award',5),
  ('cost-improvement','Outstanding Cost Improvement Award',6),
  ('outstanding-support','Outstanding Support Award',7),
  ('continuous-improvement','Continuous Improvement Award',8),
  ('best-presenter','Best Presenter Award',9)
on conflict (id) do nothing;

insert into candidates (id, award_id, name, votes) values
  ('nmw-1','new-management-welcome','Alice Chen',0),
  ('nmw-2','new-management-welcome','Bob Wang',0),
  ('nmw-3','new-management-welcome','Carol Liu',0),
  ('nmw-4','new-management-welcome','David Zhang',0),
  ('nmw-5','new-management-welcome','Emma Wong',0),
  ('sge-1','sales-growth-excellence','Frank Lee',0),
  ('sge-2','sales-growth-excellence','Grace Tang',0),
  ('sge-3','sales-growth-excellence','Henry Ma',0),
  ('sge-4','sales-growth-excellence','Iris Zhou',0),
  ('sge-5','sales-growth-excellence','Jack Chen',0),
  ('ope-1','operational-excellence','Karen Wong',0),
  ('ope-2','operational-excellence','Leo Liu',0),
  ('ope-3','operational-excellence','Mia Zhang',0),
  ('ope-4','operational-excellence','Noah Chen',0),
  ('ope-5','operational-excellence','Olivia Ma',0),
  ('inv-1','innovation-excellence','Paul Tang',0),
  ('inv-2','innovation-excellence','Quinn Lee',0),
  ('inv-3','innovation-excellence','Ruby Wang',0),
  ('inv-4','innovation-excellence','Sam Zhou',0),
  ('inv-5','innovation-excellence','Tom Chen',0),
  ('led-1','leadership-excellence','Uma Liu',0),
  ('led-2','leadership-excellence','Victor Ma',0),
  ('led-3','leadership-excellence','Wendy Zhang',0),
  ('led-4','leadership-excellence','Xavier Chen',0),
  ('led-5','leadership-excellence','Yuki Wong',0),
  ('cos-1','cost-improvement','Aaron Lee',0),
  ('cos-2','cost-improvement','Bella Tang',0),
  ('cos-3','cost-improvement','Charles Wang',0),
  ('cos-4','cost-improvement','Diana Zhou',0),
  ('cos-5','cost-improvement','Evan Chen',0),
  ('sup-1','outstanding-support','Fiona Liu',0),
  ('sup-2','outstanding-support','George Ma',0),
  ('sup-3','outstanding-support','Helen Zhang',0),
  ('sup-4','outstanding-support','Ivan Chen',0),
  ('sup-5','outstanding-support','Julia Wong',0),
  ('ci-1','continuous-improvement','Kevin Lee',0),
  ('ci-2','continuous-improvement','Lily Tang',0),
  ('ci-3','continuous-improvement','Mike Wang',0),
  ('ci-4','continuous-improvement','Nancy Zhou',0),
  ('ci-5','continuous-improvement','Oscar Chen',0),
  ('bp-1','best-presenter','Peter Liu',0),
  ('bp-2','best-presenter','Quinn Ma',0),
  ('bp-3','best-presenter','Rachel Zhang',0),
  ('bp-4','best-presenter','Steven Chen',0),
  ('bp-5','best-presenter','Tina Wong',0)
on conflict (id) do nothing;
