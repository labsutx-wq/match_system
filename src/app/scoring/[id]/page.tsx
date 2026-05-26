import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { ScoringClient } from "@/components/scoring/ScoringClient";

async function getMatchData(id: string) {
  const [{ data: match }, { data: tournament }] = await Promise.all([
    supabase
      .from("matches")
      .select("*, team1:teams!matches_team1_id_fkey(*), team2:teams!matches_team2_id_fkey(*)")
      .eq("id", id)
      .single(),
    // will join after we get the match
    Promise.resolve({ data: null }),
  ]);
  if (!match) return null;

  const [{ data: t }, { data: players1 }, { data: players2 }] = await Promise.all([
    supabase.from("tournaments").select("*").eq("id", match.tournament_id).single(),
    supabase.from("players").select("*").eq("team_id", match.team1_id).order("full_name"),
    supabase.from("players").select("*").eq("team_id", match.team2_id).order("full_name"),
  ]);

  const { data: innings } = await supabase.from("innings").select("*").eq("match_id", id).order("innings_number");

  return { match, tournament: t, players1: players1 ?? [], players2: players2 ?? [], innings: innings ?? [] };
}

export default async function ScoringPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getMatchData(id);
  if (!data) return notFound();
  return <ScoringClient initialData={data} matchId={id} />;
}
