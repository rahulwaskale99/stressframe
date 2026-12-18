import { readFile } from "node:fs/promises";
import { transform } from "esbuild";
export async function compile() {
  const raw = await readFile(new URL("probe.js", import.meta.url), "utf8");
  const { code } = await transform(
    raw.replace("export default", "const stressframe ="),
    { minify: true, target: "es2022", legalComments: "none" },
  );
  const probe = code
    .trim()
    .replace(/^const stressframe=/, "")
    .replace(/;$/, "");
  if (!probe.startsWith("async") || Buffer.byteLength(probe) > 5100)
    throw Error(
      "Review browser function size or syntax: " +
        probe.length +
        " " +
        probe.slice(0, 45),
    );
  return probe;
}
