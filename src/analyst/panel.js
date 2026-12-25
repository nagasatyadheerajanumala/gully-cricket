import { directAnswer } from "./query.js";
import { snapshot, stamp, recap, retrieve, scenario } from "./engine.js";
import { selectEvidence } from "./local.js";
import { dubai, barbados, scorebook } from "./fixtures.js";
import { saveRecap } from "./card.js";

export function analyst(host, manual = false, fixture = dubai) {
  const root = host.shadowRoot || host.attachShadow({ mode: "open" });
  const key = "gully." + fixture.id + ".";
  const store = fixture.id === "local" ? new Map() : null;
  const read = (id) => (store ? store.get(id) : localStorage.getItem(key + id));
  const write = (id, value) =>
    store
      ? store.set(id, String(value))
      : localStorage.setItem(key + id, value);
  const clear = (id) =>
    store ? store.delete(id) : localStorage.removeItem(key + id);
  const format = fixture.video ? stamp : (n) => "Ball #" + n;
  let exportData = null;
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
 main{overflow-wrap:anywhere}a{color:#c5f663;font-size:12px}b{display:block}label{font-size:12px} [hidden]{display:none}
 #trend{display:flex;gap:3px;align-items:end;height:52px;margin:5px 0}#trend button{padding:0;flex:1;border:none;border-radius:4px 4px 0 0;background:#6faea7;font-size:10px;color:#08191a;font-weight:800}#trend button[data-out=true]{background:#ffa89b}
 </style><details><summary>Ask Gully · Analyst &amp; my recap</summary><main>
 <small id="fixture"></small>
 ${manual ? '<nav><select id="book" aria-label="Choose a match"><option value="dubai">Dubai · IND v SL</option><option value="barbados">2024 final · IND v SA</option></select><button id="choose">Import T20</button></nav><input id="upload" hidden type="file" accept=".json,application/json"><p id="fileStatus" role="status">Cricsheet JSON · stays in this tab</p>' : ""}
 ${manual ? '<input id="slider" aria-label="Replay position" type="range" min="0" max="2165" value="1185"><nav><button data-time="284">Powerplay</button><button data-time="1185">Chase</button><button data-time="1497">Final over</button><button data-time="1905">Super Over</button></nav>' : ""}
 <b id="score"></b><div id="strip" aria-label="Recent deliveries"></div><div id="pressure"></div>
 <div id="swing"><small>Completed overs · coral marks wickets</small><div id="trend"></div><p id="overDetail"></p></div>
 <div id="scenario"><small>What if the next legal ball goes for…</small><nav><button>0</button><button>1</button><button>2</button><button>4</button><button>6</button></nav><p id="projection" aria-live="polite"></p></div>
 <nav><button id="ask">Ask analyst</button><button id="mine">My recap</button><button id="duel">Duels</button></nav>
 <div id="pairs" hidden><nav><select id="batter" aria-label="Batter"></select><select id="bowler" aria-label="Bowler"></select></nav></div>
 <div id="questions">
 <form><input maxlength="180" required aria-label="Cricket question" placeholder="How is Nissanka batting?"><button>Ask</button></form>
 <nav id="quick"><button>Chase plan</button><button>Forecast</button><button>Last 12</button><button>Matchup</button><button>Tactical options</button></nav>
 <label><input type="checkbox" id="model"> Use on-device AI · may download a model</label>
 </div>
 <div id="preferences" hidden><nav><select aria-label="Supporting" id="team"><option value="">Both teams</option></select><select id="player" aria-label="Focus player"><option value="">Any player</option></select></nav>
 <nav><select id="window" aria-label="Recap period"><option value="away">Since I left</option><option value="mark">Since my bookmark</option><option value="180">Last 3 minutes</option><option value="600">Last 10 minutes</option><option value="all">Match so far</option></select><select id="length" aria-label="Recap length"><option value="3">3 moments</option><option value="6">6 moments</option></select></nav>
 <nav><button id="mark"></button><button id="clear">Clear</button><button id="copy">Copy recap</button><button id="png">Save PNG</button></nav></div>
 <div id="output" aria-live="polite"></div><small id="credit"></small>
 </main></details>`;
  const $ = (id) => root.getElementById(id),
    out = $("output"),
    form = root.querySelector("form"),
    field = form.querySelector("input"),
    panel = root.querySelector("details");
  $("fixture").textContent = fixture.title;
  $("credit").textContent = fixture.video
    ? "Cricsheet · approximate highlight times. Links open YouTube."
    : "Cricsheet format · # counts deliveries including wides and no-balls. Select a citation to revisit it.";
  for (const t of fixture.teams) $("team").add(new Option(t, t));
  if (!fixture.video) {
    $("window").options[0].remove();
    $("window").options[1].text = "Last 12 deliveries";
    $("window").options[1].value = "12";
    $("window").options[2].text = "Last 30 deliveries";
    $("window").options[2].value = "30";
  }
  if (manual) {
    if (fixture.id === "local")
      $("book").add(new Option("Imported match", "local"));
    $("book").value = fixture.id;
    const switchTo = (match) => {
      controller?.abort();
      analyst(host, true, match);
      host.shadowRoot.querySelector("details").open = true;
    };
    $("book").onchange = () =>
      switchTo($("book").value === "dubai" ? dubai : barbados);
    const upload = $("upload");
    $("choose").onclick = () => upload.click();
    upload.onchange = async () => {
      const file = upload.files[0];
      if (!file) return;
      upload.value = "";
      const status = $("fileStatus");
      try {
        if (file.size > 2000000) throw Error("Select a JSON file under 2 MB.");
        const match = scorebook(JSON.parse(await file.text()));
        if (upload.isConnected) switchTo(match);
      } catch (error) {
        status.textContent =
          error.constructor === Error
            ? error.message
            : "Unable to read the file. Choose a Cricsheet JSON match.";
      }
    };
    if (!fixture.video) {
      const slider = $("slider");
      slider.max = fixture.log.length;
      slider.value = 0;
      slider.setAttribute("aria-label", "Delivery number");
      const nav = slider.nextElementSibling;
      nav.replaceChildren();
      for (const [label, time] of [
        ["← Ball", "prev"],
        ["Ball →", "next"],
        ["Chase", fixture.log.find((x) => x.inning === 1).time - 1],
        [
          "Final over",
          fixture.log.find((x) => x.inning === 1 && x.ball === 114)?.time,
        ],
        ["Result", fixture.log.length],
      ]) {
        if (time == null) continue;
        const b = document.createElement("button");
        b.textContent = label;
        b.dataset.time = time;
        nav.append(b);
      }
      field.placeholder =
        fixture.id === "barbados"
          ? "Kohli vs Rabada"
          : "What happened in over 3?";
    }
  }
  for (const p of fixture.roster) $("player").add(new Option(p.name, p.id));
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
  const bookmark = () => Number(read("mark") || 0);
  function show(title, items = []) {
    out.replaceChildren();
    const status = document.createElement("p");
    status.textContent = title;
    out.append(status);
    for (const item of items) {
      const article = document.createElement("article"),
        heading = document.createElement("b"),
        link = document.createElement(fixture.video ? "a" : "button");
      heading.textContent = item.title;
      if (fixture.video) {
        link.href =
          "https://www.youtube.com/watch?v=zryGpo3FQZY&t=" +
          Math.max(0, item.at - 5) +
          "s";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      } else
        link.onclick = () => {
          $("slider").value = item.at;
          update(item.at, true);
        };
      link.textContent = "▶ " + format(item.at) + " · " + item.source;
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
        ? Number(read("away") || 0)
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
      ? "Move " + format(bookmark()) + " here"
      : "Bookmark now";
    $("png").disabled = $("copy").disabled = !clips.length;
    if (!clips.length)
      return show(
        since > now
          ? "Your bookmark is ahead. Choose another period."
          : "No new deliveries in this window.",
      );
    const focus = fixture.roster.find((p) => p.id === $("player").value);
    const details = [];
    if (focus) {
      const focusId = fixture.roster.indexOf(focus);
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
      ($("team").value ? $("team").value + " · " : "") +
      format(since) +
      " – " +
      format(now) +
      " · " +
      summary +
      " " +
      details.join(" ");
    show(title, clips);
    exportData = { fixture, state, clips, title };
    copy = [
      "Gully · " + fixture.title,
      title,
      ...clips.map((c) => format(c.at) + " " + c.body + " " + c.source),
    ].join("\n");
  }
  $("png").onclick = () => {
    if (exportData && state && recapping) saveRecap(exportData);
  };
  let comparing = false;
  function duels() {
    const rows = state?.duels || [];
    for (const [id, key] of [
      ["batter", "bat"],
      ["bowler", "bowl"],
    ]) {
      const el = $(id),
        selected = el.value;
      el.replaceChildren(
        new Option(id === "batter" ? "All batters" : "All bowlers", ""),
      );
      for (const n of new Set(rows.map((d) => d[key])))
        el.add(new Option(fixture.roster[n].name, String(n)));
      el.value = selected;
      if (el.selectedIndex < 0) el.selectedIndex = 0;
    }
    const results = rows.filter(
      (d) =>
        (!$("batter").value || Number($("batter").value) === d.bat) &&
        (!$("bowler").value || Number($("bowler").value) === d.bowl),
    );
    show(
      results.length
        ? "This innings · most balls faced first"
        : "No meetings in this innings yet.",
      results,
    );
  }
  $("batter").onchange = $("bowler").onchange = duels;
  $("duel").onclick = () => mode(false, true);
  function mode(value, compare = false) {
    comparing = compare;
    $("pairs").hidden = !compare;
    $("duel").setAttribute("aria-pressed", compare);
    controller?.abort();
    recapping = value;
    $("preferences").hidden = !value;
    $("questions").hidden = value || compare;
    $("mine").setAttribute("aria-pressed", value);
    $("ask").setAttribute("aria-pressed", !value && !compare);
    if (compare) return duels();
    if (value) {
      if (!state) {
        $("png").disabled = $("copy").disabled = true;
        show("Waiting for play.");
      } else summarize();
    } else show("Ask for a score, player, matchup or tactical option.");
  }
  $("mine").onclick = () => mode(true);
  $("ask").onclick = () => mode(false);
  $("window").value = manual ? "mark" : "away";
  for (const id of ["team", "player", "window", "length"]) {
    $(id).value = read(id) ?? $(id).value;
    $(id).onchange = () => {
      write(id, $(id).value);
      summarize();
    };
  }
  $("mark").onclick = () => {
    write("mark", Math.floor(now));
    $("window").value = "mark";
    write("window", "mark");
    summarize();
  };
  $("clear").onclick = () => {
    clear("away");
    clear("mark");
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
      time = format(now);
    const answer = directAnswer(state, question);
    if (answer) return show(answer.label + " · " + time, answer.cards);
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
    if (rewind || (force && manual && !recapping && !comparing)) {
      controller?.abort();
      out.replaceChildren();
    }
    const previous = state;
    state = snapshot(time, fixture);
    if (comparing && (force || previous?.last !== state?.last)) duels();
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
          bar.onclick = () => {
            const detail = directAnswer(state, "over " + d.over);
            $("overDetail").textContent = detail.cards
              .map((c) => c.title + " · " + c.body)
              .join(" ");
          };
          return bar;
        }),
      );
    }
    $("score").textContent =
      format(time) + " · " + (state?.source || "Before play");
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
        ["12", "30", "180", "600"].includes($("window").value))
    ) {
      $("png").disabled = $("copy").disabled = !state;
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
        const t = b.dataset.time;
        $("slider").value = t === "prev" ? now - 1 : t === "next" ? now + 1 : t;
        move();
      };
    move();
  }
  mode(false);
  update.away = () => {
    if (!manual && now > 0) write("away", Math.floor(now));
    controller?.abort();
  };
  return update;
}
