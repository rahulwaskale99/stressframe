// [severity, finding, remediation]. Review items need human judgement.
export const rules = {
  overflow: [
    "issue",
    "Page scrolls sideways",
    "Look for fixed widths and long strings. Let flex children shrink with min-width: 0 and wrap long content.",
  ],
  clip: [
    "review",
    "Text may be cut off",
    "Check the highlighted element for hidden overflow. Let its text wrap or grow the container.",
  ],
  empty: [
    "issue",
    "No visible page content",
    "Check startup errors and verify that your app renders in a clean browser.",
  ],
  image: [
    "issue",
    "An image failed to load",
    "Check the image path, response type and access rules. Include a fallback when the image is unavailable.",
  ],
  asset: [
    "issue",
    "A resource returned an error",
    "Check the reported response code and path. Restore the file or update the reference.",
  ],
  style: [
    "review",
    "A stylesheet appears unavailable",
    "Verify that CSS loaded in this environment before treating layout findings as bugs.",
  ],
  title: [
    "issue",
    "Missing document title",
    "Add a descriptive <title> inside the document head.",
  ],
  viewport: [
    "review",
    "Missing mobile viewport",
    "Set a viewport meta tag with width=device-width and initial-scale=1.",
  ],
  zoom: [
    "review",
    "Pinch zoom may be restricted",
    "Remove zoom limits and let users choose a comfortable scale.",
  ],
  lang: [
    "review",
    "Missing document language",
    "Set the lang attribute on the html element to the page language.",
  ],
  heading: [
    "review",
    "No primary heading found",
    "Give the page a descriptive h1 or a level-one heading where appropriate.",
  ],
  duplicate: [
    "issue",
    "Duplicate element ID",
    "Use a unique id for each element so labels and anchors point to the correct target.",
  ],
  anchor: [
    "review",
    "Fragment target not found",
    "Check the linked element ID. A JavaScript router may handle the link separately.",
  ],
  label: [
    "review",
    "Control may lack an accessible name",
    "Check the accessibility tree. Add a visible label or an aria-label if the name is missing.",
  ],
  alt: [
    "review",
    "Image without alt text",
    'Describe meaningful content with alt text. Use alt="" for a decorative image.',
  ],
  tap: [
    "review",
    "Small interactive target",
    "Check the spacing around this control. Increase its hit area if it is hard to tap.",
  ],
  resize: [
    "review",
    "Large text setting did not apply",
    "Check the root font size and text scaling rules. Test with browser zoom as well.",
  ],
  slow: [
    "review",
    "Page took over 3 s to become ready",
    "Inspect blocking scripts, server response time and large resources. This is a single remote measurement.",
  ],
  runtime: [
    "issue",
    "Uncaught browser error",
    "Reproduce the message in a clean browser and inspect the error stack in DevTools.",
  ],
  blankOffline: [
    "issue",
    "Page went blank after connection loss",
    "Keep previously loaded content visible and offer a retry when the connection returns.",
  ],
};
export const modes = [
  ["Desktop", 1280, 800, "monitor"],
  ["Phone", 390, 844, "phone"],
  ["Small phone", 320, 720, "phone"],
  ["Tablet", 768, 1024, "tablet"],
  ["Landscape", 844, 390, "landscape"],
  ["150% text", 390, 844, "type"],
  ["Offline", 390, 844, "offline"],
];
export function normalize(input) {
  const raw = input.trim();
  if (!raw || raw.length > 750 || /[\s\\]/.test(raw))
    throw Error(
      "Enter a valid public website URL, such as https://example.com.",
    );
  let url;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : "https://" + raw);
  } catch {
    throw Error("Check the address and try again.");
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.port ||
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*$/i.test(
      host,
    ) ||
    /\.(localhost|local|internal|lan|intranet|home|test|invalid|onion|arpa)$/i.test(
      host,
    )
  )
    throw Error(
      "Use a public HTTP or HTTPS domain. Local addresses, custom ports and credentials are not supported.",
    );
  if (
    [...url.searchParams.keys()].some((k) =>
      /pass|token|auth|code|session|key|secret|sign|email/i.test(k),
    ) ||
    /[?=&]/.test(url.hash)
  )
    throw Error(
      "Remove private parameters or tokens before testing. Only public URLs are supported.",
    );
  return url.href;
}
export function apiURL(target, code, keyed = false) {
  const api = new URL(
    keyed ? "https://pro.microlink.io/" : "https://api.microlink.io/",
  );
  api.search = new URLSearchParams({
    url: target,
    meta: "false",
    force: "true",
    function: code,
  });
  return api.href;
}
export function reportFrom(body, url) {
  const status = Number(body?.statusCode);
  const result = body?.data?.function;
  if (status >= 400)
    throw Error(
      "The website returned HTTP " +
        status +
        " to the remote browser. Check the URL and whether the page allows anonymous visits.",
    );
  if (
    !result?.isFulfilled ||
    !Array.isArray(result.value?.views) ||
    !result.value.views.length
  ) {
    const reason =
      result?.value?.name === "TimeoutError"
        ? "The browser ran out of time while loading the page."
        : "The remote browser could not render the page.";
    throw Error(reason + " Try a lighter public page or try again later.");
  }
  const { views, errors, at } = result.value;
  for (const [i, v] of views.entries()) {
    if (
      !modes[i] ||
      typeof v.image !== "string" ||
      !v.image.startsWith("/9j/") ||
      !v.results ||
      v.width !== modes[i][1] ||
      v.height !== modes[i][2]
    )
      throw Error("The browser returned an incomplete capture. Please retry.");
    if (i === 6 && !v.offline)
      throw Error("The offline check was interrupted. Please retry.");
  }
  return {
    url,
    status: status || null,
    at,
    title: views[0].title,
    views,
    errors: errors || [],
    kind: "browser",
  };
}
export function findings(report) {
  const groups = new Map();
  const push = (key, i, items) => {
    if (!Object.hasOwn(rules, key) || !Array.isArray(items) || !items.length)
      return;
    if (!groups.has(key))
      groups.set(key, {
        key,
        level: rules[key][0],
        name: rules[key][1],
        fix: rules[key][2],
        occurrences: [],
      });
    groups.get(key).occurrences.push({ i, items });
  };
  report.views.forEach((v, i) =>
    Object.entries(v.results).forEach(([k, items]) => push(k, i, items)),
  );
  if (report.errors?.length)
    push(
      "runtime",
      0,
      report.errors.map((message) => [message, "", null]),
    );
  return [...groups.values()].sort((a, b) =>
    a.level === b.level
      ? Number(b.key === "overflow") - Number(a.key === "overflow")
      : a.level === "issue"
        ? -1
        : 1,
  );
}

