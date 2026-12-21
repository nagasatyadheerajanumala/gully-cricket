const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  { chromium } = require("playwright");
test("YouTube replay tracks active tab, seek, ads and private messages", async (t) => {
  const dir = require("node:path").resolve("preview");
  const ctx = await chromium.launchPersistentContext("", {
    channel: "chromium",
    headless: true,
    args: ["--disable-extensions-except=" + dir, "--load-extension=" + dir],
  });
  t.after(() => ctx.close());
  const worker =
    ctx.serviceWorkers()[0] ||
    (await ctx.waitForEvent("serviceworker", { timeout: 8000 }));
  const panel = await ctx.newPage();
  panel.setDefaultTimeout(5500);
  await panel.goto(new URL("index.html", worker.url()).href);
  const video = await ctx.newPage();
  await video.route("https://www.youtube.com/**", (r) =>
    r.fulfill({
      contentType: "text/html",
      body:
        '<div id="movie_player"><video src="data:video/webm;base64,' +
        require("node:fs").readFileSync("tests/clock.webm").toString("base64") +
        '"></video></div>',
    }),
  );
  await video.goto("https://www.youtube.com/watch?v=zryGpo3FQZY&t=180s");
  await video.bringToFront();
  await video.evaluate(
    () => (document.querySelector("video").currentTime = 189),
  );
  const expectText = async (s) =>
    panel.getByText(s, { exact: false }).first().waitFor();
  await expectText("THEEKSHANA YOU BEAUTY");
  await expectText("Paused");
  await panel.locator("#feed button:visible").last().click();
  await panel
    .locator('footer input[aria-label="Local message"]')
    .fill("local only test");
  await panel.locator("footer form button").last().click();
  await video.bringToFront();
  await expectText("local only test");
  await video.evaluate(
    () => (document.querySelector("video").currentTime = 165),
  );
  await expectText("IND 8/0");
  assert.equal(await panel.getByText("THEEKSHANA YOU BEAUTY").count(), 0);
  await video.evaluate(
    () => (document.querySelector("video").currentTime = 1606),
  );
  await expectText("Scores level");
  await video.evaluate(() =>
    document.querySelector("#movie_player").classList.add("ad-showing"),
  );
  await expectText("Waiting for match");
  await video.goto("https://www.youtube.com/watch?v=other");
  await panel.getByText("Waiting for match").waitFor({ state: "detached" });
});
