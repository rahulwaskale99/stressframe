#!/usr/bin/env node
import { pathToFileURL } from "node:url";
import { join, resolve } from "node:path";
import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { record } from "../src/runner.mjs";
import { publish } from "../src/report.mjs";
import { demo } from "../example/build.mjs";

const usage = `Stressframe • local browser stress reports
  stressframe --demo                 Run the included ticket checkout
  stressframe --init                 Write stressframe.config.mjs
  stressframe [config.mjs]           Test your own local or staging app
  --out path                         Output folder (default stressframe-report)
  --help                             Show usage
Use synthetic data. The report includes real screenshots and check details.`;

async function main() {
  const { values, positionals } = parseArgs({
    options: {
      demo: { type: "boolean" },
      help: { type: "boolean" },
      init: { type: "boolean" },
      out: { type: "string" },
    },
    allowPositionals: true,
  });
  if (values.help) return console.log(usage);
  if (
    positionals.length > 1 ||
    [values.init, values.demo, positionals.length].filter(Boolean).length > 1
  )
    throw Error(usage);
  const file = resolve(positionals[0] || "stressframe.config.mjs");
  if (values.init) {
    await writeFile(
      file,
      await readFile(new URL("../example/starter.mjs", import.meta.url)),
      { flag: "wx" },
    );
    return console.log("Edit " + file + " and then run stressframe.");
  }
  const out = resolve(values.out || "stressframe-report");
  const report = values.demo
    ? await demo(out)
    : await publish(
        await record((await import(pathToFileURL(file).href)).default),
        out,
      );
  for (const build of report.builds) {
    console.log(build.name);
    for (const run of build.runs) {
      console.log(
        "  " + (run.pass ? "PASS" : "FAIL") + "  " + run.name,
        ...run.checks
          .filter((c) => !c.pass)
          .map((c) => c.label + " — " + c.detail),
      );
    }
  }
  console.log("Open " + pathToFileURL(join(out, "index.html")).href);
  if (report.builds.at(-1).runs.some((r) => !r.pass)) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 2;
});
