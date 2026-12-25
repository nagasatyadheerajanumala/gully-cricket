import { barbados } from "./analyst/fixtures.js";
import { forecast, model, percent } from "./analyst/forecast.js";
const $ = (id) => document.getElementById(id);
const target = barbados.log.findLast((d) => d.inning === 0).score + 1;
const at = (over) =>
  barbados.log.find((d) => d.inning === 1 && d.ball === over * 6 && !d.extra);
const probability = (d) =>
  d.ball === 120
    ? Number(d.score >= target)
    : forecast(d.ball, target - d.score, d.lost);
const change = (p, q) => {
  const n = Math.round(100 * (p - q));
  return (n > 0 ? "+" : "") + n + " percentage points";
};
function draw() {
  const o = Number($("over").value),
    d = at(o),
    p = probability(d),
    need = target - d.score,
    left = 120 - d.ball;
  $("score").textContent = "SA " + d.score + "/" + d.lost;
  $("chance").textContent =
    o === 20 ? "India win by " + (need - 1) + " runs" : percent(p);
  $("position").textContent = o + " / 20 overs";
  $("back").disabled = o === 6;
  $("next").disabled = o === 20;
  $("shift").textContent =
    o === 20
      ? "Final score · observed outcome"
      : o === 6
        ? "First forecast · end of powerplay"
        : change(p, probability(at(o - 1))) + " this over";
  const points = [];
  for (let i = 6; i <= o; i++)
    points.push([40 + ((i - 6) * 460) / 14, 142 - 130 * probability(at(i))]);
  const [x, y] = points.at(-1);
  $("line").setAttribute("points", points.join(" "));
  $("area").setAttribute(
    "d",
    "M40 142 L" + points.join(" ") + " L" + x + " 142Z",
  );
  $("tip").setAttribute("cx", x);
  $("tip").setAttribute("cy", y);
  $("equation").textContent =
    o === 20 ? "Target missed" : need + " needed off " + left;
  $("controls").hidden = o >= 19;
  $("end").textContent =
    o === 19
      ? "Advance one over to see the result."
      : o === 20
        ? "Rewind to compare an earlier forecast."
        : "";
  if (o >= 19) return;
  $("outs").max = Math.min(6, 9 - d.lost);
  $("runs").max = Math.min(36, need - 1);
  const runs = Number($("runs").value),
    outs = Number($("outs").value);
  $("runsValue").value = runs;
  $("outsValue").value = outs;
  const q = forecast(d.ball + 6, need - runs, d.lost + outs);
  $("estimate").textContent = percent(q);
  $("diff").textContent = change(q, p);
  $("scenario").textContent =
    "After over " +
    (o + 1) +
    ", South Africa would need " +
    (need - runs) +
    " off " +
    (left - 6) +
    " with " +
    (10 - d.lost - outs) +
    " wickets in hand.";
}
$("report").textContent =
  "Trained on " +
  model.trainMatches +
  " India men’s T20Is before 2024. On " +
  model.testRows +
  " over-end snapshots from " +
  model.testMatches +
  " later matches through " +
  model.through +
  ", the Brier score was " +
  model.brier +
  " versus " +
  model.baseline +
  " for a constant training-set rate. Lower is better.";
for (const id of ["over", "runs", "outs"]) $(id).oninput = draw;
for (const id of ["back", "next"])
  $(id).onclick = () => {
    $("over").value = Number($("over").value) + (id === "next" ? 1 : -1);
    draw();
  };
draw();
