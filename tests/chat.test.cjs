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
  const posted = (await getDocs(query(messages, limit(100)))).docs.find(
    (x) => x.data().uid === uid,
  );
  const voter = uid + "v";
  async function cheer(actor, amount) {
    const db = env.authenticatedContext(actor).firestore();
    const batch = writeBatch(db);
    batch.update(doc(db, "rooms", room, "messages", posted.id), {
      votes: require("firebase/firestore").increment(amount),
    });
    batch.set(
      doc(db, "fans", uid, "cheers", room + "_" + posted.id + "_" + actor),
      { at: serverTimestamp(), room, post: posted.id },
    );
    return batch.commit();
  }
  await assertFails(cheer(uid, 1));
  await assertFails(cheer(voter, 3));
  await assertSucceeds(cheer(voter, 1));
  await assertFails(cheer(voter, 1));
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
async function decode(page, selector) {
  const data = await page.locator(selector).evaluate((canvas) => {
    const { width, height } = canvas;
    const pixels = canvas
      .getContext("2d")
      .getImageData(0, 0, width, height).data;
    let binary = "";
    for (let i = 0; i < pixels.length; i += 32768)
      binary += String.fromCharCode(...pixels.subarray(i, i + 32768));
    return { width, height, encoded: btoa(binary) };
  });
  return require("jsqr")(
    new Uint8ClampedArray(Buffer.from(data.encoded, "base64")),
    data.width,
    data.height,
  )?.data;
}
test("extension and mobile support invites, spoiler delay, replies, prediction cards, reports and mutes", async (t) => {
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
    if (p === a) await p.selectOption("#b", "AUS");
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
  await a.locator("article").filter({ hasText: msg }).locator(".cheer").click();
  await b
    .locator("article")
    .filter({ hasText: msg })
    .getByText("♡ 1", { exact: true })
    .waitFor();
  await b
    .locator("article")
    .filter({ hasText: msg })
    .locator(".matchActions button")
    .last()
    .click();
  await b.getByText("1 career cheers", { exact: true }).waitFor();
  await a.click("#invite");
  const url = new URL(await a.inputValue("#link"));
  assert.equal(url.hash, "#AUS-IND-global");
  assert.equal(url.search, "");
  assert.equal(await decode(a, "#qr"), url.href);
  await a.click("#close");
  await b.goto("http://127.0.0.1:" + server.address().port + "/" + url.hash);
  await b.locator("#ticket").waitFor();
  assert.equal(await b.innerText("#match"), "AUS v IND");
  await b.click("#enter");
  await b.getByText("Connected", { exact: true }).waitFor();
  await a
    .locator("article")
    .filter({ hasText: msg })
    .getByText("Reply")
    .click();
  assert.equal(await a.inputValue("#body"), "@Sam ");
  await a.click("#call");
  await a.fill("#body", "@Sam Yorker on middle. Gone next ball!");
  await a.click("#send button");
  await a.click(".shareCall");
  assert.match(
    await a.getAttribute("#save", "href"),
    /^data:image\/png;base64,/,
  );
  assert.equal(await decode(a, "#card"), url.href);
  await a.click("#close");
  await b
    .getByText("@Sam Yorker on middle. Gone next ball!", { exact: true })
    .waitFor();
  assert.equal(await b.locator(".shareCall").count(), 0);
  await b.click("#leave");
  await b.click("#edit");
  await b.setViewportSize({ width: 1280, height: 850 });
  await b.setViewportSize({ width: 320, height: 680 });
  assert.equal(
    await b.evaluate(() => document.documentElement.scrollWidth),
    320,
  );
  await b.selectOption("#preDelay", "15");
  assert.equal(await b.inputValue("#delay"), "15");
  await b.goto(
    "http://127.0.0.1:" + server.address().port + "/#BAD-IND-global",
  );
  await b.getByText(/incomplete/).waitFor();
  await b.selectOption("#preDelay", "0");
  await b.click("#enter");
  await b.getByText("Connected", { exact: true }).waitFor();
  await b.locator("article").filter({ hasText: "Arjun" }).last().waitFor();
  await a
    .locator("article")
    .filter({ hasText: msg })
    .getByText("Report")
    .click();
  await a.getByText("Reported and muted.").waitFor();
  assert.equal(await a.getByText(msg).count(), 0);
  await a.waitForTimeout(3100);
  await a.click("#call");
  await a.fill("#body", "W".repeat(220));
  await a.click("#send button");
  await a
    .locator(".prediction")
    .filter({ hasText: "W".repeat(220) })
    .locator(".shareCall")
    .click();
  assert.equal(await decode(a, "#card"), url.href);
});
test("Willow clock distinguishes live, growing and static video ranges", async () => {
  const { lag, playerClock } = await import("../src/sync.js");
  assert.equal(lag(null), null);
  assert.equal(lag({ live: true, time: 80.5, edge: 100 }), 20);
  assert.equal(lag({ live: false, time: 80, edge: 100 }, { edge: 100 }), null);
  assert.equal(lag({ live: false, time: 80, edge: 100 }, { edge: 98 }), 20);
  const fake = {
    readyState: 4,
    currentTime: 96,
    paused: true,
    seekable: { length: 1, start: () => 10, end: () => 105 },
    getBoundingClientRect: () => ({ width: 400 }),
    duration: Infinity,
  };
  global.document = { querySelectorAll: () => [fake] };
  try {
    assert.equal(playerClock().stalled, true);
    fake.paused = false;
    assert.equal(lag(playerClock()), 9);
  } finally {
    delete global.document;
  }
});
test("standalone final over, simulated fans, cross-view voting and personalized recap", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const p = await browser.newPage({ viewport: { width: 375, height: 740 } });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(
    require("node:url").pathToFileURL(path.resolve("preview/index.html")).href +
      "#demo",
  );
  await p.click("#pauseDemo");
  await p.click("[data-view=battle]");
  await p.click(".cheer");
  await p.getByText("♥ 3", { exact: true }).waitFor();
  await p.click("#call");
  await p.fill("#body", "A six at the death");
  await p.click("#send button");
  for (let i = 0; i < 6; i++) await p.click("#nextBall");
  await p.locator(".summary").waitFor();
  await p.getByText("A six at the death", { exact: true }).waitFor();
  await p.click(".summary button");
  assert.equal(
    await decode(p, "#card"),
    "https://nagasatyadheerajanumala.github.io/gully-cricket/#demo",
  );
  await p.click("#close");
  await p.click("#nextBall");
  assert.equal(
    await p
      .locator("#miniScore")
      .innerText()
      .then((x) => x.includes("164/5")),
    true,
  );
  assert.deepEqual(errors, []);
});
