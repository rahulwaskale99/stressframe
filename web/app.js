import { setup } from "./assistant.js";
import {
  rules,
  modes,
  findings,
  normalize,
  apiURL,
  readSource,
  reportFrom,
} from "./audit.js";
const $ = (id) => document.getElementById(id);
const initial = "<!doctype html>\n" + document.documentElement.outerHTML;
const archived = JSON.parse($("snapshot").textContent);
const base = "https://rahulwaskale99.github.io/";
function openReplay() {
  if (!archived && /^#\d+\//.test(location.hash))
    location.replace("./replay/" + location.hash);
}
window.addEventListener("hashchange", openReplay);
openReplay();
const paths = {
  github:
    "M9 22v-4c-4 1-4-2-6-2m12 6v-4c0-1-.3-1.6-1-2 3-.4 7-1 7-7 0-1.4-.5-2.4-1.3-3.3.3-.9.3-2 0-3.3-1.5-.2-2.6.4-4 1.2a14 14 0 0 0-7.4 0c-1.4-.8-2.5-1.4-4-1.2-.3 1.3-.3 2.4 0 3.3C3.5 6.6 3 7.6 3 9c0 6 4 6.6 7 7-.7.4-1 1-1 2",
  globe:
    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 0Q3 12 12 22 21 12 12 2ZM2 12h20",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  film: "M3 4h18v16H3zM3 8h18M7 4v4m5-4v4m5-4v4m-7 4 5 2.5-5 2.5z",
  play: "M6 4L20 12 6 20Z",
  stop: "M6 6h12v12H6z",
  ticket: "M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4ZM15 5v3m0 3v2m0 3v3",
  wave: "M2 12h4l4-9 4 18 4-9h4",
  list: "M4 5h.5m4 0H21M4 12h.5m4 0H21M4 19h.5m4 0H21",
  shield: "M12 2 3 6v6q0 6 9 10 9-4 9-10V6ZM8 12l3 3 5-6",
  radar: "M12 12 20 4M21 9a10 10 0 1 1-6-6M17 12a5 5 0 1 1-5-5M12 12h.1",
  monitor: "M4 4h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V6q0-2 2-2Zm8 13v4m-5 0h10",
  tablet: "M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2Zm5 17h2",
  phone: "M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2Zm3 17h2",
  landscape: "M4 6h16q2 0 2 2v8q0 2-2 2H4q-2 0-2-2V8q0-2 2-2Zm15 5v2",
  type: "M2 19 8 4l6 15M4 14h8m10 5v-8m0 4a3.5 4 0 1 0 0 .1",
  offline:
    "M2 3l20 19M2 9q2-2 5-3m4-1q7-1 11 4M5 13q3-3 6-3m4 0q3 1 4 3M9 17q3-3 6 0m-3 3h.1",
  code: "M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18",
  zoom: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  copy: "M9 9h11v12H9zM5 15H3V3h11v2",
  x: "M5 5l14 14M5 19 19 5",
  down: "M6 9l6 6 6-6",
  check: "M4 12l5 5L20 6",
};
function icon(name, size = 18) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const path = document.createElementNS(svg.namespaceURI, "path");
  for (const [key, value] of Object.entries({
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: ["play", "stop"].includes(name) ? "currentColor" : "none",
    stroke: "currentColor",
    "stroke-width": 1.8,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": true,
  }))
    svg.setAttribute(key, value);
  path.setAttribute("d", paths[name]);
  svg.append(path);
  return svg;
}
function el(tag, cls, text) {
  const n = document.createElement(tag);
  n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
document
  .querySelectorAll("[data-i]")
  .forEach((n) =>
    n.append(icon(n.dataset.i, n.dataset.i === "globe" ? 23 : 18)),
  );
for (const b of document.querySelectorAll("[data-close]"))
  b.onclick = () => b.closest("dialog").close();
for (const d of document.querySelectorAll("dialog"))
  d.onclick = (e) => {
    if (e.target === d) d.close();
  };
$("about").onclick = $("allChecks").onclick = () => $("info").showModal();
$("rules").append(
  ...Object.values(rules).map(([, name]) => el("li", "", name)),
);
const notes = [
  "Check a wide desktop layout for broken content, images and controls.",
  "Check a typical phone width in a desktop Chromium viewport.",
  "Look for horizontal scrolling and clipped text on a narrow screen.",
  "Check how navigation and columns adapt to a tablet-sized viewport.",
  "Look for layout problems in a short, wide phone viewport.",
  "Increase the root font to 150% and check whether the layout still fits.",
  "Disconnect the browser after the page loads and check whether its content stays visible.",
];
function condition(name, w, h, glyph, i) {
  const btn = el("button", "condition");
  const picture = el("div", "device " + glyph + (i === 2 ? " mini" : ""));
  const screen = el("div", "screen");
  if (i < 5) {
    screen.append(
      el("div", "ribbon"),
      el("div", "line"),
      el("div", "line little"),
    );
    picture.append(screen);
  } else picture.append(icon(glyph, 37));
  const tile = el("div", "deviceBox");
  tile.append(picture);
  btn.append(
    tile,
    el("b", "", name),
    el(
      "span",
      "",
      i === 5 ? "Larger text" : i === 6 ? "After load" : w + " × " + h,
    ),
  );
  btn.setAttribute("aria-pressed", "false");
  btn.onclick = () => {
    document
      .querySelectorAll(".condition")
      .forEach((b) => b.setAttribute("aria-pressed", "false"));
    btn.setAttribute("aria-pressed", "true");
    $("hint").textContent = notes[i];
  };
  return btn;
}
modes.forEach((m, i) => $("conditions").append(condition(...m, i)));
$("hint").textContent = "Select a condition to learn what it checks.";
let task = null,
  current,
  items = [],
  index = 0,
  active = "",
  filter = "all",
  startTime,
  tick;
function loading(busy) {
  $("pending").hidden = !busy;
  $("url").disabled = busy;
  $("run").replaceChildren(
    icon(busy ? "stop" : "play"),
    busy ? "Stop" : "Run tests",
  );
  if (!busy) {
    clearInterval(tick);
    task = null;
    return;
  }
  $("alert").hidden = true;
  $("report").hidden = true;
  $("welcome").hidden = true;
  document.body.classList.add("compact");
  $("phase").textContent = "Waiting for live screenshots and browser checks…";
  $("pendingConditions").replaceChildren(
    ...modes.map(([name, , , g]) => {
      const tile = el("div", "wait");
      tile.append(icon(g, 26), name);
      return tile;
    }),
  );
  startTime = Date.now();
  const update = () => {
    const sec = Math.floor((Date.now() - startTime) / 1000);
    $("clock").textContent = sec + " s";
    if (sec === 12)
      $("phase").textContent =
        "Still waiting for the remote browser to return its captures…";
  };
  update();
  tick = setInterval(update, 500);
}
function alertUser(text) {
  $("alert").textContent = text;
  $("alert").hidden = false;
}
async function run() {
  if (task) {
    task.abort();
    return;
  }
  let url;
  try {
    url = normalize($("url").value);
  } catch (e) {
    alertUser(e.message);
    $("url").focus();
    return;
  }
  $("url").value = url;
  const ctl = (task = new AbortController());
  loading(true);
  let report,
    reason = "";
  try {
    try {
      const key = getBrowserKey();
      const response = await fetch(apiURL(url, __PROBE__, Boolean(key)), {
        redirect: "error",
        headers: key ? { "x-api-key": key } : {},
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.any([ctl.signal, AbortSignal.timeout(45000)]),
        cache: "no-store",
      });
      if (key && [401, 403].includes(response.status))
        throw Error(
          "Microlink rejected this key. Update or clear it under Manage keys.",
        );
      if (response.status === 429)
        throw Error(
          "Remote browser quota reached. Check your plan or add a free Microlink key under API keys.",
        );
      if (!response.ok)
        throw Error(
          "The browser service returned HTTP " +
            response.status +
            ". Try again later.",
        );
      report = reportFrom(await response.json(), url);
    } catch (e) {
      if (ctl.signal.aborted) return;
      reason =
        e.name === "TimeoutError"
          ? "The remote browser did not respond in 45 seconds."
          : e instanceof TypeError
            ? "The browser service could not be reached. Check your connection."
            : e.message;
      $("phase").textContent =
        "Browser checks unavailable. Trying a direct HTML read…";
      try {
        report = await readSource(url, ctl.signal);
        report.note = reason;
      } catch {
        if (!ctl.signal.aborted)
          alertUser(
            reason +
              " The website did not allow a direct HTML check. No report was generated.",
          );
        return;
      }
    }
    if (!ctl.signal.aborted) show(report);
  } finally {
    loading(false);
    if (!report) {
      document.body.classList.remove("compact");
      $("welcome").hidden = false;
    }
  }
}
$("form").onsubmit = (event) => {
  event.preventDefault();
  run();
};
for (const b of document.querySelectorAll("[data-example]"))
  b.onclick = () => {
    $("url").value =
      base +
      (b.dataset.example === "ticket"
        ? "stressframe/ticket.html"
        : "flowtape/");
    run();
  };
function show(data) {
  current = data;
  items = findings(data);
  active = items[0]?.key || "";
  filter = "all";
  index = items[0]?.occurrences[0].i || 0;
  const browser = data.kind === "browser";
  $("pageName").textContent = data.title || new URL(data.url).hostname;
  $("url").value = data.url;
  document.body.classList.add("compact");
  $("welcome").hidden = true;
  $("report").hidden = false;
  $("preview").hidden = !browser;
  $("views").hidden = !browser;
  $("issues").classList.toggle("wide", !browser);
  $("meta").textContent = [
    browser ? data.views.length + " of 7 views captured" : "HTML only",
    data.status ? "HTTP " + data.status : "",
    data.views[0].ms
      ? "DOM ready in " + (data.views[0].ms / 1000).toFixed(2) + " s"
      : "",
    new Date(data.at).toLocaleString(),
  ]
    .filter(Boolean)
    .join("  ·  ");
  const messages = [];
  if (!browser)
    messages.push(
      data.note +
        " Only the initial HTML was checked. No JavaScript, screenshots or responsive tests ran.",
    );
  else {
    if (data.views.length < 7)
      messages.push(
        "Partial run. The remaining conditions could not be captured within the browser session.",
      );
    if (data.views.some((v) => v.results.style))
      messages.push(
        "Some stylesheets may be missing. Confirm layout findings in your own browser.",
      );
    if (
      /just a moment|security check|access denied|checking your browser|verify you are human/i.test(
        data.title,
      )
    )
      messages.push(
        "The remote browser may have reached a verification page. Review the screenshots before using the results.",
      );
  }
  $("notice").hidden = !messages.length;
  $("notice").textContent = messages.join(" ");
  $("scope").textContent = browser
    ? "Views share a Chromium session. Offline checks the loaded page after disconnection. Findings are grouped by type, with up to six examples per view. Inspect highlighted elements before applying changes."
    : "HTML checks cover the page title, language, viewport, heading, image alternatives and duplicate IDs. Client-side changes are excluded.";
  draw();
}
const viewName = (i) => (current.kind === "browser" ? modes[i][0] : "HTML");
function choose(i) {
  index = i;
  const visible = items.filter((it) => it.occurrences.some((o) => o.i === i));
  active = visible[0]?.key || "";
  filter = "view";
  draw();
}
function draw() {
  const v = current.views[index],
    browser = current.kind === "browser";
  if (browser) {
    $("views").replaceChildren(
      ...current.views.map((view, i) => {
        const btn = el("button", "view");
        btn.append(icon(modes[i][3], 17), viewName(i));
        const failures = items.filter((it) =>
          it.occurrences.some((o) => o.i === i),
        );
        const status = el(
          "span",
          failures.some((f) => f.level === "issue")
            ? "issue"
            : failures.length
              ? "review"
              : "ok",
          failures.length || "✓",
        );
        btn.append(status);
        btn.setAttribute("aria-pressed", index === i);
        btn.onclick = () => choose(i);
        return btn;
      }),
    );
    $("viewName").textContent = viewName(index);
    $("size").textContent = v.width + " × " + v.height;
    $("capture").src = "data:image/jpeg;base64," + v.image;
    $("shot").style.setProperty("--ratio", v.width / v.height);
    $("capture").alt = viewName(index) + " screenshot of " + current.url;
    const selected = items.find((it) => it.key === active);
    const datum = selected?.occurrences.find((o) => o.i === index)?.items[0];
    const rect = datum?.[2],
      marker = $("marker");
    marker.hidden = true;
    let caption = notes[index];
    if (rect && rect.length === 4 && rect.every(Number.isFinite)) {
      const [x, y, w, h] = rect;
      const visible =
        x + w > 0 && y + h > 0 && x < v.width && y < v.height && w > 0 && h > 0;
      if (visible) {
        Object.assign(marker.style, {
          left: (x / v.width) * 100 + "%",
          top: (y / v.height) * 100 + "%",
          width: (w / v.width) * 100 + "%",
          height: (h / v.height) * 100 + "%",
        });
        marker.hidden = false;
      }
      caption =
        (datum[1] || "Element") +
        (visible ? " · First match highlighted" : " · Outside this capture") +
        " · " +
        x +
        ", " +
        y +
        " px";
    }
    $("caption").textContent = caption;
  }
  const tabs = [
    ["all", "All"],
    ["issue", "Issues"],
    ["review", "Review"],
  ];
  if (browser) tabs.push(["view", "This view"]);
  const matching = (it, f) =>
    f === "all" ||
    it.level === f ||
    (f === "view" && it.occurrences.some((o) => o.i === index));
  $("filters").replaceChildren(
    ...tabs.map(([key, name]) => {
      const btn = el(
        "button",
        "",
        name + " " + items.filter((it) => matching(it, key)).length,
      );
      btn.setAttribute("aria-pressed", filter === key);
      btn.onclick = () => {
        filter = key;
        const first = items.find((it) => matching(it, key));
        active = first?.key || "";
        if (first && filter !== "view") index = first.occurrences[0].i;
        draw();
      };
      return btn;
    }),
  );
  const list = $("list");
  list.replaceChildren();
  for (const it of items.filter((it) => matching(it, filter))) {
    const open = active === it.key;
    const group = el("div", "finding");
    const head = el("button", "summary");
    head.append(
      el(
        "span",
        "badge " + it.level,
        it.level === "issue" ? "Issue" : "Review",
      ),
      el("b", "", it.name),
      icon("down", 16),
    );
    head.setAttribute("aria-expanded", open);
    head.onclick = () => {
      active = open ? "" : it.key;
      if (!it.occurrences.some((o) => o.i === index))
        index = it.occurrences[0].i;
      draw();
    };
    group.append(head);
    if (open) {
      const box = el("div", "details");
      const data =
        it.occurrences.find((o) => o.i === index) || it.occurrences[0];
      if (it.occurrences.length > 1) {
        const picks = el("div", "picks");
        for (const o of it.occurrences) {
          const b = el("button", "", viewName(o.i));
          b.setAttribute("aria-pressed", index === o.i);
          b.onclick = () => {
            index = o.i;
            draw();
          };
          picks.append(b);
        }
        box.append(picks);
      }
      for (const [detail, selector] of data.items) {
        const value = [selector, detail].filter(Boolean).join("  ·  ");
        if (value) box.append(el("code", "", value));
      }
      box.append(el("p", "", it.fix));
      group.append(box);
    }
    list.append(group);
  }
  if (!list.children.length)
    list.append(
      el(
        "p",
        "clear",
        items.length
          ? "No findings match this filter."
          : "No problems detected by the completed checks.",
      ),
    );
}
$("zoom").onclick = $("shot").onclick = () => {
  $("full").src = $("capture").src;
  $("fullName").textContent = viewName(index) + " · " + $("size").textContent;
  $("large").showModal();
};
function download(text, type, ext) {
  const a = el("a", "");
  const href = URL.createObjectURL(new Blob([text], { type }));
  a.href = href;
  a.download = "stressframe-" + new URL(current.url).hostname + "." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 15000);
}
$("json").onclick = () =>
  download(
    JSON.stringify(current, (k, v) => (k === "image" ? undefined : v), 2),
    "application/json",
    "json",
  );
