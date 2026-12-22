import { insightRail } from "./replay-insights.js";
import { analyst } from "./analyst/panel.js";
import { balls } from "./balls.js";
import { chatter } from "./banter.js";
const fans = [
  ["Avi", "Meera", "CoverDrive", "Chai XI", "Vik", "Sana"],
  ["Nilu", "Kavi", "Galle Boy", "Lahiru", "Tharu", "Mali"],
];
const teams = ["🇮🇳 IND", "🇱🇰 SL"];
const clock = (t) =>
  Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
const messages = [];
for (const [key, line] of Object.entries(chatter)) {
  const t = +key,
    ball = balls.find((b) => b[0] === t);
  const side = ball
    ? Number([1, 2].includes(ball[1])) ^
      Number(["W", "0"].includes(ball[6]) || [1297, 1349, 1491].includes(t))
    : Number(
        [
          27, 132, 201, 304, 823, 941, 962, 985, 1011, 1545, 1849, 2123,
        ].includes(t),
      );
  const [a, b] = line.split("|");
  const user = fans[side][(t + messages.length) % 6];
  messages.push(
    { t: t + 0.35, side, user, text: a, ball },
    {
      t: t + 2.8,
      side: 1 - side,
      user: fans[1 - side][(t * 7 + 1) % 6],
      text: b,
      reply: user,
    },
  );
  if (ball && ["6", "W", "6 + NB"].includes(ball[6])) {
    messages.push({
      t: t + 1.45,
      side,
      user: fans[side][(t + messages.length + 1) % 6],
      text:
        ball[6] === "W"
          ? ["☝️☝️", "YESSSS", "What a time to get one 😮‍💨"][t % 3]
          : ["🚀🚀", "SIX!!!", "🔥🔥🔥", "Catch it in the stands 😂"][t % 4],
    });
  }
}
messages.sort((a, b) => a.t - b.t);
function scoreboard(time) {
  const start = time >= 1965 ? 3 : time >= 1628 ? 2 : time >= 815 ? 1 : 0;
  const [, i, r, w, b, p, result] = balls.findLast(
    (x) => x[0] <= time && x[1] === start,
  ) || [
    0,
    start,
    0,
    0,
    0,
    [
      "Abhishek  ·  Gill",
      "Nissanka  ·  Kusal M",
      "Kusal P  ·  Shanaka",
      "SKY  ·  Gill",
    ][start],
    "",
  ];
  const left = (i > 1 ? 6 : 120) - b;
  const detail = [
    b === 120
      ? "Innings break · Target 203"
      : b
        ? "Run rate " + ((r * 6) / b).toFixed(2)
        : "India batting",
    left ? 203 - r + " off " + left + " needed" : "Scores level",
    w === 2 ? "India need 3" : left + " balls left",
    r >= 3 ? "India win 🎉" : "3 off 6 needed",
  ][i];
  return [
    teams[Number(i === 1 || i === 2)] + "  " + r + "/" + w,
    Math.floor(b / 6) + "." + (b % 6) + " ov",
    p,
    detail,
    i >= 2 ? "Super Over" : "Asia Cup 2025",
    result,
  ];
}
export function watchReplay() {
  const host = document.createElement("div");
  host.style = "position:fixed;inset:0;z-index:2147483647";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
 *{box-sizing:border-box}[hidden]{display:none!important}section{background:#101419;color:#f7f8fa;height:100%;display:flex;flex-direction:column;font:14px/1.4 system-ui;--mint:#acf87e;--muted:#a7b1c0}
 header,footer{padding:12px 14px;background:#171d25}
 nav,aside,form{display:flex;align-items:center;gap:7px}
 aside{justify-content:space-between}
 img{width:24px;border-radius:7px}strong{font-size:17px;letter-spacing:-.6px}
 small,time,button{font:12px system-ui;color:var(--muted)}time{font-variant-numeric:tabular-nums}
 button{cursor:pointer;border:none;background:#252e39;border-radius:20px;padding:6px 10px}
 button:hover,button[aria-pressed=true]{color:var(--mint);background:#324333}
 #status{color:var(--mint);font-size:11px}#score{font-weight:800;font-size:23px;letter-spacing:-.8px}
 #detail{color:var(--mint);font-weight:650;font-size:13px}
 #pair{font-size:13px;color:#dae2ec}#match{border-top:1px solid #313943;margin-top:10px;padding-top:9px}
 #feed{flex:1;overflow:auto;scrollbar-width:thin;overflow-wrap:anywhere;padding:0 14px 10px}
 article{display:flex;align-items:start;gap:9px;margin:14px 0}
 article div{flex:1}b{color:#8ec1ff;font-size:13px}article.sl b{color:#ffca71}
 i{background:#19314d;color:#90c5ff;font:700 12px/30px system-ui;width:30px;text-align:center;border-radius:50%}
 .sl i{background:#392e22;color:#ffca71}
 article button{padding:3px 7px;background:none}article nav{gap:0;margin:1px 0 0 -6px}
 #feed aside{border-block:1px solid #2a323a;padding:6px 0;margin-top:12px;color:#c2ccd6;font-size:12px}
 em{font:800 12px system-ui;color:#111;background:var(--mint);border-radius:5px;padding:2px 6px}em.w{background:#ff938c}
 form{margin-top:9px}input{flex:1;min-width:0;border:1px solid #394554;border-radius:12px;padding:10px;background:#101419;color:white;font-size:14px}
 form button,#catch{background:var(--mint);color:#121c10;font-weight:700;padding:10px}
 #catch{position:absolute;right:14px;bottom:120px}footer nav{gap:4px}footer nav button{padding:6px 8px}
 @media(max-height:560px){header,footer{padding:6px 12px}#match{margin:3px 0;padding:2px 0}footer nav{display:none}}
 #transport{padding:7px 12px;background:#101f21;justify-content:space-between}
 #transport button{color:#cde4dc;background:#203839;padding:7px 10px}
 #transport button[aria-pressed=true]{color:#c5f663}
 #transport button:disabled{opacity:.45;cursor:default}
 #insight{padding:7px 14px 10px;background:#102528;border-bottom:1px solid #264541;line-height:1.45;color:#d5e7e1;font-size:12px}
 #moment{display:block;border-left:2px solid #c5f663;padding-left:8px}
 #analyst{min-height:0;flex:0 1 auto;overflow:auto}
 #feed{min-height:78px;overflow-anchor:none}
 #feed article>div>aside{border:0}
 #feed article{margin:10px 0}
 #feed article div div{margin-top:2px}
 #feed article nav button{padding-block:5px}
 :focus-visible{outline:2px solid #a9cffa;outline-offset:2px}
 #catch{position:static;align-self:center;padding:5px 14px;margin:3px 0}
 @media(max-width:360px){header,footer{padding:10px}#score{font-size:20px}#detail{font-size:12px}#transport button{padding-inline:7px}}
 </style><section>
 <header><aside><nav><img src="48.png"><strong>Gully</strong><small>Simulated fans</small></nav><button id="exit">Lobby ↗</button></aside>
 <aside id="match"><small id="stage"></small><time id="status"></time></aside>
 <aside><nav><span id="score"></span><small id="over"></small></nav><span id="detail"></span></aside>
 <aside><span id="pair"></span><small>IND v SL</small></aside></header>
 <nav id="transport"><button id="revisit" title="Go back to seven seconds before the latest scoring checkpoint">↶ Rewatch moment</button><button id="toggleInsight">Insights on</button></nav>
 <div id="insight"><span id="moment"></span></div>
 <div id="analyst"></div><div id="feed" aria-label="Simulated match chat" tabindex="0"></div><button id="catch" hidden>Latest ↓</button>
 <footer><nav><button id="team" title="Switch your team"></button><button>🔥</button><button>😂</button><button>👏</button><button>6️⃣</button><small>Only here</small></nav>
 <form><input maxlength="200" aria-label="Local message" placeholder="Join the banter…"><button>Send</button></form></footer></section>`;
  const $ = (s) => root.querySelector(s),
    feed = $("#feed"),
    input = $("input");
  let time = 0,
    side = localStorage.getItem("gully.replaySide") === "1" ? 1 : 0,
    reply = "",
    last,
    closed = false,
    following = true;
  const illuminate = insightRail(root);
  const resume = document.getElementById("resumeReplay");
  const syncAnalysis = analyst($("#analyst"));
  const chats = [...messages];
  const latest = () => {
    following = true;
    feed.scrollTop = feed.scrollHeight;
    $("#catch").hidden = true;
  };
  $("#catch").onclick = latest;
  feed.onscroll = () => {
    following = feed.scrollHeight - feed.clientHeight - feed.scrollTop < 40;
    $("#catch").hidden = following;
  };
  $("#team").textContent = teams[side];
  $("#team").onclick = () => {
    $("#team").textContent = teams[(side = 1 - side)];
    localStorage.setItem("gully.replaySide", String(side));
  };
  function add(m) {
    const { ball, user, t, text, side, reply: parent } = m;
    if (ball) {
      const [, , r, w, b, , ,] = ball,
        tag = ball[6];
      const bar = document.createElement("aside");
      bar.innerHTML =
        '<nav><em class="' +
        (tag === "W" ? "w" : "") +
        '">' +
        ({ W: "WICKET", 6: "SIX", 4: "FOUR", 0: "DOT" }[tag] || tag) +
        "</em>" +
        Math.floor(b / 6) +
        "." +
        (b % 6) +
        " ov</nav>" +
        r +
        "/" +
        w;
      feed.append(bar);
    }
    const row = document.createElement("article");
    row.className = side ? "sl" : "";
    row.innerHTML =
      '<i></i><div><aside style="border:none;padding:0;margin:0"><b></b><time></time></aside><small></small><div></div><nav><button aria-label="Cheer">♡</button><button>Reply</button></nav></div>';
    const find = (s) => row.querySelector(s);
    find("i").textContent = user.slice(0, 2).toUpperCase();
    find("b").textContent = user + "  " + teams[side].split(" ")[0];
    find("time").textContent = clock(t);
    if (parent) find("small").textContent = "↳ " + parent + "  ";
    find("div div").textContent = text;
    const heart = find("button");
    const cheer = () => {
      heart.textContent = m.liked ? "♥ 1" : "♡";
      heart.setAttribute("aria-pressed", !!m.liked);
    };
    cheer();
    heart.onclick = () => {
      m.liked = !m.liked;
      cheer();
    };
    find("button:last-child").onclick = () => {
      reply = user;
      input.placeholder = "↳ " + user + " · Esc to cancel";
      input.focus();
    };
    feed.append(row);
  }
  function draw(reset = false) {
    const current = chats.filter((m) => m.t <= time);
    if (!reset && last === current.at(-1)) return;
    const pos = current.indexOf(last);
    if (reset || pos < 0 || current.length - pos > 12) {
      feed.replaceChildren();
      current.slice(-50).forEach(add);
      following = true;
    } else current.slice(pos + 1).forEach(add);
    last = current.at(-1);
    if (following) latest();
  }
  function cancel() {
    reply = "";
    input.placeholder = "Join the banter…";
  }
  input.onkeydown = (e) => {
    if (e.key === "Escape") cancel();
  };
  function send(text) {
    if (!text.trim()) return;
    chats.push({ t: time, user: "You", text, side, reply });
    chats.sort((a, b) => a.t - b.t);
    cancel();
    following = true;
    draw();
  }
  $("form").onsubmit = (e) => {
    e.preventDefault();
    send(input.value);
    input.value = "";
  };
  for (const b of root.querySelectorAll("footer nav button:not(#team)"))
    b.onclick = () => send(b.textContent);
  function detach() {
    if (host.isConnected) syncAnalysis.away();
    host.remove();
    document.getElementById("app").inert = false;
  }
  window.addEventListener("pagehide", () => {
    if (host.isConnected) syncAnalysis.away();
  });
  $("#exit").onclick = () => {
    closed = true;
    detach();
    resume.hidden = false;
    resume.focus();
  };
  let pollTimer,
    cycle = 0;
  function restart() {
    cycle++;
    closed = false;
    resume.hidden = true;
    clearTimeout(pollTimer);
    poll();
  }
  resume.onclick = restart;
  document.getElementById("openReplay").addEventListener("click", restart);
  const resize = new ResizeObserver(() => {
    if (following && host.isConnected) latest();
  });
  resize.observe(feed);
  async function poll() {
    const run = cycle;
    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      const state = await chrome.tabs.sendMessage(tab.id, "gully-clock");
      if (run !== cycle) return;
      if (!state || closed || !document.querySelector("#chat").hidden) {
        detach();
        return;
      }

      if (!host.isConnected) {
        document.getElementById("app").inert = true;
        document.body.append(host);
        latest();
      }

      for (const part of root.querySelectorAll(
        "#match, #match ~ aside, #analyst, #feed, footer, #transport",
      ))
        part.hidden = !!state.waiting;
      if (state.waiting) {
        $("#match").hidden = false;
        $("#insight").style.display = "none";
        $("#stage").textContent = "";
        $("#status").textContent = "Waiting for match";
        $("#catch").hidden = true;
        return;
      }
      $("#insight").style.display = "";
      const jump = Math.abs(time - state.time) > 2;
      if (jump) cancel();
      time = state.time;
      illuminate(time, tab.id);
      syncAnalysis(time);
      const scores = scoreboard(time);
      ["score", "over", "pair", "detail", "stage"].forEach(
        (id, i) => ($("#" + id).textContent = scores[i]),
      );
      $("#status").textContent =
        (state.paused ? "Ⅱ Paused" : "● Synced") + "  " + clock(time);
      draw(jump);
    } catch {
      if (run === cycle) detach();
    } finally {
      if (!closed && run === cycle)
        pollTimer = setTimeout(poll, host.isConnected ? 300 : 1000);
    }
  }
  poll();
}
