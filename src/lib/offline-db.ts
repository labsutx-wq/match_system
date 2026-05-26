import Dexie, { Table } from "dexie";
import type { Delivery, Innings, Match, BattingStats, BowlingStats } from "@/types/database";

interface PendingSync {
  id?: number;
  table: string;
  operation: "insert" | "update" | "delete";
  data: Record<string, unknown>;
  created_at: string;
}

export class CricketDB extends Dexie {
  matches!: Table<Match>;
  innings!: Table<Innings>;
  deliveries!: Table<Delivery>;
  batting_stats!: Table<BattingStats>;
  bowling_stats!: Table<BowlingStats>;
  pending_sync!: Table<PendingSync>;

  constructor() {
    super("CricketTournamentDB");
    this.version(1).stores({
      matches: "id, tournament_id, status",
      innings: "id, match_id, innings_number",
      deliveries: "id, innings_id, over_number, ball_number",
      batting_stats: "id, innings_id, player_id",
      bowling_stats: "id, innings_id, player_id",
      pending_sync: "++id, table, created_at",
    });
  }
}

export const offlineDB = new CricketDB();

export async function queueSync(
  table: string,
  operation: "insert" | "update" | "delete",
  data: Record<string, unknown>
) {
  await offlineDB.pending_sync.add({
    table,
    operation,
    data,
    created_at: new Date().toISOString(),
  });
}

export async function getPendingSyncCount(): Promise<number> {
  return offlineDB.pending_sync.count();
}
