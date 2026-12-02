import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { take, toArray } from 'rxjs/operators';
import { configureTestBed } from '../../../../testing/test-bed';
import { makeUser } from '../../../../testing/fixtures';
import { AuthState, UserService } from './user.service';
import { JwtService } from './jwt.service';

describe('UserService server availability', () => {
  const jwtService = { getToken: vi.fn(), saveToken: vi.fn(), destroyToken: vi.fn() };
  let service: UserService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    jwtService.getToken.mockReturnValue('stored-token');
    configureTestBed({
      providers: [
        UserService,
        { provide: JwtService, useValue: jwtService },
        { provide: Router, useValue: { navigate: vi.fn() } },
      ],
    });
    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  function failCurrentUser(status: number) {
    service.getCurrentUser().subscribe();
    httpMock.expectOne('/user').flush({ errors: {} }, { status, statusText: 'error' });
  }

  async function currentState(): Promise<AuthState> {
    return firstValueFrom(service.authState);
  }

  it('logs the user out when the stored token is rejected', async () => {
    failCurrentUser(401);
    expect(jwtService.destroyToken).toHaveBeenCalledOnce();
    expect(await currentState()).toBe('unauthenticated');
    expect(service.getCurrentUserSync()).toBeNull();
  });

  it('treats any 4xx as an invalid token', async () => {
    failCurrentUser(404);
    expect(await currentState()).toBe('unauthenticated');
  });

  it('keeps the token and reports unavailable on a server error', async () => {
    failCurrentUser(500);
    expect(jwtService.destroyToken).not.toHaveBeenCalled();
    expect(await currentState()).toBe('unavailable');
  });

  it('treats a network error (status 0) as unavailable', async () => {
    failCurrentUser(0);
    expect(await currentState()).toBe('unavailable');
  });

  it('retries after 2s and recovers when the server comes back', async () => {
    failCurrentUser(500);

    await vi.advanceTimersByTimeAsync(1999);
    httpMock.expectNone('/user');

    await vi.advanceTimersByTimeAsync(1);
    httpMock.expectOne('/user').flush({ user: makeUser() });

    expect(await currentState()).toBe('authenticated');
    expect(service.getCurrentUserSync()?.username).toBe('jane');
  });

  it('backs off exponentially and caps the delay at 16s', async () => {
    const delays = [2000, 4000, 8000, 16000, 16000];
    failCurrentUser(500);

    for (const delay of delays) {
      await vi.advanceTimersByTimeAsync(delay - 1);
      httpMock.expectNone('/user');
      await vi.advanceTimersByTimeAsync(1);
      httpMock.expectOne('/user').flush({ errors: {} }, { status: 500, statusText: 'error' });
    }

    expect(await currentState()).toBe('unavailable');
  });

  it('does not retry once the token is gone', async () => {
    failCurrentUser(500);
    jwtService.getToken.mockReturnValue(null);

    await vi.advanceTimersByTimeAsync(2000);

    httpMock.expectNone('/user');
  });

  it('stops retrying after a successful login', async () => {
    failCurrentUser(500);

    service.login({ email: 'jane@example.com', password: 'secret' }).subscribe();
    httpMock.expectOne('/users/login').flush({ user: makeUser() });

    await vi.advanceTimersByTimeAsync(60000);
    httpMock.expectNone('/user');
    expect(await currentState()).toBe('authenticated');
  });

  it('reports the loading state while a retry is in flight', async () => {
    const states = firstValueFrom(service.authState.pipe(take(3), toArray()));
    failCurrentUser(500);
    await vi.advanceTimersByTimeAsync(2000);
    httpMock.expectOne('/user').flush({ user: makeUser() });

    expect(await states).toEqual(['loading', 'unavailable', 'loading']);
  });
});
