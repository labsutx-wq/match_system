"use client";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { offlineDB, queueSync } from "@/lib/offline-db";
import { calcStrikeRate, calcEconomy, ballsToOvers, currentRunRate, requiredRunRate } from "@/lib/cricket-utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Tournament, Match, Player, Innings, Delivery } from "@/types/database";
import { WicketDialog } from "./WicketDialog";
import { TossDialog } from "./TossDialog";
import { ScoreboardHeader } from "./ScoreboardHeader";

interface Props {
  initialData: {
    match: Match & { team1: { id: string; name: string; short_name: string | null }; team2: { id: string; name: string; short_name: string | null } };
    tournament: Tournament;
    players1: Player[];
    players2: Player[];
    innings: Innings[];
  };
  matchId: string;
}

export function ScoringClient({ initialData, matchId }: Props) {
  const { match, tournament, players1, players2 } = initialData;
  const [innings, setInnings] = useState<Innings | null>(initialData.innings[0] ?? null);
  const [innings2, setInnings2] = useState<Innings | null>(initialData.innings[1] ?? null);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [currentBatter1, setCurrentBatter1] = useState<string>("");
  const [currentBatter2, setCurrentBatter2] = useState<string>("");
  const [currentBowler, setCurrentBowler] = useState<string>("");
  const [showWicket, setShowWicket] = useState(false);
  const [showToss, setShowToss] = useState(match.status === "scheduled");
  const [showInningsSetup, setShowInningsSetup] = useState(false);
  const [pendingDelivery, setPendingDelivery] = useState<Partial<Delivery> | null>(null);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    setOnline(navigator.onLine);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); };
  }, []);

  const activeInnings = innings2?.status === "in_progress" ? innings2 : innings;
  const battingTeamPlayers = activeInnings?.batting_team_id === match.team1_id ? players1 : players2;
  const bowlingTeamPlayers = activeInnings?.batting_team_id === match.team1_id ? players2 : players1;
  const battingTeam = activeInnings?.batting_team_id === match.team1_id ? match.team1 : match.team2;
  const overs = tournament.overs_per_innings;
  const maxBalls = overs * 6;
  const ballsBowled = activeInnings ? activeInnings.total_overs * 6 + (activeInnings.total_overs % 1 > 0 ? Math.round((activeInnings.total_overs % 1) * 10) : 0) : 0;

  // Load deliveries for current innings
  useEffect(() => {
    if (!activeInnings) return;
    supabase.from("deliveries").select("*").eq("innings_id", activeInnings.id).order("created_at").then(({ data }) => setDeliveries(data ?? []));
  }, [activeInnings?.id]);

  async function saveDelivery(delivery: Omit<Delivery, "id" | "created_at">) {
    const newDelivery = { ...delivery, created_at: new Date().toISOString(), id: crypto.randomUUID() };

    // Always save locally first
    await offlineDB.deliveries.add(newDelivery as Delivery);

    if (online) {
      const { error } = await supabase.from("deliveries").insert(newDelivery);
      if (error) {
        await queueSync("deliveries", "insert", newDelivery as Record<string, unknown>);
        toast.warning("Saved offline, will sync later");
      }
    } else {
      await queueSync("deliveries", "insert", newDelivery as Record<string, unknown>);
    }
    setDeliveries((prev) => [...prev, newDelivery as Delivery]);
    return newDelivery;
  }

  async function updateInningsScore(delivery: { total_runs: number; is_wicket: boolean; is_wide: boolean; is_no_ball: boolean; is_bye: boolean; is_leg_bye: boolean }) {
    if (!activeInnings) return;
    const isLegal = !delivery.is_wide && !delivery.is_no_ball;
    const newBalls = isLegal ? Math.round(activeInnings.total_overs * 10 % 10 === 9 ? (Math.floor(activeInnings.total_overs) + 1) * 10 : activeInnings.total_overs * 10 + 1) : Math.round(activeInnings.total_overs * 10);
    const newOvers = isLegal ? newBalls / 10 : activeInnings.total_overs;
    const updatedInnings: Partial<Innings> = {
      total_runs: activeInnings.total_runs + delivery.total_runs,
      total_wickets: activeInnings.total_wickets + (delivery.is_wicket ? 1 : 0),
      total_overs: newOvers,
      extras: activeInnings.extras + delivery.total_runs - (delivery.is_bye || delivery.is_leg_bye ? 0 : (delivery.is_wide || delivery.is_no_ball ? delivery.total_runs : 0)),
      wides: activeInnings.wides + (delivery.is_wide ? 1 : 0),
      no_balls: activeInnings.no_balls + (delivery.is_no_ball ? 1 : 0),
      byes: activeInnings.byes + (delivery.is_bye ? delivery.total_runs : 0),
      leg_byes: activeInnings.leg_byes + (delivery.is_leg_bye ? delivery.total_runs : 0),
    };

    const updated = { ...activeInnings, ...updatedInnings };

    if (innings2?.status === "in_progress") {
      setInnings2(updated as Innings);
    } else {
      setInnings(updated as Innings);
    }

    if (online) {
      await supabase.from("innings").update(updatedInnings).eq("id", activeInnings.id);
    } else {
      await queueSync("innings", "update", { id: activeInnings.id, ...updatedInnings });
    }

    // Check if innings complete
    const legalBallsTotal = isLegal ? (Math.floor(activeInnings.total_overs) * 6 + Math.round((activeInnings.total_overs % 1) * 10) + 1) : (Math.floor(activeInnings.total_overs) * 6 + Math.round((activeInnings.total_overs % 1) * 10));
    const wicketsTotal = activeInnings.total_wickets + (delivery.is_wicket ? 1 : 0);
    const isAllOut = wicketsTotal >= 10;
    const isOversComplete = isLegal && legalBallsTotal >= maxBalls;

    if (isAllOut || isOversComplete) {
      await supabase.from("innings").update({ status: "completed" }).eq("id", activeInnings.id);
      if (activeInnings.innings_number === 1) {
        toast.success(`Innings 1 complete! ${updated.total_runs}/${updated.total_wickets}`);
        setShowInningsSetup(true);
      } else {
        await finishMatch(updated as Innings);
      }
    }
  }

  async function finishMatch(finalInnings: Innings) {
    const inn1 = innings!;
    let resultText = "";
    let winnerId: string | null = null;

    if (finalInnings.total_runs > (finalInnings.target ?? inn1.total_runs)) {
      winnerId = finalInnings.batting_team_id;
      const margin = 10 - finalInnings.total_wickets;
      resultText = `${battingTeam.name} won by ${margin} wickets`;
    } else if ((finalInnings.target ?? 0) > finalInnings.total_runs) {
      winnerId = finalInnings.bowling_team_id;
      const diff = (finalInnings.target ?? 0) - finalInnings.total_runs - 1;
      resultText = `${match.team1_id === finalInnings.bowling_team_id ? match.team1.name : match.team2.name} won by ${diff} runs`;
    } else {
      resultText = "Match tied!";
    }

    await supabase.from("matches").update({ status: "completed", result_text: resultText, winner_id: winnerId }).eq("id", matchId);
    await updatePointsTable(inn1, finalInnings, winnerId);
    toast.success(resultText);
  }

  async function updatePointsTable(inn1: Innings, inn2: Innings, winnerId: string | null) {
    const team1Id = match.team1_id;
    const team2Id = match.team2_id;
    const tournamentId = match.tournament_id;

    for (const teamId of [team1Id, team2Id]) {
      const isTeam1 = teamId === team1Id;
      const batFirst = inn1.batting_team_id === teamId;
      const runsScored = batFirst ? inn1.total_runs : inn2.total_runs;
      const oversFaced = batFirst ? inn1.total_overs : inn2.total_overs;
      const runsConceded = batFirst ? inn2.total_runs : inn1.total_runs;
      const oversBowled = batFirst ? inn2.total_overs : inn1.total_overs;
      const won = winnerId === teamId ? 1 : 0;
      const lost = winnerId && winnerId !== teamId ? 1 : 0;
      const tied = !winnerId ? 1 : 0;
      const pts = won ? tournament.win_points : tied ? tournament.tie_points : tournament.loss_points;

      const { data: existing } = await supabase.from("points_table").select("*").eq("tournament_id", tournamentId).eq("team_id", teamId).single();
      if (existing) {
        const newRunsScored = existing.runs_scored + runsScored;
        const newOversFaced = existing.overs_faced + oversFaced;
        const newRunsConceded = existing.runs_conceded + runsConceded;
        const newOversBowled = existing.overs_bowled + oversBowled;
        const nrr = newOversFaced > 0 && newOversBowled > 0
          ? (newRunsScored / (newOversFaced || 1)) - (newRunsConceded / (newOversBowled || 1))
          : 0;
        await supabase.from("points_table").update({
          played: existing.played + 1, won: existing.won + won, lost: existing.lost + lost, tied: existing.tied + tied,
          points: existing.points + pts, runs_scored: newRunsScored, overs_faced: newOversFaced,
          runs_conceded: newRunsConceded, overs_bowled: newOversBowled, nrr: parseFloat(nrr.toFixed(3)),
          updated_at: new Date().toISOString(),
        }).eq("id", existing.id);
      } else {
        const nrr = oversFaced > 0 && oversBowled > 0 ? (runsScored / oversFaced) - (runsConceded / oversBowled) : 0;
        await supabase.from("points_table").insert({
          tournament_id: tournamentId, team_id: teamId, played: 1, won, lost, tied, abandoned: 0,
          points: pts, runs_scored: runsScored, overs_faced: oversFaced,
          runs_conceded: runsConceded, overs_bowled: oversBowled, nrr: parseFloat(nrr.toFixed(3)),
        });
      }
    }
  }

  async function handleToss(winnerId: string, decision: "bat" | "field") {
    await supabase.from("matches").update({ toss_winner_id: winnerId, toss_decision: decision, status: "live" }).eq("id", matchId);
    const battingTeamId = decision === "bat" ? winnerId : (winnerId === match.team1_id ? match.team2_id : match.team1_id);
    const bowlingTeamId = battingTeamId === match.team1_id ? match.team2_id : match.team1_id;
    const { data } = await supabase.from("innings").insert({
      match_id: matchId, innings_number: 1, batting_team_id: battingTeamId,
      bowling_team_id: bowlingTeamId, total_runs: 0, total_wickets: 0, total_overs: 0,
      extras: 0, wides: 0, no_balls: 0, byes: 0, leg_byes: 0, target: null, status: "in_progress",
    }).select().single();
    if (data) setInnings(data);
    setShowToss(false);
    toast.success("Match started!");
  }

  async function startInnings2() {
    const target = (innings?.total_runs ?? 0) + 1;
    const { data } = await supabase.from("innings").insert({
      match_id: matchId, innings_number: 2,
      batting_team_id: innings!.bowling_team_id,
      bowling_team_id: innings!.batting_team_id,
      total_runs: 0, total_wickets: 0, total_overs: 0,
      extras: 0, wides: 0, no_balls: 0, byes: 0, leg_byes: 0, target, status: "in_progress",
    }).select().single();
    if (data) setInnings2(data);
    setShowInningsSetup(false);
    setCurrentBatter1(""); setCurrentBatter2(""); setCurrentBowler("");
    toast.success(`Innings 2 started. Target: ${target}`);
  }

  async function recordBall(runs: number, extras: { wide?: boolean; noBall?: boolean; bye?: boolean; legBye?: boolean } = {}) {
    if (!activeInnings || !currentBatter1 || !currentBowler) {
      toast.error("Select batter and bowler first");
      return;
    }
    const isWide = extras.wide ?? false;
    const isNoBall = extras.noBall ?? false;
    const isBye = extras.bye ?? false;
    const isLegBye = extras.legBye ?? false;
    const extraRuns = isWide || isNoBall ? 1 : 0;
    const totalRuns = runs + extraRuns;
    const isFour = !isWide && !isNoBall && runs === 4;
    const isSix = !isWide && !isNoBall && runs === 6;
    const currentOver = Math.floor(activeInnings.total_overs);
    const currentBall = Math.round((activeInnings.total_overs % 1) * 10) + 1;

    const deliveryData: Omit<Delivery, "id" | "created_at"> = {
      innings_id: activeInnings.id,
      over_number: currentOver,
      ball_number: currentBall,
      batter_id: currentBatter1,
      bowler_id: currentBowler,
      runs_batter: isBye || isLegBye ? 0 : runs,
      runs_extras: isBye || isLegBye ? runs : extraRuns,
      total_runs: totalRuns,
      is_wide: isWide, is_no_ball: isNoBall,
      is_bye: isBye, is_leg_bye: isLegBye,
      is_wicket: false,
      wicket_type: null, dismissed_player_id: null, fielder_id: null,
      is_four: isFour, is_six: isSix,
    };

    await saveDelivery(deliveryData);
    await updateInningsScore({ total_runs: totalRuns, is_wicket: false, is_wide: isWide, is_no_ball: isNoBall, is_bye: isBye, is_leg_bye: isLegBye });

    // rotate strike on odd runs
    if (!isWide && runs % 2 === 1) {
      const tmp = currentBatter1;
      setCurrentBatter1(currentBatter2);
      setCurrentBatter2(tmp);
    }
  }

  function handleWicketClick() {
    if (!currentBatter1 || !currentBowler) { toast.error("Select batter and bowler first"); return; }
    setShowWicket(true);
  }

  async function handleWicket(wicketType: string, dismissedId: string, fielderId?: string) {
    if (!activeInnings) return;
    const currentOver = Math.floor(activeInnings.total_overs);
    const currentBall = Math.round((activeInnings.total_overs % 1) * 10) + 1;

    const deliveryData: Omit<Delivery, "id" | "created_at"> = {
      innings_id: activeInnings.id,
      over_number: currentOver, ball_number: currentBall,
      batter_id: currentBatter1, bowler_id: currentBowler,
      runs_batter: 0, runs_extras: 0, total_runs: 0,
      is_wide: false, is_no_ball: false, is_bye: false, is_leg_bye: false,
      is_wicket: true, wicket_type: wicketType, dismissed_player_id: dismissedId,
      fielder_id: fielderId ?? null, is_four: false, is_six: false,
    };

    await saveDelivery(deliveryData);
    await updateInningsScore({ total_runs: 0, is_wicket: true, is_wide: false, is_no_ball: false, is_bye: false, is_leg_bye: false });
    setCurrentBatter1("");
    setShowWicket(false);
    toast.success("Wicket recorded!");
  }

  const ballsInThisOver = activeInnings ? Math.round((activeInnings.total_overs % 1) * 10) : 0;
  const thisOverDeliveries = deliveries.filter(
    (d) => d.over_number === Math.floor(activeInnings?.total_overs ?? 0)
  ).slice(-6);

  const target = innings2?.target ?? null;
  const runsNeeded = target ? target - (innings2?.total_runs ?? 0) : null;
  const ballsLeft = target ? maxBalls - (Math.floor((innings2?.total_overs ?? 0)) * 6 + ballsInThisOver) : null;

  return (
    <div className="min-h-screen bg-slate-900 text-white pb-4">
      <TossDialog open={showToss} match={match} onConfirm={handleToss} />
      <WicketDialog
        open={showWicket}
        onClose={() => setShowWicket(false)}
        batters={battingTeamPlayers.filter((p) => p.id === currentBatter1 || p.id === currentBatter2)}
        fielders={bowlingTeamPlayers}
        onConfirm={handleWicket}
      />

      {/* Innings 2 Setup */}
      <Dialog open={showInningsSetup} onOpenChange={() => {}}>
        <DialogContent>
          <DialogHeader><DialogTitle>Innings 1 Complete!</DialogTitle></DialogHeader>
          <p className="text-sm text-slate-600 mb-4">
            {innings?.batting_team_id === match.team1_id ? match.team1.name : match.team2.name} scored{" "}
            <strong>{innings?.total_runs}/{innings?.total_wickets}</strong> in{" "}
            {ballsToOvers(Math.floor((innings?.total_overs ?? 0)) * 6 + Math.round(((innings?.total_overs ?? 0) % 1) * 10))} overs.
            <br />Target: <strong>{(innings?.total_runs ?? 0) + 1}</strong>
          </p>
          <Button onClick={startInnings2} className="w-full">Start Innings 2</Button>
        </DialogContent>
      </Dialog>

      <ScoreboardHeader
        match={match}
        innings={activeInnings}
        innings1={innings}
        target={target}
        runsNeeded={runsNeeded}
        ballsLeft={ballsLeft}
        overs={overs}
        thisOverDeliveries={thisOverDeliveries}
      />

      {/* Batter & Bowler Selection */}
      {activeInnings && (
        <div className="px-3 py-2 bg-slate-800 grid grid-cols-2 gap-2 mx-3 rounded-xl mt-3">
          <div>
            <p className="text-xs text-slate-400 mb-1">Striker</p>
            <Select value={currentBatter1} onValueChange={(v) => v && setCurrentBatter1(v)}>
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white text-sm h-9">
                <SelectValue placeholder="Select batter" />
              </SelectTrigger>
              <SelectContent>
                {battingTeamPlayers.map((p) => (
                  <SelectItem key={p.id} value={p.id} disabled={p.id === currentBatter2}>{p.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <p className="text-xs text-slate-400 mb-1">Non-Striker</p>
            <Select value={currentBatter2} onValueChange={(v) => v && setCurrentBatter2(v)}>
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white text-sm h-9">
                <SelectValue placeholder="Select batter" />
              </SelectTrigger>
              <SelectContent>
                {battingTeamPlayers.map((p) => (
                  <SelectItem key={p.id} value={p.id} disabled={p.id === currentBatter1}>{p.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2">
            <p className="text-xs text-slate-400 mb-1">Bowler</p>
            <Select value={currentBowler} onValueChange={(v) => v && setCurrentBowler(v)}>
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white text-sm h-9">
                <SelectValue placeholder="Select bowler" />
              </SelectTrigger>
              <SelectContent>
                {bowlingTeamPlayers.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {/* Scoring Buttons */}
      {activeInnings && (
        <div className="px-3 mt-3 space-y-2">
          {/* Runs */}
          <div className="grid grid-cols-7 gap-1.5">
            {[0, 1, 2, 3, 4, 5, 6].map((r) => (
              <button
                key={r}
                onClick={() => recordBall(r)}
                className={`py-4 rounded-xl font-bold text-lg transition active:scale-95 ${
                  r === 4 ? "bg-blue-600 hover:bg-blue-500" :
                  r === 6 ? "bg-purple-600 hover:bg-purple-500" :
                  "bg-slate-700 hover:bg-slate-600"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {/* Extras */}
          <div className="grid grid-cols-4 gap-1.5">
            <button onClick={() => recordBall(0, { wide: true })} className="py-3 rounded-xl bg-amber-700 hover:bg-amber-600 font-semibold text-sm active:scale-95">Wide</button>
            <button onClick={() => recordBall(0, { noBall: true })} className="py-3 rounded-xl bg-orange-700 hover:bg-orange-600 font-semibold text-sm active:scale-95">No Ball</button>
            <button onClick={() => recordBall(1, { bye: true })} className="py-3 rounded-xl bg-slate-600 hover:bg-slate-500 font-semibold text-sm active:scale-95">Bye +1</button>
            <button onClick={() => recordBall(1, { legBye: true })} className="py-3 rounded-xl bg-slate-600 hover:bg-slate-500 font-semibold text-sm active:scale-95">LB +1</button>
          </div>

          {/* Wicket */}
          <button onClick={handleWicketClick} className="w-full py-4 rounded-xl bg-red-700 hover:bg-red-600 font-bold text-lg active:scale-95">
            WICKET
          </button>
        </div>
      )}

      {!activeInnings && !showToss && (
        <div className="px-4 mt-8 text-center text-slate-400">
          <p>Waiting to start match…</p>
        </div>
      )}
    </div>
  );
}
