import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { configureTestBed } from '../../../../testing/test-bed';
import { makeComment, makeProfile, makeUser } from '../../../../testing/fixtures';
import { ArticleCommentComponent } from './article-comment.component';
import { UserService } from '../../../core/auth/services/user.service';
import { User } from '../../../core/auth/user.model';

describe('ArticleCommentComponent', () => {
  function setup(currentUser: User | null) {
    configureTestBed({
      providers: [provideRouter([]), { provide: UserService, useValue: { currentUser: of(currentUser) } }],
    });
  }

  afterEach(() => TestBed.resetTestingModule());

  function render(currentUser: User | null, comment = makeComment()) {
    setup(currentUser);
    const fixture = TestBed.createComponent(ArticleCommentComponent);
    fixture.componentRef.setInput('comment', comment);
    fixture.detectChanges();
    return fixture;
  }

  it('renders the comment body and author', () => {
    const el = render(null).nativeElement as HTMLElement;
    expect(el.querySelector('.card-text')?.textContent?.trim()).toBe('Nice article');
    expect(el.textContent).toContain('jane');
    expect(el.textContent).toContain('January 3, 2026');
  });

  it('hides the delete control for other users', () => {
    const el = render(makeUser({ username: 'bob' })).nativeElement as HTMLElement;
    expect(el.querySelector('.mod-options')).toBeNull();
  });

  it('emits delete when the author removes their own comment', () => {
    const fixture = render(makeUser({ username: 'jane' }));
    const deleted = vi.fn();
    fixture.componentInstance.delete.subscribe(deleted);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.mod-options')).not.toBeNull();
    el.querySelector<HTMLElement>('.ion-trash-a')!.click();
    expect(deleted).toHaveBeenCalledWith(true);
  });

  it('falls back to the default avatar when the author has no image', () => {
    const el = render(null, makeComment({ author: makeProfile({ image: null }) })).nativeElement as HTMLElement;
    expect(el.querySelector('img')?.getAttribute('src')).toBe('/assets/images/default-avatar.svg');
  });
});
