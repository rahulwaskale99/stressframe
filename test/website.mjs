import { launch } from "../src/runner.mjs";
import { compile } from "../web/compile.mjs";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createServer } from "node:http";
import { once } from "node:events";
import assert from "node:assert/strict";

const temp = await mkdtemp(join(tmpdir(), "stressframe-e2e-"));
const browser = await launch();
const server = createServer(async (req, res) => {
  const file = {
    "/": "index.html",
    "/ticket.html": "ticket.html",
    "/replay/": "replay/index.html",
  }[req.url.split("?")[0]];
  if (!file) return res.writeHead(404).end();
  res
    .writeHead(200, { "content-type": "text/html" })
    .end(await readFile("dist/" + file));
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/";
try {
  const fixture = await browser.newPage();
  await fixture.goto(base + "ticket.html");
  // Match the provider's Puppeteer method names in a local Playwright browser.
  const adapter = {
    on: (...args) => fixture.on(...args),
    reload: (opts) => fixture.reload(opts),
    evaluate: (...args) => fixture.evaluate(...args),
    setViewport: ({ width, height }) =>
      fixture.setViewportSize({ width, height }),
    setOfflineMode: (offline) => fixture.context().setOffline(offline),
    screenshot: async (opts) =>
      (
        await fixture.screenshot({ type: opts.type, quality: opts.quality })
      ).toString("base64"),
  };
  const code = await compile();
  const probe = (
    await import(
      "data:text/javascript;base64," +
        Buffer.from("export default " + code).toString("base64")
    )
  ).default;
  const data = await probe({ page: adapter });
  assert.equal(data.views.length, 7);
  assert.equal(data.views[2].results.overflow[0][0], "33 px");
  assert.equal(data.views[2].results.overflow[0][1], "div#ticket");
  assert.equal(data.views[6].offline, true);
  assert.equal(data.views[5].size, 24);
  const page = await browser.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let calls = 0,
    limited = false;
  await page.route("https://api.microlink.io/**", async (route) => {
    calls++;
    const api = new URL(route.request().url());
    assert.equal(api.searchParams.get("function"), code);
    if (limited) return route.fulfill({ status: 429, body: "limited" });
    await route.fulfill({
      json: {
        statusCode: 200,
        data: { function: { isFulfilled: true, value: data } },
      },
    });
  });
  await page.goto(base);
  const widths = async () => {
    for (const width of [320, 360, 390, 600, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.equal(overflow, 0, "Overflow at " + width + " · " + overflow);
    }
  };
  await widths();
  await page.fill("#url", "localhost");
  await page.click("#run");
  assert(await page.isVisible("#alert"));
  assert.equal(calls, 0);
  await page.fill("#url", "example.com");
  await page.click("#run");
  await page.waitForSelector("#report");
  assert.match(await page.textContent("#list"), /33 px/);
  assert.equal(await page.locator("#views button").count(), 7);
  await widths();
  await page.click("#views button:nth-child(3)");
  assert(await page.isVisible("#marker"));
  await page.click("#zoom");
  assert(await page.isVisible("#large"));
  await page.keyboard.press("Escape");
  for (const type of ["html", "json"]) {
    const file = page.waitForEvent("download");
    await page.click("#" + type);
    await (await file).saveAs(join(temp, "report." + type));
  }
  const saved = JSON.parse(await readFile(join(temp, "report.json")));
  assert.equal(saved.views.length, 7);
  assert.equal(saved.views[0].image, undefined);
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(join(temp, "report.html")).href);
  await page.waitForSelector("#views button");
  assert.equal(await page.locator("#views button").count(), 7);
  await page.click("#views button:nth-child(3)");
  assert.match(await page.textContent("#list"), /33 px/);
  assert.equal(calls, 1);
  await page.context().setOffline(false);
  await page.goto(base);
  const dummyAI = "sk-or-local-only-fixture",
    dummyML = "local-browser-fixture";
  let asked = false,
    requested = false;
  await page.route("https://openrouter.ai/**", (r) => {
    assert.equal(r.request().headers().authorization, "Bearer " + dummyAI);
    const body = r.request().postDataJSON();
    assert.equal(body.model, "openrouter/free");
    assert(!JSON.stringify(body).includes("example.com"));
    assert(!JSON.stringify(body).includes("div#ticket"));
    asked = true;
    return r.fulfill({
      json: { choices: [{ message: { content: "Review the overflow." } }] },
    });
  });
  await page.route("https://pro.microlink.io/**", (r) => {
    assert.equal(r.request().headers()["x-api-key"], dummyML);
    assert(!r.request().url().includes(dummyML));
    requested = true;
    return r.fulfill({
      json: {
        statusCode: 200,
        data: { function: { isFulfilled: true, value: data } },
      },
    });
  });
  await page.click("#keys");
  await page.fill("#or", dummyAI);
  await page.fill("#ml", dummyML);
  await page.click("#apply");
  await page.fill("#url","https://example.com/");
  await page.click("#run");
  await page.waitForSelector("#report");
  await page.click("#ask");
  await page.click("#send");
  await page.getByText("Review the overflow.", { exact: true }).waitFor();
  await page.keyboard.press("Escape");
  assert(asked && requested);
  assert.equal(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
    0,
  );
  const request = page.waitForEvent("download");
  await page.click("#html");
  const result = await request;
  await result.saveAs(join(temp, "safe.html"));
  const exported = await readFile(join(temp, "safe.html"), "utf8");
  assert(!exported.includes(dummyAI) && !exported.includes(dummyML));
  await page.click("#keys");
  await page.click("#erase");
  await page.click("#ask");
  assert(await page.isDisabled("#send"));
  await page.keyboard.press("Escape");
  await page.goto(base + "?guide=omnisphere");
  assert.equal(await page.textContent("#guideTitle"), "OmniSphere guide");
  await page.keyboard.press("Escape");
  limited = true;
  await page.route("https://example.com/**", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<title>Example</title><img src="/missing" onerror="alert(1)"><script>throw Error("inert")</script>',
    }),
  );
  await page.fill("#url", "https://example.com/");
  await page.click("#run");
  await page.waitForSelector("#notice");
  assert.match(await page.textContent("#notice"), /quota/);
  assert.match(await page.textContent("#meta"), /HTML only/);
  assert.equal(await page.isVisible("#preview"), false);
  await page.goto(base + "#0/double/4/compare");
  await page.waitForSelector("#stage img");
  assert.match(page.url(), /replay\/#0\/double\/4\/compare/);
  assert.deepEqual(errors, []);
  console.log(
    "Verified seven Chromium conditions, 33 px real overflow, markers, eight widths, offline exports, HTML-only fallback and legacy replay URLs.",
  );
} finally {
  await browser.close();
  server.close();
  await rm(temp, { recursive: true, force: true });
}
