// Run separately from all client builds. Only ingest rights-cleared aggregate stats.
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore, Timestamp, FieldValue } from "firebase-admin/firestore";
import { readFileSync } from "node:fs";
import { formats } from "../src/sports/formats.js";
const {
  code,
  sport,
  title,
  lock,
  sequence,
  players,
  final = false,
} = JSON.parse(readFileSync(0, "utf8"));
const requireThat = (ok, reason) => {
  if (!ok) throw Error(reason);
};
const validId = (s) => typeof s === "string" && /^[a-z0-9_]{3,48}$/.test(s);
const short = (s) =>
  typeof s === "string" && s.trim().length > 0 && s.length <= 72;
requireThat(
  validId(code) && Object.hasOwn(formats, sport) && short(title),
  "Invalid contest",
);
const { size, points, fields } = formats[sport];
const cutoff = Date.parse(lock);
requireThat(
  Number.isFinite(cutoff) &&
    Number.isSafeInteger(sequence) &&
    sequence >= 0 &&
    typeof final === "boolean",
  "Invalid clock or sequence",
);
requireThat(
  Array.isArray(players) && players.length >= size && players.length <= 60,
  "Invalid roster size",
);
const roster = players.map(({ id, name, team }) => {
  requireThat(validId(id) && short(name) && short(team), "Invalid player");
  return { id, name, team };
});
const ids = roster.map((p) => p.id),
  teams = [...new Set(roster.map((p) => p.team))];
requireThat(
  new Set(ids).size === ids.length && teams.length === 2,
  "Need distinct IDs and two teams",
);
const totals = Object.fromEntries(
  players.map((p) => {
    requireThat(
      fields.every(
        (f) => Number.isSafeInteger(p[f]) && p[f] >= 0 && p[f] <= 10000,
      ),
      "Missing or invalid statistic",
    );
    return [p.id, points(p)];
  }),
);
requireThat(
  process.env.GULLY_PROJECT,
  "Set GULLY_PROJECT for your own Firebase project",
);
initializeApp({
  projectId: process.env.GULLY_PROJECT,
  credential: applicationDefault(),
});
const db = getFirestore(),
  ref = db.doc("live/" + code);
await db.runTransaction(async (tx) => {
  const prior = await tx.get(ref);
  const before = prior.readTime.toMillis() < cutoff;
  if (!prior.exists) {
    requireThat(
      before && !final && Object.values(totals).every((n) => n === 0),
      "Register with zero stats before lock",
    );
  } else {
    const old = prior.data();
    requireThat(
      !before && !old.final && sequence > old.sequence,
      "Stale, early or final update",
    );
    const signature = (rows) =>
      JSON.stringify(rows.map((p) => [p.id, p.name, p.team]));
    requireThat(
      old.sport === sport &&
        old.title === title &&
        old.lock.toMillis() === cutoff &&
        signature(old.roster) === signature(roster),
      "Fixture is immutable",
    );
  }
  const leaders = [];
  if (!before) {
    const entries = await tx.get(ref.collection("entries"));
    for (const row of entries.docs) {
      const { handle, picks, captain } = row.data();
      const total = picks.reduce((s, id) => s + totals[id], totals[captain]);
      leaders.push({ handle, total });
    }
    leaders.sort(
      (a, b) => b.total - a.total || a.handle.localeCompare(b.handle),
    );
  }
  const side = (team) => roster.filter((p) => p.team === team).map((p) => p.id);
  tx.set(ref, {
    title,
    sport,
    lock: Timestamp.fromMillis(cutoff),
    sequence,
    final,
    roster,
    size,
    ids,
    first: side(teams[0]),
    second: side(teams[1]),
    totals,
    leaders: leaders.slice(0, 50),
    count: leaders.length,
    updated: FieldValue.serverTimestamp(),
  });
});
