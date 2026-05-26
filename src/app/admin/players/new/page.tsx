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
import { ArrowLeft, Plus } from "lucide-react";
import Link from "next/link";
import type { Player } from "@/types/database";

function NewPlayerForm() {
  const router = useRouter();
  const params = useSearchParams();
  const teamId = params.get("team_id") ?? "";
  const tournamentId = params.get("tournament_id") ?? "";
  const [loading, setLoading] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [form, setForm] = useState({ full_name: "", jersey_number: "", batting_style: "right-hand", bowling_style: "", age_group: "" });
  const set = (k: string, v: string | null) => setForm((f) => ({ ...f, [k]: v ?? "" }));

  useEffect(() => {
    if (!teamId) return;
    supabase.from("players").select("*").eq("team_id", teamId).order("jersey_number").then(({ data }) => setPlayers(data ?? []));
  }, [teamId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!teamId || !tournamentId) { toast.error("Missing team or tournament"); return; }
    setLoading(true);
    const { error } = await supabase.from("players").insert({
      team_id: teamId,
      tournament_id: tournamentId,
      full_name: form.full_name,
      jersey_number: form.jersey_number ? parseInt(form.jersey_number) : null,
      batting_style: form.batting_style,
      bowling_style: form.bowling_style || null,
      age_group: form.age_group || null,
      photo_url: null,
    });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Player added!");
    setForm({ full_name: "", jersey_number: "", batting_style: "right-hand", bowling_style: "", age_group: "" });
    const { data } = await supabase.from("players").select("*").eq("team_id", teamId).order("jersey_number");
    setPlayers(data ?? []);
  }

  return (
    <div className="pb-24 max-w-lg mx-auto px-4 pt-6">
      <Link href={tournamentId ? `/tournaments/${tournamentId}` : "/"} className="flex items-center gap-1 text-sm text-slate-500 mb-4 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" /> Back to Tournament
      </Link>

      <Card className="mb-4">
        <CardHeader><CardTitle className="flex items-center gap-2"><Plus className="h-5 w-5" /> Add Player</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div><Label>Full Name *</Label><Input required value={form.full_name} onChange={(e) => set("full_name", e.target.value)} placeholder="Player name" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Jersey #</Label><Input type="number" value={form.jersey_number} onChange={(e) => set("jersey_number", e.target.value)} /></div>
              <div><Label>Age Group</Label><Input value={form.age_group} onChange={(e) => set("age_group", e.target.value)} placeholder="U45, O45…" /></div>
            </div>
            <div>
              <Label>Batting Style</Label>
              <Select value={form.batting_style} onValueChange={(v) => set("batting_style", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="right-hand">Right Hand</SelectItem>
                  <SelectItem value="left-hand">Left Hand</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Bowling Style</Label><Input value={form.bowling_style} onChange={(e) => set("bowling_style", e.target.value)} placeholder="Fast / Medium / Spin" /></div>
            <Button type="submit" disabled={loading} className="w-full">{loading ? "Adding…" : "Add Player"}</Button>
          </form>
        </CardContent>
      </Card>

      {players.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Added Players ({players.length})</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {players.map((p) => (
                <div key={p.id} className="px-4 py-2.5 flex items-center gap-3">
                  {p.jersey_number && <span className="text-xs font-mono bg-slate-100 px-1.5 py-0.5 rounded">#{p.jersey_number}</span>}
                  <span className="text-sm font-medium">{p.full_name}</span>
                  <span className="text-xs text-slate-400 ml-auto">{p.batting_style}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
      <NavBar />
    </div>
  );
}

export default function NewPlayerPage() {
  return <Suspense><NewPlayerForm /></Suspense>;
}
