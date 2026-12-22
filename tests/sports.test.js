import test from "node:test";
import assert from "node:assert/strict";
import { cricket, evaluateLineup } from "../src/sports/index.js";
import { fiveASide } from "../examples/football.js";
import { basketball } from "../examples/basketball.js";
import { formats } from "../src/sports/formats.js";
import { readFileSync } from "node:fs";
for (const [key, sport] of Object.entries({
  cricket,
  football: fiveASide,
  basketball,
})) {
  const chosen = [
    ...sport.roster.slice(0, sport.size - 1),
    sport.roster.at(-1),
  ];
  const picks = chosen.map((p) => p.id);
  test(key + " local and published scoring agree for each captain", () => {
    const rule = formats[key];
    assert.equal(rule.size, sport.size);
    for (const p of sport.roster) assert.equal(rule.points(p), sport.points(p));
    for (const captain of chosen) {
      const score = evaluateLineup(sport, picks, captain.id);
      assert.equal(
        score.total,
        chosen.reduce((n, p) => n + rule.points(p), rule.points(captain)),
      );
      assert.deepEqual(
        evaluateLineup(sport, [...picks].reverse(), captain.id),
        score,
      );
    }
  });
  test(key + " rejects malformed selections", () => {
    assert.equal(
      evaluateLineup(sport, [...picks.slice(1), picks[1]], picks[1]),
      null,
    );
    assert.equal(evaluateLineup(sport, picks, "unknown"), null);
    assert.equal(evaluateLineup(sport, picks.slice(1), picks[1]), null);
    assert.equal(
      evaluateLineup(sport, [...picks.slice(1), "unknown"], picks[1]),
      null,
    );
    assert.equal(
      evaluateLineup(
        { ...sport, roster: sport.roster.map((p) => ({ ...p, team: "same" })) },
        picks,
        picks[0],
      ),
      null,
    );
  });
}
test("all historical player scores agree with database rules", () => {
  const rules = readFileSync("firestore.rules", "utf8");
  const scores = JSON.parse(
    rules.match(/let scores = (\{[^;]+\});/)[1].replaceAll("'", '"'),
  );
  assert.deepEqual(
    scores,
    Object.fromEntries(cricket.roster.map((p) => [p.id, cricket.points(p)])),
  );
});
