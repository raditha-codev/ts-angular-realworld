import { describe, it, expect, beforeEach, afterEach, vi, type Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { configureTestBed } from '../../../testing/test-bed';
import { makeUser } from '../../../testing/fixtures';
import AuthComponent from './auth.component';
import { UserService } from './services/user.service';

describe('AuthComponent', () => {
  const userService = { login: vi.fn(), register: vi.fn() };
  let navigate: Mock<Router['navigate']>;

  function setup(authType: 'login' | 'register') {
    configureTestBed({
      providers: [
        provideRouter([]),
        { provide: UserService, useValue: userService },
        { provide: ActivatedRoute, useValue: { snapshot: { url: [{ path: authType }] } } },
      ],
    });
    navigate = vi.fn<Router['navigate']>().mockResolvedValue(true);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockImplementation(navigate);
    const fixture = TestBed.createComponent(AuthComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => TestBed.resetTestingModule());

  it('shows Sign in and no username field on the login route', () => {
    const fixture = setup('login');
    expect(fixture.componentInstance.title).toBe('Sign in');
    expect(fixture.componentInstance.authForm.contains('username')).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Sign in');
  });

  it('adds a username field on the register route', () => {
    const fixture = setup('register');
    expect(fixture.componentInstance.title).toBe('Sign up');
    expect(fixture.componentInstance.authForm.contains('username')).toBe(true);
  });

  it('requires email and password', () => {
    const form = setup('login').componentInstance.authForm;
    expect(form.valid).toBe(false);
    form.patchValue({ email: 'jane@example.com', password: 'secret' });
    expect(form.valid).toBe(true);
  });

  it('logs in and navigates home', () => {
    userService.login.mockReturnValue(of({ user: makeUser() }));
    const fixture = setup('login');
    fixture.componentInstance.authForm.patchValue({ email: 'jane@example.com', password: 'secret' });

    fixture.componentInstance.submitForm();

    expect(userService.login).toHaveBeenCalledWith({ email: 'jane@example.com', password: 'secret' });
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('registers and navigates home', () => {
    userService.register.mockReturnValue(of({ user: makeUser() }));
    const fixture = setup('register');
    fixture.componentInstance.authForm.patchValue({ email: 'jane@example.com', password: 'secret', username: 'jane' });

    fixture.componentInstance.submitForm();

    expect(userService.register).toHaveBeenCalledWith({
      email: 'jane@example.com',
      password: 'secret',
      username: 'jane',
    });
  });

  it('shows the server errors and re-enables the form when login fails', () => {
    userService.login.mockReturnValue(throwError(() => ({ errors: { 'email or password': ['is invalid'] } })));
    const fixture = setup('login');

    fixture.componentInstance.submitForm();
    fixture.detectChanges();

    expect(fixture.componentInstance.isSubmitting()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('email or password is invalid');
    expect(navigate).not.toHaveBeenCalled();
  });
});
