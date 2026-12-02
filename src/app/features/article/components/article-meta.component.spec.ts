import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { configureTestBed } from '../../../../testing/test-bed';
import { makeArticle, makeProfile } from '../../../../testing/fixtures';
import { ArticleMetaComponent } from './article-meta.component';

describe('ArticleMetaComponent', () => {
  beforeEach(() => configureTestBed({ providers: [provideRouter([])] }));
  afterEach(() => TestBed.resetTestingModule());

  function render(article = makeArticle()) {
    const fixture = TestBed.createComponent(ArticleMetaComponent);
    fixture.componentRef.setInput('article', article);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('links to the author profile and shows the author name', () => {
    const el = render();
    expect(el.querySelector('a.author')?.textContent?.trim()).toBe('jane');
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/profile/jane');
  });

  it('formats the creation date', () => {
    expect(el_text(render(makeArticle({ createdAt: '2026-01-01T00:00:00.000Z' })))).toContain('January 1, 2026');
  });

  it('falls back to the default avatar when the author has no image', () => {
    const el = render(makeArticle({ author: makeProfile({ image: null }) }));
    expect(el.querySelector('img')?.getAttribute('src')).toBe('/assets/images/default-avatar.svg');
  });
});

function el_text(el: HTMLElement): string {
  return el.textContent ?? '';
}
