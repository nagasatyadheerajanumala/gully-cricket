# Build a new stand

Start with a fork and a branch. Run the local build in the README with Firebase emulators. Never deploy a fork to the upstream Firebase project. Use your own project and client configuration for hosted builds. Do not commit credentials, user exports, recordings, paid feeds or private messages.

## Add a sport

Start with [the fictional football adapter](examples/football.js). Pick stable IDs, a lineup size, player facts, a pure points function and an explanation a fan can audit. Pass the adapter, selected IDs and captain ID into [evaluateLineup](src/sports/index.js). It returns null for incomplete or single-team lineups. Football and basketball have local practice rosters. Add a sport to src/sports/formats.js for hosted scoring and document its fields in operator/README.md. Replay timing and chat team selections remain cricket-specific.

For a hosted competition, add independently enforced roster, eligibility and score checks in Firestore rules or a trusted scorer. Keep writes denied for every unrecognized contest. Historical results are public, so a replay challenge cannot establish predictive skill. A future live competition needs a server-enforced cutoff before play and a trusted results feed.

## Connect playback

Keep platform access narrowly scoped. A player adapter should provide only a playback clock and waiting state. Treat seeks, ads, buffering and switching tabs explicitly. Document the exact supported video and obtain rights for any bundled data. Never redistribute a broadcast.

## Propose changes

Describe the fan problem, limits, impact on permissions, data provenance and any verification performed. For model changes include the evaluation procedure and examples of errors. For UI changes include a small-screen view with synthetic data. Never post live account details or private security reports in a public issue.

To enable GitHub Actions on a fork, copy `tools/verify.yml` to `.github/workflows/verify.yml` with workflow write access. Run `npm run verify` locally for the same test suite.
