import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { formats } from "./sports/formats.js";
export function liveClub(account) {
  const $ = (id) => document.getElementById(id);
  const node = (tag, text) => {
    const n = document.createElement(tag);
    n.textContent = text;
    return n;
  };
  const note = $("contestNotice"),
    draft = $("liveDraft"),
    board = $("liveRanks");
  let generation = 0,
    unsub,
    timer;
  function leave() {
    generation++;
    unsub?.();
    clearTimeout(timer);
    draft.replaceChildren();
    board.replaceChildren();
    note.textContent = "";
  }
  $("liveClub").ontoggle = () => {
    if (!$("liveClub").open) leave();
  };
  $("openContest").onsubmit = async (e) => {
    e.preventDefault();
    leave();
    const current = generation,
      code = $("contestId").value;
    note.textContent = "Looking up competition…";
    try {
      const { db, user, profile } = await account();
      if (current !== generation) return;
      if (!profile) {
        note.textContent = "Sign in and reserve a handle first.";
        return;
      }
      const contest = doc(db, "live", code),
        entry = doc(contest, "entries", user.uid);
      const saved = await getDoc(entry);
      if (current !== generation) return;
      let locked = saved.exists(),
        picks = saved.data()?.picks || [],
        captain = saved.data()?.captain || "",
        fixture,
        pending = false,
        message = "";
      function render() {
        if (current !== generation || !fixture) return;
        clearTimeout(timer);
        const {
          title,
          lock,
          sport,
          roster,
          size,
          totals,
          leaders,
          final,
          sequence,
          updated,
          count,
        } = fixture;
        const ms = lock.toMillis() - Date.now(),
          open = ms > 0 && !final;
        if (open) timer = setTimeout(render, Math.min(ms + 50, 86400000));
        const chosen = roster.filter((p) => picks.includes(p.id));
        note.textContent = message;
        draft.replaceChildren(
          node("h2", title),
          node("p", formats[sport].terms + " Captain earns double."),
          node(
            "p",
            open
              ? "Locks " + lock.toDate().toLocaleString()
              : (final ? "Final" : "Locked") +
                  " · Update " +
                  sequence +
                  " · " +
                  updated.toDate().toLocaleString(),
          ),
        );
        board.replaceChildren();
        if (locked) {
          const total = picks.reduce(
            (n, id) => n + totals[id],
            totals[captain],
          );
          draft.append(node("h3", "Your team · " + total + " pts"));
          for (const p of chosen)
            draft.append(
              node(
                "p",
                p.name +
                  (p.id === captain ? " (C)" : "") +
                  " · " +
                  totals[p.id] * (p.id === captain ? 2 : 1),
              ),
            );
        } else if (open) {
          draft.append(
            node(
              "p",
              picks.length +
                " / " +
                size +
                " · Pick from both teams. One permanent entry. Your handle and score can appear on the leaderboard.",
            ),
          );
          const grid = node("div", "");
          grid.className = "roster";
          for (const p of roster) {
            const b = node("button", p.team + " · " + p.name),
              active = picks.includes(p.id);
            b.disabled = pending || (!active && picks.length >= size);
            b.setAttribute("aria-pressed", active);
            b.onclick = () => {
              picks = active
                ? picks.filter((id) => id !== p.id)
                : [...picks, p.id];
              if (!picks.includes(captain)) captain = "";
              render();
            };
            grid.append(b);
          }
          const select = node("select", "");
          select.setAttribute("aria-label", "Captain");
          select.add(new Option("Choose captain", ""));
          for (const p of chosen) select.add(new Option(p.name, p.id));
          select.value = captain;
          select.disabled = pending;
          select.onchange = () => {
            captain = select.value;
            render();
          };
          const submit = node("button", "Lock my team");
          submit.disabled =
            pending ||
            !captain ||
            chosen.length !== size ||
            new Set(chosen.map((p) => p.team)).size !== 2;
          submit.onclick = async () => {
            pending = true;
            message = "Submitting…";
            render();
            try {
              await setDoc(entry, {
                handle: profile.handle,
                picks,
                captain,
                at: serverTimestamp(),
              });
              locked = true;
              message = "Team locked.";
            } catch {
              message =
                "Entry unavailable. Check the deadline or reconnect to load an existing team.";
            } finally {
              pending = false;
              render();
            }
          };
          draft.append(grid, select, submit);
        }
        if (!open) {
          board.append(node("h3", "Top 50 · " + count + " entries"));
          let rank;
          leaders.forEach((row, i) => {
            if (!i || row.total !== leaders[i - 1].total) rank = i + 1;
            board.append(
              node(
                "p",
                "#" + rank + " · @" + row.handle + " · " + row.total + " pts",
              ),
            );
          });
          if (!leaders.length)
            board.append(node("p", "Waiting for scored entries."));
        }
      }
      unsub = onSnapshot(
        contest,
        (snap) => {
          if (current !== generation) return;
          if (!snap.exists()) {
            note.textContent = "Unknown competition code.";
            return;
          }
          fixture = snap.data();
          render();
        },
        () => {
          if (current === generation) {
            leave();
            note.textContent = "Competition unavailable.";
          }
        },
      );
    } catch {
      if (current === generation)
        note.textContent = "Sign in and check your connection.";
    }
  };
}
