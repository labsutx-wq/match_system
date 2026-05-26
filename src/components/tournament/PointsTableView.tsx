"use client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface PointsRow {
  team_id: string;
  team: { name: string; short_name: string | null } | null;
  played: number;
  won: number;
  lost: number;
  tied: number;
  points: number;
  nrr: number;
}

export function PointsTableView({ points }: { points: PointsRow[] }) {
  if (points.length === 0) {
    return (
      <div className="bg-white rounded-xl border p-6 text-center text-slate-500 text-sm">
        Points table will appear once matches are played.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-50">
            <TableHead className="w-6 text-center">#</TableHead>
            <TableHead>Team</TableHead>
            <TableHead className="text-center">P</TableHead>
            <TableHead className="text-center">W</TableHead>
            <TableHead className="text-center">L</TableHead>
            <TableHead className="text-center">T</TableHead>
            <TableHead className="text-center font-bold">Pts</TableHead>
            <TableHead className="text-center">NRR</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {points.map((row, i) => (
            <TableRow key={row.team_id} className={i === 0 ? "bg-yellow-50" : undefined}>
              <TableCell className="text-center text-xs text-slate-400">{i + 1}</TableCell>
              <TableCell className="font-medium text-sm">
                {row.team?.short_name ?? row.team?.name ?? "—"}
              </TableCell>
              <TableCell className="text-center text-sm">{row.played}</TableCell>
              <TableCell className="text-center text-sm text-green-700 font-medium">{row.won}</TableCell>
              <TableCell className="text-center text-sm text-red-600">{row.lost}</TableCell>
              <TableCell className="text-center text-sm">{row.tied}</TableCell>
              <TableCell className="text-center font-bold text-blue-700">{row.points}</TableCell>
              <TableCell className={`text-center text-xs font-mono ${row.nrr >= 0 ? "text-green-700" : "text-red-600"}`}>
                {row.nrr >= 0 ? "+" : ""}{row.nrr.toFixed(3)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
