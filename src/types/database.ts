export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export interface Database {
  public: {
    Tables: {
      tournaments: { Row: Tournament; Insert: TournamentInsert; Update: Partial<TournamentInsert> };
      teams: { Row: Team; Insert: TeamInsert; Update: Partial<TeamInsert> };
      players: { Row: Player; Insert: PlayerInsert; Update: Partial<PlayerInsert> };
      matches: { Row: Match; Insert: MatchInsert; Update: Partial<MatchInsert> };
      innings: { Row: Innings; Insert: InningsInsert; Update: Partial<InningsInsert> };
      deliveries: { Row: Delivery; Insert: DeliveryInsert; Update: Partial<DeliveryInsert> };
      batting_stats: { Row: BattingStats; Insert: BattingStatsInsert; Update: Partial<BattingStatsInsert> };
      bowling_stats: { Row: BowlingStats; Insert: BowlingStatsInsert; Update: Partial<BowlingStatsInsert> };
      fielding_stats: { Row: FieldingStats; Insert: FieldingStatsInsert; Update: Partial<FieldingStatsInsert> };
      points_table: { Row: PointsTableRow; Insert: PointsTableInsert; Update: Partial<PointsTableInsert> };
    };
  };
}

export interface Tournament {
  id: string;
  name: string;
  category: string;
  start_date: string;
  end_date: string;
  overs_per_innings: number;
  win_points: number;
  tie_points: number;
  loss_points: number;
  status: "upcoming" | "active" | "completed";
  created_at: string;
}
export type TournamentInsert = Omit<Tournament, "id" | "created_at">;

export interface Team {
  id: string;
  tournament_id: string;
  name: string;
  short_name: string | null;
  captain_name: string | null;
  contact_phone: string | null;
  logo_url: string | null;
  created_at: string;
}
export type TeamInsert = Omit<Team, "id" | "created_at">;

export interface Player {
  id: string;
  team_id: string;
  tournament_id: string;
  full_name: string;
  jersey_number: number | null;
  batting_style: string | null;
  bowling_style: string | null;
  age_group: string | null;
  photo_url: string | null;
  created_at: string;
}
export type PlayerInsert = Omit<Player, "id" | "created_at">;

export interface Match {
  id: string;
  tournament_id: string;
  match_number: number | null;
  match_type: "league" | "quarter_final" | "semi_final" | "final";
  team1_id: string;
  team2_id: string;
  toss_winner_id: string | null;
  toss_decision: "bat" | "field" | null;
  venue: string | null;
  scheduled_at: string | null;
  status: "scheduled" | "live" | "completed" | "abandoned";
  result_text: string | null;
  winner_id: string | null;
  created_at: string;
}
export type MatchInsert = Omit<Match, "id" | "created_at">;

export interface Innings {
  id: string;
  match_id: string;
  innings_number: number;
  batting_team_id: string;
  bowling_team_id: string;
  total_runs: number;
  total_wickets: number;
  total_overs: number;
  extras: number;
  wides: number;
  no_balls: number;
  byes: number;
  leg_byes: number;
  target: number | null;
  status: "in_progress" | "completed";
  created_at: string;
}
export type InningsInsert = Omit<Innings, "id" | "created_at">;

export interface Delivery {
  id: string;
  innings_id: string;
  over_number: number;
  ball_number: number;
  batter_id: string | null;
  bowler_id: string | null;
  runs_batter: number;
  runs_extras: number;
  total_runs: number;
  is_wide: boolean;
  is_no_ball: boolean;
  is_bye: boolean;
  is_leg_bye: boolean;
  is_wicket: boolean;
  wicket_type: string | null;
  dismissed_player_id: string | null;
  fielder_id: string | null;
  is_four: boolean;
  is_six: boolean;
  created_at: string;
}
export type DeliveryInsert = Omit<Delivery, "id" | "created_at">;

export interface BattingStats {
  id: string;
  innings_id: string;
  player_id: string;
  match_id: string;
  tournament_id: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  is_out: boolean;
  dismissal_type: string | null;
  bowler_id: string | null;
  fielder_id: string | null;
  batting_position: number | null;
  created_at: string;
}
export type BattingStatsInsert = Omit<BattingStats, "id" | "created_at">;

export interface BowlingStats {
  id: string;
  innings_id: string;
  player_id: string;
  match_id: string;
  tournament_id: string;
  overs: number;
  balls_bowled: number;
  maidens: number;
  runs_conceded: number;
  wickets: number;
  wides: number;
  no_balls: number;
  created_at: string;
}
export type BowlingStatsInsert = Omit<BowlingStats, "id" | "created_at">;

export interface FieldingStats {
  id: string;
  match_id: string;
  tournament_id: string;
  player_id: string;
  catches: number;
  run_outs: number;
  stumpings: number;
  created_at: string;
}
export type FieldingStatsInsert = Omit<FieldingStats, "id" | "created_at">;

export interface PointsTableRow {
  id: string;
  tournament_id: string;
  team_id: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  abandoned: number;
  points: number;
  runs_scored: number;
  overs_faced: number;
  runs_conceded: number;
  overs_bowled: number;
  nrr: number;
  updated_at: string;
}
export type PointsTableInsert = Omit<PointsTableRow, "id" | "updated_at">;