$("html").onclick = () => {
  const content = JSON.stringify(current)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026");
  download(
    initial.replace(
      '<script id="snapshot" type="application/json">null</script>',
      () =>
        '<script id="snapshot" type="application/json">' +
        content +
        "</script>",
    ),
    "text/html",
    "html",
  );
};
$("copy").onclick = async () => {
  const lines = items.map(
    (it) =>
      "- " +
      it.level +
      " · " +
      it.name +
      " (" +
      it.occurrences.map((o) => viewName(o.i)).join(", ") +
      ") — " +
      it.fix,
  );
  try {
    await navigator.clipboard.writeText(
      [
        "Stressframe — " + current.url,
        $("meta").textContent,
        $("notice").textContent,
        ...lines,
      ]
        .filter(Boolean)
        .join("\n"),
    );
    $("copy").textContent = "Copied";
  } catch {
    $("copy").textContent = "Use JSON instead";
  }
  setTimeout(
    () => $("copy").replaceChildren(icon("copy"), "Copy summary"),
    2100,
  );
};
if (archived) {
  $("html").hidden = true;
  $("form").hidden = true;
  document.querySelector(".brand").href = base + "stressframe/";
  for (const a of document.querySelectorAll('a[href="./replay/"]'))
    a.href = base + "stressframe/replay/";
  show(archived);
  $("report").prepend(el("div", "archive", "Saved report · " + archived.url));
}

const getBrowserKey = setup({
  archived,
  summary: () =>
    !current
      ? ""
      : current.kind +
        " report · " +
        current.views.length +
        " views. Flagged categories: " +
        (items
          .map((it) => it.name + " (" + it.occurrences.length + " views)")
          .join(", ") || "none"),
});
