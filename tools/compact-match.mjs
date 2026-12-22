// Reduce a Cricsheet JSON file to the scorebook fields used in the client.
import { readFileSync } from "node:fs";
const { info, innings } = JSON.parse(readFileSync(process.argv[2], "utf8"));
const { players, match_type, overs, balls_per_over, dates, outcome } = info;
console.log(
  JSON.stringify({
    info: {
      players,
      match_type,
      overs,
      balls_per_over,
      dates,
      outcome: { method: outcome?.method },
    },
    innings: innings.map(
      ({ team, overs, target, penalty_runs, super_over }) => ({
        team,
        target,
        penalty_runs,
        super_over,
        overs: overs.map(({ over, deliveries }) => ({
          over,
          deliveries: deliveries.map(
            ({ batter, bowler, non_striker, runs, extras, wickets }) => ({
              batter,
              bowler,
              non_striker,
              runs,
              extras,
              wickets: wickets?.map(({ kind, player_out }) => ({
                kind,
                player_out,
              })),
            }),
          ),
        })),
      }),
    ),
  }),
);
