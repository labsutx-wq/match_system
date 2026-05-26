"use client";
import { ballsToOvers, currentRunRate, requiredRunRate } from "@/lib/cricket-utils";
import type { Innings, Match, Delivery } from "@/types/database";

interface Props {
  match: Match & { team1: { name: string; short_name: string | null }; team2: { name: string; short_name: string | null } };
  innings: Innings | null;
  innings1: Innings | null;
  target: number | null;
  runsNeeded: number | null;
  ballsLeft: number | null;
  overs: number;
  thisOverDeliveries: Delivery[];
}

function deliveryLabel(d: Delivery): string {
  if (d.is_wide) return "Wd";
  if (d.is_no_ball) return "Nb";
  if (d.is_wicket) return "W";
  if (d.is_six) return "6";
  if (d.is_four) return "4";
  return String(d.runs_batter);
}

function deliveryColor(d: Delivery): string {
  if (d.is_wicket) return "bg-red-600";
  if (d.is_six) return "bg-purple-600";
  if (d.is_four) return "bg-blue-600";
  if (d.is_wide || d.is_no_ball) return "bg-amber-600";
  return "bg-slate-600";
}

export function ScoreboardHeader({ match, innings, innings1, target, runsNeeded, ballsLeft, overs, thisOverDeliveries }: Props) {
  const battingTeamName = innings
    ? (innings.batting_team_id === match.team1_id ? match.team1.short_name ?? match.team1.name : match.team2.short_name ?? match.team2.name)
    : match.team1.name;

  const ballsFaced = innings
    ? Math.floor(innings.total_overs) * 6 + Math.round((innings.total_overs % 1) * 10)
    : 0;

  const rrr = target && ballsLeft && runsNeeded
    ? requiredRunRate(target, target - runsNeeded, ballsLeft)
    : null;

  const crr = innings ? currentRunRate(innings.total_runs, ballsFaced) : "0.00";

  return (
    <div className="bg-slate-900 px-4 pt-4 pb-2">
      {/* Match title */}
      <div className="text-center text-slate-400 text-xs mb-2">
        {match.team1.name} vs {match.team2.name}
        {match.match_type !== "league" && <span className="ml-1 text-amber-400">· {match.match_type.replace("_", " ")}</span>}
      </div>

      {/* Main score */}
      {innings ? (
        <div className="text-center">
          <div className="text-4xl font-bold tracking-tight">
            {innings.total_runs}<span className="text-slate-400">/{innings.total_wickets}</span>
          </div>
          <div className="text-slate-300 text-lg">
            {ballsToOvers(ballsFaced)} <span className="text-slate-500 text-sm">/ {overs} overs</span>
          </div>
          <div className="text-xs text-slate-400 mt-0.5">{battingTeamName} batting · CRR: {crr}</div>

          {/* Target chase info */}
          {target && runsNeeded !== null && ballsLeft !== null && (
            <div className="mt-2 bg-slate-800 rounded-xl px-4 py-2 text-sm">
              <span className="text-amber-400 font-semibold">Target: {target}</span>
              {" · "}
              <span>Need {runsNeeded} off {ballsLeft} balls</span>
              {rrr && <span className="text-slate-400"> · RRR: {rrr}</span>}
            </div>
          )}

          {/* Innings 1 score if in innings 2 */}
          {innings1 && target && (
            <div className="text-xs text-slate-500 mt-1">
              1st Innings: {innings.bowling_team_id === match.team1_id ? match.team1.short_name ?? match.team1.name : match.team2.short_name ?? match.team2.name}{" "}
              {innings1.total_runs}/{innings1.total_wickets}
            </div>
          )}
        </div>
      ) : (
        <div className="text-center text-slate-400 text-2xl font-bold">— / —</div>
      )}

      {/* This over */}
      {thisOverDeliveries.length > 0 && (
        <div className="flex items-center gap-1.5 justify-center mt-3">
          <span className="text-xs text-slate-500">This over:</span>
          {thisOverDeliveries.map((d, i) => (
            <span key={i} className={`${deliveryColor(d)} text-white text-xs font-bold w-7 h-7 rounded-full flex items-center justify-center`}>
              {deliveryLabel(d)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
