// This entire fixed function runs in the provider's isolated browser.
// Keep it self-contained. The target URL is a separate API parameter.
export default async ({ page }) => {
  const views = [],
    errors = [],
    started = Date.now();
  page.on("pageerror", (e) => {
    if (errors.length < 3) errors.push(String(e.message || e).slice(0, 130));
  });
  await page
    .reload({ waitUntil: "domcontentloaded", timeout: 2700 })
    .catch(() => {});
  await new Promise((r) => setTimeout(r, 250));
  for (const [width, height, large] of [
    [1280, 800],
    [390, 844],
    [320, 720],
    [768, 1024],
    [844, 390],
    [390, 844, 1],
    [390, 844, 2],
  ]) {
    if (views.length && Date.now() - started > 6400) break;
    try {
      await page.setViewport({ width, height, deviceScaleFactor: 1 });
      if (large === 2) {
        try {
          await page.setOfflineMode(true);
          await page.evaluate(() =>
            document.documentElement.style.removeProperty("font-size"),
          );
        } catch {
          break;
        }
      }
      if (large === 1)
        await page.evaluate(() =>
          document.documentElement.style.setProperty(
            "font-size",
            "150%",
            "important",
          ),
        );
      await new Promise((r) => setTimeout(r, 135));
      const report = await page.evaluate((mode) => {
        const root = document.documentElement;
        const all = (s) => [...document.querySelectorAll(s)].slice(0, 1800);
        const trim = (s) =>
          String(s || "")
            .trim()
            .slice(0, 88);
        const results = {};
        const hit = (key, node, value) => {
          const data = (results[key] ||= []);
          if (data.length >= 6) return;
          const pos = node?.getBoundingClientRect();
          data.push([
            trim(value),
            node
              ? trim(
                  node.localName +
                    (node.id
                      ? "#" + node.id
                      : "." + [...node.classList].slice(0, 2).join(".")),
                ).replace(/\.$/, "")
              : "",
            pos
              ? [pos.left, pos.top, pos.width, pos.height].map(Math.round)
              : null,
          ]);
        };
        if (
          mode === 2 &&
          !navigator.onLine &&
          document.documentElement.innerText.trim().length === 0 &&
          !document.querySelector("canvas,video,img,svg")
        )
          hit("blankOffline");
        if (mode === 1 && parseFloat(getComputedStyle(root).fontSize) < 23)
          hit("resize");
        if (
          all("link[rel~=stylesheet]").some((el) => {
            try {
              return !el.disabled && (!el.sheet || !el.sheet.cssRules.length);
            } catch {
              return false;
            }
          })
        )
          hit("style");
        if (
          mode === 0 &&
          performance.getEntriesByType("navigation")[0]
            ?.domContentLoadedEventEnd > 3000
        )
          hit(
            "slow",
            null,
            Math.round(
              performance.getEntriesByType("navigation")[0]
                .domContentLoadedEventEnd,
            ) + " ms",
          );
        const viewport = document.querySelector("meta[name=viewport]")?.content;
        if (!viewport) hit("viewport");
        if (
          /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0*)?\s*(,|$)/i.test(
            viewport,
          )
        )
          hit("zoom");
        if (!trim(document.title)) hit("title");
        if (!trim(root.lang)) hit("lang");
        if (!document.querySelector('h1,[role=heading][aria-level="1"]'))
          hit("heading");
        if (
          !document.body?.innerText?.trim() &&
          !document.querySelector("canvas,video,svg,img,iframe")
        )
          hit("empty");
        const seen = new Set();
        for (const el of all("[id]")) {
          if (el.id && seen.has(el.id)) hit("duplicate", el, el.id);
          seen.add(el.id);
        }
        for (const el of all(
          "img,button,a[href],input,textarea,select,[role=button]",
        )) {
          const { width: w, height: h } = el.getBoundingClientRect();
          if (w < 1 || h < 1 || getComputedStyle(el).visibility === "hidden")
            continue;
          if (el.localName === "img") {
            if (
              !el.hasAttribute("alt") &&
              !el.hasAttribute("aria-label") &&
              el.getAttribute("aria-hidden") !== "true"
            )
              hit("alt", el);
            if (el.complete && !el.naturalWidth && el.currentSrc)
              hit("image", el);
            continue;
          }
          if (
            !trim(
              el.innerText ||
                el.title ||
                el.getAttribute("aria-label") ||
                el.getAttribute("aria-labelledby") ||
                el.querySelector("img[alt]")?.alt ||
                el.querySelector("svg title")?.textContent ||
                el.labels?.[0]?.innerText ||
                (/^(button|reset|submit)$/.test(el.type) ? el.value : ""),
            )
          )
            hit("label", el);
          if (w < 24 && h < 24)
            hit("tap", el, Math.round(w) + " × " + Math.round(h) + " px");
          if (
            el.hash &&
            el.origin === location.origin &&
            el.pathname === location.pathname &&
            el.search === location.search &&
            !document.getElementById(el.hash.slice(1)) &&
            !document.getElementsByName(el.hash.slice(1)).length &&
            !el.hash.startsWith("#/")
          )
            hit("anchor", el, el.hash);
        }
        const diff = root.scrollWidth - root.clientWidth;
        if (diff > 1) {
          const node = all("body *").find((el) => {
            if (!(el instanceof HTMLElement)) return false;
            const right = el.getBoundingClientRect().right + scrollX;
            if (Math.abs(right - root.scrollWidth) > 1) return false;
            for (
              let p = el.parentElement;
              p && p !== root;
              p = p.parentElement
            ) {
              const style = getComputedStyle(p);
              if (
                style.overflowX !== "visible" &&
                p.getBoundingClientRect().right + scrollX < right - 1
              )
                return false;
            }
            return getComputedStyle(el).position !== "fixed";
          });
          hit("overflow", node, diff + " px");
        }
        for (const el of all("h1,h2,h3,p,button,label")) {
          const s = getComputedStyle(el);
          if (
            el.clientWidth &&
            el.scrollWidth > el.clientWidth + 2 &&
            s.overflowX === "hidden" &&
            s.textOverflow !== "ellipsis"
          )
            hit("clip", el, el.scrollWidth - el.clientWidth + " px");
        }
        const n = performance.getEntriesByType("navigation")[0];
        for (const entry of performance.getEntriesByType("resource")) {
          if (entry.responseStatus >= 400)
            hit(
              "asset",
              null,
              entry.responseStatus + " " + new URL(entry.name).pathname,
            );
        }
        return {
          results,
          css: document.styleSheets.length,
          offline: !navigator.onLine,
          ms: Math.round(n?.domContentLoadedEventEnd || 0),
          title: trim(document.title),
          size: parseFloat(getComputedStyle(root).fontSize),
          width: innerWidth,
          height: innerHeight,
        };
      }, large || 0);
      report.image = await page.screenshot({
        type: "jpeg",
        quality: 53,
        encoding: "base64",
      });
      if (large !== 2 || report.offline) views.push(report);
    } catch {
      break;
    }
  }
  return { views, errors, at: Date.now() };
};
