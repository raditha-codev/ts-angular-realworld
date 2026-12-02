import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { configureTestBed } from '../../../testing/test-bed';
import { IfAuthenticatedDirective } from './if-authenticated.directive';
import { UserService } from './services/user.service';

@Component({
  template: `
    <span *ifAuthenticated="true" class="in">in</span>
    <span *ifAuthenticated="false" class="out">out</span>
  `,
  imports: [IfAuthenticatedDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {}

describe('IfAuthenticatedDirective', () => {
  const isAuthenticated = new BehaviorSubject(false);

  beforeEach(() => {
    configureTestBed({ providers: [{ provide: UserService, useValue: { isAuthenticated } }] });
  });

  afterEach(() => TestBed.resetTestingModule());

  function render(authenticated: boolean) {
    isAuthenticated.next(authenticated);
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows only the authenticated branch when logged in', () => {
    const el = render(true);
    expect(el.querySelector('.in')).not.toBeNull();
    expect(el.querySelector('.out')).toBeNull();
  });

  it('shows only the anonymous branch when logged out', () => {
    const el = render(false);
    expect(el.querySelector('.out')).not.toBeNull();
    expect(el.querySelector('.in')).toBeNull();
  });

  it('clears the view when the auth state flips', () => {
    isAuthenticated.next(true);
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.in')).not.toBeNull();

    isAuthenticated.next(false);
    fixture.detectChanges();
    expect(el.querySelector('.in')).toBeNull();
  });
});
