const test = require("node:test"),
  assert = require("node:assert/strict"),
  { chromium } = require("playwright");
async function launch(t) {
  const dir = require("node:path").resolve("preview");
  const ctx = await chromium.launchPersistentContext("", {
    channel: "chromium",
    headless: true,
    args: ["--disable-extensions-except=" + dir, "--load-extension=" + dir],
    viewport: { width: 360, height: 760 },
  });
  t.after(() => ctx.close());
  const w =
    ctx.serviceWorkers()[0] ||
    (await ctx.waitForEvent("serviceworker", { timeout: 8000 }));
  const p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  t.after(() => assert.deepEqual(errors, []));
  await p.goto(new URL("index.html", w.url()).href);
  assert.deepEqual(errors, []);
  return p;
}
async function width(p) {
  for (const w of [320, 360, 420]) {
    await p.setViewportSize({ width: w, height: 720 });
    const overflow = await p.evaluate(() =>
      ["#app", "#lobby", "#chat", "#feed"].filter((id) => {
        const n = document.querySelector(id);
        return n.clientWidth && n.scrollWidth > n.clientWidth + 1;
      }),
    );
    assert.deepEqual(overflow, [], String(w) + "px overflow: " + overflow);
  }
}
async function shot(p, name) {
  if (process.env.GULLY_CAPTURE)
    await p.screenshot({
      path: process.env.GULLY_CAPTURE + "/" + name + ".png",
    });
}
test("native watch layout, manual equation, focus and hold", async (t) => {
  const p = await launch(t);
  await shot(p, "watch");
  await width(p);
  await p.click("#alias");
  assert.ok(await p.inputValue("#nick"));
  await p.click("#tryDemo");
  await p.click("#pauseDemo");
  await p.click("#math");
  await p.fill("#chaseRuns", "12");
  await p.fill("#left", "6");
  await p.getByRole("button", { name: "+4", exact: true }).click();
  assert.match(await p.innerText("#rates"), /8 from 5/);
  await p.click("#undoBall");
  assert.match(await p.innerText("#rates"), /12 from 6/);
  await p.click("#math");
  await p.click("#hold");
  assert.ok(await p.isHidden("#feed"));
  await p.click("#hold");
  await p.click("#compact");
  assert.ok(await p.isVisible("#feed"));
  await p.click("#compact");
  await p.fill("#body", "Check this");
  await p.click("#lookup");
  const lab = p.locator("#lookupBody");
  await lab.locator("#find").fill("unlisted surname");
  await lab.getByText(/No match/).waitFor();
  await lab.locator("#find").fill("kohli");
  await lab.locator("#bowl").selectOption({ label: "K Rabada" });
  await lab.locator("#insert").click();
  assert.match(
    await p.inputValue("#body"),
    /^Check this V Kohli v K Rabada: 32 runs off 28 balls/,
  );
  assert.equal(
    await p
      .locator("#feed")
      .getByText(/K Rabada/)
      .count(),
    0,
  );
  await p.fill("#body", "");
  await shot(p, "stand");
  await width(p);
});
test("head-to-head browser, previous matches, scorebook navigation and PNG", async (t) => {
  const p = await launch(t);
  await p.getByRole("button", { name: "Analyst", exact: true }).click();
  const history = p.locator("#historyLab");
  await history.locator("summary").click();
  await history.getByText("32 runs", { exact: true }).waitFor();
  await history.locator("#period").selectOption("final");
  await history.getByText("15 runs", { exact: true }).waitFor();
  await shot(p, "history");
  await width(p);
  await history.locator("summary").click();
  const studio = p.locator("#studio");
  await studio.locator("#book").selectOption("barbados");
  await studio.getByRole("button", { name: "Chase", exact: true }).click();
  await studio.locator("#duel").click();
  await studio.locator("#batter").selectOption("1");
  await studio.locator("#bowler").selectOption("19");
  await studio.getByText(/17 from 12/).waitFor();
  await studio.locator("#mine").click();
  await studio.locator("#window").selectOption("all");
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    studio.locator("#png").click(),
  ]);
  assert.equal(file.suggestedFilename(), "gully-recap.png");
  const bytes = require("node:fs").readFileSync(await file.path());
  assert.equal(bytes.readUInt32BE(16), 1080);
  await studio.locator("#book").selectOption("dubai");
  await studio.locator("#quick button").first().click();
  await studio.getByText(/Scorecard search/).waitFor();
  await width(p);
});
test("fan registration, persistent badges, draft isolation and logout", async (t) => {
  const p = await launch(t);
  const unique = "fan" + Date.now();
  await p.getByRole("button", { name: "Profile", exact: true }).click();
  await p.fill("#email", unique + "@example.test");
  await p.fill("#password", "fake-emulator-password");

  await p.click("#register");
  await p.getByText("Signed in", { exact: true }).waitFor();
  await p.fill("#handle", unique);
  await p.selectOption("#support", "IND");
  await p.selectOption("#favourite", "p0");
  await p.click("#editFan button");
  await p.getByText(/Saved ·/).waitFor();
  await p.getByRole("button", { name: "Watch", exact: true }).click();
  await p.click("#enter");
  await p.getByText("Connected", { exact: true }).waitFor();
  await p.fill("#body", "first line " + unique);
  await p.click("#send button");
  await p
    .locator("#feed article")
    .filter({ hasText: unique })
    .getByText(/Abhishek/)
    .waitFor();
  await p.fill("#body", "local draft");
  await p.click("#leave");
  await p.selectOption("#stand", "analysis");
  await p.click("#enter");
  await p.getByText("Connected", { exact: true }).waitFor();
  assert.equal(await p.inputValue("#body"), "");
  await p.click("#leave");
  await p.selectOption("#stand", "global");
  await p.click("#enter");
  await p.getByText("Connected", { exact: true }).waitFor();
  assert.equal(await p.inputValue("#body"), "local draft");
  await p.click("#leave");
  await p.getByRole("button", { name: "Profile", exact: true }).click();
  await p.click("#logout");
  await p.getByText("Signed out", { exact: true }).waitFor();
});
test("Chase Lab starts at 15 overs and keeps scenarios separate from the replay", async (t) => {
  const p = await launch(t);
  await p.goto(new URL("lab.html", p.url()).href);
  assert.equal(await p.innerText("#equation"), "30 needed off 30");
  const base = await p.innerText("#chance");
  await p.locator("#runs").press("ArrowRight");
  assert.equal(await p.innerText("#chance"), base);
  assert.match(await p.innerText("#scenario"), /23 off 24/);
  await p.locator("#over").press("End");
  assert.equal(await p.innerText("#chance"), "India win by 7 runs");
  await p.locator("#over").press("Home");
  assert.equal(await p.locator("#back").isDisabled(), true);
  for (const width of [320, 1024]) {
    await p.setViewportSize({ width, height: 720 });
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
  }
});
