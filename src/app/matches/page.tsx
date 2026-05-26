import { supabase } from "@/lib/supabase";
import { NavBar } from "@/components/layout/NavBar";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Play } from "lucide-react";

export const revalidate = 10;

const statusBadge: Record<string, string> = {
  scheduled: "bg-slate-100 text-slate-600",
  live: "bg-red-100 text-red-700",
  completed: "bg-green-100 text-green-700",
  abandoned: "bg-orange-100 text-orange-700",
};

interface MatchRow {
  id: string;
  status: string;
  result_text: string | null;
  team1: { name: string } | null;
  team2: { name: string } | null;
  tournament: { name: string } | null;
}

function MatchCard({ m }: { m: MatchRow }) {
  return (
    <div className="bg-white rounded-xl border p-4 flex items-center justify-between gap-2">
      <div className="min-w-0">
        <div className="text-xs text-slate-400 mb-0.5">{m.tournament?.name}</div>
        <div className="font-medium text-sm truncate">
          {m.team1?.name} vs {m.team2?.name}
        </div>
        {m.result_text && <div className="text-xs text-slate-500 mt-0.5">{m.result_text}</div>}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Badge className={statusBadge[m.status] ?? ""}>{m.status}</Badge>
        {(m.status === "scheduled" || m.status === "live") && (
          <Link href={`/scoring/${m.id}`} className="flex items-center gap-1 text-xs bg-blue-600 text-white px-2 py-1 rounded-lg hover:bg-blue-700">
            <Play className="h-3 w-3" /> {m.status === "live" ? "Resume" : "Score"}
          </Link>
        )}
        {m.status === "completed" && (
          <Link href={`/scoreboard/${m.id}`} className="text-xs text-blue-600 hover:underline">View</Link>
        )}
      </div>
    </div>
  );
}

export default async function MatchesPage() {
  const { data: matches } = await supabase
    .from("matches")
    .select("*, team1:teams!matches_team1_id_fkey(name), team2:teams!matches_team2_id_fkey(name), tournament:tournaments(name)")
    .order("scheduled_at", { ascending: false })
    .limit(50);

  const rows: MatchRow[] = (matches ?? []) as MatchRow[];
  const live = rows.filter((m) => m.status === "live");
  const upcoming = rows.filter((m) => m.status === "scheduled");
  const completed = rows.filter((m) => m.status === "completed");

  return (
    <div className="pb-24 max-w-lg mx-auto px-4 pt-6">
      <h1 className="text-xl font-bold mb-4">All Matches</h1>

      {live.length > 0 && (
        <section className="mb-4">
          <h2 className="text-xs font-semibold text-red-600 uppercase mb-2">Live</h2>
          <div className="space-y-2">{live.map((m) => <MatchCard key={m.id} m={m} />)}</div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section className="mb-4">
          <h2 className="text-xs font-semibold text-slate-500 uppercase mb-2">Upcoming</h2>
          <div className="space-y-2">{upcoming.map((m) => <MatchCard key={m.id} m={m} />)}</div>
        </section>
      )}

      {completed.length > 0 && (
        <section className="mb-4">
          <h2 className="text-xs font-semibold text-slate-500 uppercase mb-2">Completed</h2>
          <div className="space-y-2">{completed.map((m) => <MatchCard key={m.id} m={m} />)}</div>
        </section>
      )}

      {!matches?.length && (
        <div className="text-center text-slate-500 py-12">No matches yet.</div>
      )}

      <NavBar />
    </div>
  );
}
