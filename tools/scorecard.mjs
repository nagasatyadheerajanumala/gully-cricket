// Generate public match facts only. Never bundle the source archive.
import { readFileSync } from "node:fs";
const { info, innings } = JSON.parse(readFileSync(process.argv[2], "utf8"));
const names = [
  "Abhishek Sharma",
  "Shubman Gill",
  "Suryakumar Yadav",
  "Tilak Varma",
  "Sanju Samson",
  "Hardik Pandya",
  "Axar Patel",
  "Harshit Rana",
  "Kuldeep Yadav",
  "Varun Chakravarthy",
  "Arshdeep Singh",
  "Pathum Nissanka",
  "Kusal Mendis",
  "Kusal Perera",
  "Charith Asalanka",
  "Kamindu Mendis",
  "Dasun Shanaka",
  "Janith Liyanage",
  "Wanindu Hasaranga",
  "Maheesh Theekshana",
  "Dushmantha Chameera",
  "Nuwan Thushara",
];
const ids = [...info.players.India, ...info.players["Sri Lanka"]];
const players = ids.map((id, index) => ({
  id: "p" + index,
  name: names[index],
  team: index < 11 ? "IND" : "SL",
  runs: 0,
  wickets: 0,
  catches: 0,
}));
const find = (id) => players[ids.indexOf(id)];
for (const inning of innings.slice(0, 2))
  for (const over of inning.overs)
    for (const d of over.deliveries) {
      find(d.batter).runs += d.runs.batter;
      for (const wicket of d.wickets || []) {
        if (
          [
            "bowled",
            "caught",
            "caught and bowled",
            "lbw",
            "stumped",
            "hit wicket",
          ].includes(wicket.kind)
        )
          find(d.bowler).wickets++;
        if (wicket.kind === "caught and bowled") find(d.bowler).catches++;
        if (["caught", "stumped"].includes(wicket.kind))
          for (const f of wicket.fielders || []) find(f.name).catches++;
      }
    }
console.log(JSON.stringify(players, null, 2));
