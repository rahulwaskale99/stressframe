import { build } from "esbuild";
import { mkdir, readFile, writeFile, copyFile } from "node:fs/promises";
import { demo } from "../example/build.mjs";
import { compile } from "./compile.mjs";

await mkdir("dist", { recursive: true });
const read = (file) => readFile(file, "utf8");
if (!process.argv.includes("--quick")) await demo("dist/replay");
const fontDir = "node_modules/@fontsource-variable/inter/";
const font = (
  await readFile(fontDir + "files/inter-latin-wght-normal.woff2")
).toString("base64");
await copyFile(fontDir + "LICENSE", "dist/inter-license.txt");
const app = await build({
  entryPoints: ["web/app.js"],
  bundle: true,
  write: false,
  minify: true,
  format: "iife",
  target: "es2022",
  define: { __PROBE__: JSON.stringify(await compile()) },
});
const css = (await read("web/style.css")).replace("/*FONT*/", font);
function waves() {
  const lines = Array.from({ length: 42 }, (_, i) => {
    const t = i / 41;
    return (
      '<path d="M -60 ' +
      (80 + 365 * t) +
      " C 160 " +
      (74 + 460 * t) +
      ", 210 " +
      (594 - 417 * t) +
      ", 432 " +
      (375 - 125 * t) +
      ' S 590 270, 810 310"/>'
    );
  }).join("");
  return (
    '<svg viewBox="0 0 1600 540" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="fade" x1="0" x2="1"><stop stop-color="#8663ff" stop-opacity=".48"/><stop offset=".57" stop-color="#9376ff" stop-opacity=".07"/><stop offset=".83" stop-color="#9376ff" stop-opacity="0"/></linearGradient><g id="fan" stroke="url(#fade)" stroke-width="1.25">' +
    lines +
    '</g></defs><use href="#fan"/><use href="#fan" transform="translate(1600,525) scale(-1,-1)"/></svg>'
  );
}
const dialogs = await read("web/assistant.html");
const keyStyles = await read("web/assistant.css");
const page = (await read("web/index.html"))
  .replace("/*CSS*/", () => css + keyStyles)
  .replace("<!--KEYS-->", () => dialogs)
  .replace("/*APP*/", () => app.outputFiles[0].text)
  .replace("<!--ART-->", waves);
await writeFile("dist/index.html", page);
await copyFile("dist/replay/results.json", "dist/results.json");
const fixture = (await read("example/checkout.html"))
  .replace(
    "<title>",
    '<meta name="robots" content="noindex"><link rel="icon" href="data:,"><title>',
  )
  .replace(
    /<script>[\s\S]*?<\/script>/,
    "<script>for(let i=-78;i<80;i+=4){const w=Math.sqrt(6400-i*i);document.getElementById(\"lines\").innerHTML+='<ellipse cy=\"'+i+'\" rx=\"'+w+'\" ry=\"'+w*.21+'\"/>'}</script>",
  )
  .replace('id="ticket"', 'id="ticket" style="min-width:334px"')
  .replace(
    '<button id="buy">Place order',
    '<button id="buy" disabled>Preview only',
  )
  .replace(
    "<style>",
    "<style>body{max-width:440px;margin-inline:auto!important}",
  )
  .replace('aria-label="Add ticket"', 'aria-label="Add ticket" disabled')
  .replace('aria-label="Remove ticket"', 'aria-label="Remove ticket" disabled');
await writeFile("dist/ticket.html", fixture);
