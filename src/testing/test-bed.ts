import '@angular/compiler';
import { EnvironmentProviders, Provider, Type, provideZonelessChangeDetection } from '@angular/core';
import { TestBed, getTestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

let initialized = false;

export function initAngularTestEnvironment(): void {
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
export function configureTestBed(
  options: { providers?: (Provider | EnvironmentProviders)[]; imports?: Type<unknown>[] } = {},
): void {
  initAngularTestEnvironment();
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
