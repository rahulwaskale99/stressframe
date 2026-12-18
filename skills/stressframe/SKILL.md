---
name: stressframe
description: Use Stressframe to exercise a local UI flow against double clicks, interrupted requests, latency, compact screens and enlarged text. Produce a portable report and an assertion summary for a pull request.
---

# Stressframe

1. Identify the local app command, target page, selectors, write endpoint and expected invariant. Use test fixtures and a resettable account. If a flow would create real orders, send messages or change production data, use a local mock first.
2. Run `node bin/cli.mjs --init` from the Stressframe checkout in a clean working directory, or use the installed `stressframe` command from the app directory. Preserve existing specs. Read `example/build.mjs` for a two-build checkout example.
3. Give the spec an initial control URL. Add a second candidate URL if available. Start each build in a separate local process. Reuse one flow and unique frame labels across both builds.
4. Choose only the relevant profiles. Include `double` for a primary action by using `await press(locator)` once. For `slow` and `drop`, match the relevant endpoint with a narrow `request` glob. Use a visible completion or recovery state to synchronize the final frame. Assert meaningful outcomes with `check(label, boolean, detail)`. Compare observable server responses as well as visible totals for duplicate actions.
5. Run the spec with `stressframe path/to/spec.mjs --out stressframe-report`. Read `results.json`. If no browser is installed, run `npx playwright-core install chromium` in the tool checkout. An unsuccessful CLI run can still produce a report.
6. For each failing profile, report the build, first failed assertion, expected and observed values, and the path to the HTML file. Distinguish fixture errors from product defects. If you fix the app, rerun the same spec and summarize any remaining failures. Avoid attaching screenshots to public issues without reviewing them for private data.
