-- ============================================================
-- Cricket Tournament Management System — Supabase Schema
-- Run this entire file in your Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- TOURNAMENTS
-- ============================================================
create table if not exists tournaments (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  category text not null,           -- e.g. "Under 45", "Over 45"
  start_date date not null,
  end_date date not null,
  overs_per_innings int not null default 10,
  win_points int not null default 2,
  tie_points int not null default 1,
  loss_points int not null default 0,
  status text not null default 'upcoming', -- upcoming | active | completed
  created_at timestamptz default now()
);

-- ============================================================
-- TEAMS
-- ============================================================
create table if not exists teams (
  id uuid primary key default uuid_generate_v4(),
  tournament_id uuid references tournaments(id) on delete cascade,
  name text not null,
  short_name text,
  captain_name text,
  contact_phone text,
  logo_url text,
  created_at timestamptz default now()
);

-- ============================================================
-- PLAYERS
-- ============================================================
create table if not exists players (
  id uuid primary key default uuid_generate_v4(),
  team_id uuid references teams(id) on delete cascade,
  tournament_id uuid references tournaments(id) on delete cascade,
  full_name text not null,
  jersey_number int,
  batting_style text default 'right-hand', -- right-hand | left-hand
  bowling_style text,                       -- fast | medium | spin
  age_group text,
  photo_url text,
  created_at timestamptz default now()
);

-- ============================================================
-- MATCHES
-- ============================================================
create table if not exists matches (
  id uuid primary key default uuid_generate_v4(),
  tournament_id uuid references tournaments(id) on delete cascade,
  match_number int,
  match_type text not null default 'league', -- league | quarter_final | semi_final | final
  team1_id uuid references teams(id),
  team2_id uuid references teams(id),
  toss_winner_id uuid references teams(id),
  toss_decision text,                        -- bat | field
  venue text,
  scheduled_at timestamptz,
  status text not null default 'scheduled',  -- scheduled | live | completed | abandoned
  result_text text,
  winner_id uuid references teams(id),
  created_at timestamptz default now()
);

-- ============================================================
-- INNINGS
-- ============================================================
create table if not exists innings (
  id uuid primary key default uuid_generate_v4(),
  match_id uuid references matches(id) on delete cascade,
  innings_number int not null,              -- 1 or 2
  batting_team_id uuid references teams(id),
  bowling_team_id uuid references teams(id),
  total_runs int not null default 0,
  total_wickets int not null default 0,
  total_overs numeric(4,1) not null default 0,
  extras int not null default 0,
  wides int not null default 0,
  no_balls int not null default 0,
  byes int not null default 0,
  leg_byes int not null default 0,
  target int,                               -- set when innings 2 starts
  status text not null default 'in_progress', -- in_progress | completed
  created_at timestamptz default now(),
  unique(match_id, innings_number)
);

-- ============================================================
-- DELIVERIES (ball-by-ball)
-- ============================================================
create table if not exists deliveries (
  id uuid primary key default uuid_generate_v4(),
  innings_id uuid references innings(id) on delete cascade,
  over_number int not null,                 -- 0-indexed
  ball_number int not null,                 -- 1-indexed within over
  batter_id uuid references players(id),
  bowler_id uuid references players(id),
  runs_batter int not null default 0,
  runs_extras int not null default 0,
  total_runs int not null default 0,        -- batter + extras
  is_wide boolean default false,
  is_no_ball boolean default false,
  is_bye boolean default false,
  is_leg_bye boolean default false,
  is_wicket boolean default false,
  wicket_type text,                         -- bowled | caught | lbw | run_out | stumped | hit_wicket
  dismissed_player_id uuid references players(id),
  fielder_id uuid references players(id),
  is_four boolean default false,
  is_six boolean default false,
  created_at timestamptz default now()
);

