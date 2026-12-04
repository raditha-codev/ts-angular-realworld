import { Page } from '@playwright/test';
import { getCurrentUser, getToken } from './debug';
import { MAX_TOKEN_ATTEMPTS, markTokenIssued, tokenBelongsTo, waitForTokenWindow } from './session';

async function submitAuthForm(page: Page, action: 'Registration' | 'Login') {
  // Wait for navigation to complete or error to appear
  try {
    await Promise.all([page.waitForURL('/'), page.click('button[type="submit"]')]);
  } catch (error) {
    // If navigation fails, check for errors
    const errorMsg = await page
      .locator('.error-messages')
      .textContent()
      .catch(() => '');
    if (errorMsg) {
      throw new Error(`${action} failed: ${errorMsg}`);
    }
    throw error;
  } finally {
    markTokenIssued();
  }
}

async function submitLogin(page: Page, email: string, password: string) {
  await waitForTokenWindow();
  await page.goto('/login', { waitUntil: 'load' });
  await page.fill('input[formControlName="email"]', email);
  await page.fill('input[formControlName="password"]', password);
  await submitAuthForm(page, 'Login');
}

/**
 * Logs in again until the session token belongs to `username`.
 * See helpers/session.ts for why a fresh token can end up with another user.
 */
async function ensureOwnSession(page: Page, username: string, email: string, password: string) {
  for (let attempt = 1; attempt <= MAX_TOKEN_ATTEMPTS; attempt++) {
    if (await tokenBelongsTo(page.request, await getToken(page), username)) return;
    if (attempt === MAX_TOKEN_ATTEMPTS) break;
    await page.evaluate(() => window.localStorage.removeItem('jwtToken'));
    await submitLogin(page, email, password);
  }
  throw new Error(`Session token for ${username} kept colliding with another user's token`);
}

export async function register(page: Page, username: string, email: string, password: string) {
  await waitForTokenWindow();
  await page.goto('/register', { waitUntil: 'load' });
  await page.fill('input[formControlName="username"]', username);
  await page.fill('input[formControlName="email"]', email);
  await page.fill('input[formControlName="password"]', password);
  await submitAuthForm(page, 'Registration');
  await ensureOwnSession(page, username, email, password);
}

export async function login(page: Page, email: string, password: string) {
  await submitLogin(page, email, password);
  const user = await getCurrentUser(page);
  if (user) await ensureOwnSession(page, user.username, email, password);
}

export async function logout(page: Page) {
  await page.click('a[href="/settings"]');
  await Promise.all([page.waitForURL('/'), page.click('button:has-text("Or click here to logout")')]);
}

export function generateUniqueUser() {
  const timestamp = Date.now();
  return {
    username: `testuser${timestamp}`,
    email: `test${timestamp}@example.com`,
    password: 'password123',
  };
}
