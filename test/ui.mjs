import { launch } from "../src/runner.mjs";
import { pathToFileURL } from "node:url";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const chrome = await launch();
const tmp = await mkdtemp(join(tmpdir(), "stressframe-ui-"));
try {
  const actual = JSON.parse(await readFile("dist/replay/results.json"));
  assert.deepEqual(
    actual.builds[0].runs.filter((r) => !r.pass).map((r) => r.id),
    ["double", "drop", "compact"],
  );
  assert(actual.builds[1].runs.every((r) => r.pass));
  for (const build of actual.builds)
    for (const r of build.runs) assert.equal(r.frames.length, 4);
  const page = await chrome.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.setDefaultTimeout(9000);
  const open = async (url) => {
    await page.goto(url);
    await page.waitForSelector("#stage img");
    assert.equal(await page.locator("#stage img").count(), 2);
    await page.evaluate(() =>
      Promise.all([...document.images].map((i) => i.decode())),
    );
  };
  await open(process.argv[2] || pathToFileURL("dist/replay/index.html").href);
  const text = (id) => page.locator("#" + id).textContent();
  assert.equal(await text("scenario"), "Double tap");
  assert.match(await text("checks"), /256/);
  await page.click("#compare");
  assert.match(await text("stage"), /Original.*Fixed/);
  await page.click("#builds button:last-child");
  assert.equal(await text("total"), "6 of 6 passed");
  assert.match(await text("checks"), /128/);
  for (const width of [320, 360, 390, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "horizontal overflow at " + width,
    );
  }
  for (const btn of await page.locator("#cases button").all()) {
    await btn.click();
    await page.waitForFunction(() =>
      [...document.images].every((i) => i.naturalWidth > 0),
    );
  }
  await page.click("#play");
  await page.waitForSelector("#steps button:last-child[aria-current]");
  await page.keyboard.press("ArrowLeft");
  assert.match(page.url(), /\/3\/compare$/);
  await page.click("#zoom");
  assert(await page.locator("dialog").isVisible());
  await page.keyboard.press("Escape");
  for (const [action, filename] of [
    ["results", "results.json"],
    ["save", "report.html"],
  ]) {
    await page.click("#export");
    const event = page.waitForEvent("download");
    await page.click("#" + action);
    const file = await event;
    await file.saveAs(join(tmp, filename));
  }
  const exported = JSON.parse(await readFile(join(tmp, "results.json")));
  assert.equal(exported.images, undefined);
  assert.deepEqual(exported, actual);
  await page.context().setOffline(true);
  await open(pathToFileURL(join(tmp, "report.html")).href);
  await page.click("#cases button:nth-child(4)");
  assert.match(await text("checks"), /Stuck/);
  assert.deepEqual(errors, []);
  console.log(
    "Verified both builds, 6 profiles, 4 steps, 6 viewport widths, keyboard, replay, modal, offline HTML and JSON.",
  );
} finally {
  await chrome.close();
  await rm(tmp, { recursive: true, force: true });
}
