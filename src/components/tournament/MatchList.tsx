import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Play } from "lucide-react";

const statusBadge: Record<string, string> = {
  scheduled: "bg-slate-100 text-slate-600",
  live: "bg-red-100 text-red-700 animate-pulse",
  completed: "bg-green-100 text-green-700",
  abandoned: "bg-orange-100 text-orange-700",
};

export async function MatchList({ tournamentId }: { tournamentId: string }) {
  const { data: matches } = await supabase
    .from("matches")
    .select("*, team1:teams!matches_team1_id_fkey(name), team2:teams!matches_team2_id_fkey(name)")
    .eq("tournament_id", tournamentId)
    .order("match_number");

  if (!matches?.length) {
    return <div className="bg-white rounded-xl border p-6 text-center text-slate-500 text-sm">No matches scheduled yet.</div>;
  }

  return (
    <div className="space-y-2">
      {matches.map((m) => (
        <div key={m.id} className="bg-white rounded-xl border p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs text-slate-400 mb-0.5">
              {m.match_number ? `Match #${m.match_number}` : ""} {m.match_type !== "league" ? `· ${m.match_type.replace("_", " ")}` : ""}
            </div>
            <div className="font-medium text-sm truncate">
              {(m.team1 as {name: string})?.name} <span className="text-slate-400">vs</span> {(m.team2 as {name: string})?.name}
            </div>
            {m.result_text && <div className="text-xs text-slate-500 mt-0.5">{m.result_text}</div>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge className={statusBadge[m.status] ?? "bg-slate-100"}>
              {m.status}
            </Badge>
            {m.status === "scheduled" && (
              <Link href={`/scoring/${m.id}`} className="flex items-center gap-1 text-xs bg-blue-600 text-white px-2 py-1 rounded-lg hover:bg-blue-700">
                <Play className="h-3 w-3" /> Score
              </Link>
            )}
            {m.status === "live" && (
              <Link href={`/scoring/${m.id}`} className="flex items-center gap-1 text-xs bg-red-600 text-white px-2 py-1 rounded-lg hover:bg-red-700">
                <Play className="h-3 w-3" /> Resume
              </Link>
            )}
            {m.status === "completed" && (
              <Link href={`/matches/${m.id}`} className="text-xs text-blue-600 hover:underline">
                View
              </Link>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
