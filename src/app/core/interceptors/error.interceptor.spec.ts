import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { initAngularTestEnvironment } from '../../../testing/test-bed';
import { firstValueFrom } from 'rxjs';
import { errorInterceptor } from './error.interceptor';
import { UserService } from '../auth/services/user.service';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  const userService = { purgeAuth: vi.fn() };

  beforeEach(() => {
    userService.purgeAuth.mockReset();
    initAngularTestEnvironment();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: UserService, useValue: userService },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  async function failing(url: string, status: number, body: string | object | null) {
    const promise = firstValueFrom(http.get(url)).catch(err => err);
    httpMock.expectOne(url).flush(body, { status, statusText: 'error' });
    return promise;
  }

  it('logs out on a 401 from any endpoint other than /user', async () => {
    const err = await failing('/articles', 401, { errors: { body: ['unauthorized'] } });
    expect(userService.purgeAuth).toHaveBeenCalledOnce();
    expect(err).toEqual({ errors: { body: ['unauthorized'] }, status: 401 });
  });

  it('leaves 401 handling on /user to UserService', async () => {
    await failing('/user', 401, { errors: { body: ['unauthorized'] } });
    expect(userService.purgeAuth).not.toHaveBeenCalled();
  });

  it('does not log out on other error statuses', async () => {
    await failing('/articles', 422, { errors: { title: ["can't be blank"] } });
    expect(userService.purgeAuth).not.toHaveBeenCalled();
  });

  it('passes through the error body when it has an errors key', async () => {
    const err = await failing('/articles', 422, { errors: { title: ["can't be blank"] } });
    expect(err).toEqual({ errors: { title: ["can't be blank"] }, status: 422 });
  });

  it('falls back to a network message when the body has no errors key', async () => {
    const err = await failing('/articles', 500, 'boom');
    expect(err).toEqual({
      errors: { network: ['Unable to connect. Please check your internet connection.'] },
      status: 500,
    });
  });
});