-- ============================================================
-- BATTING STATS (per player per innings)
-- ============================================================
create table if not exists batting_stats (
  id uuid primary key default uuid_generate_v4(),
  innings_id uuid references innings(id) on delete cascade,
  player_id uuid references players(id),
  match_id uuid references matches(id),
  tournament_id uuid references tournaments(id),
  runs int not null default 0,
  balls int not null default 0,
  fours int not null default 0,
  sixes int not null default 0,
  is_out boolean default false,
  dismissal_type text,
  bowler_id uuid references players(id),
  fielder_id uuid references players(id),
  batting_position int,
  created_at timestamptz default now(),
  unique(innings_id, player_id)
);

-- ============================================================
-- BOWLING STATS (per bowler per innings)
-- ============================================================
create table if not exists bowling_stats (
  id uuid primary key default uuid_generate_v4(),
  innings_id uuid references innings(id) on delete cascade,
  player_id uuid references players(id),
  match_id uuid references matches(id),
  tournament_id uuid references tournaments(id),
  overs numeric(4,1) not null default 0,
  balls_bowled int not null default 0,
  maidens int not null default 0,
  runs_conceded int not null default 0,
  wickets int not null default 0,
  wides int not null default 0,
  no_balls int not null default 0,
  created_at timestamptz default now(),
  unique(innings_id, player_id)
);

-- ============================================================
-- FIELDING STATS
-- ============================================================
create table if not exists fielding_stats (
  id uuid primary key default uuid_generate_v4(),
  match_id uuid references matches(id) on delete cascade,
  tournament_id uuid references tournaments(id),
  player_id uuid references players(id),
  catches int not null default 0,
  run_outs int not null default 0,
  stumpings int not null default 0,
  created_at timestamptz default now(),
  unique(match_id, player_id)
);

-- ============================================================
-- POINTS TABLE (materialized per tournament)
-- ============================================================
create table if not exists points_table (
  id uuid primary key default uuid_generate_v4(),
  tournament_id uuid references tournaments(id) on delete cascade,
  team_id uuid references teams(id),
  played int not null default 0,
  won int not null default 0,
  lost int not null default 0,
  tied int not null default 0,
  abandoned int not null default 0,
  points int not null default 0,
  runs_scored int not null default 0,
  overs_faced numeric(6,1) not null default 0,
  runs_conceded int not null default 0,
  overs_bowled numeric(6,1) not null default 0,
  nrr numeric(6,3) not null default 0,
  updated_at timestamptz default now(),
  unique(tournament_id, team_id)
);

-- ============================================================
-- INDEXES
-- ============================================================
create index if not exists idx_deliveries_innings on deliveries(innings_id);
create index if not exists idx_deliveries_batter on deliveries(batter_id);
create index if not exists idx_deliveries_bowler on deliveries(bowler_id);
create index if not exists idx_batting_stats_tournament on batting_stats(tournament_id);
create index if not exists idx_bowling_stats_tournament on bowling_stats(tournament_id);
create index if not exists idx_matches_tournament on matches(tournament_id);
create index if not exists idx_players_team on players(team_id);

-- ============================================================
-- ENABLE ROW LEVEL SECURITY (open for now — lock down later)
-- ============================================================
alter table tournaments enable row level security;
alter table teams enable row level security;
alter table players enable row level security;
alter table matches enable row level security;
alter table innings enable row level security;
alter table deliveries enable row level security;
alter table batting_stats enable row level security;
alter table bowling_stats enable row level security;
alter table fielding_stats enable row level security;
alter table points_table enable row level security;

-- Allow full public access (you can restrict per role later)
create policy "public_all" on tournaments for all using (true) with check (true);
create policy "public_all" on teams for all using (true) with check (true);
create policy "public_all" on players for all using (true) with check (true);
create policy "public_all" on matches for all using (true) with check (true);
create policy "public_all" on innings for all using (true) with check (true);
create policy "public_all" on deliveries for all using (true) with check (true);
create policy "public_all" on batting_stats for all using (true) with check (true);
create policy "public_all" on bowling_stats for all using (true) with check (true);
create policy "public_all" on fielding_stats for all using (true) with check (true);
create policy "public_all" on points_table for all using (true) with check (true);
