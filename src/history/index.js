import data from "./india.json" with { type: "json" };
const counts = new Map();
for (const [, name] of data.players)
  counts.set(name, (counts.get(name) || 0) + 1);
export const players = data.players.map(([id, name], index) => ({
  id,
  name: counts.get(name) > 1 ? name + " · " + id.slice(0, 4) : name,
  index,
}));
export const matches = data.matches;
export const phases = ["Overs 1–6", "Overs 7–15", "Overs 16–20"];
const pairs = new Map();
for (const [
  a,
  b,
  game,
  phase,
  runs,
  balls,
  dots,
  fours,
  sixes,
  outs,
  deliveries,
] of data.rows) {
  if (!pairs.has(a)) pairs.set(a, new Map());
  const list = pairs.get(a);
  if (!list.has(b)) list.set(b, []);
  list
    .get(b)
    .push({ game, phase, runs, balls, dots, fours, sixes, outs, deliveries });
}
const order = (a, b) => a.name.localeCompare(b.name);
export const batters = players.filter((p) => pairs.has(p.index)).sort(order);
export const bowlers = (a) =>
  Array.from(pairs.get(a)?.keys() || [], (i) => players[i]).sort(order);
export function aggregate(rows) {
  const result = {
    runs: 0,
    balls: 0,
    dots: 0,
    fours: 0,
    sixes: 0,
    outs: 0,
    deliveries: 0,
  };
  for (const row of rows)
    for (const k of Object.keys(result)) result[k] += row[k];
  return {
    ...result,
    games: new Set(rows.map((r) => r.game)).size,
    sr: result.balls ? ((result.runs * 100) / result.balls).toFixed(1) : "—",
  };
}
export function duel(a, b, { before, phase = -1, since = "" } = {}) {
  const rows = (pairs.get(a)?.get(b) || []).filter((row) => {
    const date = matches[row.game][0];
    return (
      (!before || date < before) &&
      date >= since &&
      (phase < 0 || phase === row.phase)
    );
  });
  const games = new Map();
  for (const row of rows) {
    if (!games.has(row.game)) games.set(row.game, []);
    games.get(row.game).push(row);
  }
  return {
    ...aggregate(rows),
    splits: phases.map((label, n) => ({
      label,
      ...aggregate(rows.filter((x) => x.phase === n)),
    })),
    meetings: [...games].reverse().map(([i, lines]) => {
      const [date, match, opponent] = matches[i];
      return { date, match, opponent, ...aggregate(lines) };
    }),
  };
}
export function priorDuel(fixture, bat, bowl) {
  const game = { dubai: "1496937", barbados: "1415755" }[fixture.id];
  const ids = data.squads[game];
  if (!ids) return null;
  const before = matches.find((m) => m[1] === game)?.[0];
  if (!before) return null;
  const rosterIndex = (n) => players.findIndex((p) => p.id === ids[n]);
  return duel(rosterIndex(bat), rosterIndex(bowl), { before });
}
export function historyText(fixture, bat, bowl) {
  const prior = priorDuel(fixture, bat, bowl);
  if (!prior) return "";
  if (!prior.games) return "No earlier meetings in the indexed India T20Is.";
  return (
    "Before this match · " +
    prior.runs +
    " from " +
    prior.balls +
    " balls · " +
    prior.outs +
    " dismissals across " +
    prior.games +
    " India T20I" +
    (prior.games === 1 ? "" : "s") +
    "."
  );
}
