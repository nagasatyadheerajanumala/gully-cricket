import { players, batters, bowlers, duel, matches, phases } from "./index.js";
export function explorer(host, { insert } = {}) {
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
 *{box-sizing:border-box}details{margin:9px 0;padding:12px;background:#122d2c;border:1px solid #315451;border-radius:14px;color:#eaf5f1;font:14px/1.4 system-ui}
 summary{cursor:pointer;font-weight:700;color:#c5f663}p{color:#b6cfcb;font-size:12px}nav{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}label{display:block;min-width:0;flex:1;color:#c6d8d5;font-size:12px}
 button,select,input{color:#d7eee5;background:#0c2120;font:inherit;border:1px solid #385754;border-radius:9px;padding:8px;cursor:pointer}
 input,select{width:100%;margin-top:5px;font-size:13px}button{font-size:12px}button:hover{color:#c5f663}
 header{border-radius:14px;background:linear-gradient(120deg,#225246,#18312f);padding:14px;margin-top:12px}
 b{font-size:29px;color:#d4ff8a;letter-spacing:-1px}small{display:block;color:#b7dad2}
 #numbers{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}
 #numbers strong{font-size:18px}h4{margin-bottom:6px}article{border-top:1px solid #335751;padding:8px 0}
 .line{display:flex;justify-content:space-between;gap:7px;font-size:13px}
 #games{max-height:235px;overflow:auto}
 progress{display:block;width:100%;height:6px;accent-color:#a6db71;margin-top:7px}
 </style><details><summary>Head to head · India men’s T20Is</summary>
 <p id="coverage"></p>
 <nav><button data-pair="ba607b88,e62dd25d">Kohli v Rabada</button><button data-pair="8ee36b18,244048f6">Nissanka v Arshdeep</button></nav>
 <input id="find" type="search" aria-label="Search batters" placeholder="Search batters by name">
 <nav><label>Batter<select id="bat"></select></label><label>Bowler<select id="bowl"></select></label></nav>
 <nav><label>Period<select id="period"><option value="">All indexed</option><option value="2020-01-01">Since 2020</option><option value="2024-01-01">Since 2024</option><option value="final">Before 2024 final</option></select></label>
 <label>Overs<select id="phase"><option value="-1">All overs</option></select></label></nav>
 <button id="insert" hidden>Insert stats into draft</button>
 <div id="result" aria-live="polite"></div><p>Source · Cricsheet, CC BY 4.0. Coverage is partial. Wides do not count as balls faced. Run-outs do not count as bowler dismissals. Regulation innings only.</p></details>`;
  const $ = (id) => root.getElementById(id);
  const make = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  $("coverage").textContent =
    matches.length +
    " matches · " +
    players.length +
    " players · through " +
    matches.at(-1)[0] +
    ". Historical results can spoil replays.";
  phases.forEach((p, i) => $("phase").add(new Option(p, i)));
  function render() {
    const period = $("period").value,
      phase = Number($("phase").value);
    $("insert").hidden = true;
    if (!$("bat").value || !$("bowl").value) {
      $("result").textContent = "No match. Try a surname such as Kohli.";
      return;
    }
    const stats = duel(Number($("bat").value), Number($("bowl").value), {
      phase,
      ...(period === "final" ? { before: "2024-06-29" } : { since: period }),
    });
    const result = $("result");
    result.replaceChildren();
    if (!stats.games) {
      result.append(
        make(
          "p",
          "No recorded deliveries for those filters. Try a wider period or all overs.",
        ),
      );
      return;
    }
    if (insert) {
      const names = ["bat", "bowl"].map((k) => $(k).selectedOptions[0].text);
      const filter =
        period === "final"
          ? "before 29 Jun 2024"
          : (period ? "since " + period.slice(0, 4) + " " : "") +
            "through Sep 26 2025";
      const summary =
        names.join(" v ") +
        ": " +
        stats.runs +
        " runs off " +
        stats.balls +
        " balls, " +
        stats.outs +
        " outs · " +
        stats.games +
        " indexed India T20Is, " +
        filter +
        (phase < 0 ? "" : " · " + phases[phase]) +
        " (Cricsheet)";
      $("insert").hidden = false;
      $("insert").textContent = "Insert stats into draft";
      $("insert").onclick = () => {
        if (!insert(summary))
          $("insert").textContent = "Not enough room in your draft";
      };
    }
    const score = make("header", "");
    score.append(
      make("small", stats.games + " matches · " + stats.balls + " balls faced"),
      make("b", stats.runs + " runs"),
    );
    const figures = make("div", "");
    figures.id = "numbers";
    for (const [value, label] of [
      [stats.sr, "Strike rate"],
      [stats.outs, "Dismissals"],
      [stats.dots, "Dots"],
      [stats.fours, "Fours"],
      [stats.sixes, "Sixes"],
      [stats.outs ? (stats.runs / stats.outs).toFixed(1) : "—", "Average"],
    ]) {
      const cell = make("div", "");
      cell.append(make("strong", value), make("small", label));
      figures.append(cell);
    }
    score.append(figures);
    result.append(score);
    if (stats.balls < 30)
      result.append(
        make(
          "p",
          "Small sample · fewer than 30 balls. Treat this as context, not a prediction.",
        ),
      );
    const line = (label, s) => {
      const row = make("article", ""),
        top = make("div", "");
      top.className = "line";
      top.append(
        make("span", label),
        make("strong", s.runs + " (" + s.balls + ")"),
      );
      row.append(top);
      return row;
    };
    if (phase === -1) {
      result.append(make("h4", "Runs by phase"));
      for (const s of stats.splits) {
        const row = line(s.label, s);
        const bar = make("progress", "");
        bar.max = Math.max(1, stats.runs);
        bar.value = s.runs;
        bar.setAttribute("aria-label", s.label + " · " + s.runs + " runs");
        row.append(bar);
        result.append(row);
      }
    }
    result.append(make("h4", "Match ledger"));
    const ledger = make("div", "");
    ledger.id = "games";
    for (const s of stats.meetings) {
      const row = line(s.date, s);
      row.append(
        make(
          "small",
          "India v " +
            s.opponent +
            " · #" +
            s.match +
            (s.outs ? " · dismissed" : ""),
        ),
      );
      ledger.append(row);
    }
    result.append(ledger);
  }
  function selectBatter(preferred) {
    const opponents = $("bat").value ? bowlers(Number($("bat").value)) : [];
    $("bowl").replaceChildren(
      ...opponents.map((p) => new Option(p.name, p.index)),
    );
    const pick = opponents.find((p) => p.id === preferred);
    if (pick) $("bowl").value = String(pick.index);
    render();
  }
  let loaded = false;
  function preset(pair) {
    $("find").value = "";
    fillBatters();
    const [a, b] = pair.split(",");
    $("bat").value = String(players.findIndex((p) => p.id === a));
    $("phase").value = "-1";
    $("period").value = "";
    selectBatter(b);
  }
  function fillBatters() {
    const term = $("find").value.trim().toLowerCase();
    const results = batters.filter((p) => p.name.toLowerCase().includes(term));
    $("bat").replaceChildren(
      ...results.map((p) => new Option(p.name, p.index)),
    );
  }
  $("find").oninput = () => {
    fillBatters();
    selectBatter();
  };
  const details = root.querySelector("details");
  new MutationObserver(() => {
    if (!details.open || loaded) return;
    loaded = true;
    preset(root.querySelector("button").dataset.pair);
  }).observe(details, { attributeFilter: ["open"] });
  for (const button of root.querySelectorAll("[data-pair]"))
    button.onclick = () => preset(button.dataset.pair);
  $("bat").onchange = () => selectBatter();
  for (const id of ["bowl", "phase", "period"]) $(id).onchange = render;
}
