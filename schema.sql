-- ============================================================
-- 2026 SAA Glory Moment · Supabase schema
-- Run this in Supabase: SQL Editor → New query → paste → Run
-- ============================================================

-- Awards
create table if not exists awards (
  id text primary key,
  name text not null,
  pos int default 0
);

-- Candidates (each belongs to one award; votes counter denormalised for speed)
create table if not exists candidates (
  id text primary key,
  award_id text references awards(id) on delete cascade,
  name text not null,
  votes int default 0
);

-- Votes log (audit + one-vote-per-voter-per-award enforcement)
create table if not exists votes (
  id bigserial primary key,
  award_id text not null,
  candidate_id text not null,
  voter text,
  created_at timestamptz default now()
);
create index if not exists idx_votes_award_voter on votes(award_id, voter);

-- Row Level Security: open to anon for demo ( tighten before going public )
alter table awards enable row level security;
alter table candidates enable row level security;
alter table votes enable row level security;

create policy "awards read"   on awards for select using (true);
create policy "awards write"  on awards for insert with check (true);
create policy "awards update" on awards for update using (true);
create policy "awards delete" on awards for delete using (true);

create policy "cand read"     on candidates for select using (true);
create policy "cand write"    on candidates for insert with check (true);
create policy "cand update"   on candidates for update using (true);
create policy "cand delete"   on candidates for delete using (true);

create policy "votes read"    on votes for select using (true);
create policy "votes write"   on votes for insert with check (true);

-- Enable real-time on candidates (so the big screen refreshes instantly)
alter publication supabase_realtime add table candidates;

-- ============================================================
-- Seed: 9 awards + sample candidates (votes = 0, clean for live use)
-- Edit names / add candidates later in admin.html
-- ============================================================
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
