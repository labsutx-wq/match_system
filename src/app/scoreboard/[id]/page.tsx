import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { ballsToOvers, currentRunRate, requiredRunRate } from "@/lib/cricket-utils";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { RefreshCw } from "lucide-react";

export const revalidate = 5;

async function getScoreboardData(id: string) {
  const { data: match } = await supabase
    .from("matches")
    .select("*, team1:teams!matches_team1_id_fkey(name, short_name), team2:teams!matches_team2_id_fkey(name, short_name), tournament:tournaments(name, overs_per_innings)")
    .eq("id", id).single();
  if (!match) return null;

  const { data: allInnings } = await supabase.from("innings").select("*").eq("match_id", id).order("innings_number");
  const innings1 = allInnings?.[0] ?? null;
  const innings2 = allInnings?.[1] ?? null;
  const active = innings2?.status === "in_progress" ? innings2 : innings1;

  const { data: batting } = active
    ? await supabase.from("batting_stats").select("*, player:players(full_name)").eq("innings_id", active.id).order("batting_position")
    : { data: [] };
  const { data: bowling } = active
    ? await supabase.from("bowling_stats").select("*, player:players(full_name)").eq("innings_id", active.id).order("wickets", { ascending: false })
    : { data: [] };

  return { match, innings1, innings2, active, batting: batting ?? [], bowling: bowling ?? [] };
}

export default async function ScoreboardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getScoreboardData(id);
  if (!data) return notFound();
  const { match, innings1, innings2, active, batting, bowling } = data;

  const overs = (match.tournament as { overs_per_innings: number }).overs_per_innings;
  const t1 = match.team1 as { name: string; short_name: string | null };
  const t2 = match.team2 as { name: string; short_name: string | null };

  const ballsFaced = active
    ? Math.floor(active.total_overs) * 6 + Math.round((active.total_overs % 1) * 10)
    : 0;
  const crr = active ? currentRunRate(active.total_runs, ballsFaced) : "0.00";
  const target = innings2?.target ?? null;
  const runsNeeded = target ? target - (innings2?.total_runs ?? 0) : null;
  const ballsLeft = innings2?.status === "in_progress" ? overs * 6 - ballsFaced : null;
  const rrr = target && ballsLeft && runsNeeded ? requiredRunRate(target, target - runsNeeded, ballsLeft) : null;

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* Header */}
      <div className="bg-slate-800 px-4 py-3 flex items-center justify-between">
        <Link href={`/tournaments/${match.tournament_id}`} className="text-slate-400 text-sm hover:text-white">← Back</Link>
        <div className="text-sm font-medium">{(match.tournament as { name: string }).name}</div>
        <div className="flex items-center gap-1 text-xs text-slate-400">
          <RefreshCw className="h-3 w-3" /> Live
        </div>
      </div>

      {/* Score */}
      <div className="px-4 py-6 text-center">
        <div className="text-slate-400 text-sm mb-1">{t1.name} vs {t2.name}</div>
        {active ? (
          <>
            <div className="text-6xl font-black tracking-tight">
              {active.total_runs}<span className="text-slate-500">/{active.total_wickets}</span>
            </div>
            <div className="text-2xl text-slate-300 mt-1">{ballsToOvers(ballsFaced)} / {overs} ov</div>
            <div className="text-slate-400 text-sm mt-1">CRR: {crr}</div>
            {target && runsNeeded !== null && ballsLeft !== null && (
              <div className="mt-3 inline-block bg-amber-700 rounded-xl px-4 py-2 text-sm">
                Target {target} · Need {runsNeeded} off {ballsLeft} balls · RRR: {rrr}
              </div>
            )}
            {innings1 && innings2?.status === "in_progress" && (
              <div className="text-xs text-slate-500 mt-2">
                {t1.short_name ?? t1.name} 1st innings: {innings1.total_runs}/{innings1.total_wickets}
              </div>
            )}
          </>
        ) : (
          <div className="text-2xl text-slate-400">Match not started</div>
        )}
      </div>

      {/* Batting */}
      {batting.length > 0 && (
        <div className="px-4 mb-4">
          <div className="text-xs font-semibold text-slate-400 uppercase mb-2">Batting</div>
          <div className="bg-slate-800 rounded-xl overflow-hidden">
            <div className="grid grid-cols-[1fr_2.5rem_2.5rem_2rem_2rem_3.5rem] text-xs text-slate-500 px-3 py-1.5 border-b border-slate-700">
              <span>Batter</span><span className="text-right">R</span><span className="text-right">B</span>
              <span className="text-right">4s</span><span className="text-right">6s</span><span className="text-right">SR</span>
            </div>
            {(batting as Record<string, unknown>[]).map((b) => (
              <div key={b.id as string} className="grid grid-cols-[1fr_2.5rem_2.5rem_2rem_2rem_3.5rem] px-3 py-2 text-sm border-b border-slate-700 last:border-0">
                <div className="font-medium text-xs">{(b.player as { full_name: string } | null)?.full_name ?? "—"}{!b.is_out ? " *" : ""}</div>
                <div className="text-right font-bold">{b.runs as number}</div>
                <div className="text-right text-slate-400">{b.balls as number}</div>
                <div className="text-right text-slate-400">{b.fours as number}</div>
                <div className="text-right text-slate-400">{b.sixes as number}</div>
                <div className="text-right text-slate-400 text-xs">{((b.runs as number) / ((b.balls as number) || 1) * 100).toFixed(0)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bowling */}
      {bowling.length > 0 && (
        <div className="px-4 mb-4">
          <div className="text-xs font-semibold text-slate-400 uppercase mb-2">Bowling</div>
          <div className="bg-slate-800 rounded-xl overflow-hidden">
            <div className="grid grid-cols-[1fr_2.5rem_2.5rem_2rem_3rem] text-xs text-slate-500 px-3 py-1.5 border-b border-slate-700">
              <span>Bowler</span><span className="text-right">O</span><span className="text-right">R</span>
              <span className="text-right">W</span><span className="text-right">Econ</span>
            </div>
            {(bowling as Record<string, unknown>[]).map((b) => (
              <div key={b.id as string} className="grid grid-cols-[1fr_2.5rem_2.5rem_2rem_3rem] px-3 py-2 text-sm border-b border-slate-700 last:border-0">
                <div className="font-medium text-xs">{(b.player as { full_name: string } | null)?.full_name ?? "—"}</div>
                <div className="text-right text-slate-300">{ballsToOvers(b.balls_bowled as number)}</div>
                <div className="text-right">{b.runs_conceded as number}</div>
                <div className="text-right font-bold text-red-400">{b.wickets as number}</div>
                <div className="text-right text-slate-400 text-xs">{((b.runs_conceded as number) / ((b.balls_bowled as number) || 6) * 6).toFixed(2)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {match.status === "completed" && match.result_text && (
        <div className="mx-4 bg-green-800 rounded-xl p-4 text-center font-semibold">
          {match.result_text}
        </div>
      )}
    </div>
  );
}
