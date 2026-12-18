const $ = (id) => document.getElementById(id);
const paths = {
  columns: "M3 4h18v16H3zM12 4v16",
  github:
    "M9 22v-4c-4 1-4-2-6-2m12 6v-4c0-1-.3-1.6-1-2 3-.4 7-1 7-7 0-1.4-.5-2.4-1.3-3.3.3-.9.3-2 0-3.3-1.5-.2-2.6.4-4 1.2a14 14 0 0 0-7.4 0c-1.4-.8-2.5-1.4-4-1.2-.3 1.3-.3 2.4 0 3.3C3.5 6.6 3 7.6 3 9c0 6 4 6.6 7 7-.7.4-1 1-1 2",
  arrow: "M6 18 18 6M6 6h12v12",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  folder:
    "M3 18V6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z",
  layers: "M3 7l9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 17l9 5 9-5",
  expand: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  right: "M9 6l6 6-6 6",
  left: "M15 6l-6 6 6 6",
  down: "M6 9l6 6 6-6",
  browser:
    "M2 7h20M6 4h.1M5 2h14a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Z",
  check: "M5 12l5 5 9-10",
  x: "M6 6l12 12M6 18 18 6",
  play: "M6 4L20 12 6 20Z",
  pause: "M7 5v14M17 5v14",
  control: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM8 12l3 3 5-6",
  double:
    "M9 9l12 5-5 2-2 5L9 9Zm-4-5a5 5 0 0 0-1 8M8 2a7 7 0 0 1 7 4M5 16a9 9 0 0 1-3-3",
  slow: "M3 19a10 10 0 1 1 18 0M12 15l5-6M4 12h2m6-7v2m6 5h2M12 14a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z",
  drop: "M2 3l20 19M2 9q2-2 5-3m4-1q7-1 11 4M5 13q3-3 6-3m4 0q3 1 4 3M9 17q3-3 6 0m-3 3h.1",
  compact: "M8 2h8q3 0 3 3v14q0 3-3 3H8q-3 0-3-3V5q0-3 3-3Zm3 16h2",
  text: "M2 19 8 4l6 15M4 14h8m10 5v-8m0 4a3.5 4 0 1 0 0 .1",
};
function icon(name, size = 18) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const path = document.createElementNS(el.namespaceURI, "path");
  for (const [key, value] of Object.entries({
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: name === "play" ? "currentColor" : "none",
    stroke: "currentColor",
    "stroke-width": size < 14 ? 3 : name === "pause" ? 4 : 1.8,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": true,
  }))
    el.setAttribute(key, value);
  path.setAttribute("d", paths[name] || paths.layers);
  el.append(path);
  return el;
}
for (const host of document.querySelectorAll("[data-icon]")) {
  const id = host.dataset.icon;
  host.append(
    icon(
      id,
      ["down", "arrow", "folder"].includes(id) ? 15 : id === "layers" ? 22 : 18,
    ),
  );
}
function node(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}
function badge(pass) {
  const b = node("span", "badge " + (pass ? "pass" : "fail"));
  b.setAttribute("role", "img");
  b.setAttribute("aria-label", pass ? "Passed" : "Failed");
  b.append(icon(pass ? "check" : "x", 12));
  return b;
}
const data = JSON.parse($("recording").textContent);
const builds = data.builds;
let compare = false;
$("compare").hidden = builds.length < 2;
let build = 0,
  selected = Math.max(
    0,
    builds[0].runs.findIndex((r) => !r.pass),
  ),
  step = -1,
  timer = null;
const runs = () => builds[build].runs;
const active = () => runs()[selected];
const frames = () =>
  active().frames.length ? active().frames : [{ name: "No capture" }];
$("title").textContent = data.title;
document.title = data.title + " · Stressframe";
$("sub").textContent = data.subtitle || "Stressframe";

