import { test, expect, Page } from '@playwright/test';
import { generateUniqueUser, login } from './helpers/auth';
import { registerUserViaAPI } from './helpers/api';
import { waitForAuthState } from './helpers/debug';

const screenshotOptions = {
  fullPage: true,
  animations: 'disabled' as const,
  maxDiffPixelRatio: 0.02,
};

async function waitForFonts(page: Page) {
  await page.evaluate(() => document.fonts.ready);
}

// Dynamic content shared by every page: the footer year.
function commonMasks(page: Page) {
  return [page.locator('footer .attribution')];
}

test.describe('Visual regression', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('login page', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Need an account?' })).toBeVisible();
    await waitForFonts(page);

    await expect(page).toHaveScreenshot('login.png', { ...screenshotOptions, mask: commonMasks(page) });
  });

  test('register page', async ({ page }) => {
    await page.goto('/register', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'Sign up' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Have an account?' })).toBeVisible();
    await waitForFonts(page);

    await expect(page).toHaveScreenshot('register.png', { ...screenshotOptions, mask: commonMasks(page) });
  });

  test('home page (logged out)', async ({ page }) => {
    // Stub live feed and tags so the masked containers keep stable dimensions across runs.
    await page.route('**/api/articles*', route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          articles: [
            {
              slug: 'visual-baseline-article',
              title: 'Visual Baseline Article',
              description: 'Stable article stub for visual regression geometry.',
              body: 'Body',
              tagList: ['angular', 'testing'],
              createdAt: '2026-01-01T00:00:00.000Z',
              updatedAt: '2026-01-01T00:00:00.000Z',
              favorited: false,
              favoritesCount: 0,
              author: { username: 'baseline', bio: null, image: null, following: false },
            },
          ],
          articlesCount: 1,
        }),
      }),
    );
    await page.route('**/api/tags', route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ tags: ['angular', 'testing', 'playwright'] }),
      }),
    );

    await page.goto('/', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'conduit', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Visual Baseline Article' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'angular', exact: true })).toBeVisible();
    await waitForFonts(page);

    // Mask dynamic regions (feed list, dates, avatars, popular tags).
    await expect(page).toHaveScreenshot('home-logged-out.png', {
      ...screenshotOptions,
      fullPage: false,
      mask: [...commonMasks(page), page.locator('app-article-list'), page.locator('.sidebar .tag-list')],
    });
  });

  test('editor page', async ({ page, request }) => {
    const user = generateUniqueUser();
    await registerUserViaAPI(request, user);
    await login(page, user.email, user.password);
    await waitForAuthState(page, 'authenticated');

    await page.goto('/editor', { waitUntil: 'load' });
    await expect(page.getByRole('button', { name: 'Publish Article' })).toBeVisible();
    await waitForFonts(page);

    // The navbar profile link shows the generated username and avatar.
    await expect(page).toHaveScreenshot('editor.png', {
      ...screenshotOptions,
      mask: [...commonMasks(page), page.getByRole('link', { name: user.username })],
    });
  });
});
