<div align="center">

# Stressframe

**Your checkout passed. Then somebody clicked twice.**

Run one Playwright flow under six conditions and send your team a single interactive HTML report.

[**Try the browser demo ↗**](https://rahulwaskale99.github.io/stressframe/) &nbsp; · &nbsp; [Compare the fix](https://rahulwaskale99.github.io/stressframe/#0/double/4/compare) &nbsp; · &nbsp; [Agent skill](skills/stressframe/SKILL.md)

[![Stressframe replays checkout, exposes a double charge and compares the fix side by side](media/checkout.gif)](https://rahulwaskale99.github.io/stressframe/)

Built by [**waskel_ji**](https://github.com/rahulwaskale99) · [Full screenshot](media/report.png) · [Example results](https://rahulwaskale99.github.io/stressframe/results.json)

</div>

## What broke?

The demo runs against a small [ticket shop](example/checkout.html) on a local server. No money changes hands. Two $64 tickets should cost $128. The first version sends two requests on a rapid double-click and shows **$256**. The second disables the button immediately and accepts a single order.

| Condition | Original | Fixed |
| --- | --- | --- |
| Control | $128 | $128 |
| [Double tap](https://rahulwaskale99.github.io/stressframe/#0/double/4/compare) | Two orders, $256 | One order, $128 |
| Slow network | Completes after 1.2 s of added latency | Same |
| [Connection lost](https://rahulwaskale99.github.io/stressframe/#0/drop/4/compare) | Stuck on Processing | Offers a retry |
| [Small screen](https://rahulwaskale99.github.io/stressframe/#0/compact/2/compare) | 33 px overflow at 320 px | Fits the viewport |
| Large text | Passes the checkout checks | Passes the checkout checks |

Choose **Replay flow** to step through the captures. Select a condition to compare it with the control. **Compare builds** shows the first and last build under that same condition. The sidebar summarizes the selected build's whole run. Click an image to inspect it. Copy the URL to link to a particular frame on a hosted report.

## Run it locally

Use Node.js 22+ and Chrome, Edge or Playwright Chromium.

```sh
git clone https://github.com/rahulwaskale99/stressframe.git
cd stressframe
npm ci
node bin/cli.mjs --demo
```

Open `stressframe-report/index.html` directly. If the browser is missing, run `npx playwright-core install chromium` or point `STRESSFRAME_BROWSER` at the browser executable.

## Test your own app

Start your app locally, then run the following from the Stressframe checkout.

```sh
node bin/cli.mjs --init
# Edit stressframe.config.mjs to set the URL and assertions
node bin/cli.mjs stressframe.config.mjs --out my-report
```

The [starter](example/starter.mjs) checks a homepage at two widths and with enlarged text. To exercise a write action, use a disposable test environment and adapt this example to its endpoints and UI.

```js
export default {
  title: 'Save draft',
  builds: [
    { name: 'Base', url: 'http://localhost:3000/editor' },
    { name: 'Patch', url: 'http://localhost:3001/editor' }
  ],
  request: '**/api/drafts',
  async flow({ page, profile, press, frame, check }) {
    await page.getByRole('textbox').fill('Test draft')
    await frame('Edit')
    await press(page.getByRole('button', { name: 'Save' }))
    const expected = profile.id === 'drop' ? 'Try again' : 'Saved'
    const status = page.getByRole('status')
    await status.getByText(expected, { exact: true }).waitFor()
    check('Save feedback', (await status.innerText()).trim() === expected, expected)
    await frame('Result')
  }
}
```

For a complete, executable example including request counts, see [example/build.mjs](example/build.mjs). Use `npm link` if you want the global `stressframe` command.

## How it works

- **Isolation** · Each run has a fresh Chromium context with service workers blocked. Server-side state is shared. Runs are sequential by default. Set `workers` up to 4 for independent fixtures.
- **Profiles** · Control is always included. Pick a subset with `profiles: ['compact', 'text']`. The defaults also include `double`, `slow` and `drop`. Use `press(locator)` for the action to double-click. A missing press, unmatched network rule or missing user assertion fails the run.
- **Network** · Set `request` to a Playwright URL glob. Slow adds 1.2 seconds per matching request. Drop aborts matching requests. Other requests proceed normally.
- **Layout** · The default `viewport` is 390 × 640 CSS pixels. Compact sets the width to 320. Text sets the root font size to 150%. These are desktop Chromium simulations. Actual touch input, OS scaling and mobile browser behavior may differ.
- **Capture** · Give each `frame(name)` a unique label. Matching labels synchronize the two views. Use `check(label, boolean, detail)` for each requirement. Page errors are shown as diagnostics. The tool checks exactly the assertions you write. Set `timeout` in milliseconds for Playwright operations, with a default of 6000.
- **Artifacts** · The CLI writes a self-contained HTML file and screenshot-free JSON. The browser viewer replays captured frames. Re-run the CLI for fresh data. CI receives exit code 0 when the last build passes, 1 for failing checks and 2 for setup errors.

## Use with an agent

Copy [skills/stressframe](skills/stressframe) into your agent's skills directory. Give it a concrete invariant, for example *“Prove that a double-click creates one draft. Compare the base branch with the patch and show the failing frame.”* The skill guides the agent through the local CLI. No model account is required to run Stressframe itself.

## Privacy and limits

Only load trusted JavaScript specs. They execute as local Node.js code. Use synthetic data and apps you control. This tool performs real clicks and can submit forms. Review screenshots, messages and assertion details before sharing either file. The viewer renders locally without analytics or external scripts.

An in-flight UI guard fixes this demo. Real payment systems also need server-side idempotency. This tool exercises browser behavior and gives you evidence for the cases you define.

## Contribute

Run `npm test`, `npm run build` and `npm run test:ui`. The browser suite verifies the expected failures and fixes, keyboard controls, six viewport widths, downloads and offline playback. Contributions with a small reproducible fixture and a failing test are welcome.

[MIT](LICENSE) · Rahul Waskale ([waskel_ji](https://github.com/rahulwaskale99))
