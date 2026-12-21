# Hosting a live contest

This is a separate Node service entry point for trusted operators. The browser bundle never imports Firebase Admin. A score provider must supply authorized cumulative statistics. Gully does not collect them from a stream. Without an operator the hosted mode has no fixtures.

Install dependencies with `npm install --prefix operator`. Use Application Default Credentials outside the repository, set `GULLY_PROJECT` to your own Firebase project and apply the matching Firestore rules there. Use a dedicated identity limited to the required database. Enable email/password sign-in so members can claim handles.

Pass one JSON snapshot to `node operator/publish.mjs < snapshot.json`. The initial snapshot must have all stats set to zero. Choose a new code and set an ISO UTC deadline before play. Give fans the code so they can join and submit their picks. A code locates a contest. It is not an access secret.

```json
{
  "code":"park_01","sport":"football","title":"Park friendly",
  "lock":"2030-06-01T14:00:00Z","sequence":0,"final":false,
  "players":[
    {"id":"red1","name":"Ari","team":"Red","goals":0,"assists":0,"saves":0},
    {"id":"red2","name":"Lee","team":"Red","goals":0,"assists":0,"saves":0},
    {"id":"red3","name":"May","team":"Red","goals":0,"assists":0,"saves":0},
    {"id":"blu1","name":"Ash","team":"Blue","goals":0,"assists":0,"saves":0},
    {"id":"blu2","name":"Sam","team":"Blue","goals":0,"assists":0,"saves":0},
    {"id":"blu3","name":"Ted","team":"Blue","goals":0,"assists":0,"saves":0}
  ]
}
```

After lock, increment sequence and submit the full roster in the same order with updated totals. A corrected snapshot replaces earlier statistics. Set final to true only after corrections are complete. Finalization prevents further updates through this importer. Scores are recomputed from all locked entries in one transaction and the top 50 are published together. Server read time gates the publisher and Firestore request time gates entries. The browser clock only drives the UI.

| Sport | Picks | Required integer fields per player |
| --- | --- | --- |
| cricket | 11 | runs, wickets, catches (include stumpings) |
| football | 5 | goals, assists, saves |
| basketball | 5 | points, assists, rebounds, blocks, steals |

For small pilots only. Each snapshot reads every entry, so usage rises with both entrants and frequency. For larger leagues use a materialized scoring index and a versioned publication step. No provider credentials, live subscriptions or background jobs ship with the app.
