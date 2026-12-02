import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { initAngularTestEnvironment } from '../../../testing/test-bed';
import { tokenInterceptor } from './token.interceptor';
import { JwtService } from '../auth/services/jwt.service';

describe('tokenInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  const jwtService = { getToken: vi.fn() };

  beforeEach(() => {
    jwtService.getToken.mockReset();
    initAngularTestEnvironment();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(withInterceptors([tokenInterceptor])),
        provideHttpClientTesting(),
        { provide: JwtService, useValue: jwtService },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('adds the Authorization header when a token is stored', () => {
    jwtService.getToken.mockReturnValue('abc123');
    http.get('/user').subscribe();
    const req = httpMock.expectOne('/user');
    expect(req.request.headers.get('Authorization')).toBe('Token abc123');
    req.flush({});
  });

  it('omits the Authorization header when there is no token', () => {
    jwtService.getToken.mockReturnValue(undefined);
    http.get('/articles').subscribe();
    const req = httpMock.expectOne('/articles');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
});
