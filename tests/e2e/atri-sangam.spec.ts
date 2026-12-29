import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/* Production checks for the Atri Sangam pages: the explainer, the demo index,
   and the four replays. They assert what a visitor relies on (pages load, the
   charts are named and keyboard-operable, the layout fits a phone, nothing
   serious fails axe), not pixel detail. */

const EXPLAINER = '/atri-sangam';
const DEMO_INDEX = '/demos/atri-sangam';
const SCENARIOS = ['clean', 'time-walk', 'position-jump', 'dropout'].map((s) => `${DEMO_INDEX}/${s}`);
const ALL_PAGES = [EXPLAINER, DEMO_INDEX, ...SCENARIOS];

/** Collects console errors and uncaught page exceptions for one page. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  return errors;
}

test.describe('pages load and carry their metadata', () => {
  for (const path of ALL_PAGES) {
    test(`${path} returns a titled page with one h1, description and canonical`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status(), `status for ${path}`).toBe(200);

      await expect(page).toHaveTitle(/Atri Sangam/);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /mambakkam\.net/);
    });
  }
});

test.describe('no serious accessibility violations', () => {
  for (const path of ALL_PAGES) {
    test(`${path} passes axe (WCAG 2 A/AA)`, async ({ page }) => {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
      const blocking = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(
        blocking.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s)`),
        'serious or critical axe violations'
      ).toEqual([]);
    });
  }
});

test.describe('replay charts', () => {
  for (const path of SCENARIOS) {
    test(`${path} names every chart and runs without errors`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(path);

      const charts = page.locator('[data-chart]');
      const count = await charts.count();
      expect(count, 'number of charts').toBeGreaterThan(0);

      for (let i = 0; i < count; i++) {
        const chart = charts.nth(i);
        await expect(chart).toHaveAttribute('role', 'group');
        await expect(chart).toHaveAttribute('aria-roledescription', 'chart');
        await expect(chart).toHaveAttribute('aria-label', /samples/);
        await expect(chart).toHaveAttribute('tabindex', '0');
      }
      expect(errors).toEqual([]);
    });
  }

  test('keyboard scrubs the first chart and Escape clears it', async ({ page }) => {
    await page.goto(SCENARIOS[0]);
    const chart = page.locator('[data-chart]').first();
    const tip = chart.locator('.ags-tip');

    await chart.focus();
    await expect(tip).toBeVisible();
    const latest = await tip.textContent();
    expect(latest).toContain('T−0s');

    await page.keyboard.press('Home');
    const oldest = await tip.textContent();
    expect(oldest).not.toEqual(latest);

    await page.keyboard.press('End');
    await expect(tip).toHaveText(latest ?? '');

    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
    await expect(chart).not.toBeFocused();
  });
});

test.describe('layout fits a phone', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  for (const path of ALL_PAGES) {
    test(`${path} does not scroll sideways at 375px`, async ({ page }) => {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(0);
    });
  }
});
