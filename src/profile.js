import {
  createUserWithEmailAndPassword,
  linkWithCredential,
  EmailAuthProvider,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth/web-extension";
import { doc, getDoc, writeBatch } from "firebase/firestore";
import { cricket } from "./sports/index.js";
export function fanProfile(connect, teams) {
  const $ = (id) => document.getElementById(id);
  for (const team of teams) $("support").add(new Option(team, team));
  for (const p of cricket.roster) $("favourite").add(new Option(p.name, p.id));
  const status = $("fanStatus");
  async function account() {
    const { auth, db } = connect();
    await auth.authStateReady();
    const user = auth.currentUser;
    const profile =
      user && !user.isAnonymous
        ? (await getDoc(doc(db, "profiles", user.uid))).data()
        : null;
    return { user, profile, db };
  }
  async function refresh() {
    const { user, profile } = await account();
    const member = user && !user.isAnonymous;
    $("credentials").hidden = !!member;
    $("editFan").hidden = !member;
    $("logout").hidden = !member;
    $("fanLabel").textContent = profile ? "@" + profile.handle : "Fan profile";
    $("handle").value = profile?.handle || "";
    $("handle").readOnly = !!profile;
    $("support").value = profile?.team || "";
    $("favourite").value = profile?.player || "";
    $("tag").value = profile?.tag || "";
    $("nick").readOnly = !!profile;
    if (profile) $("nick").value = profile.handle;
  }
  async function action(fn, clearPassword = true) {
    const controls = $("fanPanel").querySelectorAll("input,select,button");
    for (const el of controls) el.disabled = true;
    $("fanPanel").setAttribute("aria-busy", "true");
    status.textContent = "One moment…";
    try {
      const message = await fn();
      await refresh();
      status.textContent = message || "";
    } catch (e) {
      status.textContent =
        e.code === "auth/operation-not-allowed"
          ? "Email sign-in is not enabled on this server."
          : e.code === "permission-denied"
            ? "Handle unavailable or profiles disabled. Try another name."
            : "Could not finish. Check your connection and account details.";
    } finally {
      for (const el of controls) el.disabled = false;
      $("fanPanel").setAttribute("aria-busy", "false");
      if (clearPassword) $("password").value = "";
    }
  }
  // React before the next user input task. The toggle event can arrive after a submit.
  new MutationObserver(() => {
    if ($("fanPanel").open) action(async () => {}, false);
    else $("password").value = "";
  }).observe($("fanPanel"), { attributeFilter: ["open"] });
  $("credentials").onsubmit = (e) => {
    e.preventDefault();
    const create = e.submitter?.id === "register";
    const email = $("email").value.trim(),
      password = $("password").value;
    action(async () => {
      const { auth } = connect();
      await auth.authStateReady();
      if (!create) await signInWithEmailAndPassword(auth, email, password);
      else if (auth.currentUser?.isAnonymous)
        await linkWithCredential(
          auth.currentUser,
          EmailAuthProvider.credential(email, password),
        );
      else await createUserWithEmailAndPassword(auth, email, password);
      return "Signed in";
    });
  };
  $("forgot").onclick = () =>
    action(async () => {
      await sendPasswordResetEmail(connect().auth, $("email").value.trim());
      return "Check your inbox if you have an account.";
    });
  $("logout").onclick = () =>
    action(async () => {
      await signOut(connect().auth);
      $("nick").value = "";
      localStorage.removeItem("nick");
      $("email").value = "";
      return "Signed out";
    });
  $("editFan").onsubmit = (e) => {
    e.preventDefault();
    action(async () => {
      const { db, user, profile } = await account();
      const handle = $("handle").value.trim().toLowerCase();
      const batch = writeBatch(db);
      if (!profile) batch.set(doc(db, "handles", handle), { uid: user.uid });
      batch.set(doc(db, "profiles", user.uid), {
        handle,
        team: $("support").value,
        player: $("favourite").value,
        tag: $("tag").value,
      });
      await batch.commit();
      return "Saved · your badge appears on new messages.";
    });
  };
  return account;
}
export function badge(p) {
  return [p.team, cricket.roster.find((x) => x.id === p.player)?.name, p.tag]
    .filter(Boolean)
    .join(" · ");
}
