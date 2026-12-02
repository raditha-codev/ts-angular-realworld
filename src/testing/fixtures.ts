import { Article } from '../app/features/article/models/article.model';
import { Comment } from '../app/features/article/models/comment.model';
import { Profile } from '../app/features/profile/models/profile.model';
import { User } from '../app/core/auth/user.model';

export function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return { username: 'jane', bio: 'bio', image: 'https://example.com/jane.png', following: false, ...overrides };
}

export function makeUser(overrides: Partial<User> = {}): User {
  return {
    email: 'jane@example.com',
    token: 'jwt-token',
    username: 'jane',
    bio: 'bio',
    image: 'https://example.com/jane.png',
    ...overrides,
  };
}

export function makeArticle(overrides: Partial<Article> = {}): Article {
  return {
    slug: 'how-to-train-your-dragon',
    title: 'How to train your dragon',
    description: 'Ever wonder how?',
    body: 'Very carefully.',
    tagList: ['dragons', 'training'],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    favorited: false,
    favoritesCount: 2,
    author: makeProfile(),
    ...overrides,
  };
}

export function makeComment(overrides: Partial<Comment> = {}): Comment {
  return {
    id: '1',
    body: 'Nice article',
    createdAt: '2026-01-03T00:00:00.000Z',
    author: makeProfile(),
    ...overrides,
  };
}
