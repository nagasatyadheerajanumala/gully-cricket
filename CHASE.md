# Can South Africa chase 177?

[Run the replay](https://nagasatyadheerajanumala.github.io/gully-cricket/lab.html) · [Training](tools/train-chase.py) · [Weights](src/analyst/chase.json) · [Browser inference](src/analyst/forecast.js) · [Regression tests](tests/forecast.test.js)

At 147/4 after 15 overs, move the sliders to change the next over. Then advance the replay. The hypothetical over never enters the scorebook. Rewinding reconstructs the graph from the visible prefix. The final point shows the observed outcome.

## Evaluation

Can a simple model using only scoreboard pressure beat a constant historical completion rate on later games?

| India men's T20I chases | Matches | Over-end observations |
| --- | ---: | ---: |
| Training before 2024 | 184 | 2,361 |
| Evaluation from 2024 through 26 September 2025 | 31 | 384 |

| Model | Mean squared probability error (Brier) ↓ |
| --- | ---: |
| Constant training completion rate of 50.87% | 0.25455 |
| Logistic regression | 0.14395 |

The evaluation includes the featured final. No evaluation games contribute to fitting. This is a retrospective development benchmark. Adjacent overs are correlated and longer chases contribute more rows. The 31 later matches provide limited evidence for generalization. These results measure the chase model only. They do not measure the optional language model, chat classifier or live fan engagement.

## Method

The target is reaching the original regulation target, so a tie counts as a miss. Exclude revised targets, shortened formats, unfinished chases and innings with penalty adjustments. Take snapshots immediately after the legal ball completing overs 6 through 19 while a chase is unresolved. Fit binary logistic regression by full-batch gradient descent with an unpenalized intercept and L2 regularization on three fixed inputs.

- Required runs per over centered at 8 and divided by 4.
- Wickets lost centered at 4 and divided by 3.
- Legal balls used centered at 78 and divided by 42.

The same equation runs locally in the replay and analyst. The model does not see player strength, venue, weather, future events or fan posts. Scenarios illustrate sensitivity to inputs. They are neither causal estimates nor betting advice.

## Reproduce

Download [Cricsheet's India men's archive](https://cricsheet.org/downloads/india_male_json.zip). Derived from [Cricsheet](https://cricsheet.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The builder selects games, aggregates deliveries and fits coefficients. Later revisions to historical files can change the results.

```sh
python3 tools/train-chase.py india_male_json.zip > chase.next.json
diff -u src/analyst/chase.json chase.next.json
npm run test:unit
```

For a stronger follow-up, freeze these coefficients and evaluate on an untouched later season with match-level bootstrap intervals, phase-specific calibration and a required-rate-only baseline.
