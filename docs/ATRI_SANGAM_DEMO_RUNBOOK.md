# Atri Sangam demo — runbook

The public demo at `https://mambakkam.net/demos/atri-sangam` is four recorded
replays of the Atri Sangam GNSS integrity monitor, plus the index that links them.
The explainer at `https://mambakkam.net/atri-sangam` links into it.

Every number on the replay pages comes from JSON files in
`src/data/atri-sangam/`. Nothing is typed in by hand. The index says "simulated
data only", and that label must stay true.

## Production status of the product page

`/atri-sangam` is the production page for Atri Sangam. It is live, in the main
navigation, listed on the Work index with status `live`, and included in the
sitemap. It passes the browser checks below against the deployed site.

The product's maturity is still **Alpha**. The page, the Work entry, and the
product's own repository all say so, and the default thresholds have not been
validated against real jamming or spoofing hardware. "Production" here describes
the web page, not the instrument. Do not change the status or the Alpha wording
on the page without changing the product's maturity in its repository first.

The replays at `/demos/atri-sangam` stay labelled as simulated data.

## Where things live

| What                                | Path                                                                |
| ----------------------------------- | ------------------------------------------------------------------- |
| Demo index                          | `src/pages/demos/atri-sangam/index.astro`                           |
| Replay pages (one per scenario)     | `src/pages/demos/atri-sangam/[scenario].astro`                      |
| Explainer page                      | `src/pages/atri-sangam.astro`                                       |
| Replay data (one file per scenario) | `src/data/atri-sangam/{clean,time-walk,position-jump,dropout}.json` |
| Chart component (server-drawn SVG)  | `src/components/atri-sangam/ResidualChart.astro`                    |
| Browser checks                      | `tests/e2e/atri-sangam.spec.ts`, config in `playwright.config.ts`   |
| Design notes                        | `docs/DESIGN_atri_sangam_*.md`, `docs/PLAN_atri_sangam_listing.md`  |

The simulator, its source, and the exporter live in the separate
`atri-sangam` repository (`github.com/wegofwd2020-hub/atri-sangam`).

## Refreshing the replay data

The JSON comes from the simulator's exporter, run in the `atri-sangam` repo:

```bash
atri-sangam-export-demo --json   # writes the four scenario files
```

Copy the four files into `src/data/atri-sangam/`, using the same scenario names.
Then:

1. Run `npm run build` and `npm run test:e2e`.
2. Read the captions and headline numbers on each replay against the new data.
   Each scenario's `caption` field comes from the export, but the prose around the
   charts on the pages is hand-written, so a changed scenario can make it wrong.
3. Check the replay numbers against the `atri-sangam` commit you exported from.
   Record that commit in the PR description.

Do not hand-edit the JSON. A number on the page that did not come from the
exporter is a defect.

## Running the checks

```bash
npm run build          # static build into dist/
npm run test:e2e       # Playwright against `astro preview` on 127.0.0.1:4321
npm run check          # astro check, eslint, prettier
```

Playwright needs Chromium once per machine: `npx playwright install chromium`.

### Build requirement: AVX2

Astro 7's native compiler needs a CPU with AVX2. On an older x86 machine (for
example an Ivy Bridge i5, which has AVX but not AVX2) `npm run build` dies with
`Illegal instruction`. The clean `main` branch fails the same way, so it is the
machine, not the code. CI runners have AVX2, so the `e2e` job in
`.github/workflows/actions.yaml` is the place to build and test on such a machine.

## What the browser checks cover

- Every page returns 200 with one `h1`, a title, a description, and a canonical URL.
- Axe reports no serious or critical WCAG 2 A/AA violations on any page.
- Each replay chart is a named `group` (`aria-roledescription="chart"`) whose
  label summarises the samples and the applied thresholds.
- Keyboard: a chart takes focus, Left/Right step through the samples, Home and
  End jump to the ends, Escape clears the readout.
- No console errors or uncaught exceptions on the replay pages.
- At 375px wide, no page scrolls sideways.

## Known limits

- No pixel-diff baseline. Layout changes are caught by the overflow check and
  axe, not by screenshots. Add a baseline before large visual changes.
- Axe checks structure and contrast as rendered. It does not judge whether a
  caption reads well.
- The chart's hover readout and keyboard scrub are progressive enhancement. With
  JavaScript off, the charts still draw and the tables still carry the detail.
