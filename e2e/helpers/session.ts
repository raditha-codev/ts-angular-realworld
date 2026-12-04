import { APIRequestContext } from '@playwright/test';

const API_BASE = 'https://api.realworld.show/api';

/**
 * api.realworld.show hands out the same token to sessions created within the same
 * second (from this suite, the parallel security workflow or any other client), and
 * only one of those users keeps it. The other user then gets 401s, 404s for its own
 * content, or acts as the wrong author.
 *
 * Every helper that issues a token therefore waits for a fresh second and checks
 * the token still belongs to the expected user once its second has passed.
 */
const TOKEN_WINDOW_MS = 1100;
export const MAX_TOKEN_ATTEMPTS = 3;

let lastTokenIssuedAt = 0;

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Wait until a token issued now can't share a second with the previous one. */
export async function waitForTokenWindow(): Promise<void> {
  const wait = lastTokenIssuedAt + TOKEN_WINDOW_MS - Date.now();
  if (wait > 0) await sleep(wait);
}

export function markTokenIssued(): void {
  lastTokenIssuedAt = Date.now();
}

/** True if GET /user with `token` returns `username`, checked after the token's second has passed. */
export async function tokenBelongsTo(request: APIRequestContext, token: string | null, username: string) {
  if (!token) return false;
  await waitForTokenWindow();
  const response = await request.get(`${API_BASE}/user`, { headers: { Authorization: `Token ${token}` } });
  if (!response.ok()) return false;
  const data = await response.json();
  return data.user?.username === username;
}
