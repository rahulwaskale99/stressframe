import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

export function embed(data) {
  return JSON.stringify(data)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026");
}
const asset = (path) =>
  readFile(new URL("../viewer/" + path, import.meta.url), "utf8");

export function pack(report) {
  const files = new Map();
  const json = JSON.stringify(report, (k, v) => {
    if (k !== "image") return v;
    if (!files.has(v)) files.set(v, files.size);
    return files.get(v);
  });
  return { ...JSON.parse(json), images: [...files.keys()] };
}

export async function publish(report, dir) {
  const [html, style, script] = await Promise.all(
    ["index.html", "style.css", "view.js"].map(asset),
  );
  const output = html
    .replace("/*STYLE*/", () => style)
    .replace("/*SCRIPT*/", () => script)
    .replace("/*DATA*/", () => embed(pack(report)));
  const summary = {
    ...report,
    builds: report.builds.map((b) => ({
      ...b,
      runs: b.runs.map((r) => ({ ...r, frames: r.frames.map((f) => f.name) })),
    })),
  };
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "index.html"), output);
  await writeFile(
    join(dir, "results.json"),
    JSON.stringify(summary, null, 2) + "\n",
  );
  return summary;
}
