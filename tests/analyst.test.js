import test from "node:test";
import assert from "node:assert/strict";
import { barbados, dubai, scorebook } from "../src/analyst/fixtures.js";
import source from "../src/analyst/barbados.json" with { type: "json" };
import { snapshot, recap, scenario, retrieve } from "../src/analyst/engine.js";
import { directAnswer } from "../src/analyst/query.js";
import { selectEvidence } from "../src/analyst/local.js";
import { summarize } from "../src/lens.js";
import {
  players,
  bowlers,
  duel,
  priorDuel,
  batters,
} from "../src/history/index.js";
const pid = (id) => players.findIndex((p) => p.id === id);
const kohli = pid("ba607b88"),
  rabada = pid("e62dd25d");
test("pre-final duels exclude the current match by date", () => {
  const prior = priorDuel(barbados, 1, 19);
  assert.deepEqual(
    [prior.runs, prior.balls, prior.outs, prior.games],
    [15, 16, 1, 6],
  );
  assert.ok(prior.meetings.every((m) => m.date < "2024-06-29"));
  assert.equal(priorDuel({ id: "local" }, 1, 19), null);
});
test("Kohli against Rabada counts runs off bat and excludes run-outs", () => {
  const full = duel(kohli, rabada);
  assert.deepEqual(
    [full.runs, full.balls, full.outs, full.games],
    [32, 28, 1, 7],
  );
  const final = duel(kohli, rabada, { since: "2024-06-29" });
  assert.deepEqual(
    [final.runs, final.balls, final.deliveries, final.outs],
    [17, 12, 13, 0],
  );
});
test("all indexed duels reconcile by phase and fixture", () => {
  for (const a of batters)
    for (const b of bowlers(a.index)) {
      const d = duel(a.index, b.index);
      for (const metric of [
        "runs",
        "balls",
        "outs",
        "dots",
        "fours",
        "sixes",
        "deliveries",
      ]) {
        for (const slices of [d.meetings, d.splits])
          assert.equal(
            slices.reduce((n, s) => n + s[metric], 0),
            d[metric],
          );
      }
      assert.ok(d.dots <= d.balls && d.balls <= d.deliveries);
    }
});
test("zero evidence is different from a duck", () => {
  const empty = duel(kohli, rabada, { before: "2000-01-01" });
  assert.equal(empty.sr, "—");
  assert.equal(empty.games, 0);
});
for (const fixture of [barbados, dubai]) {
  test(
    fixture.id + " every checkpoint stays inside the playback boundary",
    () => {
      for (const time of new Set(fixture.log.map((e) => e.time))) {
        const state = snapshot(time, fixture);
        assert.ok(state.seen.every((d) => d.time <= time));
        assert.ok([...state.notes, ...state.duels].every((c) => c.at <= time));
        assert.ok(
          state.notes.every(
            (n) => !n.body.includes("NaN") && !n.body.includes("Infinity"),
          ),
        );
        assert.ok(recap(state, 0, "", "", 6).clips.every((c) => c.at <= time));
        const prior = state.seen.filter((d) => d.inning === state.last.inning);
        for (const over of state.history) {
          const end = prior.find((d) => d.ball === over.over * 6 && !d.extra);
          assert.equal(
            state.history.slice(0, over.over).reduce((n, o) => n + o.runs, 0),
            end.score,
          );
        }
      }
    },
  );
}
test("explicit duel and over lookups abstain before the event", () => {
  const state = snapshot(1, barbados);
  assert.equal(directAnswer(state, "18th over").cards.length, 0);
  assert.equal(directAnswer(state, "Kohli vs Rabada").cards.length, 0);
  const end = snapshot(
    barbados.log.findLast((d) => d.inning === 0).time,
    barbados,
  );
  const result = directAnswer(end, "Kohli vs Rabada").cards[0];
  assert.match(result.body, /17 from 12/);
  assert.match(result.body, /15 from 16/);
  assert.equal(directAnswer(end, "over 18").cards.length, 1);
});
test("next-ball scenarios do not mutate evidence", () => {
  const state = snapshot(1497);
  assert.equal(state.needed, 12);
  assert.match(scenario(state, 0), /14.40/);
  assert.match(scenario(state, 4), /9.60/);
  assert.equal(state.needed, 12);
  assert.match(scenario(snapshot(1566), 2), /tie/);
  assert.equal(scenario(snapshot(1602), 6), "");
});
test("regulation tie, second Super Over wicket, and winning chase resolve separately", () => {
  assert.equal(snapshot(1602).pressure, "Scores level.");
  assert.equal(snapshot(1905).done, true);
  assert.match(snapshot(2095).pressure, /IND win/);
  assert.equal(snapshot(Infinity, barbados).pressure, "India win by 7 runs.");
});
test("recap excludes pre-bookmark facts and deduplicates edited checkpoints", () => {
  const events = recap(snapshot(1508), 1185, "SL", "p11", 6).clips;
  assert.ok(events.length > 0 && events.length <= 6);
  assert.ok(events.every((e) => e.at > 1185));
  assert.equal(new Set(events.map((e) => e.at)).size, events.length);
  assert.equal(recap(snapshot(284), 300, "", "", 3).clips.length, 0);
});
test("unknown questions abstain locally", () =>
  assert.deepEqual(retrieve(snapshot(1200).notes, "xyzzy"), []));
test("digest deduplicates near-identical text and limits the window to 50", () => {
  const rows = Array.from({ length: 52 }, (_, i) => ({
    body: i === 0 ? "hidden" : i % 2 ? " SIX " : "six",
  }));
  assert.equal(
    summarize(rows, () => ({ label: "Reactions", margin: 1 }))[0].count,
    1,
  );
});
test("invalid model IDs never become analyst output, even on failure", async (t) => {
  let destroyed = false;
  t.after(() => delete globalThis.LanguageModel);
  globalThis.LanguageModel = {
    create: async () => ({
      prompt: async () => '{"ids":[0,50]}',
      destroy: () => {
        destroyed = true;
      },
    }),
  };
  await assert.rejects(
    selectEvidence("test", [{ title: "A", body: "B" }]),
    /Invalid selection/,
  );
  assert.ok(destroyed);
});
for (const [reason, mutate] of Object.entries({
  DLS: (f) => (f.info.outcome.method = "D/L"),
  "missing team": (f) => (f.info.players.India = []),
  "inconsistent runs": (f) =>
    (f.innings[0].overs[0].deliveries[0].runs.total = 77),
  "bad target": (f) => (f.innings[1].target.runs = 8),
  "unfinished innings": (f) => f.innings[1].overs.pop(),
  substitution: (f) => (f.innings[0].overs[0].deliveries[0].replacements = {}),
  "unrecognized player": (f) =>
    (f.innings[0].overs[0].deliveries[0].batter = "Unknown"),
})) {
  test("import rejects " + reason, () => {
    const input = structuredClone(source);
    mutate(input);
    assert.throws(() => scorebook(input));
  });
}
test("duplicate player names have distinct picker labels", () => {
  assert.equal(new Set(players.map((p) => p.id)).size, players.length);
  assert.equal(new Set(players.map((p) => p.name)).size, players.length);
});
