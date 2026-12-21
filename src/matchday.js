import { celebrate, toggleCrowd } from "./crowd.js";
import { over, sample, stamp } from "./over.js";
import { marker, share } from "./share.js";
import { makeSync } from "./sync.js";
import {
  doc,
  collection,
  writeBatch,
  increment,
  serverTimestamp,
  getCountFromServer,
  onSnapshot,
  query,
  orderBy,
  limit,
} from "firebase/firestore";
const $ = (id) => document.getElementById(id);
const el = (type, text) => {
  const node = document.createElement(type);
  node.textContent = text;
  return node;
};
const button = (label, action) => {
  const b = el("button", label);
  b.onclick = action;
  return b;
};
const read = (key) => JSON.parse(localStorage.getItem("gully." + key) || "[]");
const save = (key, data) =>
  localStorage.setItem("gully." + key, JSON.stringify(data));
const following = new Set(read("following"));
const votes = new Set(read("votes"));
export function remember(room) {
  const list = [room, ...read("stands").filter((x) => x !== room)].slice(0, 4);
  save("stands", list);
  recent();
}
function recent() {
  $("recent").replaceChildren(
    ...read("stands").map((room) =>
      button("↩ " + room.split("-").join(" · "), () => {
        location.hash = room;
      }),
    ),
  );
}
recent();
export function matchday(refresh) {
  const sync = makeSync(refresh);
  $("audio").onclick = () => {
    const on = toggleCrowd();
    $("audio").textContent = on ? "Sound on" : "Sound off";
    $("audio").setAttribute("aria-pressed", String(on));
  };
  let session,
    view,
    ball,
    auto,
    pulseTimer,
    history,
    archive = [],
    unsub,
    lastPulse = "",
    lastRows = [],
    demoVotes;

  function choose(v) {
    view = v;
    for (const b of $("views").children)
      b.setAttribute("aria-pressed", String(b.dataset.view === v));
    $("feed").scrollTop = 0;
    refresh();
    if (v === "chat") $("feed").scrollTop = $("feed").scrollHeight;
  }
  for (const b of $("views").children) b.onclick = () => choose(b.dataset.view);
  function end() {
    session = null;
    sync.stop();
    clearInterval(auto);
    clearTimeout(pulseTimer);
    unsub?.();
    unsub = null;
    archive = [];
    lastRows = [];
    lastPulse = "";
    $("broadcast").hidden = $("demoControls").hidden = true;
    $("app").classList.remove("demo");
    $("sync").hidden = !globalThis.chrome?.scripting;
    $("roar").textContent = "";
  }
  function start(config) {
    session = config;
    history = new Map();
    demoVotes = new Set();
    if (config.demo) {
      $("broadcast").hidden = $("demoControls").hidden = false;
      $("app").classList.add("demo");
      $("sync").hidden = true;
      ball = -1;
      advance();
      play();
    } else {
      remember(config.room);
      unsub = onSnapshot(
        query(
          collection(config.db, "rooms", config.room, "messages"),
          orderBy("callAt", "desc"),
          limit(100),
        ),
        (snap) => {
          if (session !== config) return;
          archive = snap.docs
            .map((d) => ({ ...d.data(), id: d.id }))
            .filter((m) => m.at);
          refresh();
        },
        () => {
          if (session === config)
            $("notice").textContent = "Older calls unavailable.";
        },
      );
    }
    choose("chat");
  }
  function play() {
    clearInterval(auto);
    auto = setInterval(() => {
      if (!document.hidden && !$("share").open) advance();
    }, 12000);
    $("pauseDemo").textContent = "Pause";
  }
  function pause() {
    clearInterval(auto);
    auto = null;
    $("pauseDemo").textContent = "Play";
  }
  $("pauseDemo").onclick = () => (auto ? pause() : play());
  $("nextBall").onclick = () => {
    const playing = !!auto;
    advance();
    if (playing && ball < 6) play();
  };
  function advance() {
    if (ball === 6) {
      session.restart();
      return;
    }
    ball++;
    const [overNo, runs, need, line] = over[ball];
    $("runs").textContent = runs;
    $("target").textContent = need;
    $("smallLine").textContent = line;
    $("commentary").textContent = overNo + "  ·  " + line;
    $("miniScore").textContent = "IND " + runs + " · " + overNo + "\n" + need;
    $("balls").replaceChildren(
      ...over.slice(1).map((row, i) => el("b", i < ball ? row[6] : "·")),
    );
    $("nextBall").textContent = ball === 6 ? "Replay ↻" : "Next ball →";
    $("pauseDemo").hidden = ball === 6;
    session.add(sample(ball));
    if (ball === 6) {
      pause();
      choose("wrap");
    }
  }
  async function vote(m, b) {
    const s = session;
    if (!s || s.uid === m.uid) return;
    const key = s.room + "_" + m.id + "_" + s.uid;
    const set = s.demo ? demoVotes : votes;
    if (set.has(key)) return;
    b.disabled = true;
    try {
      if (s.demo) m.votes = (m.votes || 0) + 1;
      else {
        const batch = writeBatch(s.db);
        batch.update(doc(s.db, "rooms", s.room, "messages", m.id), {
          votes: increment(1),
        });
        batch.set(doc(s.db, "fans", m.uid, "cheers", key), {
          at: serverTimestamp(),
          post: m.id,
          room: s.room,
        });
        await batch.commit();
      }
      set.add(key);
      if (!s.demo) save("votes", [...votes].slice(-500));
      if (session === s) refresh();
    } catch {
      if (session === s) {
        b.disabled = false;
        $("notice").textContent = "Could not vote. One cheer per fan per post.";
      }
    }
  }
  function decorate(article, m) {
    const s = session,
      mine = m.uid === s.uid;
    const key = s.room + "_" + m.id + "_" + s.uid,
      voted = (s.demo ? demoVotes : votes).has(key);
    const actions = el("div", "");
    actions.className = "matchActions";
    const cheer = button((voted ? "♥ " : "♡ ") + (m.votes || 0), () =>
      vote(m, cheer),
    );
    cheer.disabled = mine || voted;
    cheer.setAttribute(
      "aria-label",
      mine ? "Cheers received" : "Cheer this post",
    );
    cheer.className = "cheer";
    const profile = button(
      (following.has(m.uid) ? "★ " : "") + "#" + m.uid.slice(-5),
      async () => {
        const panel = el("div", "");
        panel.className = "fan";
        const existing = article.querySelector(".fan");
        if (existing) {
          existing.remove();
          return;
        }
        article.append(panel);
        const count = el("span", "Loading reputation…");
        panel.append(count);
        if (!mine && !s.demo)
          panel.append(
            button(following.has(m.uid) ? "Unstar fan" : "Star fan", () => {
              if (following.has(m.uid)) following.delete(m.uid);
              else following.add(m.uid);
              save("following", [...following]);
              refresh();
            }),
          );
        try {
          const total = s.demo
            ? lastRows
                .filter((x) => x.uid === m.uid)
                .reduce((n, x) => n + (x.votes || 0), 0)
            : (
                await getCountFromServer(
                  collection(s.db, "fans", m.uid, "cheers"),
                )
              ).data().count;
          count.textContent =
            total + (s.demo ? " demo cheers" : " career cheers");
        } catch {
          count.textContent = "Reputation unavailable";
        }
      },
    );
    profile.title = "Fan identity and career cheers";
    actions.append(cheer, profile);
    article.append(actions);
    if (following.has(m.uid)) article.classList.add("favourite");
  }
  function select(rows, visible) {
    if (!session) return { list: rows, extras: [] };
    const s = session;
    lastRows = rows;
    const now = Date.now();
    const loud = rows.filter(
      (m) =>
        now - m.at.toMillis() < 30000 + Math.min(120000, s.delay()) &&
        /^(SIX!|FOUR!|HOWZAT!|😂)$/.test(m.body),
    );
    const count =
      new Set(loud.map((m) => m.uid)).size +
      (s.demo ? [2, 7, 3, 9, 8, 4, 15][ball] : 0);
    $("volume").textContent =
      (s.demo ? "Sample crowd" : "Crowd") + " · " + count + " cheering";
    $("volume").style.setProperty("--loud", Math.min(100, count * 20) + "%");
    const last = loud.at(-1);
    const token = s.demo ? String(ball) : last?.id;
    if (token && token !== lastPulse) {
      lastPulse = token;
      const text = s.demo ? over[ball][6] : last.body;
      if (text && (!s.demo || ["4", "6", "W"].includes(text))) {
        celebrate(count);
        $("roar").textContent =
          text === "W"
            ? "WICKET!"
            : text === "6"
              ? "SIX!"
              : text === "4"
                ? "FOUR!"
                : text;
        $("roar")
          .getAnimations()
          .forEach((a) => a.cancel());
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
          $("roar").animate(
            [
              { transform: "scale(.6)" },
              { transform: "scale(1.22)" },
              { transform: "scale(1)" },
            ],
            { duration: 500 },
          );
      }
    }
    clearTimeout(pulseTimer);
    if (last || s.demo || $("roar").textContent)
      pulseTimer = setTimeout(() => {
        $("roar").textContent = "";
        if (last) refresh();
      }, 5000);
    const calls = [
      ...new Map(
        [...archive.filter(visible), ...rows]
          .filter((m) => m.body.startsWith(marker))
          .map((m) => [m.id, m]),
      ).values(),
    ].sort((a, b) => b.at.toMillis() - a.at.toMillis());
    for (const m of rows) if (m.uid === s.uid) history.set(m.id, m);
    const ranked = [...rows].sort(
      (a, b) =>
        (b.votes || 0) - (a.votes || 0) || b.at.toMillis() - a.at.toMillis(),
    );
    const extras = [];
    let list = rows;
    if (view === "battle") {
      extras.push(
        el(
          "p",
          "Cheer the best line with ♥. Ranked across the last 100 posts.",
        ),
      );
      list = ranked.filter((m) => !m.body.startsWith(marker));
      if (list[0]?.votes)
        extras.push(el("h3", "Leading the stand · " + list[0].nick));
    }
    if (view === "calls") {
      extras.push(el("p", "Latest calls · Fan predictions, unverified."));
      list = calls;
      if (!calls.length)
        extras.push(el("p", "Choose Call it and post your first prediction."));
    }
    if (view === "wrap") {
      const own = [...history.values()].filter(visible);
      const best =
        own.filter((x) => x.body.startsWith(marker)).at(-1) || own.at(-1);
      const cheers = own.reduce((sum, x) => sum + (x.votes || 0), 0);
      const summary = el("section", "");
      summary.className = "summary";
      const caption = s.demo ? over[ball][2] : "Your stand recap";
      summary.append(
        el("small", s.demo ? "DEMO · IND v SL" : "RECENT ACTIVITY"),
        el("h2", caption),
        el(
          "p",
          own.length +
            (own.length === 1 ? " post" : " posts") +
            " · " +
            cheers +
            " cheers received · " +
            new Set(rows.map((m) => m.uid)).size +
            " voices",
        ),
      );
      summary.append(
        button("Share my recap ↗", () =>
          share(s.demo ? "demo" : s.room, $("title").textContent, {
            nick: s.nick,
            at: stamp(),
            memory: true,
            body:
              marker +
              own.length +
              (own.length === 1 ? " post" : " posts") +
              " · " +
              cheers +
              " cheers received" +
              (best
                ? " — “" + best.body.replace(marker, "").slice(0, 120) + "”"
                : ""),
          }),
        ),
      );
      extras.push(summary, el("h3", "Receipts"));
      list = calls;
      if (!calls.length)
        extras.push(el("p", "No predictions yet. Try Call it."));
    }
    return { list, extras };
  }
  return {
    start,
    end,
    select,
    decorate,
    delay: sync.delay,
    chat: () => choose("chat"),
    view: () => view,
  };
}
