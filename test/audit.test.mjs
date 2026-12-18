import { test } from "node:test";
import assert from "node:assert/strict";
import { apiURL, normalize, reportFrom, findings } from "../web/audit.js";
import { compile } from "../web/compile.mjs";
test("public URL validation rejects private addresses and likely secrets", () => {
  assert.equal(normalize(" example.com/path "), "https://example.com/path");
  assert.equal(
    normalize("https://example.com/?page=2"),
    "https://example.com/?page=2",
  );
  for (const value of [
    "javascript:alert(1)",
    "data:,",
    "127.0.0.1",
    "http://[::1]/",
    "https://localhost",
    "https://a.local",
    "http://user@example.com",
    "https://example.com/?token=secret",
    "site.example.com/#access_token=test",
    "http://0x7f000001",
    "https://intranet",
  ])
    assert.throws(() => normalize(value), Error, value);
});
test("URL is passed as data and cannot change the browser function", async () => {
  const target = "https://example.com/?function=hi&url=test";
  const code = await compile();
  const api = new URL(apiURL(normalize(target), code));
  assert.equal(api.searchParams.get("url"), target);
  assert.equal(api.searchParams.get("function"), code);
  assert.equal(api.searchParams.getAll("function").length, 1);
  assert.equal(api.searchParams.get("force"), "true");
  assert(api.href.length < 7400);
});
test("provider failures, no frames and error pages are not green test results", () => {
  for (const r of [
    {},
    { statusCode: 403 },
    { data: { function: { isFulfilled: true, value: { views: [] } } } },
    {
      data: {
        function: { isFulfilled: false, value: { name: "TimeoutError" } },
      },
    },
  ])
    assert.throws(() => reportFrom(r, "https://example.com/"));
});
test("the same problem on multiple sizes becomes one actionable finding", () => {
  const r = findings({
    views: [
      { results: { tap: [["tiny"]], overflow: [["35 px"]] } },
      { results: { overflow: [["90 px"]] } },
    ],
  });
  assert.equal(r.length, 2);
  assert.equal(r[0].key, "overflow");
  assert.equal(r[0].occurrences.length, 2);
  assert.equal(r[1].level, "review");
});
