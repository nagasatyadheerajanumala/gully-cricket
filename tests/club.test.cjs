const test = require("node:test");
const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const {
  doc,
  serverTimestamp,
  writeBatch,
  setDoc,
  getDoc,
  updateDoc,
  Timestamp,
} = require("firebase/firestore");
let env;
test.before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-gully",
    firestore: { host: "127.0.0.1", port: 18080 },
  });
});
test.after(async () => env.cleanup());
function member(uid, provider = "password") {
  const db = env
    .authenticatedContext(uid, { firebase: { sign_in_provider: provider } })
    .firestore();
  const profile = doc(db, "profiles", uid);
  function claim(handle) {
    const batch = writeBatch(db);
    batch.set(doc(db, "handles", handle), { uid });
    batch.set(profile, { handle, team: "IND", tag: "Tactician", player: "p2" });
    return batch.commit();
  }
  return { uid, db, profile, claim };
}
test("handle reservation and profile are atomic and unique", async () => {
  const first = member("owner"),
    second = member("another");
  await assertFails(member("guest", "anonymous").claim("helper"));
  await assertFails(
    setDoc(doc(first.db, "handles", "orphan"), { uid: first.uid }),
  );
  await assertFails(first.claim("bad name"));
  await assertSucceeds(first.claim("cover_drive"));
  await assertFails(second.claim("cover_drive"));
  await assertFails(first.claim("different"));
  await assertFails(updateDoc(first.profile, { team: "INVALID" }));
  await assertSucceeds(updateDoc(first.profile, { team: "SL" }));
  await assertFails(getDoc(doc(second.db, "profiles", first.uid)));
});
test("historical XI validates points, owner and immutable picks", async () => {
  const { cricket, evaluateLineup } = await import("../src/sports/index.js");
  const { db, claim, uid } = member("historical");
  const handle = "offspin";
  await claim(handle);
  const picks = cricket.roster.slice(1, 12).map((p) => p.id);
  const captain = "p11";
  const { total } = evaluateLineup(cricket, picks, captain);
  const ref = doc(db, "contests", "dubai2025", "entries", uid);
  const data = { handle, picks, captain, total, at: serverTimestamp() };
  await assertFails(setDoc(ref, { ...data, total: total + 1 }));
  await assertFails(setDoc(ref, { ...data, handle: "someone_else" }));
  await assertSucceeds(setDoc(ref, data));
  await assertFails(setDoc(ref, data));
});
test("trusted clock locks live entries and players cannot edit the fixture", async () => {
  const { db, claim, uid } = member("coach");
  const handle = "coach";
  await claim(handle);
  const picks = ["p1", "p2", "p3", "p4", "p5"];
  const fixture = {
    size: 5,
    first: picks.slice(0, 4),
    second: ["p5", "p6"],
    ids: [...picks, "p6"],
    final: false,
  };
  await env.withSecurityRulesDisabled(async (c) => {
    for (const [code, delta] of [
      ["open", 60000],
      ["past", -60000],
    ])
      await setDoc(doc(c.firestore(), "live", code), {
        ...fixture,
        lock: Timestamp.fromMillis(Date.now() + delta),
      });
  });
  const data = { handle, picks, captain: "p1", at: serverTimestamp() };
  const target = doc(db, "live", "open", "entries", uid);
  await assertFails(setDoc(doc(db, "live", "past", "entries", uid), data));
  await assertFails(updateDoc(doc(db, "live", "open"), { final: true }));
  await assertFails(setDoc(target, { ...data, total: 9000 }));
  await assertFails(setDoc(target, { ...data, captain: "p6" }));
  await assertFails(
    setDoc(target, { ...data, picks: ["p1", "p2", "p3", "p3", "p5"] }),
  );
  await assertSucceeds(setDoc(target, data));
  await assertFails(updateDoc(target, { captain: "p2" }));
  await assertFails(
    getDoc(doc(member("other").db, "live", "open", "entries", uid)),
  );
});
