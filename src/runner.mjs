import { chromium } from "playwright-core";
import { availableParallelism } from "node:os";
import { setTimeout as delay } from "node:timers/promises";

export const profiles = [
  { id: "control", name: "Control", note: "Standard viewport and connection" },
  { id: "double", name: "Double tap", note: "Double-click the primary action" },
  {
    id: "slow",
    name: "Slow network",
    note: "Add 1.2 s to each matching request",
  },
  {
    id: "drop",
    name: "Connection lost",
    note: "Abort matching requests before delivery",
  },
  { id: "compact", name: "Small screen", note: "320 CSS pixels wide" },
  { id: "text", name: "Large text", note: "Set root font size to 150%" },
];

export async function launch() {
  if (process.env.STRESSFRAME_BROWSER)
    return chromium.launch({ executablePath: process.env.STRESSFRAME_BROWSER });
  const errors = [];
  for (const channel of [undefined, "chrome", "msedge"]) {
    try {
      return await chromium.launch({ channel });
    } catch (e) {
      errors.push(e.message.split("\n")[0]);
    }
  }
  throw Error(
    "Install Chrome or run npx playwright-core install chromium. " +
      errors.join(" / "),
  );
}

function validate(spec) {
  if (!spec?.title || typeof spec.flow !== "function")
    throw Error("Provide a title and async flow in the spec.");
  if (!Array.isArray(spec.builds) || !spec.builds.length)
    throw Error("Provide at least one build.");
  for (const b of spec.builds)
    if (!b.name || !/^https?:$/.test(new URL(b.url).protocol))
      throw Error("Each build needs a name and HTTP(S) URL.");
  const selected = spec.profiles || profiles.map((x) => x.id);
  if (
    !Array.isArray(selected) ||
    new Set(selected).size !== selected.length ||
    !selected.length ||
    selected.some((id) => !profiles.find((p) => p.id === id))
  )
    throw Error(
      "Pick distinct profiles from " + profiles.map((p) => p.id).join(", "),
    );
  if (selected.some((x) => x === "drop" || x === "slow") && !spec.request)
    throw Error("Supply request as a Playwright glob for network profiles.");
  return profiles.filter((p) => p.id === "control" || selected.includes(p.id));
}

async function run(browser, spec, build, profile) {
  const viewport = { width: 390, height: 640, ...spec.viewport };
  if (profile.id === "compact") viewport.width = 320;
  const context = await browser.newContext({
    viewport,
    serviceWorkers: "block",
    reducedMotion: "reduce",
    locale: "en-US",
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const timeout = spec.timeout || 6000;
  page.setDefaultTimeout(timeout);
  const checks = [],
    frames = [],
    events = [];
  const check = (label, pass, detail = "") => {
    if (typeof pass !== "boolean")
      throw Error("Checks require a boolean result.");
    checks.push({ label: String(label), pass, detail: String(detail) });
  };
  const snapshot = async (name) => {
    if (frames.some((f) => f.name === name))
      throw Error("Use unique frame names.");
    const image = await page.screenshot({
      type: "png",
      animations: "disabled",
      caret: "hide",
      timeout,
    });
    frames.push({ name, image: image.toString("base64") });
  };
  let presses = 0,
    intercepted = 0;
  const press = async (locator) => {
    presses++;
    if (profile.id === "double") await locator.dblclick({ delay: 45 });
    else await locator.click();
  };
  try {
    page.on("pageerror", (err) =>
      events.push("Page error · " + err.message.slice(0, 200)),
    );
    if (profile.id === "slow" || profile.id === "drop") {
      await page.route(spec.request, async (route) => {
        intercepted++;
        if (profile.id === "drop")
          return route.abort("internetdisconnected").catch(() => {});
        await delay(1200);
        await route.continue().catch(() => {});
      });
    }
    await page.goto(build.url, { waitUntil: "domcontentloaded" });
    if (profile.id === "text")
      await page.addStyleTag({ content: "html { font-size:150% !important }" });
    await spec.flow({ page, profile, build, frame: snapshot, check, press });
    if (!checks.length)
      check("User assertion", false, "Call check() inside your flow.");
    if (!frames.length) await snapshot("Result");
    if (profile.id === "double" && !presses)
      check(
        "Double tap exercised",
        false,
        "Use the press helper for the primary action.",
      );
    if (["drop", "slow"].includes(profile.id))
      check(
        "Network rule exercised",
        intercepted > 0,
        intercepted + " matching request(s)",
      );
    if (profile.id === "text")
      check(
        "Text setting applied",
        await page.evaluate(
          () =>
            parseFloat(getComputedStyle(document.documentElement).fontSize) >=
            23.9,
        ),
        "Root font size",
      );
  } catch (error) {
    check("Flow completed", false, error.message.split("\n")[0].slice(0, 320));
    await snapshot("Interrupted").catch(() => {});
  } finally {
    await context.close();
  }
  return {
    ...profile,
    viewport,
    pass: checks.every((c) => c.pass),
    checks,
    events,
    frames,
  };
}

export async function record(spec) {
  const selection = validate(spec);
  const browser = await launch();
  try {
    const builds = [];
    for (const build of spec.builds) {
      const runs = [];
      const jobs = selection.map((profile, index) => async () => {
        runs[index] = await run(browser, spec, build, profile);
      });
      const worker = async () => {
        while (jobs.length) await jobs.shift()();
      };
      const count = Math.min(
        4,
        availableParallelism(),
        Math.max(1, Math.floor(spec.workers || 1)),
      );
      await Promise.all(Array.from({ length: count }, worker));
      builds.push({ name: build.name, runs });
    }
    return { version: 1, title: spec.title, subtitle: spec.subtitle, builds };
  } finally {
    await browser.close();
  }
}
