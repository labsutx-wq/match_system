"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { NavBar } from "@/components/layout/NavBar";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function NewTournamentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    category: "Under 45",
    start_date: "",
    end_date: "",
    overs_per_innings: 10,
    win_points: 2,
    tie_points: 1,
    loss_points: 0,
  });

  const set = (k: string, v: string | number) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase
      .from("tournaments")
      .insert({ ...form, status: "upcoming" })
      .select()
      .single();
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Tournament created!");
    router.push(`/tournaments/${data.id}`);
  }

  return (
    <div className="pb-24 max-w-lg mx-auto px-4 pt-6">
      <Link href="/" className="flex items-center gap-1 text-sm text-slate-500 mb-4 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>Create Tournament</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Tournament Name *</Label>
              <Input required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Village Cup 2026" />
            </div>
            <div>
              <Label>Category *</Label>
              <Input value={form.category} onChange={(e) => set("category", e.target.value)} placeholder="e.g. Under 45, Over 45" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start Date *</Label>
                <Input type="date" required value={form.start_date} onChange={(e) => set("start_date", e.target.value)} />
              </div>
              <div>
                <Label>End Date *</Label>
                <Input type="date" required value={form.end_date} onChange={(e) => set("end_date", e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Overs Per Innings</Label>
              <Input type="number" min={1} max={50} value={form.overs_per_innings} onChange={(e) => set("overs_per_innings", parseInt(e.target.value) || 0)} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Win Points</Label>
                <Input type="number" min={0} value={form.win_points} onChange={(e) => set("win_points", parseInt(e.target.value) || 0)} />
              </div>
              <div>
                <Label>Tie Points</Label>
                <Input type="number" min={0} value={form.tie_points} onChange={(e) => set("tie_points", parseInt(e.target.value) || 0)} />
              </div>
              <div>
                <Label>Loss Points</Label>
                <Input type="number" min={0} value={form.loss_points} onChange={(e) => set("loss_points", parseInt(e.target.value) || 0)} />
              </div>
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Creating…" : "Create Tournament"}
            </Button>
          </form>
        </CardContent>
      </Card>
      <NavBar />
    </div>
  );
}
