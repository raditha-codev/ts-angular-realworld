import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { configureTestBed } from '../../../../testing/test-bed';
import { makeArticle } from '../../../../testing/fixtures';
import { ArticlePreviewComponent } from './article-preview.component';
import { ArticlesService } from '../services/articles.service';
import { UserService } from '../../../core/auth/services/user.service';

describe('ArticlePreviewComponent', () => {
  beforeEach(() =>
    configureTestBed({
      providers: [
        provideRouter([]),
        { provide: ArticlesService, useValue: {} },
        { provide: UserService, useValue: { isAuthenticated: of(true), currentUser: of(null) } },
      ],
    }),
  );
  afterEach(() => TestBed.resetTestingModule());

  function render(article = makeArticle()) {
    const fixture = TestBed.createComponent(ArticlePreviewComponent);
    fixture.componentRef.setInput('articleInput', article);
    fixture.detectChanges();
    return fixture;
  }

  it('renders the title, description, tags and favorites count', () => {
    const el = render().nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('How to train your dragon');
    expect(el.querySelector('p')?.textContent?.trim()).toBe('Ever wonder how?');
    expect(Array.from(el.querySelectorAll('.tag-list li')).map(li => li.textContent?.trim())).toEqual([
      'dragons',
      'training',
    ]);
    expect(el.querySelector('app-favorite-button')?.textContent).toContain('2');
  });

  it('links to the article', () => {
    const el = render().nativeElement as HTMLElement;
    expect(el.querySelector('a.preview-link')?.getAttribute('href')).toBe('/article/how-to-train-your-dragon');
  });

  it('increments and decrements the favorites count when toggled', () => {
    const fixture = render();
    fixture.componentInstance.toggleFavorite(true);
    expect(fixture.componentInstance.article().favoritesCount).toBe(3);
    fixture.componentInstance.toggleFavorite(false);
    expect(fixture.componentInstance.article()).toMatchObject({ favorited: false, favoritesCount: 2 });
  });
});
