import { snapshot } from "./analyst/engine.js";
import { balls } from "./balls.js";

// A single fact, calculated only when an edited checkpoint changes.
export function insightRail(root) {
  const rail = root.querySelector("#insight"),
    label = root.querySelector("#moment"),
    toggle = root.querySelector("#toggleInsight");
  const revisit = root.querySelector("#revisit");
  let last,
    enabled = localStorage.getItem("gully.insights") !== "off",
    tabId;
  const refresh = () => {
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.textContent = enabled ? "Insights on" : "Insights off";
    rail.hidden = !enabled || !last;
    revisit.disabled = !last;
  };
  toggle.onclick = () => {
    enabled = !enabled;
    localStorage.setItem("gully.insights", enabled ? "on" : "off");
    refresh();
  };
  revisit.onclick = async () => {
    if (!last || !tabId) return;
    const cue = last;
    try {
      const [active] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (active?.id !== tabId) return;
      const response = await chrome.tabs.sendMessage(tabId, {
        type: "gully-revisit",
        at: Math.max(0, cue[0] - 7),
      });
      if (!response?.moved) throw Error();
    } catch {
      label.textContent = "Replay unavailable. Wait for the match to resume.";
    }
  };
  refresh();
  return (time, id) => {
    const cue = balls.findLast((b) => b[0] <= time);
    if (cue === last && id === tabId) return;
    last = cue;
    tabId = id;
    refresh();
    if (!cue) return;
    const state = snapshot(time);
    const { notes, last: ball, seen } = state;
    const milestone = seen.findLast((d) => d.time === cue[0] && d.milestone);
    const find = (title) => notes.find((n) => n.title === title);
    let fact;
    if (state.done) fact = find("Match situation");
    else if (ball.out) fact = find("Partnership broken");
    else if (milestone) {
      const p = state.fixture.roster[milestone.bat];
      const faced = seen.filter(
        (d) =>
          d.inning === milestone.inning &&
          d.bat === milestone.bat &&
          d.time <= milestone.time &&
          d.extra !== "wd",
      );
      const count = faced.indexOf(milestone) + 1;
      fact = {
        title: "Milestone",
        body:
          p.name +
          " reached " +
          milestone.milestone +
          " in " +
          count +
          " balls.",
      };
    } else if (state.needed && state.remaining <= 6) fact = find("Chase plan");
    else if (ball.inning === 1 && ball.ball >= 12)
      fact = find("How the chase changed") || find("At the same stage");
    else fact = find("Head to head");
    label.textContent = fact.title + " · " + fact.body;
  };
}
