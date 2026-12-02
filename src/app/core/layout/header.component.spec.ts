import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { configureTestBed } from '../../../testing/test-bed';
import { makeUser } from '../../../testing/fixtures';
import { HeaderComponent } from './header.component';
import { AuthState, UserService } from '../auth/services/user.service';
import { User } from '../auth/user.model';

describe('HeaderComponent', () => {
  const authState = new BehaviorSubject<AuthState>('loading');
  const currentUser = new BehaviorSubject<User | null>(null);

  beforeEach(() => {
    authState.next('loading');
    currentUser.next(null);
    configureTestBed({
      providers: [provideRouter([]), { provide: UserService, useValue: { authState, currentUser } }],
    });
  });

  afterEach(() => TestBed.resetTestingModule());

  function render() {
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('shows Sign in and Sign up when unauthenticated', () => {
    authState.next('unauthenticated');
    const text = (render().nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Sign in');
    expect(text).toContain('Sign up');
    expect(text).not.toContain('New Article');
  });

  it('shows the user links and username when authenticated', () => {
    authState.next('authenticated');
    currentUser.next(makeUser({ username: 'jane' }));
    const text = (render().nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('New Article');
    expect(text).toContain('Settings');
    expect(text).toContain('jane');
    expect(text).not.toContain('Sign up');
  });

  it('shows Connecting... while auth is unavailable', () => {
    authState.next('unavailable');
    expect((render().nativeElement as HTMLElement).textContent).toContain('Connecting...');
  });

  it('shows Loading... while the auth state is unknown', () => {
    expect((render().nativeElement as HTMLElement).textContent).toContain('Loading...');
  });
});
