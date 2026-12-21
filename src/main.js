import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  indexedDBLocalPersistence,
  signInAnonymously,
  connectAuthEmulator,
} from "firebase/auth/web-extension";
import {
  getFirestore,
  connectFirestoreEmulator,
  collection,
  doc,
  onSnapshot,
  query,
  orderBy,
  limit,
  writeBatch,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
const $ = (id) => document.getElementById(id);
const teams =
  "IND AUS AFG BAN ENG IRE NZ PAK SA SL WI ZIM USA NEP NED SCO UAE CAN NAM OMA ITA CSK DC GT KKR LSG MI PBKS RCB RR SRH".split(
    " ",
  );
for (const t of teams) for (const id of ["a", "b"]) $(id).add(new Option(t, t));
$("b").value = "AUS";
for (const n of [0, 5, 10, 15, 20, 30, 45, 60, 90, 120])
  $("delay").add(new Option(n ? n + " sec" : "Off", n));
for (const id of ["a", "b", "stand", "nick", "delay"])
  if (localStorage[id]) $(id).value = localStorage[id];
const muted = new Set(JSON.parse(localStorage.muted || "[]"));
let uid,
  room,
  db,
  auth,
  stop,
  timer,
  rows = [],
  generation = 0,
  busy = false;
function init() {
  const app = initializeApp(CONFIG);
  auth = initializeAuth(app, { persistence: indexedDBLocalPersistence });
  db = getFirestore(app);
  if (LOCAL) {
    connectAuthEmulator(auth, "http://127.0.0.1:19099", {
      disableWarnings: true,
    });
    connectFirestoreEmulator(db, "127.0.0.1", 18080);
  }
}
function reset() {
  generation++;
  stop?.();
  clearTimeout(timer);
  rows = [];
  busy = false;
  $("feed").replaceChildren();
  $("notice").textContent = $("body").value = "";
  $("chat").hidden = true;
  $("lobby").hidden = false;
  $("enter").disabled = false;
}
$("leave").onclick = reset;
$("join").onsubmit = async (e) => {
  e.preventDefault();
  const nick = $("nick").value.trim(),
    pair = [$("a").value, $("b").value].sort();
  if (!nick || pair[0] === pair[1])
    return ($("error").textContent =
      "Choose two different teams and enter a nickname.");
  for (const id of ["a", "b", "stand", "nick"])
    localStorage[id] = $(id).value.trim();
  $("enter").disabled = true;
  $("error").textContent = "Joining…";
  try {
    if (!auth) init();
    await auth.authStateReady();
    uid = (auth.currentUser || (await signInAnonymously(auth)).user).uid;
    room = pair.join("-") + "-" + $("stand").value;
    $("title").textContent =
      pair.join(" v ") +
      " · " +
      $("stand").selectedOptions[0].text.split(" ·")[0];
    $("error").textContent = "";
    $("lobby").hidden = true;
    $("chat").hidden = false;
    $("state").textContent = "Connecting";
    stop = onSnapshot(
      query(
        collection(db, "rooms", room, "messages"),
        orderBy("at", "desc"),
        limit(100),
      ),
      { includeMetadataChanges: true },
      (snap) => {
        $("state").textContent = snap.metadata.fromCache
          ? "Waiting for connection"
          : "Connected";
        rows = snap.docs
          .map((d) => ({ ...d.data(), id: d.id }))
          .filter((m) => m.at)
          .reverse();
        render();
      },
      () => {
        reset();
        $("error").textContent = "This room is unavailable. Try again later.";
      },
    );
  } catch {
    reset();
    $("error").textContent =
      "Could not connect. Check your network and try again.";
  }
};
function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function render() {
  clearTimeout(timer);
  const feed = $("feed"),
    bottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 50;
  const items = [];
  let next = Infinity;
  for (const m of rows) {
    if (muted.has(m.uid)) continue;
    const mine = m.uid === uid,
      at = m.at.toMillis(),
      wait = at + Number($("delay").value) * 1000 - Date.now();
    if (!mine && wait > 0) {
      next = Math.min(next, wait);
      continue;
    }
    const article = element("article", ""),
      by = element("div", "");
    by.className = "by";
    by.append(
      element("b", mine ? m.nick + " (you)" : m.nick),
      element(
        "time",
        new Date(at).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      ),
    );
    if (!mine) {
      const mute = element("button", "Mute"),
        report = element("button", "Report");
      mute.onclick = () => {
        muted.add(m.uid);
        localStorage.muted = JSON.stringify([...muted]);
        render();
      };
      report.onclick = async () => {
        const g = generation;
        try {
          await setDoc(
            doc(db, "rooms", room, "messages", m.id, "reports", uid),
            { at: serverTimestamp() },
          );
          if (g === generation) {
            mute.click();
            $("notice").textContent = "Reported and muted.";
          }
        } catch {
          if (g === generation)
            $("notice").textContent =
              "Could not report. You can still mute this fan.";
        }
      };
      by.append(mute, report);
    }
    article.append(by, element("div", m.body));
    items.push(article);
  }
  if (next < Infinity) timer = setTimeout(render, next + 5);
  feed.replaceChildren(
    ...(items.length
      ? items
      : [
          element(
            "p",
            next < Infinity
              ? "Incoming chat is delayed."
              : "Start the conversation. Who takes this one?",
          ),
        ]),
  );
  if (bottom) feed.scrollTop = feed.scrollHeight;
}
$("delay").onchange = () => {
  localStorage.delay = $("delay").value;
  render();
};
async function post(text, typed) {
  if (!text || busy) return;
  if (!navigator.onLine)
    return ($("notice").textContent = "Offline. Reconnect before sending.");
  busy = true;
  const g = generation;
  const ref = doc(collection(db, "rooms", room, "messages")),
    batch = writeBatch(db);
  batch.set(doc(db, "limits", uid), {
    room,
    id: ref.id,
    at: serverTimestamp(),
  });
  batch.set(ref, {
    uid,
    body: text,
    nick: localStorage.nick,
    at: serverTimestamp(),
  });
  $("notice").textContent = "Sending…";
  try {
    await batch.commit();
    if (g !== generation) return;
    if (typed && $("body").value.trim() === text) $("body").value = "";
    $("notice").textContent = "";
    $("feed").scrollTop = $("feed").scrollHeight;
  } catch {
    if (g === generation)
      $("notice").textContent =
        "Could not send. Allow 3 seconds between posts.";
  } finally {
    if (g === generation) busy = false;
  }
}
$("send").onsubmit = (e) => {
  e.preventDefault();
  post($("body").value.trim(), true);
};
for (const b of $("quick").children)
  b.onclick = () => post(b.textContent, false);