export function inspectSource(html, url, status) {
  // Template contents stay inert. Never insert target markup into the app.
  const t = document.createElement("template");
  t.innerHTML = html;
  const doc = t.content,
    results = {};
  const hit = (key, text = "") => {
    (results[key] ||= []).push([text, "", null]);
  };
  if (!doc.querySelector("title")?.textContent.trim()) hit("title");
  if (!doc.querySelector('meta[name="viewport" i]')) hit("viewport");
  if (!doc.querySelector('h1,[aria-level="1"][role="heading"]')) hit("heading");
  if (!/<html\b[^>]*\slang\s*=\s*["']?[a-z]/i.test(html)) hit("lang");
  const alt = doc.querySelectorAll(
    "img:not([alt]):not([aria-label]):not([aria-hidden=true])",
  ).length;
  if (alt) hit("alt", alt + " in the HTML");
  const seen = new Set();
  for (const el of doc.querySelectorAll("[id]")) {
    if (seen.has(el.id) && !results.duplicate)
      hit("duplicate", el.id.slice(0, 80));
    seen.add(el.id);
  }
  return {
    kind: "source",
    url,
    status,
    at: Date.now(),
    title: doc.querySelector("title")?.textContent.slice(0, 90),
    views: [{ results }],
    errors: [],
  };
}
export async function readSource(url, signal) {
  const resp = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(9000)]),
    mode: "cors",
    credentials: "omit",
    cache: "no-store",
    redirect: "error",
    referrerPolicy: "no-referrer",
  });
  if (!resp.ok || !resp.headers.get("content-type")?.includes("text/html"))
    throw Error("No readable HTML");
  const reader = resp.body.getReader(),
    decoder = new TextDecoder();
  let html = "",
    len = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    len += value.length;
    if (len > 3000000) {
      await reader.cancel();
      throw Error("Page too large");
    }
    html += decoder.decode(value, { stream: true });
  }
  return inspectSource(html + decoder.decode(), url, resp.status);
}
