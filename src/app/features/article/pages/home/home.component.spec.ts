import { describe, it, expect, beforeEach, afterEach, vi, type Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { configureTestBed } from '../../../../../testing/test-bed';
import { makeArticle } from '../../../../../testing/fixtures';
import HomeComponent from './home.component';
import { TagsService } from '../../services/tags.service';
import { ArticlesService } from '../../services/articles.service';
import { UserService } from '../../../../core/auth/services/user.service';

describe('HomeComponent', () => {
  const tagsService = { getAll: vi.fn() };
  const articlesService = { query: vi.fn() };
  let navigate: Mock<Router['navigate']>;
  let snapshotQueryParams: Record<string, string>;

  function setup(
    options: { authenticated?: boolean; params?: Record<string, string>; query?: Record<string, string> } = {},
  ) {
    snapshotQueryParams = options.query ?? {};
    configureTestBed({
      providers: [
        provideRouter([]),
        { provide: TagsService, useValue: tagsService },
        { provide: ArticlesService, useValue: articlesService },
        {
          provide: UserService,
          useValue: {
            isAuthenticated: of(options.authenticated ?? false),
            currentUser: of(null),
          },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            params: new BehaviorSubject(options.params ?? {}),
            queryParams: new BehaviorSubject(snapshotQueryParams),
            snapshot: { queryParams: snapshotQueryParams },
          },
        },
      ],
    });
    navigate = vi.fn<Router['navigate']>().mockResolvedValue(true);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockImplementation(navigate);
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    tagsService.getAll.mockReturnValue(of(['dragons', 'angular']));
    articlesService.query.mockReturnValue(of({ articles: [makeArticle()], articlesCount: 1 }));
  });

  afterEach(() => TestBed.resetTestingModule());

  it('shows the global feed, the banner and the popular tags for anonymous visitors', async () => {
    const fixture = setup();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.banner')).not.toBeNull();
    expect(el.textContent).toContain('Global Feed');
    expect(el.textContent).not.toContain('Your Feed');
    expect(tagsService.getAll).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.tagsLoaded()).toBe(true);
  });

  it('offers the personal feed to authenticated users and hides the banner', () => {
    const el = setup({ authenticated: true }).nativeElement as HTMLElement;
    expect(el.textContent).toContain('Your Feed');
    expect(el.querySelector('.banner')).toBeNull();
  });

  it('filters by tag from the route', () => {
    const fixture = setup({ params: { tag: 'dragons' } });
    expect(fixture.componentInstance.listConfig()).toMatchObject({
      type: 'all',
      filters: expect.objectContaining({ tag: 'dragons' }),
    });
    expect(fixture.componentInstance.isFollowingFeed()).toBe(false);
  });

  it('uses the feed config when feed=following and the user is signed in', () => {
    const fixture = setup({ authenticated: true, query: { feed: 'following' } });
    expect(fixture.componentInstance.listConfig()).toMatchObject({ type: 'feed' });
    expect(fixture.componentInstance.isFollowingFeed()).toBe(true);
  });

  it('redirects anonymous visitors away from feed=following', () => {
    setup({ query: { feed: 'following' } });
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('reads the current page from the query string', () => {
    expect(setup({ query: { page: '3' } }).componentInstance.currentPage()).toBe(3);
  });

  it('writes the page to the query string, dropping page 1 and keeping the feed', () => {
    const fixture = setup({ authenticated: true, query: { feed: 'following' } });

    fixture.componentInstance.onPageChange(2);
    expect(navigate).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ queryParams: { feed: 'following', page: 2 } }),
    );

    fixture.componentInstance.onPageChange(1);
    expect(navigate).toHaveBeenLastCalledWith([], expect.objectContaining({ queryParams: { feed: 'following' } }));
  });
});
