/** Converts balls bowled to overs string e.g. 63 balls → "10.3" */
export function ballsToOvers(balls: number): string {
  const overs = Math.floor(balls / 6);
  const rem = balls % 6;
  return rem === 0 ? `${overs}` : `${overs}.${rem}`;
}

/** Converts overs string/number to total balls */
export function oversToBalls(overs: number): number {
  const full = Math.floor(overs);
  const partial = Math.round((overs - full) * 10);
  return full * 6 + partial;
}

export function calcStrikeRate(runs: number, balls: number): string {
  if (balls === 0) return "0.00";
  return ((runs / balls) * 100).toFixed(2);
}

export function calcEconomy(runs: number, balls: number): string {
  if (balls === 0) return "0.00";
  return ((runs / balls) * 6).toFixed(2);
}

export function calcNRR(
  runsScored: number,
  oversFaced: number,
  runsConceded: number,
  oversBowled: number
): number {
  if (oversFaced === 0 || oversBowled === 0) return 0;
  const facedBalls = oversToBalls(oversFaced);
  const bowledBalls = oversToBalls(oversBowled);
  return (runsScored / facedBalls) * 6 - (runsConceded / bowledBalls) * 6;
}

export function requiredRunRate(target: number, scored: number, ballsLeft: number): string {
  const needed = target - scored;
  if (ballsLeft <= 0 || needed <= 0) return "0.00";
  return ((needed / ballsLeft) * 6).toFixed(2);
}

export function currentRunRate(runs: number, ballsBowled: number): string {
  if (ballsBowled === 0) return "0.00";
  return ((runs / ballsBowled) * 6).toFixed(2);
}

export function formatOvers(balls: number, maxOvers: number): string {
  const o = Math.floor(balls / 6);
  const b = balls % 6;
  return `${o}.${b} / ${maxOvers}`;
}
