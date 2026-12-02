import { describe, it, expect } from 'vitest';
import { DefaultImagePipe } from './default-image.pipe';

describe('DefaultImagePipe', () => {
  const pipe = new DefaultImagePipe();
  const fallback = '/assets/images/default-avatar.svg';

  it('returns the image when one is given', () => {
    expect(pipe.transform('https://example.com/a.png')).toBe('https://example.com/a.png');
  });

  it('falls back for null, undefined and empty string', () => {
    expect(pipe.transform(null)).toBe(fallback);
    expect(pipe.transform(undefined)).toBe(fallback);
    expect(pipe.transform('')).toBe(fallback);
  });
});
