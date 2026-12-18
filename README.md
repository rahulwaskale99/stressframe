<p align="center"><a href="https://github.com/rahulwaskale99"><img src="https://raw.githubusercontent.com/rahulwaskale99/rahulwaskale99/main/gallery/signature.svg" width="145" alt="waskel_ji"></a><br><sub>stressframe &nbsp; · &nbsp; <a href="https://rahulwaskale99.github.io/stressframe/?guide=stressframe">Quick start &amp; optional AI help</a></sub></p>

# Stressframe

**Paste a public URL. See where the page breaks.**

[**Test your website**](https://rahulwaskale99.github.io/stressframe/) · [Replay a checkout](https://rahulwaskale99.github.io/stressframe/replay/) · [Agent skill](skills/stressframe/SKILL.md)

[![Stressframe website tester with a URL field and seven test conditions](media/tester.png)](https://rahulwaskale99.github.io/stressframe/)

Built by [**waskel_ji**](https://github.com/rahulwaskale99)

## Run a live website test

1. Open the [website tester](https://rahulwaskale99.github.io/stressframe/) and enter a public page you control. No install or login is required.
2. Select **Run tests**. A remote Chromium session reloads the page and captures up to seven conditions. Use **Ticket shop** to run a fresh test against a deliberately narrow-screen-unfriendly [fixture](https://rahulwaskale99.github.io/stressframe/ticket.html). Its 320 px layout overflows by 33 px.
3. Select any captured view. Inspect the highlighted element, read the suggested fix and export the interactive report as HTML or the results as JSON.

| Condition | What the browser does |
| --- | --- |
| Desktop, phone, small phone, tablet and landscape | Resizes one desktop Chromium tab to 1280, 390, 320, 768 and 844 CSS pixels |
| Large text | Applies a 150% root font size on the phone viewport |
| Offline | Disconnects the browser after loading and checks whether the existing content stays visible |

The [browser function](web/probe.js) checks rendered content, document metadata, horizontal overflow, text clipping, missing images, resource errors, duplicate IDs, control labels, small targets and more. [Finding rules](web/audit.js) distinguish observed issues from items that need review. It samples up to 1,800 matching elements per selector, keeps up to six examples per check per view and reports errors observed during the run. Check what the screenshot actually shows, particularly when a site displays a consent or bot challenge.

### Limits and privacy

- Only enter URLs you have permission to test. The browser sends the public address and a fixed function to [Microlink](https://microlink.io/features/function). The service opens the page and can see its contents. Your local browser cookies are excluded. Never use secrets, signed URLs or private pages.
- Each click requests a fresh capture. [Provider quotas](https://microlink.io/docs/api/basics/rate-limit), browser timeouts and site restrictions can limit results. Partial runs show how many views actually ran. If browser testing fails, the app attempts a direct, credential-free HTML read when the site allows it. HTML-only checks cover six basic markup rules and exclude JavaScript and screenshots.
- Screenshots arrive together. The tester checks one public page and leaves actions like submitting forms, testing double-clicks and simulating failed payments to explicit scripts. It does not provide full-site coverage, physical device testing or accessibility certification.
- The site runs on GitHub Pages. There is no Stressframe database. Review reports for sensitive information before sharing. The bundled Inter font uses the [SIL Open Font License](https://rahulwaskale99.github.io/stressframe/inter-license.txt).

### Optional API keys

Choose **API keys** to add, replace or clear your own credentials. Get a [Microlink key](https://dashboard.microlink.io/) for personal browser quota and an [OpenRouter key](https://openrouter.ai/settings/keys) for optional explanations via [free models](https://openrouter.ai/openrouter/free). Provider availability and rate limits apply. The site keeps keys only in page memory. Each goes only to its provider in a request header. No keys are included in report downloads.

**AI help** sends your question, the project intro and the visible category summary when you press **Ask AI**. The app excludes screenshots, raw errors and URLs. Keep personal data out of your question. The [project guide](https://rahulwaskale99.github.io/stressframe/?guide=stressframe) also works without a key.

## Scripted flow replay

For custom workflows, use the local Playwright CLI. Run the same flow under six conditions and compare two builds.

[**Open the replay**](https://rahulwaskale99.github.io/stressframe/replay/) · [Compare the fix](https://rahulwaskale99.github.io/stressframe/replay/#0/double/4/compare) · [Results JSON](https://rahulwaskale99.github.io/stressframe/replay/results.json)

[![Stressframe replays checkout, exposes a double charge and compares the fix side by side](media/checkout.gif)](https://rahulwaskale99.github.io/stressframe/replay/)

## What broke?

The demo runs against a small [ticket shop](example/checkout.html) on a local server. No money changes hands. Two $64 tickets should cost $128. The first version sends two requests on a rapid double-click and shows **$256**. The second disables the button immediately and accepts a single order.

| Condition | Original | Fixed |
| --- | --- | --- |
| Control | $128 | $128 |
| [Double tap](https://rahulwaskale99.github.io/stressframe/replay/#0/double/4/compare) | Two orders, $256 | One order, $128 |
| Slow network | Completes after 1.2 s of added latency | Same |
| [Connection lost](https://rahulwaskale99.github.io/stressframe/replay/#0/drop/4/compare) | Stuck on Processing | Offers a retry |
| [Small screen](https://rahulwaskale99.github.io/stressframe/replay/#0/compact/2/compare) | 33 px overflow at 320 px | Fits the viewport |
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

## How the CLI works

- **Isolation** · Each run has a fresh Chromium context with service workers blocked. Server-side state is shared. Runs are sequential by default. Set `workers` up to 4 for independent fixtures.
- **Profiles** · Control is always included. Pick a subset with `profiles: ['compact', 'text']`. The defaults also include `double`, `slow` and `drop`. Use `press(locator)` for the action to double-click. A missing press, unmatched network rule or missing user assertion fails the run.
- **Network** · Set `request` to a Playwright URL glob. Slow adds 1.2 seconds per matching request. Drop aborts matching requests. Other requests proceed normally.
- **Layout** · The default `viewport` is 390 × 640 CSS pixels. Compact sets the width to 320. Text sets the root font size to 150%. These are desktop Chromium simulations. Actual touch input, OS scaling and mobile browser behavior may differ.
- **Capture** · Give each `frame(name)` a unique label. Matching labels synchronize the two views. Use `check(label, boolean, detail)` for each requirement. Page errors are shown as diagnostics. The tool checks exactly the assertions you write. Set `timeout` in milliseconds for Playwright operations, with a default of 6000.
- **Artifacts** · The CLI writes a self-contained HTML file and screenshot-free JSON. The browser viewer replays captured frames. Re-run the CLI for fresh data. CI receives exit code 0 when the last build passes, 1 for failing checks and 2 for setup errors.

## Use with an agent

Copy [skills/stressframe](skills/stressframe) into your agent's skills directory. Give it a concrete invariant, for example *“Prove that a double-click creates one draft. Compare the base branch with the patch and show the failing frame.”* The skill guides the agent through the local CLI. No model account is required to run Stressframe itself.

## Local testing precautions

Only load trusted JavaScript specs. They execute as local Node.js code. Use synthetic data and apps you control. This tool performs real clicks and can submit forms. Review screenshots, messages and assertion details before sharing either file. The viewer renders locally without analytics or external scripts.

An in-flight UI guard fixes this demo. Real payment systems also need server-side idempotency. This tool exercises browser behavior and gives you evidence for the cases you define.

## Contribute

The [web app](web) builds into `dist/` with the scripted fixture in `dist/replay/`. The local website test executes the compiled browser function in Chromium and substitutes the provider transport so CI does not spend the live API quota.

Run `npm test`, `npm run build` and `npm run test:ui`. The browser suite verifies the expected failures and fixes, keyboard controls, six viewport widths, downloads and offline playback. Contributions with a small reproducible fixture and a failing test are welcome.

[MIT](LICENSE) · Rahul Waskale ([waskel_ji](https://github.com/rahulwaskale99))
