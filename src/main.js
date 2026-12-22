import { matchday } from "./matchday.js";
import { stamp } from "./over.js";
import { share, marker } from "./share.js";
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
$("pop").onclick = () => {
  const target = $("chat").hidden
    ? location.href
    : location.href.split("#")[0] + "#" + room;
  const win = window.open(target, "gully-stand", "popup,width=405,height=810");
  $("popHelp").textContent = win
    ? "Join in the small window and place it beside Willow."
    : "Allow pop-ups to open the compact stand.";
};
const teams =
  "IND AUS AFG BAN ENG IRE NZ PAK SA SL WI ZIM USA NEP NED SCO UAE CAN NAM OMA ITA CSK DC GT KKR LSG MI PBKS RCB RR SRH".split(
    " ",
  );
for (const t of teams) for (const id of ["a", "b"]) $(id).add(new Option(t, t));
$("b").value = "SL";
for (const n of [0, 5, 10, 15, 20, 30, 45, 60, 90, 120])
  $("delay").add(new Option(n ? n + " sec" : "Off", n));
for (const id of ["a", "b", "stand", "nick", "delay"])
  if (localStorage[id]) $(id).value = localStorage[id];

$("preDelay").append(
  ...Array.from(
    $("delay").options,
    (o) => new Option(+o.value ? o.value + " sec" : "No delay", o.value),
  ),
);
$("preDelay").value = $("delay").value;
$("preDelay").onchange = () => {
  $("delay").value = $("preDelay").value;
  localStorage.delay = $("delay").value;
};
function loadInvite() {
  const [a, b, stand, crew = "", ...rest] = location.hash.slice(1).split("-");
  const valid =
    teams.includes(a) &&
    teams.includes(b) &&
    a !== b &&
    !rest.length &&
    /^[a-z0-9]{0,16}$/.test(crew) &&
    Array.from($("stand").options).some((opt) => opt.value === stand);
  $("crew").value = valid ? crew : "";
  $("settings").hidden = valid;
  $("ticket").hidden = !valid;
  if (valid) {
    $("a").value = a;
    $("b").value = b;
    $("stand").value = stand;
    $("match").textContent = a + " v " + b + (crew ? " · " + crew : "");
    $("standname").textContent =
      $("stand").selectedOptions[0].text + " · Public stand";
  } else if (location.hash && location.hash !== "#demo")
    $("error").textContent = "That invite is incomplete. Pick a stand below.";
}
loadInvite();
$("edit").onclick = () => {
  history.replaceState(null, "", location.pathname);
  loadInvite();
};
window.addEventListener("hashchange", () => {
  reset();
  loadInvite();
  if (location.hash === "#demo") demo();
});
let preview = false;
const match = matchday(render);
let calling = false,
  activeNick;
