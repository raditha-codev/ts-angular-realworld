import { test, expect } from '@playwright/test';

const HOME_LOAD_BUDGET_MS = 2000;

test.describe('Performance', () => {
  // Soft check: the app talks to the live api.realworld.show and loads fonts/icons from CDNs,
  // so load time is recorded in the report instead of failing the suite.
  test('home page reaches load within budget (soft)', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.getByRole('link', { name: 'conduit' }).first()).toBeVisible();

    const loadMs = await page.evaluate(() => {
      const [nav] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
      return Math.round(nav.loadEventEnd - nav.startTime);
    });

    const withinBudget = loadMs < HOME_LOAD_BUDGET_MS;
    test.info().annotations.push({
      type: withinBudget ? 'performance' : 'performance warning',
      description: `Home load event at ${loadMs} ms (budget ${HOME_LOAD_BUDGET_MS} ms)${withinBudget ? '' : ' - over budget'}`,
    });
    console.log(`[perf] home load: ${loadMs} ms (budget ${HOME_LOAD_BUDGET_MS} ms)`);

    expect(loadMs).toBeGreaterThan(0);
  });
});
