import { snapshot, stamp, recap, retrieve, scenario } from "./engine.js";
import { selectEvidence } from "./local.js";
import { cricket } from "../sports/index.js";
const key = "gully.dubai.";
export function analyst(host, manual = false) {
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
 *{box-sizing:border-box} :host{display:block;color:#e5edf0;font:14px/1.45 system-ui}
 details{background:#13282b;border:1px solid #325252;border-radius:14px;margin:7px 0;overflow:auto;max-height:${manual ? "none" : "43vh"}}
 summary{cursor:pointer;padding:10px 13px;font-weight:700;color:#c5f663;position:sticky;top:0;background:#13282b;z-index:1}
 main{padding:0 12px 12px}button,input,select{min-width:0;border-radius:9px;padding:8px;font:inherit;font-size:13px;border:1px solid #3b5456;background:#0d1f21;color:#f3f8f8}
 button{cursor:pointer}button:hover,button[aria-pressed=true],form button{background:#c5f663;color:#102426}
 form,nav{display:flex;gap:5px;flex-wrap:wrap;margin:8px 0}input,select{flex:1}input[type=range]{width:100%;accent-color:#c5f663}
 #strip{display:flex;gap:4px;flex-wrap:wrap;margin:7px 0}i{font:700 12px/22px system-ui;min-width:22px;padding:0 3px;text-align:center;border-radius:7px;background:#274649}
 .hit{background:#bdf87b;color:#182915}.out{background:#ff9a87;color:#311814}
 small,p{color:#b6ccca;font-size:12px;margin:6px 0}article{border-left:2px solid #9bcbd2;padding:4px 10px;margin:10px 0}
 a{color:#c5f663;font-size:12px}b{display:block}label{font-size:12px} [hidden]{display:none}
 #trend{display:flex;gap:3px;align-items:end;height:52px;margin:5px 0}#trend button{padding:0;flex:1;border:none;border-radius:4px 4px 0 0;background:#6faea7;font-size:10px;color:#08191a;font-weight:800}#trend button[data-out=true]{background:#ffa89b}
 </style><details><summary>Ask Gully · Analyst &amp; my recap</summary><main>
 <small>IND v SL · Dubai 2025 · Highlights</small>
 ${manual ? '<input id="slider" aria-label="Replay position" type="range" min="0" max="2165" value="1185"><nav><button data-time="284">Powerplay</button><button data-time="1185">Chase</button><button data-time="1497">Final over</button><button data-time="1905">Super Over</button></nav>' : ""}
 <b id="score"></b><div id="strip" aria-label="Recent deliveries"></div><div id="pressure"></div>
 <div id="swing"><small>Completed overs · coral marks wickets</small><div id="trend"></div><p id="overDetail"></p></div>
 <div id="scenario"><small>What if the next legal ball goes for…</small><nav><button>0</button><button>1</button><button>2</button><button>4</button><button>6</button></nav><p id="projection" aria-live="polite"></p></div>
 <nav><button id="ask">Ask analyst</button><button id="mine">My recap</button></nav>
 <div id="questions">
 <form><input maxlength="180" required aria-label="Cricket question" placeholder="How is Nissanka batting?"><button>Ask</button></form>
 <nav id="quick"><button>Chase plan</button><button>Last 12</button><button>Matchup</button><button>Tactical options</button></nav>
 <label><input type="checkbox" id="model"> Use on-device AI · may download a model</label>
 </div>
 <div id="preferences" hidden><nav><select aria-label="Supporting" id="team"><option value="">Both teams</option><option>IND</option><option>SL</option></select><select id="player" aria-label="Focus player"><option value="">Any player</option></select></nav>
 <nav><select id="window" aria-label="Recap period"><option value="away">Since I left</option><option value="mark">Since my bookmark</option><option value="180">Last 3 minutes</option><option value="600">Last 10 minutes</option><option value="all">Match so far</option></select><select id="length" aria-label="Recap length"><option value="3">3 moments</option><option value="6">6 moments</option></select></nav>
 <nav><button id="mark"></button><button id="clear">Clear</button><button id="copy">Copy recap</button></nav></div>
 <div id="output" aria-live="polite"></div><small>Cricsheet · approximate video times. A link opens the corresponding highlight on YouTube.</small>
 </main></details>`;
  const $ = (id) => root.getElementById(id),
    out = $("output"),
    form = root.querySelector("form"),
    field = form.querySelector("input"),
    panel = root.querySelector("details");
  for (const p of cricket.roster) $("player").add(new Option(p.name, p.id));
  let now = 0,
    state,
    controller,
    recapping = false,
    lastTime = -1,
    copy = "";
  let selectedRuns = null;
  for (const b of $("scenario").querySelectorAll("button"))
    b.onclick = () => {
      selectedRuns = Number(b.textContent);
      for (const option of $("scenario").querySelectorAll("button"))
        option.setAttribute("aria-pressed", option === b);
      $("projection").textContent = scenario(state, selectedRuns);
    };
  const bookmark = () => Number(localStorage.getItem(key + "mark") || 0);
  function show(title, items = []) {
    out.replaceChildren();
    const status = document.createElement("p");
    status.textContent = title;
    out.append(status);
    for (const item of items) {
      const article = document.createElement("article"),
        heading = document.createElement("b"),
        link = document.createElement("a");
      heading.textContent = item.title;
      link.href =
        "https://www.youtube.com/watch?v=zryGpo3FQZY&t=" +
        Math.max(0, item.at - 5) +
        "s";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "▶ " + stamp(item.at) + " · " + item.source;
      article.append(
        heading,
        document.createTextNode(item.body),
        document.createElement("br"),
        link,
      );
      out.append(article);
    }
  }
  function summarize() {
    if (!state) return;
    $("copy").textContent = "Copy recap";
    const period = $("window").value;
    const since =
      period === "away"
        ? Number(localStorage.getItem(key + "away") || 0)
        : period === "mark"
          ? bookmark()
          : period === "all"
            ? 0
            : Math.max(0, now - Number(period));
    const { summary, clips } = recap(
      state,
      since,
      $("team").value,
      $("player").value,
      Number($("length").value),
    );
    $("mark").textContent = bookmark()
      ? "Move " + stamp(bookmark()) + " here"
      : "Bookmark now";
    $("copy").disabled = !clips.length;
    if (!clips.length)
      return show(
        since > now
          ? "Your bookmark is ahead. Choose another period."
          : "No new deliveries in this window.",
      );
    const focus = cricket.roster.find((p) => p.id === $("player").value);
    const details = [];
    if (focus) {
      const focusId = cricket.roster.indexOf(focus);
      const involved = state.seen.filter(
        (d) => d.time > since && (d.bat === focusId || d.bowl === focusId),
      );
      const runs = involved
        .filter((d) => d.bat === focusId)
        .reduce((n, d) => n + d.runs, 0);
      const wickets = involved.filter(
        (d) => d.bowl === focusId && d.out && d.out !== "run out",
      ).length;
      details.push(
        focus.name +
          (involved.length
            ? " · " +
              runs +
              " runs and " +
              wickets +
              " bowling wickets in this window."
            : " did not bat or bowl in this window."),
      );
    }
    const title =
      stamp(since) +
      " – " +
      stamp(now) +
      " · " +
      summary +
      " " +
      details.join(" ");
    show(title, clips);
    copy = [
      "Gully · India v Sri Lanka",
      title,
      ...clips.map((c) => stamp(c.at) + " " + c.body + " " + c.source),
    ].join("\n");
  }
  function mode(value) {
    controller?.abort();
    recapping = value;
    $("preferences").hidden = !value;
    $("questions").hidden = value;
    $("mine").setAttribute("aria-pressed", value);
    $("ask").setAttribute("aria-pressed", !value);
    if (value) {
      if (!state) {
        $("copy").disabled = true;
        show("Waiting for play.");
      } else summarize();
    } else show("Ask for a score, player, matchup or tactical option.");
  }
  $("mine").onclick = () => mode(true);
  $("ask").onclick = () => mode(false);
  $("window").value = manual ? "mark" : "away";
  for (const id of ["team", "player", "window", "length"]) {
    $(id).value = localStorage.getItem(key + id) ?? $(id).value;
    $(id).onchange = () => {
      localStorage.setItem(key + id, $(id).value);
      summarize();
    };
  }
  $("mark").onclick = () => {
    localStorage.setItem(key + "mark", Math.floor(now));
    $("window").value = "mark";
    localStorage.setItem(key + "window", "mark");
    summarize();
  };
  $("clear").onclick = () => {
    localStorage.removeItem(key + "away");
    localStorage.removeItem(key + "mark");
    summarize();
  };
  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(copy);
      $("copy").textContent = "Copied";
    } catch {
      $("copy").textContent = "Copy unavailable";
    }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!state) return show("Wait for the first delivery.");
    controller?.abort();
    controller = new AbortController();
    const { signal } = controller,
      question = field.value.trim(),
      notes = state.notes,
      time = stamp(now);
    let cards,
      source = "Scorecard search";
    if ($("model").checked) {
      show("Preparing local AI…");
      try {
        cards = await selectEvidence(question, notes, signal);
        source = "On-device AI · evidence selection";
      } catch {
        source = "Local AI unavailable · scorecard search";
      }
    }
    if (signal.aborted) return;
    cards ??= retrieve(notes, question);
    show(
      source +
        " · " +
        time +
        (cards.length
          ? ""
          : " · No matching evidence yet. Try a player or score."),
      cards,
    );
  };
  for (const b of $("quick").children)
    b.onclick = () => {
      field.value = b.textContent;
      form.requestSubmit();
    };
  function update(time, force = false) {
    const rewind = time < now;
    now = time;
    if (!panel.open && !force) return;
    if (!force && !rewind && Math.floor(time) === lastTime) return;
    lastTime = Math.floor(now);
    if (rewind) {
      controller?.abort();
      out.replaceChildren();
    }
    const previous = state;
    state = snapshot(time);
    $("scenario").hidden = !state || state.done || state.needed === null;
    if (state && selectedRuns !== null)
      $("projection").textContent = scenario(state, selectedRuns);
    $("swing").hidden = !state?.history.length;
    if (previous?.last !== state?.last || force) {
      $("overDetail").textContent = "";
      const series = state?.history || [];
      const max = Math.max(1, ...series.map((d) => d.runs));
      $("trend").replaceChildren(
        ...series.map((d) => {
          const bar = document.createElement("button");
          bar.style.height = 14 + (38 * d.runs) / max + "px";
          bar.dataset.out = String(!!d.wickets);
          bar.textContent = d.runs;
          bar.title =
            "Over " +
            d.over +
            " · " +
            d.runs +
            " runs · " +
            d.wickets +
            " wickets";
          bar.setAttribute("aria-label", bar.title);
          bar.onclick = () => ($("overDetail").textContent = bar.title);
          return bar;
        }),
      );
    }
    $("score").textContent =
      stamp(time) + " · " + (state?.source || "Before play");
    $("pressure").textContent =
      state?.pressure || "Waiting for the first delivery.";
    $("strip").replaceChildren(
      ...(state?.strip || []).map((item) => {
        const chip = document.createElement("i");
        chip.className =
          item === "W" ? "out" : ["4", "6"].includes(item) ? "hit" : "";
        chip.textContent = item;
        return chip;
      }),
    );
    if (
      recapping &&
      (force ||
        rewind ||
        previous?.last !== state?.last ||
        ["180", "600"].includes($("window").value))
    ) {
      $("copy").disabled = !state;
      if (state) summarize();
      else show("Waiting for the first ball.");
    }
  }
  panel.ontoggle = () => {
    controller?.abort();
    out.replaceChildren();
    if (panel.open) update(now, true);
  };
  if (manual) {
    const move = () => update(Number($("slider").value), true);
    $("slider").oninput = move;
    for (const b of root.querySelectorAll("[data-time]"))
      b.onclick = () => {
        $("slider").value = b.dataset.time;
        move();
      };
    move();
  }
  mode(false);
  update.away = () => {
    if (!manual && now > 0) localStorage.setItem(key + "away", Math.floor(now));
    controller?.abort();
  };
  return update;
}
