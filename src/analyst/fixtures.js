import events from "./events.json" with { type: "json" };
import { cricket } from "../sports/index.js";
import final from "./barbados.json" with { type: "json" };

function indexMatch(fixture) {
  const runs = new Map();
  for (const d of fixture.log) {
    const key = d.inning + "-" + d.bat;
    const before = runs.get(key) || 0;
    d.milestone = [50, 100, 150].find(
      (n) => before < n && before + d.runs >= n,
    );
    runs.set(key, before + d.runs);
  }
  return fixture;
}
const batting = ["IND", "SL", "SL", "IND"];
export const dubai = indexMatch({
  id: "dubai",
  video: true,
  title: "IND v SL · Dubai 2025",
  roster: cricket.roster,
  teams: batting.slice(0, 2),
  log: events.map(
    ([
      time,
      inning,
      ball,
      bat,
      bowl,
      runs,
      total,
      extra,
      out,
      score,
      lost,
    ]) => ({
      time,
      inning,
      ball,
      bat,
      bowl,
      runs,
      total,
      extra,
      out,
      score,
      lost,
      team: batting[inning],
      dismissed: bat,
    }),
  ),
});
function requireFormat(ok, message = "Unsupported or incomplete match file.") {
  if (!ok) throw Error(message);
}
const short = (s) =>
  typeof s === "string" &&
  s.trim().length > 0 &&
  s.length <= 60 &&
  !/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/u.test(s);
const kinds = [
  "bowled",
  "caught",
  "caught and bowled",
  "stumped",
  "run out",
  "lbw",
  "hit wicket",
];
export function scorebook({ info, innings }) {
  requireFormat(
    info?.match_type === "T20" &&
      info.overs === 20 &&
      info.balls_per_over === 6 &&
      innings?.length === 2 &&
      !info.outcome?.method,
    "Choose a regular two-innings T20 without revised targets or Super Overs.",
  );
  const teams = innings.map((i) => i.team);
  requireFormat(teams.every(short) && teams[0] !== teams[1]);
  const roster = [];
  for (const team of teams) {
    const players = info.players?.[team];
    requireFormat(
      Array.isArray(players) &&
        players.length === 11 &&
        players.every(short) &&
        new Set(players).size === 11,
      "Each team needs 11 distinct players. Substitutions are unsupported.",
    );
    for (const name of players)
      roster.push({ name, team, id: "p" + roster.length });
  }
  function player(name, team) {
    const id = roster.findIndex((p) => p.name === name && p.team === team);
    requireFormat(id >= 0, "A player is missing from the team list.");
    return id;
  }
  const log = [];
  for (const [inning, part] of innings.entries()) {
    requireFormat(
      !part.super_over &&
        !part.penalty_runs &&
        Array.isArray(part.overs) &&
        part.overs.length <= 20,
    );
    const target = inning ? log.at(-1).score + 1 : null;
    if (part.target)
      requireFormat(
        part.target.overs === 20 && part.target.runs === target,
        "Adjusted targets are unsupported.",
      );
    let score = 0,
      lost = 0,
      ball = 0;
    const team = teams[inning];
    for (const [index, over] of part.overs.entries()) {
      requireFormat(
        over.over === index &&
          ball === index * 6 &&
          Array.isArray(over.deliveries) &&
          over.deliveries.length > 0 &&
          over.deliveries.length <= 30,
      );
      for (const d of over.deliveries) {
        requireFormat(
          ball < 6 * (index + 1) && lost < 10 && (!target || score < target),
        );
        requireFormat(!d.replacements, "Substitutions are unsupported.");
        const { batter: runs, total, extras } = d.runs;
        requireFormat(
          [runs, total, extras].every(
            (n) => Number.isInteger(n) && n >= 0 && n <= 30,
          ) && runs + extras === total,
        );
        const bat = player(d.batter, team),
          bowl = player(d.bowler, teams[1 - inning]);
        const extra = d.extras?.wides ? "wd" : d.extras?.noballs ? "nb" : "";
        const wicket = d.wickets?.[0],
          out = wicket?.kind || "";
        requireFormat(
          !d.wickets || (d.wickets.length === 1 && kinds.includes(out)),
          "Unsupported dismissal in scorebook.",
        );
        const dismissed = wicket ? player(wicket.player_out, team) : bat;
        if (!extra) ball++;
        if (out) lost++;
        score += total;
        log.push({
          time: log.length + 1,
          inning,
          ball,
          bat,
          bowl,
          runs,
          total,
          extra,
          out,
          score,
          lost,
          team,
          dismissed,
        });
      }
    }
    requireFormat(
      ball === 120 || lost === 10 || (target && score >= target),
      "The innings is incomplete or shortened.",
    );
  }
  return indexMatch({
    id: "local",
    title: teams.join(" v "),
    teams,
    roster,
    log,
  });
}
export const barbados = {
  ...scorebook(final),
  id: "barbados",
  title: "India v South Africa · 2024 final",
};
