import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { configureTestBed } from '../../../testing/test-bed';
import { ListErrorsComponent } from './list-errors.component';

describe('ListErrorsComponent', () => {
  beforeEach(() => configureTestBed());
  afterEach(() => TestBed.resetTestingModule());

  function render(errors: { errors: Record<string, string> } | null) {
    const fixture = TestBed.createComponent(ListErrorsComponent);
    fixture.componentRef.setInput('errors', errors);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders one message per error field', () => {
    const el = render({ errors: { email: 'is invalid', password: 'is too short' } });
    const items = Array.from(el.querySelectorAll('li')).map(li => li.textContent?.trim());
    expect(items).toEqual(['email is invalid', 'password is too short']);
  });

  it('renders nothing when there are no errors', () => {
    expect(render(null).querySelectorAll('li').length).toBe(0);
    expect(render({ errors: {} }).querySelectorAll('li').length).toBe(0);
  });
});
