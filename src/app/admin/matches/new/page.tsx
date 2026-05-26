"use client";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { NavBar } from "@/components/layout/NavBar";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { Team } from "@/types/database";

function NewMatchForm() {
  const router = useRouter();
  const params = useSearchParams();
  const tournamentId = params.get("tournament_id") ?? "";
  const [loading, setLoading] = useState(false);
  const [teams, setTeams] = useState<Team[]>([]);
  const [form, setForm] = useState({
    team1_id: "", team2_id: "", match_type: "league",
    match_number: "", venue: "", scheduled_at: "",
  });
  const set = (k: string, v: string | null) => setForm((f) => ({ ...f, [k]: v ?? "" }));

  useEffect(() => {
    if (!tournamentId) return;
    supabase.from("teams").select("*").eq("tournament_id", tournamentId).order("name").then(({ data }) => setTeams(data ?? []));
  }, [tournamentId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!tournamentId || !form.team1_id || !form.team2_id) { toast.error("Select both teams"); return; }
    if (form.team1_id === form.team2_id) { toast.error("Teams must be different"); return; }
    setLoading(true);
    const { data, error } = await supabase.from("matches").insert({
      tournament_id: tournamentId,
      team1_id: form.team1_id,
      team2_id: form.team2_id,
      match_type: form.match_type as "league" | "quarter_final" | "semi_final" | "final",
      match_number: form.match_number ? parseInt(form.match_number) : null,
      venue: form.venue || null,
      scheduled_at: form.scheduled_at ? new Date(form.scheduled_at).toISOString() : null,
      status: "scheduled",
      toss_winner_id: null, toss_decision: null, result_text: null, winner_id: null,
    }).select().single();
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Match scheduled!");
    router.push(`/tournaments/${tournamentId}`);
  }

  return (
    <div className="pb-24 max-w-lg mx-auto px-4 pt-6">
      <Link href={tournamentId ? `/tournaments/${tournamentId}` : "/"} className="flex items-center gap-1 text-sm text-slate-500 mb-4 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>
      <Card>
        <CardHeader><CardTitle>Schedule Match</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Match Type</Label>
              <Select value={form.match_type} onValueChange={(v) => set("match_type", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="league">League</SelectItem>
                  <SelectItem value="quarter_final">Quarter Final</SelectItem>
                  <SelectItem value="semi_final">Semi Final</SelectItem>
                  <SelectItem value="final">Final</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Team 1 *</Label>
                <Select value={form.team1_id} onValueChange={(v) => set("team1_id", v)}>
                  <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
                  <SelectContent>
                    {teams.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Team 2 *</Label>
                <Select value={form.team2_id} onValueChange={(v) => set("team2_id", v)}>
                  <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
                  <SelectContent>
                    {teams.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Match #</Label><Input type="number" value={form.match_number} onChange={(e) => set("match_number", e.target.value)} /></div>
              <div><Label>Venue</Label><Input value={form.venue} onChange={(e) => set("venue", e.target.value)} placeholder="Ground name" /></div>
            </div>
            <div><Label>Date & Time</Label><Input type="datetime-local" value={form.scheduled_at} onChange={(e) => set("scheduled_at", e.target.value)} /></div>
            <Button type="submit" disabled={loading || teams.length < 2} className="w-full">
              {loading ? "Scheduling…" : "Schedule Match"}
            </Button>
            {teams.length < 2 && <p className="text-xs text-amber-600 text-center">Add at least 2 teams first.</p>}
          </form>
        </CardContent>
      </Card>
      <NavBar />
    </div>
  );
}

export default function NewMatchPage() {
  return <Suspense><NewMatchForm /></Suspense>;
}
