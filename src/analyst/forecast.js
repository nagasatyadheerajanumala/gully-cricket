import model from "./chase.json" with { type: "json" };
export { model };
export function forecast(ball, need, lost) {
  if (
    ![ball, need, lost].every(Number.isInteger) ||
    ball < 36 ||
    ball > 114 ||
    ball % 6 ||
    need < 1 ||
    lost < 0 ||
    lost >= 10
  )
    return null;
  const [bias, rate, wickets, progress] = model.weights;
  const logit =
    bias +
    (rate * ((need * 6) / (120 - ball) - 8)) / 4 +
    (wickets * (lost - 4)) / 3 +
    (progress * (ball - 78)) / 42;
  return 1 / (1 + Math.exp(-logit));
}
export const percent = (p) =>
  p < 0.005 ? "<1%" : p > 0.995 ? ">99%" : Math.round(100 * p) + "%";
export function forecastAnswer({ seen, last, fixture }, question) {
  if (!/\b(chances?|probability|forecast|odds|likely to win)\b/i.test(question))
    return null;
  const empty = {
    label:
      "Try a built-in chase after six completed overs. Forecasts stop at the result and exclude Super Overs.",
    cards: [],
  };
  if (
    !["dubai", "barbados"].includes(fixture.id) ||
    last.inning !== 1 ||
    last.lost >= 10 ||
    last.ball >= 120
  )
    return empty;
  const target = seen.findLast((d) => d.inning === 0).score + 1;
  if (last.score >= target) return empty;
  const d = seen.findLast(
    (x) => x.inning === 1 && !x.extra && x.ball % 6 === 0,
  );
  if (!d) return empty;
  const need = target - d.score,
    p = forecast(d.ball, need, d.lost);
  if (p === null) return empty;
  return {
    label: "Chase forecast · last completed over",
    cards: [
      {
        title: d.team + " · " + percent(p) + " to reach the target",
        body:
          need +
          " needed off " +
          (120 - d.ball) +
          " with " +
          (10 - d.lost) +
          " wickets left. Logistic estimate from " +
          model.trainMatches +
          " earlier India T20Is. Excludes player and venue effects.",
        at: d.time,
        source:
          d.team + " " + d.score + "/" + d.lost + " · " + d.ball / 6 + ".0 ov",
      },
    ],
  };
}
