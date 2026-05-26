import { supabase } from "@/lib/supabase";
import { NavBar } from "@/components/layout/NavBar";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Plus, Trophy } from "lucide-react";
import { format } from "date-fns";

export const revalidate = 30;

export default async function TournamentsPage() {
  const { data: tournaments } = await supabase
    .from("tournaments")
    .select("*")
    .order("start_date", { ascending: false });

  const statusColor: Record<string, string> = {
    upcoming: "bg-slate-100 text-slate-600",
    active: "bg-green-100 text-green-700",
    completed: "bg-blue-100 text-blue-700",
  };

  return (
    <div className="pb-24 max-w-lg mx-auto px-4 pt-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Tournaments</h1>
        <Link href="/admin/tournaments/new" className="flex items-center gap-1 text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700">
          <Plus className="h-4 w-4" /> New
        </Link>
      </div>

      {!tournaments?.length ? (
        <div className="text-center py-12">
          <Trophy className="h-12 w-12 text-slate-200 mx-auto mb-3" />
          <p className="text-slate-500 mb-4">No tournaments yet.</p>
          <Link href="/admin/tournaments/new" className="text-blue-600 font-medium hover:underline">Create your first tournament</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {tournaments.map((t) => (
            <Link key={t.id} href={`/tournaments/${t.id}`} className="block bg-white rounded-xl border p-4 shadow-sm hover:shadow-md transition">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold">{t.name}</div>
                  <div className="text-sm text-slate-500 mt-0.5">{t.category} · {t.overs_per_innings} overs</div>
                  <div className="text-xs text-slate-400 mt-1">
                    {format(new Date(t.start_date), "d MMM")} – {format(new Date(t.end_date), "d MMM yyyy")}
                  </div>
                </div>
                <Badge className={statusColor[t.status]}>{t.status}</Badge>
              </div>
            </Link>
          ))}
        </div>
      )}

      <NavBar />
    </div>
  );
}
