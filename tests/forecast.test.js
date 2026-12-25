import test from "node:test";
import assert from "node:assert/strict";
import { forecast, model } from "../src/analyst/forecast.js";
import { directAnswer } from "../src/analyst/query.js";
import { snapshot } from "../src/analyst/engine.js";
import { barbados, dubai } from "../src/analyst/fixtures.js";
test("forecast stays in its training window and responds to pressure", () => {
  for (let ball = 36; ball <= 114; ball += 6) {
    const p = forecast(ball, 30, 4);
    assert.ok(p > 0 && p < 1);
    assert.ok(forecast(ball, 31, 4) < p);
    assert.ok(forecast(ball, 30, 5) < p);
  }
  for (const v of [
    [0, 5, 0],
    [114, 0, 6],
    [115, 6, 0],
    [60, 2, 10],
    [120, 6, 5],
  ])
    assert.equal(forecast(...v), null);
  assert.ok(model.brier < model.baseline);
});
test("forecast cites only completed overs visible at each replay checkpoint", () => {
  for (const fixture of [barbados, dubai])
    for (const d of fixture.log) {
      const s = snapshot(d.time, fixture);
      const a = directAnswer(s, "What are the chances?");
      if (s.done || s.last.inning !== 1 || s.last.ball < 36)
        assert.equal(a.cards.length, 0);
      else {
        const card = a.cards[0];
        assert.ok(card.at <= d.time);
        assert.equal(
          s.seen.findLast((x) => x.inning === 1 && x.ball % 6 === 0 && !x.extra)
            .time,
          card.at,
        );
      }
    }
});
