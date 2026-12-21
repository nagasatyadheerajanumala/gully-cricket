const test = require("node:test"),
  assert = require("node:assert/strict"),
  path = require("node:path");
const { chromium } = require("playwright");
const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const {
  writeBatch,
  doc,
  collection,
  serverTimestamp,
  getDocs,
  query,
  limit,
} = require("firebase/firestore");
test("Firestore enforces identity, length, throttle and limited reads", async (t) => {
  const env = await initializeTestEnvironment({
    projectId: "demo-gully",
    firestore: { host: "127.0.0.1", port: 18080 },
  });
  t.after(() => env.cleanup());
  const uid = "fan" + Date.now(),
    db = env.authenticatedContext(uid).firestore(),
    room = "AUS-IND-analysis";
  const messages = collection(db, "rooms", room, "messages");
  function write(who, body) {
    const ref = doc(messages),
      b = writeBatch(db);
    b.set(doc(db, "limits", uid), { room, id: ref.id, at: serverTimestamp() });
    b.set(ref, { uid: who, at: serverTimestamp(), nick: "Test", body });
    return b.commit();
  }
  await assertFails(write("other", "fake"));
  await assertFails(write(uid, "x".repeat(241)));
  await assertSucceeds(write(uid, "hello"));
  await assertFails(write(uid, "too fast"));
  await assertFails(getDocs(messages));
  await assertFails(
    getDocs(
      query(
        collection(
          env.unauthenticatedContext().firestore(),
          "rooms",
          room,
          "messages",
        ),
        limit(10),
      ),
    ),
  );
});
test("side panel and mobile share a room, delay, report and mute", async (t) => {
  const dir = path.resolve("preview");
  const server = require("node:http").createServer((req, res) => {
    const f = req.url === "/" ? "index.html" : req.url.slice(1);
    if (!["index.html", "style.css", "app.js", "48.png"].includes(f))
      return res.writeHead(404).end();
    res.setHeader(
      "Content-Type",
      {
        html: "text/html",
        css: "text/css",
        js: "text/javascript",
        png: "image/png",
      }[f.split(".")[1]],
    );
    require("node:fs").createReadStream(path.join(dir, f)).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const ctx = await chromium.launchPersistentContext("", {
    channel: "chromium",
    headless: true,
    args: ["--disable-extensions-except=" + dir, "--load-extension=" + dir],
    viewport: { width: 380, height: 800 },
  });
  t.after(() => ctx.close());
  const worker =
    ctx.serviceWorkers()[0] ||
    (await ctx.waitForEvent("serviceworker", { timeout: 8000 }));
  assert.equal(
    (await worker.evaluate(() => chrome.sidePanel.getPanelBehavior()))
      .openPanelOnActionClick,
    true,
  );
  const a = await ctx.newPage(),
    b = await ctx.browser().newPage({ viewport: { width: 375, height: 720 } });
  await a.goto(new URL("index.html", worker.url()).href);
  await b.goto("http://127.0.0.1:" + server.address().port + "/");
  for (const p of [a, b]) {
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => console.log(e.message));
    if (p === b) {
      await b.selectOption("#a", "AUS");
      await b.selectOption("#b", "IND");
    }
    await p.fill("#nick", p === a ? "Arjun" : "Sam");
    await p.click("#enter");
    await p.getByText("Connected", { exact: true }).waitFor();
  }
  await a.selectOption("#delay", "5");
  const msg = "What a catch! " + Date.now();
  await b.fill("#body", msg);
  await b.click("#send button");
  await b.getByText(msg).waitFor();
  assert.equal(await a.getByText(msg).count(), 0);
  await a.getByText(msg).waitFor();
  await a.click("#quick button");
  await b.locator("article").filter({ hasText: "Arjun" }).last().waitFor();
  await a
    .locator("article")
    .filter({ hasText: msg })
    .getByText("Report")
    .click();
  await a.getByText("Reported and muted.").waitFor();
  assert.equal(await a.getByText(msg).count(), 0);
});
