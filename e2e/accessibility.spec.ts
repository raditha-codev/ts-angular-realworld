import { test, expect, APIRequestContext, Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { generateUniqueUser, login } from './helpers/auth';
import { generateUniqueArticle } from './helpers/articles';
import { createArticleViaAPI, registerUserViaAPI } from './helpers/api';
import { waitForAuthState } from './helpers/debug';

/**
 * Serious/critical rules that are known to fail and are out of scope for this suite.
 * They are excluded from the failing assertion but always reported as test annotations,
 * so they stay visible in the HTML report.
 *
 * - color-contrast: the RealWorld theme colours (brand green #5cb85c, greys #aaa/#bbb/#ccc,
 *   danger #b85c5c) fail WCAG AA. Fixing them means redesigning the shared Conduit theme.
 */
const KNOWN_VIOLATIONS = ['color-contrast'];

async function expectNoSeriousOrCriticalViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const severe = results.violations.filter(v => v.impact === 'serious' || v.impact === 'critical');

  for (const v of severe.filter(v => KNOWN_VIOLATIONS.includes(v.id))) {
    test.info().annotations.push({
      type: 'known a11y violation',
      description: `[${v.impact}] ${v.id} on ${v.nodes.length} node(s): ${v.help}`,
    });
  }

  const unexpected = severe.filter(v => !KNOWN_VIOLATIONS.includes(v.id));
  expect(
    unexpected,
    unexpected
      .map(
        v =>
          `[${v.impact}] ${v.id}: ${v.help}\n` +
          v.nodes.map(n => `  - ${n.target.join(' ')}: ${n.failureSummary}`).join('\n'),
      )
      .join('\n\n'),
  ).toEqual([]);
}

async function loginAs(page: Page, user: ReturnType<typeof generateUniqueUser>) {
  await login(page, user.email, user.password);
  await waitForAuthState(page, 'authenticated');
}

async function loginAsNewUser(page: Page, request: APIRequestContext) {
  const user = generateUniqueUser();
  await registerUserViaAPI(request, user);
  await loginAs(page, user);
  return user;
}

test.describe('Accessibility', () => {
  test('home page has no serious or critical violations', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'conduit', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Global Feed' })).toBeVisible();
    await expect(
      page.locator('app-article-preview').or(page.getByText('No articles are here... yet.')).first(),
    ).toBeVisible();

    await expectNoSeriousOrCriticalViolations(page);
  });

  test('login page has no serious or critical violations', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

    await expectNoSeriousOrCriticalViolations(page);
  });

  test('register page has no serious or critical violations', async ({ page }) => {
    await page.goto('/register', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'Sign up' })).toBeVisible();

    await expectNoSeriousOrCriticalViolations(page);
  });

  test('article page has no serious or critical violations', async ({ page, request }) => {
    // Create the article before the UI login: a UI login issues a new token, which invalidates this one.
    const user = generateUniqueUser();
    const token = await registerUserViaAPI(request, user);
    const article = generateUniqueArticle();
    const slug = await createArticleViaAPI(request, token, {
      title: article.title,
      description: article.description,
      body: article.body,
      tagList: article.tags,
    });
    await loginAs(page, user);

    await page.goto(`/article/${slug}`, { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: article.title })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Post Comment' })).toBeVisible();

    // Post a comment so ArticleCommentComponent (author avatar link) is also scanned
    const commentText = 'Accessibility check comment';
    await page.getByPlaceholder('Write a comment...').fill(commentText);
    await page.getByRole('button', { name: 'Post Comment' }).click();
    await expect(page.getByText(commentText)).toBeVisible();

    await expectNoSeriousOrCriticalViolations(page);
  });

  test('profile page has no serious or critical violations', async ({ page, request }) => {
    const user = await loginAsNewUser(page, request);

    await page.goto(`/profile/${user.username}`, { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: user.username })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Edit Profile Settings' })).toBeVisible();

    await expectNoSeriousOrCriticalViolations(page);
  });

  test('editor page has no serious or critical violations', async ({ page, request }) => {
    await loginAsNewUser(page, request);

    await page.goto('/editor', { waitUntil: 'load' });
    await expect(page.getByRole('button', { name: 'Publish Article' })).toBeVisible();

    await expectNoSeriousOrCriticalViolations(page);
  });

  test('settings page has no serious or critical violations', async ({ page, request }) => {
    await loginAsNewUser(page, request);

    await page.goto('/settings', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'Your Settings' })).toBeVisible();

    await expectNoSeriousOrCriticalViolations(page);
  });
});
