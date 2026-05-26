import { supabase } from "@/lib/supabase";
import { NavBar } from "@/components/layout/NavBar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { PointsTableView } from "@/components/tournament/PointsTableView";
import { MatchList } from "@/components/tournament/MatchList";
import { notFound } from "next/navigation";

export const revalidate = 10;

async function getTournamentData(id: string) {
  const [{ data: tournament }, { data: teams }, { data: points }] = await Promise.all([
    supabase.from("tournaments").select("*").eq("id", id).single(),
    supabase.from("teams").select("*").eq("tournament_id", id).order("name"),
    supabase
      .from("points_table")
      .select("*, team:teams(name, short_name)")
      .eq("tournament_id", id)
      .order("points", { ascending: false })
      .order("nrr", { ascending: false }),
  ]);
  return { tournament, teams: teams ?? [], points: points ?? [] };
}

export default async function TournamentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { tournament, teams, points } = await getTournamentData(id);
  if (!tournament) return notFound();

  const statusColor = { upcoming: "bg-slate-100 text-slate-700", active: "bg-green-100 text-green-700", completed: "bg-blue-100 text-blue-700" };

  return (
    <div className="pb-24 max-w-lg mx-auto px-4 pt-6">
      <Link href="/" className="flex items-center gap-1 text-sm text-slate-500 mb-4 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" /> Home
      </Link>

      <div className="mb-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold">{tournament.name}</h1>
            <p className="text-slate-500 text-sm">{tournament.category} · {tournament.overs_per_innings} overs</p>
          </div>
          <Badge className={statusColor[tournament.status as keyof typeof statusColor]}>
            {tournament.status}
          </Badge>
        </div>
      </div>

      <Tabs defaultValue="points">
        <TabsList className="w-full">
          <TabsTrigger value="points" className="flex-1">Points Table</TabsTrigger>
          <TabsTrigger value="matches" className="flex-1">Matches</TabsTrigger>
          <TabsTrigger value="teams" className="flex-1">Teams</TabsTrigger>
        </TabsList>

        <TabsContent value="points" className="mt-3">
          <PointsTableView points={points} />
        </TabsContent>

        <TabsContent value="matches" className="mt-3">
          <div className="flex justify-end mb-2">
            <Link
              href={`/admin/matches/new?tournament_id=${id}`}
              className="flex items-center gap-1 text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> Add Match
            </Link>
          </div>
          <MatchList tournamentId={id} />
        </TabsContent>

        <TabsContent value="teams" className="mt-3">
          <div className="flex justify-end mb-2">
            <Link
              href={`/admin/teams/new?tournament_id=${id}`}
              className="flex items-center gap-1 text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> Add Team
            </Link>
          </div>
          <div className="space-y-2">
            {teams.length === 0 ? (
              <Card><CardContent className="py-6 text-center text-slate-500 text-sm">No teams yet.</CardContent></Card>
            ) : teams.map((team) => (
              <Card key={team.id}>
                <CardContent className="py-3 px-4 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{team.name}</div>
                    {team.captain_name && <div className="text-xs text-slate-500">Captain: {team.captain_name}</div>}
                  </div>
                  <Link href={`/admin/players/new?team_id=${team.id}&tournament_id=${id}`} className="text-xs text-blue-600 hover:underline">
                    + Players
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <NavBar />
    </div>
  );
}
