import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { configureTestBed } from '../../../testing/test-bed';
import { FooterComponent } from './footer.component';

describe('FooterComponent', () => {
  beforeEach(() => configureTestBed({ providers: [provideRouter([])] }));
  afterEach(() => TestBed.resetTestingModule());

  it('renders the attribution with the current year', () => {
    const fixture = TestBed.createComponent(FooterComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('conduit');
    expect(text).toContain(String(new Date().getFullYear()));
  });
});
