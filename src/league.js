import {
  collection,
  doc,
  getDocs,
  getDoc,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { cricket, evaluateLineup } from "./sports/index.js";
import { fiveASide } from "../examples/football.js";
import { basketball } from "../examples/basketball.js";
export function league(account) {
  const selector = document.getElementById("sport");
  const switchSport = () =>
    mount(account, [cricket, fiveASide, basketball][selector.selectedIndex]);
  selector.onchange = switchSport;
  switchSport();
}
function mount(account, sport) {
  const $ = (id) => document.getElementById(id);
  const block = (tag, text) => {
    const n = document.createElement(tag);
    n.textContent = text;
    return n;
  };
  $("squad").replaceChildren();
  $("hosted").hidden = sport !== cricket;
  $("rulesText").textContent =
    "Pick " +
    sport.size +
    " from both teams. Captain scores double. " +
    (sport === cricket
      ? "Historical results ahead."
      : "Local practice with fictional stats.");
  const key = "draft." + sport.id;
  let { picks, captain } = JSON.parse(
    localStorage.getItem(key) || '{"picks":[],"captain":""}',
  );
  let revealed = false;
  $("fixture").textContent = sport.title;
  $("date").textContent = sport.subtitle + " · Replay challenge";
  $("terms").textContent = sport.terms;
  const selected = () => sport.roster.filter((p) => picks.includes(p.id));
  function update() {
    localStorage.setItem(key, JSON.stringify({ picks, captain }));
    const count = picks.length;
    $("draftCount").textContent = count + " / " + sport.size + " picked";
    $("captain").replaceChildren(
      new Option("Choose captain · 2×", ""),
      ...selected().map((p) => new Option(p.name, p.id)),
    );
    $("captain").value = captain;
    const score = evaluateLineup(sport, picks, captain);
    $("showScore").disabled = !score;
    $("publishXI").disabled = !score;
    $("breakdown").replaceChildren();
    $("draftHint").textContent =
      count === sport.size && !score
        ? "Pick from both teams and select your captain."
        : "";
    if (score && revealed) {
      $("breakdown").append(block("h2", score.total + " pts"));
      const best = selected().sort(
        (a, b) => sport.points(b) - sport.points(a),
      )[0];
      const swing =
        sport.points(best) -
        sport.points(selected().find((p) => p.id === captain));
      $("breakdown").append(
        block(
          "p",
          swing
            ? "Same team with " +
                best.name +
                " as captain would have earned " +
                swing +
                " extra points."
            : "Your captain earned the most points in your team.",
        ),
      );
      for (const { player, points } of score.breakdown) {
        const row = block(
          "p",
          player.name +
            (player.id === captain ? " (C)" : "") +
            " · " +
            points +
            " pts",
        );
        row.append(block("br", ""), block("span", sport.explain(player)));
        $("breakdown").append(row);
      }
    }
    for (const button of $("squad").children) {
      const active = picks.includes(button.value);
      button.setAttribute("aria-pressed", active);
      button.disabled = !active && count >= sport.size;
    }
  }
  for (const player of sport.roster) {
    const b = block("button", player.name);
    b.prepend(block("span", player.team + "  "));
    b.value = player.id;
    b.onclick = () => {
      if (picks.includes(player.id)) {
        picks = picks.filter((id) => id !== player.id);
        if (captain === player.id) captain = "";
      } else if (picks.length < sport.size) picks.push(player.id);
      revealed = false;
      update();
    };
    $("squad").append(b);
  }
  $("captain").onchange = () => {
    captain = $("captain").value;
    update();
  };
  $("clearXI").onclick = () => {
    picks = [];
    captain = "";
    revealed = false;
    update();
  };
  $("showScore").onclick = () => {
    revealed = true;
    update();
  };
  const entries = (db) => collection(db, "contests", sport.id, "entries");
  async function board(publish) {
    const status = $("leagueStatus");
    status.textContent = "Loading…";
    const score = evaluateLineup(sport, picks, captain);
    $("rankings").replaceChildren();
    try {
      const { db, user, profile } = await account();
      if (!user || !profile) {
        status.textContent =
          "Sign in and claim a handle under Fan profile first.";
        return;
      }
      const ref = doc(entries(db), user.uid);
      if (publish) {
        if (!score) return;
        await setDoc(ref, {
          handle: profile.handle,
          picks,
          captain,
          total: score.total,
          at: serverTimestamp(),
        });
      }
      const [list, own] = await Promise.all([
        getDocs(query(entries(db), orderBy("total", "desc"), limit(50))),
        getDoc(ref),
      ]);
      status.textContent = own.exists()
        ? "Locked entry · " + own.data().total + " pts"
        : "Top 50 · no entry yet";
      let previous,
        rank = 0;
      list.docs.forEach((row, i) => {
        const entry = row.data();
        if (previous !== entry.total) rank = i + 1;
        previous = entry.total;
        const details = block("details", "");
        details.append(
          block(
            "summary",
            "#" + rank + "  @" + entry.handle + "  ·  " + entry.total + " pts",
          ),
          block(
            "p",
            sport.roster
              .filter((p) => entry.picks.includes(p.id))
              .map((p) => p.name + (p.id === entry.captain ? " (C)" : ""))
              .join(", "),
          ),
        );
        $("rankings").append(details);
      });
    } catch {
      status.textContent =
        "Could not load or publish. Only one permanent entry per account. Check the leaderboard before retrying.";
    }
  }
  $("publishXI").onclick = () => board(true);
  $("refreshBoard").onclick = () => board(false);
  update();
}