function choose(b, i) {
  stop();
  build = b;
  selected = i;
  step = frames().length - 1;
  render();
}
function render() {
  $("builds").replaceChildren(
    ...builds.map((b, i) => {
      const btn = node("button", "", b.name);
      btn.setAttribute("aria-pressed", build === i);
      btn.onclick = () => {
        choose(i, selected);
        $("builds").children[i].focus({ preventScroll: true });
      };
      return btn;
    }),
  );
  $("builds").hidden = builds.length === 1;
  const total = runs().length,
    passed = runs().filter((r) => r.pass).length;
  $("total").textContent = passed + " of " + total + " passed";
  $("status").textContent =
    total > passed ? total - passed + " failed" : "All clear";
  $("status").className = total > passed ? "fail" : "pass";
  $("meter").replaceChildren(
    ...runs().map((r) => node("i", r.pass ? "pass" : "fail")),
  );
  $("cases").replaceChildren(
    ...runs().map((r, i) => {
      const btn = node("button");
      btn.setAttribute("aria-pressed", selected === i);
      btn.onclick = () => {
        choose(build, i);
        $("cases").children[i].focus({ preventScroll: true });
      };
      btn.append(icon(r.id), r.name, badge(r.pass));
      return btn;
    }),
  );
  const run = active();
  $("scenario").textContent = run.name;
  $("note").textContent = run.note;
  $("counts").textContent =
    run.checks.filter((c) => c.pass).length +
    " / " +
    run.checks.length +
    " passed";
  $("checks").replaceChildren(
    ...run.checks.map((c) => {
      const line = node("div", "check" + (c.pass ? "" : " err"));
      const msg = node("div", "", c.label);
      if (c.detail) msg.append(node("small", "", c.detail));
      line.append(badge(c.pass), msg);
      return line;
    }),
  );
  for (const item of run.events) $("checks").append(node("p", "", item));
  paint();
}
function images() {
  const run = active();
  const frame = frames()[step];
  if (compare)
    return [builds[0], builds.at(-1)].map((b) => {
      const r = b.runs[selected];
      return [
        { ...r, name: b.name },
        r.frames.find((f) => f.name === frame.name),
      ];
    });
  return (selected ? [runs()[0], run] : [run]).map((r) => [
    r,
    r.frames.find((f) => f.name === frame.name),
  ]);
}
function shot([r, f], large = false) {
  const card = node(large ? "div" : "button", "frame");
  const top = node("div", "frame-head");
  top.append(
    badge(r.pass),
    r.name,
    node("span", "", r.viewport.width + " × " + r.viewport.height),
  );
  card.append(top);
  if (large) card.style.width = Math.min(1000, r.viewport.width * 1.26) + "px";
  if (f) {
    const img = node("img");
    img.alt = r.name + " · " + f.name;
    img.src = "data:image/png;base64," + data.images[f.image];
    img.width = r.viewport.width;
    img.height = r.viewport.height;
    img.style.height = "auto";
    if (!large && r.viewport.width < runs()[0].viewport.width)
      img.style.width =
        (r.viewport.width / runs()[0].viewport.width) * 100 + "%";
    card.append(img);
  } else card.append(node("div", "missing", "No matching capture"));
  if (!large)
    card.onclick = () => {
      stop();
      show([[r, f]]);
    };
  return card;
}
function show(items) {
  $("detailtitle").textContent =
    builds[build].name + " / " + frames()[step].name;
  $("full").replaceChildren(...items.map((s) => shot(s, true)));
  $("detail").showModal();
}
function paint() {
  $("compare").setAttribute("aria-pressed", compare);
  $("stage").replaceChildren(...images().map((item) => shot(item)));
  const els = [];
  frames().forEach((f, i) => {
    if (i) els.push(node("i", i <= step ? "done" : ""));
    const btn = node("button", i < step ? "done" : "");
    btn.append(node("b", "", String(i + 1)), f.name);
    if (i === step) btn.setAttribute("aria-current", "step");
    btn.onclick = () => jump(i);
    els.push(btn);
  });
  $("steps").replaceChildren(...els);
  const current = $("steps").querySelector("[aria-current]");
  const pos = current.getBoundingClientRect(),
    bar = $("steps").getBoundingClientRect();
  if (pos.left < bar.left || pos.right > bar.right)
    $("steps").scrollLeft += pos.left - bar.left - (bar.width - pos.width) / 2;
  $("prev").disabled = step === 0;
  $("next").disabled = step === frames().length - 1;
  $("play").disabled = frames().length < 2;
  const fragment =
    "#" +
    build +
    "/" +
    active().id +
    "/" +
    (step + 1) +
    (compare ? "/compare" : "");
  try {
    history.replaceState(null, "", fragment);
  } catch {}
}
function stop() {
  clearInterval(timer);
  timer = null;
  $("play").replaceChildren(icon("play", 16), "Replay flow");
}
function jump(s) {
  stop();
  step = Math.max(0, Math.min(s, frames().length - 1));
  paint();
}
function play() {
  if (timer) return stop();
  step = 0;
  paint();
  $("play").replaceChildren(icon("pause", 16), "Pause");
  timer = setInterval(() => {
    if (++step === frames().length - 1) stop();
    paint();
  }, 1150);
}
function save(content, type, name) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = node("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  hideMenu();
}
function hideMenu() {
  $("options").hidden = true;
  $("export").setAttribute("aria-expanded", "false");
}
$("export").onclick = () => {
  const closed = $("options").hidden;
  $("options").hidden = !closed;
  $("export").setAttribute("aria-expanded", String(closed));
};
$("save").onclick = () => {
  const copy = document.documentElement.cloneNode(true);
  for (const id of [
    "stage",
    "steps",
    "full",
    "builds",
    "cases",
    "meter",
    "checks",
    "play",
  ])
    copy.querySelector("#" + id).replaceChildren();
  copy.querySelector("#options").hidden = true;
  copy.querySelector("#export").setAttribute("aria-expanded", "false");
  for (const el of copy.querySelectorAll("[data-icon]")) el.replaceChildren();
  save("<!doctype html>\n" + copy.outerHTML, "text/html", "stressframe.html");
};
$("results").onclick = () =>
  save(
    JSON.stringify(
      { ...data, images: undefined },
      (k, v) => (k === "frames" ? v.map((f) => f.name) : v),
      2,
    ),
    "application/json",
    "results.json",
  );
$("next").onclick = () => jump(step + 1);
$("prev").onclick = () => jump(step - 1);
$("play").onclick = play;
$("compare").onclick = () => {
  compare = !compare;
  paint();
};
$("zoom").onclick = () => {
  stop();
  show(images());
};
$("close").onclick = () => $("detail").close();
document.addEventListener("click", (e) => {
  if (!e.target.closest(".dropdown")) hideMenu();
  if (e.target === $("detail")) $("detail").close();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") hideMenu();
  if (e.ctrlKey || e.metaKey || e.altKey || $("detail").open) return;
  if (e.key === "ArrowRight") jump(step + 1);
  if (e.key === "ArrowLeft") jump(step - 1);
  if (e.code === "Space" && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    play();
  }
});
const [b, id, s, mode] = location.hash.slice(1).split("/");
compare = mode === "compare" && builds.length > 1;
if (Number.isInteger(+b) && builds[+b]) build = +b;
const idx = runs().findIndex((r) => r.id === id);
if (idx >= 0) selected = idx;
step =
  Number.isInteger(+s) && +s >= 1 && +s <= frames().length
    ? +s - 1
    : frames().length - 1;
stop();
render();
