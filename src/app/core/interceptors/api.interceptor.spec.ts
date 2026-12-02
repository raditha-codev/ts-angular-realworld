import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { initAngularTestEnvironment } from '../../../testing/test-bed';
import { apiInterceptor } from './api.interceptor';

describe('apiInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    initAngularTestEnvironment();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(withInterceptors([apiInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('prefixes relative urls with the api base url', () => {
    http.get('/articles').subscribe();
    const req = httpMock.expectOne('https://api.realworld.show/api/articles');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('keeps query parameters and the http method', () => {
    http.post('/articles?tag=dragons', { a: 1 }).subscribe();
    const req = httpMock.expectOne(r => r.url === 'https://api.realworld.show/api/articles?tag=dragons');
    expect(req.request.method).toBe('POST');
    req.flush({});
  });
});
