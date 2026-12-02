import '@angular/compiler';
import { Provider, Type, provideZonelessChangeDetection } from '@angular/core';
import { TestBed, getTestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

let initialized = false;

function initTestEnvironmentOnce(): void {
  if (initialized) return;
  getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting(), {
    teardown: { destroyAfterEach: true },
  });
  initialized = true;
}

/**
 * Configures the TestBed the way the app is bootstrapped: zoneless change
 * detection plus HttpClient backed by the testing backend.
 */
export function configureTestBed(options: { providers?: Provider[]; imports?: Type<unknown>[] } = {}): void {
  initTestEnvironmentOnce();
  TestBed.configureTestingModule({
    imports: options.imports ?? [],
    providers: [
      provideZonelessChangeDetection(),
      provideHttpClient(),
      provideHttpClientTesting(),
      ...(options.providers ?? []),
    ],
  });
}
