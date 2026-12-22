# Offline player duels

The bundled [index](india.json) is adapted from [Cricsheet](https://cricsheet.org/downloads/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We selected India men's T20 internationals through 26 September 2025 and grouped deliveries by batter, bowler, match and phase. This snapshot covers 242 matches and 776 players. Missing fixtures and other formats are outside its scope. A missing pairing means no observations in the index.

## Read the numbers

- Match players by Cricsheet registry ID. The picker adds an ID fragment for duplicate display names.
- Count runs off the bat and balls faced excluding wides. Dots require zero total runs. Exclude non-boundary fours and sixes from boundary counts.
- Credit the bowler for bowled, caught, caught and bowled, stumped, lbw and hit wicket. Exclude run-outs and Super Overs.
- Use fixed overs 1–6, 7–15 and 16–20, even in shortened matches. These are comparison windows and may differ from actual fielding restrictions.
- Built-in replay comparisons use dates strictly earlier than match day. Imported files have no automatic historical join. The independent explorer can reveal later results when set to all matches.

## Rebuild

Download the [India men's JSON archive](https://cricsheet.org/downloads/india_male_json.zip). From the repository root, run the following with Python 3 and Node 24.

```sh
python3 tools/build-duels.py india_male_json.zip > india.next.json
mv india.next.json src/history/india.json
npm run test:unit
```

Upstream corrections can change a rebuild. Review the fixture count, registry IDs and both replay squad mappings before accepting changes. To extend coverage to another national side, update the filter and opponent labels in the builder, then update the explorer's scope and add reference matchups. A multi-team archive also needs both sides stored per fixture.
