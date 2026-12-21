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
