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
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'conduit', exact: true })).toBeVisible();
    await expect(
      page.locator('app-article-preview').or(page.getByText('No articles are here... yet.')).first(),
    ).toBeVisible();
    await expect(
      page.locator('.sidebar .tag-pill').or(page.getByText('No tags are here... yet.')).first(),
    ).toBeVisible();
    await waitForFonts(page);

    // Feed list, pagination and popular tags come from the live API, so they are masked.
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
