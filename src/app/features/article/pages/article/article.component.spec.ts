import { describe, it, expect, beforeEach, afterEach, vi, type Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { configureTestBed } from '../../../../../testing/test-bed';
import { makeArticle, makeComment, makeProfile, makeUser } from '../../../../../testing/fixtures';
import ArticleComponent from './article.component';
import { ArticlesService } from '../../services/articles.service';
import { CommentsService } from '../../services/comments.service';
import { UserService } from '../../../../core/auth/services/user.service';
import { ProfileService } from '../../../profile/services/profile.service';
import { User } from '../../../../core/auth/user.model';

describe('ArticleComponent', () => {
  const articlesService = { get: vi.fn(), delete: vi.fn(), favorite: vi.fn(), unfavorite: vi.fn() };
  const commentsService = { getAll: vi.fn(), add: vi.fn(), delete: vi.fn() };
  let navigate: Mock<Router['navigate']>;
  let currentUser: User | null = null;

  function setup() {
    configureTestBed({
      providers: [
        provideRouter([]),
        { provide: ArticlesService, useValue: articlesService },
        { provide: CommentsService, useValue: commentsService },
        { provide: ProfileService, useValue: {} },
        {
          provide: UserService,
          useValue: { currentUser: of(currentUser), isAuthenticated: of(!!currentUser) },
        },
        { provide: ActivatedRoute, useValue: { snapshot: { params: { slug: 'how-to-train-your-dragon' } } } },
      ],
    });
    navigate = vi.fn<Router['navigate']>().mockResolvedValue(true);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockImplementation(navigate);
    const fixture = TestBed.createComponent(ArticleComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    currentUser = null;
    articlesService.get.mockReturnValue(of(makeArticle()));
    commentsService.getAll.mockReturnValue(of([makeComment()]));
  });

  afterEach(() => TestBed.resetTestingModule());

  it('renders the article body and its comments', () => {
    const fixture = setup();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('How to train your dragon');
    expect(el.querySelectorAll('app-article-comment').length).toBe(1);
    expect(fixture.componentInstance.canModify()).toBe(false);
  });

  it('allows the author to modify the article', () => {
    currentUser = makeUser({ username: 'jane' });
    expect(setup().componentInstance.canModify()).toBe(true);
  });

  it('shows the server errors when the article cannot be loaded', () => {
    articlesService.get.mockReturnValue(throwError(() => ({ errors: { article: 'not found' } })));
    const fixture = setup();
    expect(fixture.componentInstance.errors()).toEqual({ article: 'not found' });
    expect(fixture.componentInstance.article()).toBeNull();
  });

  it('falls back to a generic load error', () => {
    articlesService.get.mockReturnValue(throwError(() => ({})));
    expect(setup().componentInstance.errors()).toEqual({ error: ['Failed to load article'] });
  });

  it('tracks the favorites count when the favorite button is toggled', () => {
    const component = setup().componentInstance;
    component.onToggleFavorite(true);
    expect(component.article()).toMatchObject({ favorited: true, favoritesCount: 3 });
    component.onToggleFavorite(false);
    expect(component.article()).toMatchObject({ favorited: false, favoritesCount: 2 });
  });

  it('tracks the author following state', () => {
    const component = setup().componentInstance;
    component.toggleFollowing(makeProfile({ following: true }));
    expect(component.article()?.author.following).toBe(true);
  });

  it('deletes the article and returns home', () => {
    articlesService.delete.mockReturnValue(of(undefined));
    const component = setup().componentInstance;

    component.deleteArticle();

    expect(articlesService.delete).toHaveBeenCalledWith('how-to-train-your-dragon');
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('prepends a new comment and clears the input', () => {
    const comment = makeComment({ id: '2', body: 'New one' });
    commentsService.add.mockReturnValue(of(comment));
    const component = setup().componentInstance;
    component.commentControl.setValue('New one');

    component.addComment();

    expect(commentsService.add).toHaveBeenCalledWith('how-to-train-your-dragon', 'New one');
    expect(component.comments()[0]).toBe(comment);
    expect(component.commentControl.value).toBe('');
    expect(component.isSubmitting()).toBe(false);
  });

  it('shows comment form errors when adding fails', () => {
    commentsService.add.mockReturnValue(throwError(() => ({ errors: { body: "can't be blank" } })));
    const component = setup().componentInstance;

    component.addComment();

    expect(component.commentFormErrors()).toEqual({ errors: { body: "can't be blank" } });
    expect(component.isSubmitting()).toBe(false);
  });

  it('removes a deleted comment from the list', () => {
    commentsService.delete.mockReturnValue(of(undefined));
    const component = setup().componentInstance;
    const comment = component.comments()[0];

    component.deleteComment(comment);

    expect(commentsService.delete).toHaveBeenCalledWith(comment.id, 'how-to-train-your-dragon');
    expect(component.comments()).toEqual([]);
  });

  it('keeps the comment and records errors when deleting fails', () => {
    commentsService.delete.mockReturnValue(throwError(() => ({ errors: { comment: 'forbidden' } })));
    const component = setup().componentInstance;

    component.deleteComment(component.comments()[0]);

    expect(component.comments().length).toBe(1);
    expect(component.deleteCommentErrors()).toEqual({ errors: { comment: 'forbidden' } });
  });
});
