import { test } from "node:test";
import assert from "node:assert/strict";
import { record } from "../src/runner.mjs";
import { embed, pack } from "../src/report.mjs";
import { createServer } from "node:http";
import { once } from "node:events";

test("hostile page content stays text after embedding", () => {
  const label = "</script><script>alert(1)</script>&$&";
  assert(!embed({ label }).includes("<"));
  assert.equal(JSON.parse(embed({ label })).label, label);
});

test("identical images share a single data entry", () => {
  const original = { frames: [{ image: "A" }, { image: "B" }, { image: "A" }] };
  const packed = pack(original);
  assert.deepEqual(packed.images, ["A", "B"]);
  assert.deepEqual(
    packed.frames.map((f) => f.image),
    [0, 1, 0],
  );
  assert.equal(original.frames[0].image, "A");
});

test("invalid configs surface actionable errors", async () => {
  const spec = {
    title: "Test",
    builds: [{ name: "A", url: "http://localhost/" }],
    flow() {},
  };
  await assert.rejects(record(spec), /request/);
  await assert.rejects(record({ ...spec, profiles: ["typo"] }), /profiles/);
  await assert.rejects(
    record({ ...spec, profiles: ["control", "control"] }),
    /profiles/,
  );
  await assert.rejects(
    record({
      ...spec,
      profiles: ["control"],
      builds: [{ name: "A", url: "file:///tmp" }],
    }),
    /HTTP/,
  );
});

test("a misconfigured stress rule cannot yield a false pass", async (t) => {
  const server = createServer((req, res) =>
    res.end("<title>Local</title><p>ok</p>"),
  );
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const report = await record({
    title: "Test",
    builds: [{ name: "A", url: "http://127.0.0.1:" + server.address().port }],
    profiles: ["drop", "double", "compact", "text"],
    request: "**/unused",
    async flow({ page, profile, check, frame }) {
      if (profile.id === "compact") throw Error("Example error");
      if (profile.id === "text") return;
      check("Title", (await page.title()) === "Local");
      await frame("Home");
    },
  });
  const runs = report.builds[0].runs;
  assert.deepEqual(
    runs.map((r) => r.pass),
    [true, false, false, false, false],
  );
  assert.match(runs[1].checks[1].detail, /press/);
  assert.match(runs[2].checks[1].detail, /0 matching/);
  assert.equal(runs[3].frames[0].name, "Interrupted");
  assert.equal(runs[4].checks[0].label, "User assertion");
});
