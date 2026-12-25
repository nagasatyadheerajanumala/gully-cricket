import { explorer } from "./history/explorer.js";
const $ = (id) => document.getElementById(id);
const native = location.protocol === "chrome-extension:";
const origins = ["https://www.willow.tv/*", "https://willow.tv/*"];
// Chrome serializes this function into an isolated world. Only return team codes.
function readFixture(aliases) {
  const normalize = (s) =>
    " " +
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim() +
    " ";
  for (const text of [
    document.title,
    document.querySelector("h1")?.textContent,
  ]) {
    if (!text) continue;
    const line = normalize(text);
    const found = aliases.flatMap(([team, names]) => {
      const offsets = names
        .map((n) => line.indexOf(normalize(n)))
        .filter((i) => i >= 0);
      return offsets.length ? [[team, Math.min(...offsets)]] : [];
    });
    if (found.length === 2)
      return found.sort((a, b) => a[1] - b[1]).map(([team]) => team);
  }
  return [];
}
const names = {
  IND: "India",
  AUS: "Australia",
  AFG: "Afghanistan",
  BAN: "Bangladesh",
  ENG: "England",
  IRE: "Ireland",
  NZ: "New Zealand",
  PAK: "Pakistan",
  SA: "South Africa",
  SL: "Sri Lanka",
  WI: "West Indies",
  ZIM: "Zimbabwe",
  USA: "United States",
  NEP: "Nepal",
  NED: "Netherlands",
  SCO: "Scotland",
  UAE: "United Arab Emirates",
  CAN: "Canada",
  NAM: "Namibia",
  OMA: "Oman",
  ITA: "Italy",
  CSK: "Chennai Super Kings",
  DC: "Delhi Capitals",
  GT: "Gujarat Titans",
  KKR: "Kolkata Knight Riders",
  LSG: "Lucknow Super Giants",
  MI: "Mumbai Indians",
  PBKS: "Punjab Kings",
  RCB: "Royal Challengers Bengaluru",
  RR: "Rajasthan Royals",
  SRH: "Sunrisers Hyderabad",
};
function setupLobby() {
  document.documentElement.classList.add("native");
  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = "panel.css";
  document.head.append(style);
  const bar = document.createElement("nav");
  bar.id = "destinations";
  bar.setAttribute("aria-label", "Gully sections");
  const groups = [
    ["Watch", ["recent", "ticket", "join"]],
    ["Analyst", ["labLink", "historyLab", "studio"]],
    ["Fantasy", ["league", "liveClub"]],
    ["Profile", ["fanPanel"]],
  ];
  const lobby = $("lobby");
  const description = lobby.lastElementChild;
  const watch = document.createElement("div");
  watch.id = "watchTools";
  watch.innerHTML = `<div class="matchHero"><small>PUBLIC STAND</small><h2 id="duo"></h2><p id="ground"></p><button id="recognize">Find teams on Willow</button><p id="recognition" role="status"></p></div>`;
  const demos = document.createElement("div");
  demos.id = "previews";
  demos.innerHTML = `<small>TRY IT WITH SIMULATED FANS</small><button id="resumeReplay" hidden>Back to the YouTube replay →</button><a id="openReplay" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v=zryGpo3FQZY&t=1030s">▶ India v Sri Lanka <span>YouTube ↗</span></a>`;
  demos.append($("tryDemo"));
  lobby.prepend(bar);
  $("recent").after(watch);
  lobby.append(demos);
  const extras = [[watch, demos, description], [], [], []];
  function select(index) {
    groups.forEach(([, ids], i) => {
      for (const el of [...ids.map($), ...extras[i]])
        el.classList.toggle("offStage", i !== index);
      bar.children[i].setAttribute("aria-pressed", i === index);
    });
    if (index !== 2) $("liveClub").open = false;
    if (index === 1)
      $("studio").shadowRoot.querySelector("details").open = true;
    if (index === 2) $("league").open = true;
    if (index === 3) $("fanPanel").open = true;
    lobby.scrollTop = 0;
  }
  groups.forEach(([label], i) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => select(i);
    bar.append(b);
  });
  select(0);
  const pair = () => {
    const a = $("a").value,
      b = $("b").value;
    $("duo").textContent = a + "  v  " + b;
    $("ground").textContent = (names[a] || a) + " · " + (names[b] || b);
    $("enter").textContent = "Join " + a + " v " + b + " →";
    watch.hidden = !$("ticket").hidden;
  };
  pair();
  for (const id of ["a", "b"])
    $(id).addEventListener("change", () => {
      pair();
      $("recognition").textContent = "";
    });
  $("edit").addEventListener("click", pair);
  window.addEventListener("hashchange", () => {
    select(0);
    pair();
  });
  $("recognize").onclick = async () => {
    const note = $("recognition"),
      button = $("recognize");
    button.disabled = true;
    note.textContent = "Checking the active Willow tab…";
    try {
      if (!(await chrome.permissions.request({ origins }))) throw Error();
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (!/^https:\/\/(www\.)?willow\.tv\//.test(tab?.url || ""))
        throw Error();
      const aliases = Array.from($("a").options, ({ value }) => [
        value,
        [value, names[value] || value],
      ]);
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: readFixture,
        args: [aliases],
      });
      if (result?.length !== 2) {
        note.textContent = "No clear pairing. Choose your teams below.";
        return;
      }
      if (!$("ticket").hidden || !$("chat").hidden) return;
      [$("a").value, $("b").value] = result;
      pair();
      note.textContent =
        "Suggested from Willow. Check the teams before joining.";
    } catch {
      note.textContent =
        "Open Willow and allow site access, or select teams below.";
    } finally {
      button.disabled = false;
    }
  };
  const nick = $("nick");
  const generate = document.createElement("button");
  generate.type = "button";
  generate.className = "ghost";
  generate.id = "alias";
  generate.textContent = "Suggest a nickname";
  generate.onclick = () => {
    if (nick.readOnly) return;
    const tags = [
      "SillyPoint",
      "FineLeg",
      "CoverDrive",
      "Googly",
      "Yorker",
      "ThirdUmpire",
      "Nightwatch",
    ];
    nick.value =
      tags[Math.floor(Math.random() * tags.length)] +
      String(100 + Math.floor(Math.random() * 900));
    nick.focus();
    nick.select();
  };
  nick.parentElement.after(generate);
  $("settings").querySelector("h2").textContent = "Choose your stand";
}
export function sidepanel() {
  if (!native) return;
  setupLobby();
  const feed = $("feed");
  const actions = document.createElement("div");
  actions.id = "watchBar";
  actions.innerHTML = `<button id="hold" aria-pressed="false">Ⅱ Hold chat</button><button id="compact" aria-pressed="false">Focus</button><button id="math" aria-expanded="false">Chase</button><button id="lookup">Duels</button>`;
  const dialog = document.createElement("dialog");
  dialog.id = "inStand";
  dialog.setAttribute("aria-label", "Player duels");
  dialog.innerHTML =
    '<button id="backToChat">← Back to chat</button><div id="lookupBody"></div>';
  document.body.append(dialog);
  const history = $("lookupBody");
  explorer(history, {
    insert: (text) => {
      const input = $("body");
      const combined = [input.value.trimEnd(), text].filter(Boolean).join(" ");
      if (combined.length > input.maxLength) return false;
      input.value = combined;
      dialog.close();
      input.focus();
      input.setSelectionRange(combined.length, combined.length);
      return true;
    },
  });
  actions.querySelector("#lookup").onclick = () => {
    dialog.showModal();
    history.shadowRoot.querySelector("details").open = true;
    dialog.scrollTop = 0;
  };
  $("backToChat").onclick = () => dialog.close();

  const calculator = document.createElement("div");
  calculator.id = "chase";
  calculator.hidden = true;
  calculator.innerHTML = `<div><label>Runs needed<input id="chaseRuns" type="number" min="1" max="999" inputmode="numeric"></label><label>Balls left<input id="left" type="number" min="1" max="600" inputmode="numeric"></label></div><p id="rates" role="status">Enter the equation from your stream.</p><div id="outcomes"></div><button class="ghost" id="undoBall">Undo</button><button class="ghost" id="clearBalls">Reset</button>`;
  $("feed").before(actions, calculator);
  $("feed").tabIndex = 0;
  const jump = document.createElement("button");
  jump.id = "jump";
  jump.hidden = true;
  feed.after(jump);
  let stack = [];
  function calculate() {
    const runs = $("chaseRuns").valueAsNumber,
      left = $("left").valueAsNumber;
    const valid =
      [runs, left].every(Number.isInteger) &&
      runs > 0 &&
      left > 0 &&
      runs <= 999 &&
      left <= 600;
    $("rates").textContent = valid
      ? runs +
        " from " +
        left +
        " · need " +
        ((runs * 6) / left).toFixed(2) +
        " per over"
      : "Enter the equation from your stream.";
    for (const b of $("outcomes").children) b.disabled = !valid;
    $("undoBall").disabled = !stack.length;
  }
  for (const id of ["chaseRuns", "left"])
    $(id).oninput = () => {
      stack = [];
      calculate();
    };
  for (const n of [0, 1, 2, 3, 4, 6]) {
    const b = document.createElement("button");
    b.textContent = n === 0 ? "Dot" : "+" + n;
    b.onclick = () => {
      const runs = $("chaseRuns").valueAsNumber,
        left = $("left").valueAsNumber;
      stack.push([runs, left]);
      if (runs <= n || left === 1) {
        $("rates").textContent =
          runs <= n
            ? "Target reached"
            : runs - n === 1
              ? "Scores level"
              : "Defended by " + (runs - n - 1) + " runs";
        for (const button of $("outcomes").children) button.disabled = true;
        $("undoBall").disabled = false;
        return;
      }
      $("chaseRuns").value = runs - n;
      $("left").value = left - 1;
      calculate();
    };
    $("outcomes").append(b);
  }
  $("undoBall").onclick = () => {
    if (stack.length) {
      [$("chaseRuns").value, $("left").value] = stack.pop();
      calculate();
    }
  };
  $("clearBalls").onclick = () => {
    stack = [];
    $("chaseRuns").value = $("left").value = "";
    calculate();
  };
  calculate();
  $("math").onclick = () => {
    calculator.hidden = !calculator.hidden;
    $("math").setAttribute("aria-expanded", !calculator.hidden);
    if (!calculator.hidden) {
      $("lens").open = false;
      $("chaseRuns").focus();
    }
  };
  $("lens").addEventListener("toggle", () => {
    if ($("lens").open) {
      calculator.hidden = true;
      $("math").setAttribute("aria-expanded", false);
    }
  });
  function focus(on) {
    $("chat").classList.toggle("concentrate", on);
    $("compact").setAttribute("aria-pressed", on);
    $("compact").textContent = on ? "Exit focus" : "Focus";
  }
  $("compact").onclick = () =>
    focus(!$("chat").classList.contains("concentrate"));
  const latest = () => {
    feed.scrollTop = feed.scrollHeight;
    jump.hidden = true;
  };
  jump.onclick = latest;
  const atEnd = () =>
    feed.scrollHeight - feed.clientHeight - feed.scrollTop < 48;
  feed.addEventListener("scroll", () => {
    if (atEnd()) jump.hidden = true;
  });
  document.addEventListener("keydown", (e) => {
    if (
      $("chat").hidden ||
      $("share").open ||
      dialog.open ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.isComposing
    )
      return;
    if (e.key === "Escape" && !calculator.hidden) {
      $("math").click();
      $("math").focus();
      return;
    }
    if (e.target.matches("input,select,textarea") || paused) return;
    if (e.key === "/") {
      e.preventDefault();
      $("body").focus();
    }
    if (e.key === "End") {
      e.preventDefault();
      latest();
    }
  });
  let paused = false;
  $("hold").onclick = () => {
    paused = !paused;
    $("hold").textContent = paused ? "▶ Resume chat" : "Ⅱ Hold chat";
    $("hold").setAttribute("aria-pressed", paused);
    $("chat").classList.toggle("paused", paused);
    if (paused) {
      $("lens").open = false;
      feed.inert = true;
      feed.setAttribute("aria-hidden", "true");
      jump.hidden = true;
    } else {
      feed.inert = false;
      feed.removeAttribute("aria-hidden");
      latest();
    }
  };
  return {
    reset() {
      dialog.close();
      if (paused) $("hold").click();
      focus(false);
      $("clearBalls").click();
      if (!calculator.hidden) $("math").click();
      jump.hidden = true;
    },
    before(view) {
      if (view !== "chat" || paused || atEnd()) {
        jump.hidden = true;
        return null;
      }
      const top = feed.getBoundingClientRect().top;
      const rows = [...feed.querySelectorAll("article[data-post]")];
      const anchor = rows.find((el) => el.getBoundingClientRect().bottom > top);
      if (!anchor) return null;
      return {
        id: anchor.dataset.post,
        y: anchor.getBoundingClientRect().top,
        tail: rows.at(-1).dataset.post,
      };
    },
    after(view, anchor) {
      if (view !== "chat" || paused || !anchor) return;
      const rows = [...feed.querySelectorAll("article[data-post]")];
      const restored = rows.find((el) => el.dataset.post === anchor.id);
      if (restored)
        feed.scrollTop += restored.getBoundingClientRect().top - anchor.y;
      if (rows.at(-1)?.dataset.post !== anchor.tail) jump.hidden = false;
      jump.textContent = "New messages ↓";
    },
  };
}
