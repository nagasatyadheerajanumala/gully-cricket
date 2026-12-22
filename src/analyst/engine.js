import { historyText } from "../history/index.js";
import { overNumber } from "./query.js";
import { dubai } from "./fixtures.js";
export const stamp = (t) =>
  Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
const overs = (b) => Math.floor(b / 6) + "." + (b % 6);
const sum = (rows, key) => rows.reduce((n, d) => n + d[key], 0);
const rate = (runs, balls) => ((runs * 6) / balls).toFixed(2);
const cite = (d) =>
  d.team +
  " " +
  d.score +
  "/" +
  d.lost +
  " · " +
  overs(d.ball) +
  " ov" +
  (d.inning >= 2 ? " · Super Over" : "");
const label = (d) =>
  d.out ? "W" : d.extra ? d.total + d.extra : String(d.total);
export function snapshot(time, fixture = dubai) {
  const { log, roster, teams } = fixture;
  const name = (id) => roster[id].name;
  const seen = log.filter((d) => d.time <= time);
  const last = seen.at(-1);
  if (!last) return null;
  const inning = seen.filter((d) => d.inning === last.inning);
  const start =
    last.ball > 12
      ? inning.findIndex((d) => d.ball === last.ball - 12 && !d.extra) + 1
      : 0;
  const recent = inning.slice(start);
  const remaining = (last.inning >= 2 ? 6 : 120) - last.ball;
  const target =
    last.inning % 2
      ? seen.findLast((d) => d.inning === last.inning - 1).score + 1
      : null;
  const needed = target === null ? null : target - last.score;
  const done =
    !remaining ||
    last.lost === (last.inning >= 2 ? 2 : 10) ||
    (target !== null && needed <= 0);
  const notes = [];
  const add = (title, body, tags, d = last) =>
    notes.push({ title, body, tags, at: d.time, source: cite(d) });
  const pressure = done
    ? needed === 1
      ? "Scores level."
      : needed !== null && needed <= 0
        ? last.team + " win with " + remaining + " balls left."
        : target
          ? teams[0] + " win by " + (needed - 1) + " runs."
          : "Innings complete. Target " + (last.score + 1) + "."
    : target
      ? needed +
        " from " +
        remaining +
        " balls. Required rate " +
        rate(needed, remaining) +
        " per over."
      : !last.ball
        ? "Waiting for a legal delivery."
        : "Current rate " + rate(last.score, last.ball) + " per over.";
  add(
    "Match situation",
    cite(last) + ". " + pressure,
    "score target win chase equation needed current situation",
  );
  if (!done && target) {
    const singles = needed - remaining;
    const plan =
      singles <= 0
        ? "A single off each ball is enough."
        : singles > remaining * 5
          ? "Even six off every legal ball would leave a shortfall without extras."
          : "One route is " +
            Math.ceil(singles / 5) +
            " sixes with singles off the rest.";
    add(
      "Chase plan",
      plan +
        (remaining > 1
          ? " A dot would push the equation to " +
            needed +
            " from " +
            (remaining - 1) +
            "."
          : ""),
      "plan tactics pressure singles equation six dot",
    );
  }
  const dots = recent.filter((d) => !d.total).length;
  const boundaries = recent.filter((d) => d.runs === 4 || d.runs === 6);
  const span = Math.min(12, last.ball);
  add(
    "Last " + span + " legal balls",
    sum(recent, "total") +
      " runs, " +
      dots +
      " dots and " +
      recent.filter((d) => d.out).length +
      " wickets. " +
      sum(boundaries, "runs") +
      " runs came in fours and sixes.",
    "momentum pressure recent last overs dots boundaries",
  );
  const wicket = inning.findLast((d) => d.out);
  if (wicket)
    add(
      "Latest breakthrough",
      name(wicket.dismissed) +
        " was out " +
        wicket.out +
        " off " +
        name(wicket.bowl) +
        ". " +
        (last.score - wicket.score) +
        " runs since that wicket.",
      "wicket partnership out dismissal breakthrough bowler " +
        name(wicket.dismissed),
      wicket,
    );
  const previousWicket = inning.slice(0, -1).findLast((d) => d.out);
  const stand = last.score - (previousWicket?.score || 0);
  const length = last.ball - (previousWicket?.ball || 0);
  add(
    last.out ? "Partnership broken" : "Current stand",
    stand +
      " runs from " +
      length +
      " legal balls" +
      (length ? " at " + rate(stand, length) + " per over" : "") +
      ".",
    "stand partnership pair batting",
  );
  const spell = inning.filter((d) => d.bowl === last.bowl);
  const leaks = spell.filter((d) => d.runs === 4 || d.runs === 6);
  add(
    "Bowling pressure",
    name(last.bowl) +
      " has bowled " +
      spell.filter((d) => !d.total).length +
      " dots in " +
      spell.filter((d) => !d.extra).length +
      " legal deliveries. The batters have hit " +
      leaks.length +
      " fours or sixes off this bowler.",
    "bowling bowler pressure spell dots boundaries " + name(last.bowl),
  );
  if (last.inning === 1) {
    const comparison = seen.findLast(
      (d) => d.inning === 0 && !d.extra && d.ball <= last.ball,
    );
    if (comparison && comparison.ball === last.ball) {
      const gap = last.score - comparison.score;
      add(
        "At the same stage",
        "At " +
          overs(last.ball) +
          " overs, " +
          teams[0] +
          " had " +
          comparison.score +
          "/" +
          comparison.lost +
          ". " +
          teams[1] +
          " are " +
          (gap
            ? Math.abs(gap) + (gap > 0 ? " runs ahead" : " runs behind")
            : "level on runs") +
          " with " +
          (10 - last.lost) +
          " wickets left.",
        "compare ahead behind same stage winning " + teams.join(" "),
      );
    }
  }
  if (last.inning < 2 && last.ball >= 12) {
    const before = inning[start - 1] ?? { score: 0 };
    const prior = recent;
    const change = last.score - (before?.score || 0);
    if (target && before && !done) {
      const old = rate(target - before.score, remaining + 12),
        current = rate(needed, remaining);
      add(
        "How the chase changed",
        "The required rate moved from " +
          old +
          " to " +
          current +
          " over the last 12 legal balls. " +
          teams[1] +
          " added " +
          change +
          " and lost " +
          prior.filter((d) => d.out).length +
          " wickets.",
        "why changed pressure rate momentum chase turning point required",
      );
    }
  }
  const matchup = inning.filter(
    (d) => d.bat === last.bat && d.bowl === last.bowl,
  );
  add(
    "Head to head",
    name(last.bat) +
      " has scored " +
      sum(matchup, "runs") +
      " off " +
      matchup.filter((d) => d.extra !== "wd").length +
      " balls against " +
      name(last.bowl) +
      " this innings.",
    "matchup bowler batter against duel " +
      name(last.bat) +
      " " +
      name(last.bowl),
  );
  if (!done) {
    const advice =
      last.inning >= 2
        ? "With only two wickets available in a Super Over, a dismissal changes the risk of every big shot."
        : last.ball < 36
          ? "Only two fielders can patrol outside the circle in this powerplay. A lofted shot can clear the infield, but a wicket costs a set partnership."
          : remaining <= 24
            ? "A yorker can deny the batter room to swing. Miss the length and a full toss is easy to attack."
            : dots >= 4
              ? "After several dots, rotating strike could ease pressure without targeting the boundary."
              : "The batting side is rotating well. Bringing a fielder in to cut off the single may leave a gap behind them.";
    add(
      "Tactical option",
      advice,
      "why tactics field captain strategy powerplay death bowling plan",
    );
  }
  for (const [id, p] of roster.entries()) {
    const bat = seen.filter((d) => d.bat === id && d.inning < 2),
      bowl = seen.filter((d) => d.bowl === id && d.inning < 2);
    if (!bat.length && !bowl.length) continue;
    const balls = bat.filter((d) => d.extra !== "wd").length;
    const runs = sum(bat, "runs");
    const detail = [];
    if (bat.length)
      detail.push(
        runs +
          " from " +
          balls +
          " balls" +
          (balls ? " · SR " + ((runs * 100) / balls).toFixed(1) : ""),
      );
    if (bowl.length)
      detail.push(
        bowl.filter((d) => d.out && d.out !== "run out").length +
          " wickets in " +
          overs(bowl.filter((d) => !d.extra).length) +
          " overs",
      );
    add(
      p.name,
      detail.join(". ") + ". Regulation only.",
      "player stats " +
        p.name +
        " " +
        (fixture.video
          ? [
              "Abhi",
              "Gill",
              "SKY",
              "Tilak",
              "Sanju",
              "Hardik",
              "Axar",
              "Rana",
              "Kuldeep",
              "Varun",
              "Arshdeep",
              "Pathum",
              "Kusal M",
              "Kusal P",
              "Asalanka",
              "Kamindu",
              "Shanaka",
              "Janith",
              "Hasaranga",
              "Theekshana",
              "Chameera",
              "Thushara",
            ][id]
          : ""),
      seen.findLast((d) => d.inning < 2 && (d.bat === id || d.bowl === id)),
    );
  }
  const byPair = new Map();
  for (const d of inning) {
    const id = d.bat + "-" + d.bowl;
    if (!byPair.has(id)) byPair.set(id, []);
    byPair.get(id).push(d);
  }
  const duels = [...byPair.values()]
    .map((rows) => {
      const { bat, bowl } = rows[0];
      const balls = rows.filter((d) => d.extra !== "wd").length;
      return {
        title: name(bat) + " v " + name(bowl),
        body:
          sum(rows, "runs") +
          " from " +
          balls +
          " balls · " +
          rows.filter((d) => !d.total).length +
          " dots · " +
          rows.filter((d) => [4, 6].includes(d.runs)).length +
          " boundaries. " +
          historyText(fixture, bat, bowl),
        source: cite(rows.at(-1)),
        at: rows.at(-1).time,
        bat,
        bowl,
        balls,
      };
    })
    .sort((a, b) => b.balls - a.balls);
  const history = [];
  for (let end = 6; end <= last.ball; end += 6) {
    const over = inning.filter((d) => overNumber(d) === end / 6);
    history.push({
      over: end / 6,
      runs: sum(over, "total"),
      wickets: over.filter((d) => d.out).length,
    });
  }
  return {
    fixture,
    seen,
    notes,
    last,
    pressure,
    source: cite(last),
    strip: recent.map(label),
    history,
    duels,
    remaining,
    needed,
    done,
  };
}
export function retrieve(notes, question) {
  const expanded = question
    .toLowerCase()
    .replace(/\b(winning|ahead)\b/g, "score chase")
    .replace(
      /\b(turning point|changed|swing)\b/g,
      "changed momentum breakthrough",
    )
    .replace(/\b(bowling|bowl)\b/g, "bowler tactics")
    .replace(/\b(batting|scored|performance)\b/g, "stats");
  const words = [...new Set(expanded.match(/[a-z]+/g) || [])].filter(
    (w) =>
      w.length > 2 &&
      ![
        "the",
        "how",
        "has",
        "what",
        "was",
        "and",
        "for",
        "can",
        "from",
        "are",
        "with",
      ].includes(w),
  );
  const docs = notes.map(
    (n) => new Set((n.title + " " + n.tags).toLowerCase().split(/\s+/)),
  );
  const scores = notes.map((note, i) => ({
    note,
    score: words.reduce(
      (acc, w) =>
        acc +
        (docs[i].has(w)
          ? Math.log(1 + docs.length / docs.filter((d) => d.has(w)).length)
          : 0),
      0,
    ),
  }));
  return scores
    .filter((x) => x.score)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.note);
}
export function recap(state, since, team, player, count) {
  const { roster, teams } = state.fixture;
  const name = (id) => roster[id].name;
  const missed = state.seen.filter((d) => d.time > since);
  const focus = roster.findIndex((p) => p.id === player);
  const clips = new Map();
  for (const d of missed) {
    const prior = clips.get(d.time);
    const involves =
      focus === d.bat || focus === d.bowl || focus === d.dismissed;
    const milestone = d.milestone;
    const reason = d.out
      ? "Wicket"
      : milestone
        ? milestone + " up"
        : d.runs === 6
          ? "Six"
          : d.runs === 4
            ? "Four"
            : d.extra === "wd"
              ? "Wide"
              : d.total
                ? "Scoring shot"
                : "Dot";
    const weight =
      (involves ? 10 : 0) +
      (d.out ? 8 : milestone ? 7 : d.runs) +
      (team === (d.out ? teams.find((t) => t !== d.team) : d.team) ? 3 : 0) +
      (d.inning >= 2 ? 3 : 0) +
      (d === state.last ? 5 : 0);
    if (prior && prior.weight >= weight) continue;
    clips.set(d.time, {
      title: reason,
      body:
        name(d.out ? d.dismissed : d.bat) +
        " " +
        (d.out
          ? "out " + d.out
          : "· " + d.total + (d.total === 1 ? " team run" : " team runs")) +
        " off " +
        name(d.bowl) +
        ".",
      source: cite(d),
      at: d.time,
      weight,
    });
  }
  const segments = [0, 1, 2, 3]
    .map((i) => missed.filter((d) => d.inning === i))
    .filter((s) => s.length)
    .map(
      (s) =>
        s[0].team +
        (s[0].inning >= 2 ? " Super Over" : "") +
        " added " +
        sum(s, "total") +
        " for " +
        s.filter((d) => d.out).length +
        " in " +
        s.filter((d) => !d.extra).length +
        " legal balls.",
    );
  return {
    summary: segments.join(" "),
    clips: [...clips.values()]
      .sort((a, b) => b.weight - a.weight || b.at - a.at)
      .slice(0, count)
      .sort((a, b) => a.at - b.at),
  };
}

export function scenario({ remaining, needed, done }, runs) {
  if (done || needed === null || !remaining) return "";
  const left = needed - runs;
  if (left <= 0) return "That would win the chase.";
  if (remaining === 1)
    return left === 1
      ? "That would tie the scores."
      : "That would leave the chase " + (left - 1) + " runs short of a tie.";
  return (
    left +
    " from " +
    (remaining - 1) +
    " · required rate " +
    rate(left, remaining - 1) +
    " per over."
  );
}
