"use client";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Match } from "@/types/database";

interface Props {
  open: boolean;
  match: Match & { team1: { id: string; name: string }; team2: { id: string; name: string } };
  onConfirm: (winnerId: string, decision: "bat" | "field") => void;
}

export function TossDialog({ open, match, onConfirm }: Props) {
  const [winner, setWinner] = useState<string>("");
  const [decision, setDecision] = useState<"bat" | "field" | "">("");

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Toss</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium mb-2">Who won the toss?</p>
            <div className="grid grid-cols-2 gap-2">
              {[match.team1, match.team2].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setWinner(t.id)}
                  className={`p-3 rounded-xl border-2 text-sm font-medium transition ${winner === t.id ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 hover:border-slate-300"}`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          {winner && (
            <div>
              <p className="text-sm font-medium mb-2">They choose to…</p>
              <div className="grid grid-cols-2 gap-2">
                {(["bat", "field"] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDecision(d)}
                    className={`p-3 rounded-xl border-2 text-sm font-medium capitalize transition ${decision === d ? "border-green-600 bg-green-50 text-green-700" : "border-slate-200 hover:border-slate-300"}`}
                  >
                    {d === "bat" ? "Bat First" : "Field First"}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Button
            disabled={!winner || !decision}
            className="w-full"
            onClick={() => winner && decision && onConfirm(winner, decision as "bat" | "field")}
          >
            Start Match
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
