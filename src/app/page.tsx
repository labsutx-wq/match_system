import Link from "next/link";
import { NavBar } from "@/components/layout/NavBar";
import { Trophy, Zap, BarChart3, Wifi } from "lucide-react";
import { supabase } from "@/lib/supabase";

async function getDashboardData() {
  try {
    const [{ data: tournaments }, { data: matches }] = await Promise.all([
      supabase.from("tournaments").select("*").eq("status", "active").order("start_date"),
      supabase.from("matches").select("*, team1:teams!matches_team1_id_fkey(name), team2:teams!matches_team2_id_fkey(name)").eq("status", "live").limit(5),
    ]);
    return { tournaments: tournaments ?? [], liveMatches: matches ?? [] };
  } catch {
    return { tournaments: [], liveMatches: [] };
  }
}

export default async function HomePage() {
  const { tournaments, liveMatches } = await getDashboardData();

  return (
    <div className="pb-20">
      {/* Header */}
      <div className="bg-gradient-to-br from-blue-900 to-blue-700 text-white px-4 pt-8 pb-10">
        <div className="max-w-lg mx-auto">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Trophy className="h-7 w-7 text-yellow-400" />
            Cricket Tournament Manager
          </h1>
          <p className="text-blue-200 mt-1 text-sm">Live scoring · Points table · Stats</p>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 -mt-4 space-y-4">
        {/* Live Matches */}
        {liveMatches.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 text-red-500" /> Live Now
            </h2>
            <div className="space-y-2">
              {liveMatches.map((m: Record<string, unknown>) => (
                <Link
                  key={m.id as string}
                  href={`/scoreboard/${m.id}`}
                  className="block bg-white rounded-xl border border-red-100 p-4 shadow-sm hover:shadow-md transition"
                >
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-sm">
                      {(m.team1 as {name: string})?.name} vs {(m.team2 as {name: string})?.name}
                    </div>
                    <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded-full font-medium animate-pulse">
                      LIVE
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Active Tournaments */}
        <section>
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-2">
            Active Tournaments
          </h2>
          {tournaments.length === 0 ? (
            <div className="bg-white rounded-xl border p-6 text-center text-slate-500 text-sm">
              No active tournaments.{" "}
              <Link href="/admin/tournaments/new" className="text-blue-600 font-medium">
                Create one
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {tournaments.map((t: Record<string, unknown>) => (
                <Link
                  key={t.id as string}
                  href={`/tournaments/${t.id}`}
                  className="block bg-white rounded-xl border p-4 shadow-sm hover:shadow-md transition"
                >
                  <div className="font-semibold">{t.name as string}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {t.category as string} · {t.overs_per_innings as number} overs
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Quick Actions */}
        <section>
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-2">
            Quick Actions
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <Link href="/admin/tournaments/new" className="bg-white rounded-xl border p-4 text-center shadow-sm hover:shadow-md transition">
              <Trophy className="h-6 w-6 text-blue-600 mx-auto mb-1" />
              <div className="text-sm font-medium">New Tournament</div>
            </Link>
            <Link href="/matches" className="bg-white rounded-xl border p-4 text-center shadow-sm hover:shadow-md transition">
              <BarChart3 className="h-6 w-6 text-green-600 mx-auto mb-1" />
              <div className="text-sm font-medium">All Matches</div>
            </Link>
          </div>
        </section>

        {/* PWA tip */}
        <div className="bg-blue-50 rounded-xl border border-blue-100 p-3 flex gap-2 items-start text-xs text-blue-800">
          <Wifi className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
          <span>
            <strong>Works offline.</strong> Install this app on your phone — scoring works even without internet and syncs automatically.
          </span>
        </div>
      </div>

      <NavBar />
    </div>
  );
}
