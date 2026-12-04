import { APIRequestContext } from '@playwright/test';
import { MAX_TOKEN_ATTEMPTS, markTokenIssued, tokenBelongsTo, waitForTokenWindow } from './session';

const API_BASE = 'https://api.realworld.show/api';

export interface UserCredentials {
  email: string;
  password: string;
  username: string;
}

async function postAuth(request: APIRequestContext, path: string, user: Partial<UserCredentials>) {
  await waitForTokenWindow();
  const response = await request.post(`${API_BASE}${path}`, { data: { user } });
  markTokenIssued();
  return response;
}

/**
 * Logs in until the returned token belongs to `user.username`.
 * See helpers/session.ts for why a fresh token can end up with another user.
 */
async function ensureOwnToken(request: APIRequestContext, token: string, user: UserCredentials): Promise<string> {
  for (let attempt = 1; attempt <= MAX_TOKEN_ATTEMPTS; attempt++) {
    if (await tokenBelongsTo(request, token, user.username)) return token;
    if (attempt === MAX_TOKEN_ATTEMPTS) break;
    const response = await postAuth(request, '/users/login', { email: user.email, password: user.password });
    if (!response.ok()) {
      throw new Error(`Failed to login: ${response.status()}`);
    }
    token = (await response.json()).user.token;
  }
  throw new Error(`Token for ${user.username} kept colliding with another user's token`);
}

export async function registerUserViaAPI(request: APIRequestContext, user: UserCredentials): Promise<string> {
  const response = await postAuth(request, '/users', {
    username: user.username,
    email: user.email,
    password: user.password,
  });
  if (!response.ok()) {
    throw new Error(`Failed to register user: ${response.status()}`);
  }
  const data = await response.json();
  return ensureOwnToken(request, data.user.token, user);
}

export async function loginUserViaAPI(request: APIRequestContext, email: string, password: string): Promise<string> {
  const response = await postAuth(request, '/users/login', { email, password });
  if (!response.ok()) {
    throw new Error(`Failed to login: ${response.status()}`);
  }
  const data = await response.json();
  return ensureOwnToken(request, data.user.token, { email, password, username: data.user.username });
}

export async function createArticleViaAPI(
  request: APIRequestContext,
  token: string,
  article: { title: string; description: string; body: string; tagList?: string[] },
): Promise<string> {
  const response = await request.post(`${API_BASE}/articles`, {
    headers: {
      Authorization: `Token ${token}`,
    },
    data: {
      article: {
        title: article.title,
        description: article.description,
        body: article.body,
        tagList: article.tagList || [],
      },
    },
  });
  if (!response.ok()) {
    throw new Error(`Failed to create article: ${response.status()}`);
  }
  const data = await response.json();
  return data.article.slug;
}

export async function updateUserViaAPI(
  request: APIRequestContext,
  token: string,
  updates: { image?: string; bio?: string; username?: string; email?: string },
): Promise<void> {
  const response = await request.put(`${API_BASE}/user`, {
    headers: {
      Authorization: `Token ${token}`,
    },
    data: {
      user: updates,
    },
  });
  if (!response.ok()) {
    throw new Error(`Failed to update user: ${response.status()}`);
  }
}

export async function createManyArticles(
  request: APIRequestContext,
  token: string,
  count: number,
  tag: string = 'paginationtest',
): Promise<string[]> {
  const slugs: string[] = [];
  const uniqueId = `${Date.now()}${Math.random().toString(36).substring(2, 8)}`;
  for (let i = 0; i < count; i++) {
    const slug = await createArticleViaAPI(request, token, {
      title: `Test Article ${uniqueId} Number ${i}`,
      description: `Description for test article ${i}`,
      body: `Body content for test article ${i}. Created with ID ${uniqueId}.`,
      tagList: [tag],
    });
    slugs.push(slug);
    // Small pause between articles to avoid rate limits
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return slugs;
}
