import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { SimpleChange } from '@angular/core';
import { configureTestBed } from '../../../../testing/test-bed';
import { makeArticle } from '../../../../testing/fixtures';
import { ArticleListComponent } from './article-list.component';
import { ArticlesService } from '../services/articles.service';
import { UserService } from '../../../core/auth/services/user.service';
import { LoadingState } from '../../../core/models/loading-state.model';
import { ArticleListConfig } from '../models/article-list-config.model';

describe('ArticleListComponent', () => {
  const articlesService = { query: vi.fn() };
  const config: ArticleListConfig = { type: 'all', filters: {} };

  beforeEach(() => {
    vi.clearAllMocks();
    articlesService.query.mockReturnValue(of({ articles: [makeArticle()], articlesCount: 25 }));
    configureTestBed({
      providers: [
        provideRouter([]),
        { provide: ArticlesService, useValue: articlesService },
        { provide: UserService, useValue: { isAuthenticated: of(false), currentUser: of(null) } },
      ],
    });
  });

  afterEach(() => TestBed.resetTestingModule());

  function render(inputs: { limit?: number; isFollowingFeed?: boolean; currentPage?: number } = {}) {
    const fixture = TestBed.createComponent(ArticleListComponent);
    const component = fixture.componentInstance;
    component.limit = inputs.limit ?? 10;
    component.isFollowingFeed = inputs.isFollowingFeed ?? false;
    component.config = config;
    const changes: Record<string, SimpleChange> = {
      config: new SimpleChange(undefined, config, true),
    };
    if (inputs.currentPage) {
      component.currentPage = inputs.currentPage;
      changes['currentPage'] = new SimpleChange(undefined, inputs.currentPage, true);
    }
    component.ngOnChanges(changes);
    fixture.detectChanges();
    return fixture;
  }

  it('queries with limit and offset and renders the results', () => {
    const fixture = render();
    expect(articlesService.query).toHaveBeenCalledWith({ type: 'all', filters: { limit: 10, offset: 0 } });
    expect(fixture.componentInstance.loading()).toBe(LoadingState.LOADED);
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('app-article-preview').length).toBe(1);
  });

  it('builds a page for every 10 results', () => {
    expect(render().componentInstance.totalPages()).toEqual([1, 2, 3]);
  });

  it('keeps the requested page when currentPage is set with the config', () => {
    const fixture = render({ currentPage: 2 });
    expect(fixture.componentInstance.page()).toBe(2);
    expect(articlesService.query).toHaveBeenCalledWith({ type: 'all', filters: { limit: 10, offset: 10 } });
  });

  it('emits pageChange and re-queries when another page is clicked', () => {
    const fixture = render();
    const pageChanged = vi.fn();
    fixture.componentInstance.pageChange.subscribe(pageChanged);

    fixture.componentInstance.setPageTo(3);

    expect(pageChanged).toHaveBeenCalledWith(3);
    expect(articlesService.query).toHaveBeenLastCalledWith({ type: 'all', filters: { limit: 10, offset: 20 } });
  });

  it('ignores a click on the current page', () => {
    const fixture = render();
    fixture.componentInstance.setPageTo(1);
    expect(articlesService.query).toHaveBeenCalledOnce();
  });

  it('shows the empty global message when there are no articles', () => {
    articlesService.query.mockReturnValue(of({ articles: [], articlesCount: 0 }));
    const el = render().nativeElement as HTMLElement;
    expect(el.querySelector('.empty-feed-message')?.textContent).toContain('No articles are here');
  });

  it('shows the follow hint when the personal feed is empty', () => {
    articlesService.query.mockReturnValue(of({ articles: [], articlesCount: 0 }));
    const el = render({ isFollowingFeed: true }).nativeElement as HTMLElement;
    expect(el.querySelector('.empty-feed-message')?.textContent).toContain('Your feed is empty');
  });
});
