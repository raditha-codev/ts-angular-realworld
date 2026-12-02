import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { configureTestBed } from '../../../testing/test-bed';
import { MarkdownPipe } from './markdown.pipe';

describe('MarkdownPipe', () => {
  let pipe: MarkdownPipe;

  beforeEach(() => {
    configureTestBed({ providers: [MarkdownPipe] });
    pipe = TestBed.inject(MarkdownPipe);
  });

  afterEach(() => TestBed.resetTestingModule());

  it('renders markdown to html', async () => {
    const html = await pipe.transform('# Title\n\nsome **bold** text');
    expect(html).toContain('<h1');
    expect(html).toContain('<strong>bold</strong>');
  });

  it('sanitizes dangerous markup', async () => {
    const html = await pipe.transform('<script>alert(1)</script><p>safe</p>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('safe');
  });

  it('returns an empty string for empty content', async () => {
    expect(await pipe.transform('')).toBe('');
  });
});
