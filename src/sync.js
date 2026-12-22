// Runs only on a user-selected Willow tab, in Chrome's isolated world.
export function playerClock() {
  const videos = [...document.querySelectorAll("video")].filter(
    (v) =>
      v.readyState >= 1 && !v.ended && v.getBoundingClientRect().width > 120,
  );
  const v = videos.sort((a, b) => b.clientWidth - a.clientWidth)[0];
  if (!v || !v.seekable.length) return null;
  const start = v.seekable.start(0),
    edge = v.seekable.end(v.seekable.length - 1);
  return {
    edge,
    start,
    time: v.currentTime,
    stalled: v.paused || v.seeking || v.readyState < 3,
    live: !Number.isFinite(v.duration) || start > 0,
  };
}
export function lag(sample, previous) {
  if (!sample || !Number.isFinite(sample.edge - sample.time)) return null;
  if (!sample.live && !(previous && sample.edge > previous.edge + 0.2))
    return null;
  return Math.ceil(Math.max(0, sample.edge - sample.time));
}
export function makeSync(render) {
  const button = document.getElementById("sync"),
    label = document.getElementById("syncStatus");
  const origins = ["https://www.willow.tv/*", "https://willow.tv/*"];
  let version = 0,
    interval,
    hold = false,
    offset = 0,
    tracking = false;
  function stop(note = "") {
    version++;
    clearInterval(interval);
    tracking = false;
    offset = 0;
    hold = false;
    label.textContent = note;
    button.textContent = "Sync Willow";
    button.setAttribute("aria-pressed", "false");
  }
  button.hidden = !globalThis.chrome?.scripting;
  button.onclick = async () => {
    if (tracking) {
      stop();
      render();
      return;
    }
    const g = ++version;
    tracking = true;
    hold = true;
    button.textContent = "Stop sync";
    button.setAttribute("aria-pressed", "true");
    label.textContent = "Checking Willow • chat held";
    render();
    try {
      const granted = await chrome.permissions.request({ origins });
      if (g !== version) return;
      if (!granted) throw Error("Permission declined.");
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (!/^https:\/\/(www\.)?willow\.tv\//.test(tab?.url || ""))
        throw Error("Open a Willow tab first.");
      let previous,
        live = false,
        tries = 0,
        reading = false,
        until = 0;
      async function tick() {
        if (g !== version || reading) return;
        reading = true;
        try {
          const [{ result: s }] = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: playerClock,
          });
          if (g !== version) return;
          const previousDelay = hold ? Infinity : offset;
          if (!s || s.edge < previous?.edge - 1) live = false;
          const seconds = lag(s, previous);
          if (seconds !== null) live = true;
          previous = s;
          if (!s || !live) {
            if (++tries >= 6) throw Error("No readable live clock.");
            hold = true;
            label.textContent = "Looking for live playback • chat held";
          } else {
            tries = 0;
            offset = Math.max(0, Math.ceil(s.edge - s.time)) * 1000;
            hold = s.stalled;
            until = Date.now() + 4000;
            label.textContent = hold
              ? "Playback paused • chat held"
              : "Willow +" + offset / 1000 + "s • manual delay added";
          }
          if (previousDelay !== (hold ? Infinity : offset)) render();
        } catch (e) {
          if (g === version) {
            hold = true;
            clearInterval(interval);
            label.textContent =
              "Clock unavailable. Stop sync for manual delay.";
            render();
          }
        } finally {
          reading = false;
        }
      }
      if (g !== version) return;
      interval = setInterval(() => {
        if (!hold && until && Date.now() > until) {
          hold = true;
          render();
        }
        tick();
      }, 1250);
      tick();
    } catch (e) {
      if (g === version) {
        stop("Open a Willow tab and allow access, or set delay manually.");
        render();
      }
    }
  };
  return { stop, delay: () => (hold ? Infinity : offset) };
}
