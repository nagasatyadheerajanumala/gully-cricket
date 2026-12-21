# How Gully answers a cricket question

A viewer who stepped away for an over has two questions. What changed? And what does my team need now?

## A walkthrough without a backend

Run `npm ci` and `node build.cjs --local`, then load `preview/` as an unpacked Chrome extension. The lobby analyst is local. No match subscription, account or emulator is needed for this walkthrough. Do not publish the preview bundle.

1. Open **Ask Gully** and choose **Chase**. Open **My recap** and bookmark this point.
2. Choose **Final over**, then **Ask analyst**. Ask “How has the required rate changed?” Select **Chase plan** to see the equation. Tap a dot, a single and a boundary in the next-ball calculator. These scenarios never alter the scorecard.
3. At this point Sri Lanka are 191/4 after 19 overs chasing 203. A dot leaves 12 from five, asking 14.40 per over. A four leaves eight from five, asking 9.60. This is a worked example from the data, not a measured model result.
4. Open **My recap**. Pick Pathum Nissanka and three moments. Switch to India and Kuldeep Yadav. The window totals stay constant while the focus line and clip priorities change. Select a timestamp to open YouTube.
5. Rewind before the chase. Later deliveries should disappear. The separate historical fantasy screen deliberately reveals results when requested.

## Where the evidence comes from

```mermaid
flowchart TD
  A[Cricsheet deliveries] --> B[Align to edited highlights]
  B --> C[Filter through playback time]
  C --> D[Calculate match facts]
  D --> E[Optional on-device evidence selection]
  D --> F[Local keyword retrieval]
  E --> G[Validate IDs and render cited cards]
  F --> G
  C --> H[Window and fan preferences]
  H --> I[Rank moments and group by clip]
  I --> J[Copyable recap]
```

[The importer](tools/deliveries.mjs) advances the full delivery log until innings, legal-ball count, score and wickets agree with each manually timed checkpoint. Skipped balls are revealed at the next checkpoint. Their links lead to the corresponding highlight window, which may omit the actual delivery. Timestamps are approximate and not frame-accurate.

Regenerate from the original [Cricsheet](https://cricsheet.org/) match file with `node tools/deliveries.mjs 1496937.json > src/analyst/events.json`. The derived rows are video second, innings index, cumulative legal balls, batter index, bowler index, batter runs, team runs for the delivery, extra type for wides/no-balls, dismissal kind, cumulative score and wickets. Player indices follow the India then Sri Lanka roster order for this fixture. Data is adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## What AI controls

The [engine](src/analyst/engine.js) computes the equation, recent pressure, partnership, matchup, individual records and over chart in JavaScript. The [local model adapter](src/analyst/local.js) optionally asks Chrome’s [Prompt API](https://developer.chrome.com/docs/ai/prompt-api) to choose which cards answer the question. It receives a fresh session, the question and visible cards. Free-form model output is never presented as match commentary. The model may select an irrelevant card or abstain. When unavailable, local keyword retrieval weights rarer terms more heavily and labels the fallback.

Recap selection is deterministic. A favourite player adds ten points, wickets add eight, milestones add seven, and other shots receive their batting runs. A favourable team event, Super Over or latest ball can lift a moment further. One moment survives per highlight checkpoint. The highest ranked are shown chronologically. No training on user activity or paid inference is involved.

The [chat translator](src/translate.js) uses the browser’s [Translator API](https://developer.chrome.com/docs/ai/translator-api) only on request. Model availability, language pairs, disk space and first-use downloads depend on the browser. There is no cloud fallback.

## Limits worth keeping visible

This analyst covers one edited match. It cannot infer pitch conditions, field placements, player intent or an umpire’s reasoning from footage. Tactical notes are possibilities. No win probability is estimated. The local dataset includes the entire match, so the playback boundary prevents accidental spoilers in the interface, not deliberate inspection. Recap settings and bookmarks are device-local. Chat delay, the live fantasy leaderboard and YouTube timing are separate clocks.
