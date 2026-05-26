"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { NavBar } from "@/components/layout/NavBar";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

function NewTeamForm() {
  const router = useRouter();
  const params = useSearchParams();
  const tournamentId = params.get("tournament_id") ?? "";
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", short_name: "", captain_name: "", contact_phone: "" });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!tournamentId) { toast.error("No tournament selected"); return; }
    setLoading(true);
    const { data, error } = await supabase
      .from("teams")
      .insert({ ...form, tournament_id: tournamentId, short_name: form.short_name || null, captain_name: form.captain_name || null, contact_phone: form.contact_phone || null, logo_url: null })
      .select().single();
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Team added!");
    router.push(`/tournaments/${tournamentId}`);
  }

  return (
    <div className="pb-24 max-w-lg mx-auto px-4 pt-6">
      <Link href={tournamentId ? `/tournaments/${tournamentId}` : "/"} className="flex items-center gap-1 text-sm text-slate-500 mb-4 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>
      <Card>
        <CardHeader><CardTitle>Add Team</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div><Label>Team Name *</Label><Input required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Tigers XI" /></div>
            <div><Label>Short Name</Label><Input value={form.short_name} onChange={(e) => set("short_name", e.target.value)} placeholder="e.g. TIG (3-4 chars)" maxLength={4} /></div>
            <div><Label>Captain Name</Label><Input value={form.captain_name} onChange={(e) => set("captain_name", e.target.value)} /></div>
            <div><Label>Contact Phone</Label><Input type="tel" value={form.contact_phone} onChange={(e) => set("contact_phone", e.target.value)} /></div>
            <Button type="submit" disabled={loading} className="w-full">{loading ? "Adding…" : "Add Team"}</Button>
          </form>
        </CardContent>
      </Card>
      <NavBar />
    </div>
  );
}

export default function NewTeamPage() {
  return <Suspense><NewTeamForm /></Suspense>;
}
