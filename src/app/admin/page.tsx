import { NavBar } from "@/components/layout/NavBar";
import Link from "next/link";
import { Trophy, Users, UserCheck, Calendar, BarChart3 } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default async function AdminPage() {
  const [{ count: tCount }, { count: teamCount }, { count: playerCount }, { count: matchCount }] = await Promise.all([
    supabase.from("tournaments").select("*", { count: "exact", head: true }),
    supabase.from("teams").select("*", { count: "exact", head: true }),
    supabase.from("players").select("*", { count: "exact", head: true }),
    supabase.from("matches").select("*", { count: "exact", head: true }),
  ]);

  const stats = [
    { label: "Tournaments", value: tCount ?? 0, icon: Trophy, color: "text-yellow-600" },
    { label: "Teams", value: teamCount ?? 0, icon: Users, color: "text-blue-600" },
    { label: "Players", value: playerCount ?? 0, icon: UserCheck, color: "text-green-600" },
    { label: "Matches", value: matchCount ?? 0, icon: Calendar, color: "text-purple-600" },
  ];

  const actions = [
    { href: "/admin/tournaments/new", label: "New Tournament", icon: Trophy, desc: "Create a new tournament" },
    { href: "/admin/teams/new", label: "Add Team", icon: Users, desc: "Add a team to a tournament" },
    { href: "/admin/players/new", label: "Add Players", icon: UserCheck, desc: "Register players" },
    { href: "/admin/matches/new", label: "Schedule Match", icon: Calendar, desc: "Create a fixture" },
  ];

  return (
    <div className="pb-24 max-w-lg mx-auto px-4 pt-6">
      <h1 className="text-xl font-bold mb-4">Admin Panel</h1>

      {/* Stats overview */}
      <div className="grid grid-cols-4 gap-2 mb-6">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl border p-3 text-center">
            <Icon className={`h-5 w-5 ${color} mx-auto mb-1`} />
            <div className="text-xl font-bold">{value}</div>
            <div className="text-xs text-slate-500">{label}</div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="space-y-2">
        {actions.map(({ href, label, icon: Icon, desc }) => (
          <Link key={href} href={href} className="flex items-center gap-4 bg-white rounded-xl border p-4 hover:shadow-md transition">
            <div className="bg-blue-50 p-2.5 rounded-xl">
              <Icon className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <div className="font-medium">{label}</div>
              <div className="text-xs text-slate-500">{desc}</div>
            </div>
          </Link>
        ))}
      </div>

      <NavBar />
    </div>
  );
}
