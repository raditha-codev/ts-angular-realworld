import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { configureTestBed } from '../../../../testing/test-bed';
import { makeArticle } from '../../../../testing/fixtures';
import { FavoriteButtonComponent } from './favorite-button.component';
import { ArticlesService } from '../services/articles.service';
import { UserService } from '../../../core/auth/services/user.service';

describe('FavoriteButtonComponent', () => {
  const articlesService = { favorite: vi.fn(), unfavorite: vi.fn() };
  const router = { navigate: vi.fn() };
  let authenticated = true;

  beforeEach(() => {
    vi.clearAllMocks();
    authenticated = true;
    configureTestBed({
      providers: [
        { provide: ArticlesService, useValue: articlesService },
        { provide: Router, useValue: router },
        {
          provide: UserService,
          useValue: {
            get isAuthenticated() {
              return of(authenticated);
            },
          },
        },
      ],
    });
  });

  afterEach(() => TestBed.resetTestingModule());

  function render(favorited = false) {
    const fixture = TestBed.createComponent(FavoriteButtonComponent);
    fixture.componentRef.setInput('article', makeArticle({ favorited }));
    fixture.detectChanges();
    return fixture;
  }

  it('favorites an article that is not favorited yet', () => {
    articlesService.favorite.mockReturnValue(of(makeArticle({ favorited: true })));
    const fixture = render(false);
    const toggled = vi.fn();
    fixture.componentInstance.toggle.subscribe(toggled);

    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();

    expect(articlesService.favorite).toHaveBeenCalledWith('how-to-train-your-dragon');
    expect(toggled).toHaveBeenCalledWith(true);
    expect(fixture.componentInstance.isSubmitting()).toBe(false);
  });

  it('unfavorites an article that is already favorited', () => {
    articlesService.unfavorite.mockReturnValue(of(makeArticle({ favorited: false })));
    const fixture = render(true);
    const toggled = vi.fn();
    fixture.componentInstance.toggle.subscribe(toggled);

    fixture.componentInstance.toggleFavorite();

    expect(articlesService.unfavorite).toHaveBeenCalledWith('how-to-train-your-dragon');
    expect(toggled).toHaveBeenCalledWith(false);
  });

  it('redirects anonymous users to the register page', () => {
    authenticated = false;
    const fixture = render(false);
    fixture.componentInstance.toggleFavorite();

    expect(router.navigate).toHaveBeenCalledWith(['/register']);
    expect(articlesService.favorite).not.toHaveBeenCalled();
  });

  it('stops submitting when the request fails', () => {
    articlesService.favorite.mockReturnValue(throwError(() => new Error('boom')));
    const fixture = render(false);
    fixture.componentInstance.toggleFavorite();
    expect(fixture.componentInstance.isSubmitting()).toBe(false);
  });
});
