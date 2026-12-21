// Cricsheet 1496937. Align the edited video by innings, runs, wickets and legal balls.
import { readFileSync } from "node:fs";
import { balls } from "../src/balls.js";
const { info, innings } = JSON.parse(readFileSync(process.argv[2], "utf8"));
const ids = [...info.players.India, ...info.players["Sri Lanka"]];
const output = [];
for (const [i, inning] of innings.entries()) {
  let runs = 0,
    wickets = 0,
    legal = 0;
  const cues = balls.filter((c) => c[1] === i);
  for (const over of inning.overs)
    for (const d of over.deliveries) {
      const wicket = d.wickets?.[0];
      const extra = d.extras?.wides ? "wd" : d.extras?.noballs ? "nb" : "";
      runs += d.runs.total;
      if (wicket) wickets++;
      if (!extra) legal++;
      const cue = cues[0];
      if (!cue) break;
      const time = cue[0];
      output.push([
        time,
        i,
        legal,
        ids.indexOf(d.batter),
        ids.indexOf(d.bowler),
        d.runs.batter,
        d.runs.total,
        extra,
        wicket?.kind || "",
        runs,
        wickets,
      ]);
      if (cue[2] === runs && cue[3] === wickets && cue[4] === legal)
        cues.shift();
    }
  if (cues.length) throw Error("Unaligned source at " + cues[0][0]);
}
console.log("[\n" + output.map((d) => JSON.stringify(d)).join(",\n") + "\n]");