function setCalling(value) {
  calling = value;
  $("call").setAttribute("aria-pressed", String(calling));
  $("call").textContent = calling ? "Cancel" : "Call it";
  $("body").placeholder = calling ? "What happens next?" : "Say something…";
  $("body").maxLength = calling ? 240 - marker.length : 240;
  $("notice").textContent = calling
    ? "Post a prediction. You can share it as a card later."
    : "";
}
$("call").onclick = () => {
  setCalling(!calling);
  $("body").focus();
};
$("invite").onclick = () =>
  share(preview ? "demo" : room, $("title").textContent);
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
const account = fanProfile(() => {
  if (!auth) init();
  return { auth, db };
}, teams);
league(account);
let identity = null;
const panel = sidepanel();
const drafts = new Map();
function rememberDraft() {
  if (!panel || preview || !room || $("chat").hidden) return;
  const key = uid + ":" + room;
  if ($("body").value.trim() && !busy)
    drafts.set(key, { body: $("body").value, calling });
  else drafts.delete(key);
}
function reset() {
  rememberDraft();
  panel?.reset();
  identity = null;
  $("lens").open = false;
  $("digest").replaceChildren();
  generation++;
  match.end();
  preview = false;
  $("delay").value = localStorage.delay || "0";
  $("delay").disabled = false;
  $("invite").textContent = "Invite fans";
  $("smallLine").textContent = "";
  setCalling(false);
  $("share").close();
  $("preDelay").value = $("delay").value;
  $("error").textContent = "";
  $("join").inert = false;
  $("edit").disabled = false;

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
$("leave").onclick = () => {
  reset();
  if (location.hash === "#demo") {
    history.replaceState(null, "", location.pathname);
    loadInvite();
  }
};
function demo() {
  reset();
  preview = true;
  room = "IND-SL-banter";
  uid = "demo-you";
  activeNick = $("nick").value.trim() || "Fan";
  $("lobby").hidden = true;
  $("chat").hidden = false;
  $("title").textContent = "IND v SL · Banter";
  $("state").textContent = "Demo · simulated fans";
  $("invite").textContent = "Share demo";
  $("delay").value = "0";
  $("delay").disabled = true;
  const add = (m) => {
    rows.push(m);
    render();
  };
  rows.push({
    id: "starter",
    uid: "demoRavi",
    nick: "Ravi",
    body: "Six balls. Six different opinions in my living room.",
    at: stamp(),
    votes: 2,
  });
  match.start({
    demo: true,
    uid,
    room,
    nick: activeNick,
    add,
    restart: demo,
    delay: () => 0,
  });
}
$("tryDemo").onclick = demo;
if (location.hash === "#demo") demo();

$("join").onsubmit = async (e) => {
  e.preventDefault();
  const nick = $("nick").value.trim(),
    pair = [$("a").value, $("b").value].sort();
  if (!nick || pair[0] === pair[1])
    return ($("error").textContent =
      "Choose two different teams and enter a nickname.");
  for (const id of ["a", "b", "stand", "nick"])
    localStorage[id] = $(id).value.trim();
  activeNick = nick;
  $("join").inert = true;
  $("edit").disabled = true;
  $("enter").disabled = true;
  const g = generation;
  $("error").textContent = "Joining…";
  try {
    if (!auth) init();
    await auth.authStateReady();
    const userId = (auth.currentUser || (await signInAnonymously(auth)).user)
      .uid;
    if (g !== generation) return;
    const profile = auth.currentUser.isAnonymous
      ? null
      : (await account()).profile;
    if (g !== generation) return;
    identity = profile;
    activeNick = profile?.handle || nick;
    uid = userId;
    const crew = $("crew").value.toLowerCase();
    room = pair.join("-") + "-" + $("stand").value + (crew ? "-" + crew : "");
    $("title").textContent =
      pair.join(" v ") +
      " · " +
      $("stand").selectedOptions[0].text.split(" ·")[0] +
      (crew ? " · " + crew : "");
    $("error").textContent = "";
    $("lobby").hidden = true;
    $("chat").hidden = false;
    $("state").textContent = "Connecting";
    const draft = drafts.get(uid + ":" + room);
    if (draft) {
      setCalling(draft.calling);
      $("body").value = draft.body;
      drafts.delete(uid + ":" + room);
    }
    match.start({ uid, room, db, nick: activeNick, delay: delayMs });
    stop = onSnapshot(
      query(
        collection(db, "rooms", room, "messages"),
        orderBy("at", "desc"),
        limit(100),
      ),
      { includeMetadataChanges: true },
      (snap) => {
        if (g !== generation) return;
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
        if (g !== generation) return;
        reset();
        $("error").textContent = "This room is unavailable. Try again later.";
      },
    );
  } catch {
    if (g !== generation) return;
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
function delayMs() {
  return match.delay() + Number($("delay").value) * 1000;
}
function render() {
  clearTimeout(timer);
  const anchor = panel?.before(match.view());
  const feed = $("feed"),
    bottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 50;
  let next = Infinity;
  const delay = delayMs();
  function visible(m) {
    if (muted.has(m.uid)) return false;
    const wait = m.at.toMillis() + delay - Date.now();
    if (m.uid !== uid && wait > 0) {
      next = Math.min(next, wait);
      return false;
    }
    return true;
  }
  const available = rows.filter(visible);
  if ($("lens").open) digest($("digest"), available);
  const { list, extras: items } = match.select(available, visible);
  for (const m of list) {
    const mine = m.uid === uid,
      at = m.at.toMillis();
    const article = element("article", ""),
      by = element("div", "");
    article.dataset.post = m.id;
    by.className = "by";
    by.append(
      element(
        "b",
        m.fan
          ? mine
            ? "You"
            : "Member"
          : mine
            ? m.nick + " (you)"
            : m.nick + " · guest",
      ),
      element(
        "time",
        new Date(at).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      ),
    );
    if (m.fan) by.prepend(element("small", "@" + m.fan.handle));
    if (!mine) {
      const mute = element("button", "Mute"),
        report = element("button", "Report");
      mute.onclick = () => {
        muted.add(m.uid);
        if (!preview)
          localStorage.muted = JSON.stringify(
            [...muted].filter((x) => !x.startsWith("demo")),
          );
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
      const reply = element("button", "Reply");
      reply.className = "reply";
      reply.onclick = () => {
        const prefix = "@" + m.nick + " ";
        if (!$("body").value.startsWith(prefix))
          $("body").value = prefix + $("body").value;
        $("body").focus();
      };
      by.append(reply, mute);
      if (!preview) by.append(report);
    }
    article.append(by);
    if (m.fan && badge(m.fan)) article.append(element("small", badge(m.fan)));
    if (m.body.startsWith(marker)) {
      article.className = "prediction";
      article.append(
        element("small", mine ? "MY CALL" : "PREDICTION"),
        element("div", m.body.slice(marker.length)),
      );
      if (mine) {
        const button = element("button", "Share my call ↗");
        button.className = "shareCall";
        button.onclick = () =>
          share(preview ? "demo" : room, $("title").textContent, m);
        article.append(button);
      }
    } else article.append(element("div", m.body));
    if (mine) article.classList.add("own");
    translation(article, m.body);
    match.decorate(article, m);
    items.push(article);
  }
  if (next < Infinity) timer = setTimeout(render, next + 5);
  if (!items.length) {
    const welcome = element("div", "");
    welcome.className = "empty";
    welcome.append(
      element("h3", "Who takes this one?"),
      element("p", "Make the first call or invite a mate to weigh in."),
    );
    const invite = element("button", "Share this stand ↗");
    invite.onclick = $("invite").onclick;
    welcome.append(invite);
    items.push(welcome);
  }
  feed.replaceChildren(...items);
  panel?.after(match.view(), anchor);
  if (bottom && match.view() === "chat") feed.scrollTop = feed.scrollHeight;
}
$("delay").onchange = () => {
  localStorage.delay = $("delay").value;
  render();
};
async function post(text, typed) {
  if (!text || busy) return;
  if (!preview && !navigator.onLine)
    return ($("notice").textContent = "Offline. Reconnect before sending.");
  const isCall = typed && calling;
  const content = isCall ? marker + text : text;
  if (content.length > 240)
    return ($("notice").textContent =
      "Trim " + (content.length - 240) + " characters to post.");
  if (preview) {
    rows.push({
      uid,
      nick: activeNick,
      at: stamp(),
      id: crypto.randomUUID(),
      body: content,
    });
    if (typed) {
      $("body").value = "";
      setCalling(false);
    }
    match.chat();
    return;
  }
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
    body: content,
    ...(identity ? { fan: identity } : {}),
    ...(isCall ? { callAt: serverTimestamp() } : {}),
    nick: activeNick,
    at: serverTimestamp(),
  });
  $("notice").textContent = "Sending…";
  try {
    await batch.commit();
    if (g !== generation) return;
    if (typed && $("body").value.trim() === text) {
      $("body").value = "";
      setCalling(false);
    }
    $("notice").textContent = "";
    match.chat();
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
for (const b of document.querySelectorAll("#quick button:not(#call)"))
  b.onclick = () => post(b.textContent, false);

import { watchReplay } from "./replay.js";
if (location.protocol === "chrome-extension:") watchReplay();

import { fanProfile, badge } from "./profile.js";
import { league } from "./league.js";
import { digest } from "./lens.js";
$("lens").ontoggle = () => {
  if ($("lens").open) render();
};
import { analyst } from "./analyst/panel.js";
analyst($("studio"), true);

import { languagesMenu, translation } from "./translate.js";
import { liveClub } from "./live.js";
languagesMenu(render);
liveClub(account);

import { sidepanel } from "./sidepanel.js";

import { explorer } from "./history/explorer.js";
explorer($("historyLab"));
