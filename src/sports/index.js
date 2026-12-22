import { formats } from "./formats.js";
import roster from "./dubai.json" with { type: "json" };
export const cricket = {
  id: "dubai2025",
  title: "India v Sri Lanka",
  subtitle: "Asia Cup  ·  26 Sep 2025",
  size: 11,
  roster,
  points: formats.cricket.points,
  explain: (p) =>
    p.runs +
    " runs · " +
    p.wickets +
    " wkts · " +
    p.catches +
    " catches/stumpings",
  terms:
    "1 per run, 25 per bowling wicket and 8 per catch or stumping. Captain scores double. Super Over excluded.",
};
export function evaluateLineup(sport, picks, captain) {
  const chosen = sport.roster.filter((p) => picks.includes(p.id));
  if (
    picks.length !== sport.size ||
    chosen.length !== sport.size ||
    !picks.includes(captain) ||
    new Set(chosen.map((p) => p.team)).size < 2
  )
    return null;
  const breakdown = chosen
    .map((player) => ({
      player,
      points: sport.points(player) * (player.id === captain ? 2 : 1),
    }))
    .sort((a, b) => b.points - a.points);
  return { breakdown, total: breakdown.reduce((n, p) => n + p.points, 0) };
}
