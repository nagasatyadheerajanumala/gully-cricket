import { forecastAnswer } from "./forecast.js";
// Resolve named matchups and over numbers directly from the current innings.
// A specific question with no visible evidence must never fall through to a different duel.
const normalize = (text) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
function playerIds(roster, text) {
  const words = normalize(text).split(" ");
  const aliases = {
    sky: "suryakumar",
    virat: "kohli",
    mahi: "dhoni",
    boom: "bumrah",
  };
  const hits = roster.map(({ name }, id) => {
    const tokens = normalize(name).split(" ");
    const score = tokens.reduce(
      (sum, t) =>
        sum +
        (words.includes(t)
          ? t.length > 1
            ? 3
            : 1
          : words.some((w) => aliases[w] === t)
            ? 2
            : 0),
      0,
    );
    return { id, score };
  });
  const best = Math.max(...hits.map((x) => x.score));
  return hits.filter((h) => h.score === best && best > 1).map((h) => h.id);
}
export function directAnswer(state, question) {
  const { last, seen, fixture, duels, history } = state;
  const pair = question.split(/\s+(?:vs\.?|versus|against|v\.?)\s+/i);
  if (pair.length === 2) {
    const [a, b] = pair.map((side) => playerIds(fixture.roster, side));
    if (!a.length || !b.length)
      return { label: "Use two player names from the match.", cards: [] };
    const cards = duels.filter(
      (d) =>
        (a.includes(d.bat) && b.includes(d.bowl)) ||
        (b.includes(d.bat) && a.includes(d.bowl)),
    );
    return {
      label: cards.length
        ? "Head to head · current innings"
        : "No deliveries between those players in this innings yet.",
      cards,
    };
  }
  const over = question.match(
    /\b(?:over\s+(\d{1,2})|(\d{1,2})(?:st|nd|rd|th)?\s+over)\b/i,
  );
  if (!over) return forecastAnswer(state,question);
  const number = Number(over[1] || over[2]);
  const complete = history.find((o) => o.over === number);
  if (!complete)
    return { label: "Choose a completed over from this innings.", cards: [] };
  const rows = seen.filter(
    (d) => d.inning === last.inning && overNumber(d) === number,
  );
  const end = rows.at(-1);
  const bowlers = [...new Set(rows.map((d) => fixture.roster[d.bowl].name))];
  const cards = [
    {
      title: "Over " + number + " · " + bowlers.join(" / "),
      body:
        complete.runs +
        " runs · " +
        complete.wickets +
        " wickets · " +
        rows.map((d) => (d.out ? "W" : d.total + d.extra)).join("  "),
      at: end.time,
      source:
        end.team + " " + end.score + "/" + end.lost + " · " + number + ".0 ov",
    },
  ];
  return { label: "Over breakdown · current innings", cards };
}
export const overNumber = (d) =>
  Math.floor((d.ball - (d.extra ? 0 : 1)) / 6) + 1;
