import { supabase } from "@/lib/supabase";
import { NavBar } from "@/components/layout/NavBar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { calcStrikeRate, calcEconomy, ballsToOvers } from "@/lib/cricket-utils";

export const revalidate = 30;

async function getBattingLeaderboard() {
  const { data } = await supabase
    .from("batting_stats")
    .select("*, player:players(full_name, team:teams(name, short_name))")
    .order("runs", { ascending: false })
    .limit(20);
  return data ?? [];
}

async function getBowlingLeaderboard() {
  const { data } = await supabase
    .from("bowling_stats")
    .select("*, player:players(full_name, team:teams(name, short_name))")
    .order("wickets", { ascending: false })
    .order("runs_conceded", { ascending: true })
    .limit(20);
  return data ?? [];
}

export default async function StatsPage() {
  const [batting, bowling] = await Promise.all([getBattingLeaderboard(), getBowlingLeaderboard()]);

  return (
    <div className="pb-24 max-w-lg mx-auto px-4 pt-6">
      <h1 className="text-xl font-bold mb-4">Tournament Statistics</h1>

      <Tabs defaultValue="batting">
        <TabsList className="w-full">
          <TabsTrigger value="batting" className="flex-1">Top Batters</TabsTrigger>
          <TabsTrigger value="bowling" className="flex-1">Top Bowlers</TabsTrigger>
        </TabsList>

        <TabsContent value="batting" className="mt-3">
          <div className="bg-white rounded-xl border overflow-hidden">
            <div className="grid grid-cols-[2rem_1fr_2.5rem_3rem_3rem_3.5rem] text-xs font-semibold text-slate-500 px-3 py-2 bg-slate-50 border-b">
              <span>#</span><span>Player</span><span className="text-right">R</span>
              <span className="text-right">B</span><span className="text-right">4s/6s</span>
              <span className="text-right">SR</span>
            </div>
            {batting.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">No batting stats yet.</div>
            ) : batting.map((s: Record<string, unknown>, i: number) => {
              const player = s.player as { full_name: string; team: { name: string; short_name: string | null } | null } | null;
              return (
                <div key={s.id as string} className={`grid grid-cols-[2rem_1fr_2.5rem_3rem_3rem_3.5rem] px-3 py-2.5 text-sm border-b last:border-0 ${i === 0 ? "bg-yellow-50" : ""}`}>
                  <span className="text-slate-400 text-xs">{i + 1}</span>
                  <div>
                    <div className="font-medium text-xs leading-tight">{player?.full_name ?? "—"}</div>
                    <div className="text-xs text-slate-400">{player?.team?.short_name ?? player?.team?.name}</div>
                  </div>
                  <span className="text-right font-bold text-blue-700">{s.runs as number}</span>
                  <span className="text-right text-slate-600">{s.balls as number}</span>
                  <span className="text-right text-slate-600">{s.fours as number}/{s.sixes as number}</span>
                  <span className="text-right text-xs text-slate-500">{calcStrikeRate(s.runs as number, s.balls as number)}</span>
                </div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="bowling" className="mt-3">
          <div className="bg-white rounded-xl border overflow-hidden">
            <div className="grid grid-cols-[2rem_1fr_2rem_3rem_2.5rem_3rem] text-xs font-semibold text-slate-500 px-3 py-2 bg-slate-50 border-b">
              <span>#</span><span>Player</span><span className="text-right">W</span>
              <span className="text-right">Runs</span><span className="text-right">O</span>
              <span className="text-right">Econ</span>
            </div>
            {bowling.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">No bowling stats yet.</div>
            ) : bowling.map((s: Record<string, unknown>, i: number) => {
              const player = s.player as { full_name: string; team: { name: string; short_name: string | null } | null } | null;
              return (
                <div key={s.id as string} className={`grid grid-cols-[2rem_1fr_2rem_3rem_2.5rem_3rem] px-3 py-2.5 text-sm border-b last:border-0 ${i === 0 ? "bg-yellow-50" : ""}`}>
                  <span className="text-slate-400 text-xs">{i + 1}</span>
                  <div>
                    <div className="font-medium text-xs leading-tight">{player?.full_name ?? "—"}</div>
                    <div className="text-xs text-slate-400">{player?.team?.short_name ?? player?.team?.name}</div>
                  </div>
                  <span className="text-right font-bold text-red-700">{s.wickets as number}</span>
                  <span className="text-right text-slate-600">{s.runs_conceded as number}</span>
                  <span className="text-right text-slate-600 text-xs">{ballsToOvers(s.balls_bowled as number)}</span>
                  <span className="text-right text-xs text-slate-500">{calcEconomy(s.runs_conceded as number, s.balls_bowled as number)}</span>
                </div>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      <NavBar />
    </div>
  );
}
