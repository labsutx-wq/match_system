"use client";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import type { Player } from "@/types/database";

const WICKET_TYPES = ["bowled", "caught", "lbw", "run_out", "stumped", "hit_wicket", "obstructing_field"];
const NEEDS_FIELDER = ["caught", "run_out", "stumped"];

interface Props {
  open: boolean;
  onClose: () => void;
  batters: Player[];
  fielders: Player[];
  onConfirm: (wicketType: string, dismissedId: string, fielderId?: string) => void;
}

export function WicketDialog({ open, onClose, batters, fielders, onConfirm }: Props) {
  const [wicketType, setWicketType] = useState("");
  const [dismissedId, setDismissedId] = useState("");
  const [fielderId, setFielderId] = useState("");

  function handleConfirm() {
    if (!wicketType || !dismissedId) return;
    onConfirm(wicketType, dismissedId, NEEDS_FIELDER.includes(wicketType) ? fielderId : undefined);
    setWicketType(""); setDismissedId(""); setFielderId("");
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Record Wicket</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Dismissed Batter</Label>
            <Select value={dismissedId} onValueChange={(v) => v && setDismissedId(v)}>
              <SelectTrigger><SelectValue placeholder="Select batter" /></SelectTrigger>
              <SelectContent>
                {batters.map((p) => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>How Out?</Label>
            <div className="grid grid-cols-3 gap-1.5 mt-1">
              {WICKET_TYPES.map((wt) => (
                <button
                  key={wt}
                  onClick={() => setWicketType(wt)}
                  className={`py-2 px-1 rounded-lg border text-xs font-medium capitalize transition ${wicketType === wt ? "border-red-600 bg-red-50 text-red-700" : "border-slate-200 hover:border-slate-300"}`}
                >
                  {wt.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>
          {NEEDS_FIELDER.includes(wicketType) && (
            <div>
              <Label>Fielder ({wicketType})</Label>
              <Select value={fielderId} onValueChange={(v) => v && setFielderId(v)}>
                <SelectTrigger><SelectValue placeholder="Select fielder (optional)" /></SelectTrigger>
                <SelectContent>
                  {fielders.map((p) => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button disabled={!wicketType || !dismissedId} onClick={handleConfirm} className="bg-red-600 hover:bg-red-700">Confirm Wicket</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
