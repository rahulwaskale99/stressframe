import { projects } from "./projects.js";
export function setup({ archived, summary }) {
  const $ = (id) => document.getElementById(id);
  let ai = "",
    browser = "",
    project = "stressframe",
    controller;
  const q = new URLSearchParams(location.search).get("guide");
  const selected = Object.hasOwn(projects, q) ? q : "stressframe";
  if (archived) {
    $("keys").hidden = $("ask").hidden = true;
    return () => "";
  }
  function reset() {
    controller?.abort();
    controller = null;
    $("answer").textContent = "";
    $("send").disabled = false;
  }
  function setProject(slug) {
    reset();
    project = slug;
    const [name, info, path] = projects[slug];
    $("guideTitle").textContent = name + " guide";
    $("guideIntro").textContent = info;
    $("repo").href = "https://github.com/rahulwaskale99/" + slug;
    $("visit").hidden = !path;
    if (path) $("visit").href = "https://rahulwaskale99.github.io/" + path;
    $("context").textContent = slug === "stressframe" ? summary() : "";
    $("question").value = $("context").textContent
      ? "What should I fix first and how can I verify it?"
      : "How can I get started with this project?";
  }
  function open(slug) {
    setProject(slug);
    $("guide").showModal();
  }
  function update() {
    $("keys").textContent = ai || browser ? "Manage keys" : "API keys";
    $("ask").textContent = ai ? "Explain with AI" : "AI help";
    $("keyState").textContent = ai
      ? "OpenRouter key ready for this page."
      : "Add an OpenRouter key for AI answers.";
    $("send").disabled = !ai;
    $("manageAI").textContent = ai ? "Change key" : "Add key";
  }
  function manage(focusAI = false) {
    $("ml").value = "";
    $("or").value = "";
    $("ml").placeholder = browser
      ? "Key set · leave blank to keep"
      : "Optional Microlink key";
    $("or").placeholder = ai
      ? "Key set · leave blank to keep"
      : "Optional OpenRouter key";
    $("keyError").textContent = "";
    $("microlinkRow").hidden = focusAI;
    $("config").showModal();
    $(focusAI ? "or" : "ml").focus();
  }
  $("keys").onclick = () => manage();
  $("manageAI").onclick = () => manage(true);
  $("apply").onclick = () => {
    const a = $("or").value.trim(),
      m = $("ml").value.trim();
    if (
      (a && !a.startsWith("sk-or-")) ||
      /\s/.test(a + m) ||
      m.startsWith("sk-or-")
    ) {
      $("keyError").textContent =
        "Check the provider fields. OpenRouter keys start with sk-or-.";
      return;
    }
    ai = a || ai;
    browser = m || browser;
    reset();
    update();
    $("config").close();
  };
  function clear() {
    ai = browser = "";
    reset();
    update();
    $("ml").value = $("or").value = "";
  }
  $("erase").onclick = () => {
    clear();
    $("config").close();
  };
  $("config").addEventListener("close", () => {
    $("or").value = $("ml").value = "";
  });
  window.addEventListener("pagehide", clear);
  $("guide").addEventListener("close", () => {
    reset();
    update();
  });
  $("ask").onclick = () => {
    open("stressframe");
    update();
  };
  $("send").onclick = async () => {
    const user = $("question").value.trim();
    if (!user || !ai) return;
    if (
      user.includes(ai) ||
      (browser && user.includes(browser)) ||
      /sk-or-/i.test(user)
    ) {
      $("answer").textContent = "Remove keys from your question.";
      return;
    }
    const ctl = (controller = new AbortController());
    $("send").disabled = true;
    $("answer").textContent = "Waiting for a free model…";
    const context = [
      projects[project][0],
      projects[project][1],
      $("context").textContent,
    ].join("\n");
    try {
      const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-store",
        redirect: "error",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + ai,
        },
        body: JSON.stringify({
          model: "openrouter/free",
          max_tokens: 550,
          messages: [
            {
              role: "system",
              content:
                "Help users of this open source project. Reply in the user’s language in concise plain text. Use only documented features below. Do not claim you read files, visited a site, or tested anything. If unsure refer to the README.\n" +
                context,
            },
            { role: "user", content: user },
          ],
        }),
        signal: AbortSignal.any([ctl.signal, AbortSignal.timeout(45000)]),
      });
      if (!r.ok) {
        $("answer").textContent =
          r.status === 429
            ? "Free model quota reached. Try again later."
            : r.status === 401
              ? "Key rejected. Choose Change key."
              : "Free model unavailable. Check provider settings or try later.";
        return;
      }
      const data = await r.json();
      if (controller === ctl)
        $("answer").textContent =
          data.choices?.[0]?.message?.content ||
          "No answer returned. Please retry.";
    } catch {
      if (controller === ctl)
        $("answer").textContent =
          "Could not reach the free model. Try again later.";
    } finally {
      if (controller === ctl) {
        controller = null;
        update();
      }
    }
  };
  if (q && Object.hasOwn(projects, q)) open(selected);
  update();
  return () => browser;
}
