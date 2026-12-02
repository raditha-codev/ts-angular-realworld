import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { configureTestBed } from '../../../../../testing/test-bed';
import { makeArticle, makeUser } from '../../../../../testing/fixtures';
import EditorComponent from './editor.component';
import { ArticlesService } from '../../services/articles.service';
import { UserService } from '../../../../core/auth/services/user.service';

describe('EditorComponent', () => {
  const articlesService = { get: vi.fn(), create: vi.fn(), update: vi.fn() };
  const userService = { getCurrentUser: vi.fn() };
  const router = { navigate: vi.fn() };

  function setup(params: Record<string, string> = {}) {
    configureTestBed({
      providers: [
        { provide: ArticlesService, useValue: articlesService },
        { provide: UserService, useValue: userService },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: { snapshot: { params } } },
      ],
    });
    const fixture = TestBed.createComponent(EditorComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    userService.getCurrentUser.mockReturnValue(of({ user: makeUser() }));
  });

  afterEach(() => TestBed.resetTestingModule());

  it('starts with an empty form when creating an article', () => {
    const fixture = setup();
    expect(fixture.componentInstance.articleForm.value).toEqual({ title: '', description: '', body: '' });
    expect(fixture.componentInstance.tagList()).toEqual([]);
    expect(articlesService.get).not.toHaveBeenCalled();
  });

  it('loads the article when editing your own article', () => {
    articlesService.get.mockReturnValue(of(makeArticle()));
    const fixture = setup({ slug: 'how-to-train-your-dragon' });

    expect(fixture.componentInstance.articleForm.value).toMatchObject({ title: 'How to train your dragon' });
    expect(fixture.componentInstance.tagList()).toEqual(['dragons', 'training']);
  });

  it('redirects when editing someone else’s article', () => {
    articlesService.get.mockReturnValue(of(makeArticle()));
    userService.getCurrentUser.mockReturnValue(of({ user: makeUser({ username: 'bob' }) }));

    setup({ slug: 'how-to-train-your-dragon' });

    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('adds, deduplicates and removes tags', () => {
    const component = setup().componentInstance;

    component.tagField.setValue('dragons');
    component.addTag();
    component.tagField.setValue('dragons');
    component.addTag();
    component.tagField.setValue('  ');
    component.addTag();
    expect(component.tagList()).toEqual(['dragons']);

    component.removeTag('dragons');
    expect(component.tagList()).toEqual([]);
  });

  it('creates an article including the tag still in the input', () => {
    articlesService.create.mockReturnValue(of(makeArticle({ slug: 'new-slug' })));
    const component = setup().componentInstance;
    component.articleForm.patchValue({ title: 'T', description: 'D', body: 'B' });
    component.tagField.setValue('dragons');

    component.submitForm();

    expect(articlesService.create).toHaveBeenCalledWith({
      title: 'T',
      description: 'D',
      body: 'B',
      tagList: ['dragons'],
    });
    expect(router.navigate).toHaveBeenCalledWith(['/article/', 'new-slug']);
  });

  it('updates an existing article with its slug', () => {
    articlesService.get.mockReturnValue(of(makeArticle()));
    articlesService.update.mockReturnValue(of(makeArticle()));
    const component = setup({ slug: 'how-to-train-your-dragon' }).componentInstance;

    component.submitForm();

    expect(articlesService.update).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'how-to-train-your-dragon', title: 'How to train your dragon' }),
    );
  });

  it('shows the server errors when saving fails', () => {
    articlesService.create.mockReturnValue(throwError(() => ({ errors: { title: "can't be blank" } })));
    const fixture = setup();

    fixture.componentInstance.submitForm();
    fixture.detectChanges();

    expect(fixture.componentInstance.isSubmitting()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain("title can't be blank");
  });
});
