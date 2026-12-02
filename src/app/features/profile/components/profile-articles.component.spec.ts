import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { configureTestBed } from '../../../../testing/test-bed';
import { makeArticle, makeProfile } from '../../../../testing/fixtures';
import ProfileArticlesComponent from './profile-articles.component';
import ProfileFavoritesComponent from './profile-favorites.component';
import { ProfileService } from '../services/profile.service';
import { ArticlesService } from '../../article/services/articles.service';
import { UserService } from '../../../core/auth/services/user.service';

describe('profile article tabs', () => {
  const profileService = { get: vi.fn() };
  const articlesService = { query: vi.fn() };
  const params = { username: 'jane' };

  beforeEach(() => {
    vi.clearAllMocks();
    profileService.get.mockReturnValue(of(makeProfile()));
    articlesService.query.mockReturnValue(of({ articles: [makeArticle()], articlesCount: 1 }));
    configureTestBed({
      providers: [
        provideRouter([]),
        { provide: ProfileService, useValue: profileService },
        { provide: ArticlesService, useValue: articlesService },
        { provide: UserService, useValue: { isAuthenticated: of(false), currentUser: of(null) } },
        { provide: ActivatedRoute, useValue: { snapshot: { params }, parent: { snapshot: { params } } } },
      ],
    });
  });

  afterEach(() => TestBed.resetTestingModule());

  it('lists the articles authored by the profile', () => {
    const fixture = TestBed.createComponent(ProfileArticlesComponent);
    fixture.detectChanges();

    expect(profileService.get).toHaveBeenCalledWith('jane');
    expect(fixture.componentInstance.articlesConfig()).toMatchObject({ type: 'all', filters: { author: 'jane' } });
    expect((fixture.nativeElement as HTMLElement).querySelector('app-article-list')).not.toBeNull();
  });

  it('lists the articles favorited by the profile', () => {
    const fixture = TestBed.createComponent(ProfileFavoritesComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.favoritesConfig()).toMatchObject({ type: 'all', filters: { favorited: 'jane' } });
  });
});
