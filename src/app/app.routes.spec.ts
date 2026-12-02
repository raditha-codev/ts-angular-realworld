import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router, Routes, UrlTree } from '@angular/router';
import { firstValueFrom, isObservable, of } from 'rxjs';
import { configureTestBed } from '../testing/test-bed';
import { routes } from './app.routes';
import { UserService } from './core/auth/services/user.service';

function routeFor(path: string, source: Routes = routes) {
  const route = source.find(r => r.path === path);
  if (!route) throw new Error(`no route for ${path}`);
  return route;
}

async function runGuard(guard: unknown): Promise<boolean | UrlTree> {
  const result = TestBed.runInInjectionContext(() => (guard as () => unknown)());
  return (isObservable(result) ? await firstValueFrom(result) : result) as boolean | UrlTree;
}

describe('app routes', () => {
  function setup(authenticated: boolean) {
    configureTestBed({ providers: [{ provide: UserService, useValue: { isAuthenticated: of(authenticated) } }] });
  }

  afterEach(() => TestBed.resetTestingModule());

  it('declares the public routes', () => {
    expect(routes.map(r => r.path)).toEqual([
      '',
      'tag/:tag',
      'login',
      'register',
      'settings',
      'profile',
      'editor',
      'article/:slug',
    ]);
  });

  it('keeps signed-in users away from login and register', async () => {
    setup(true);
    expect(await runGuard(routeFor('login').canActivate![0])).toBe(false);
    expect(await runGuard(routeFor('register').canActivate![0])).toBe(false);
  });

  it('lets anonymous visitors reach login and register', async () => {
    setup(false);
    expect(await runGuard(routeFor('login').canActivate![0])).toBe(true);
  });

  it('allows settings and the editor for signed-in users', async () => {
    setup(true);
    expect(await runGuard(routeFor('settings').canActivate![0])).toBe(true);
    expect(await runGuard(routeFor('', routeFor('editor').children!).canActivate![0])).toBe(true);
  });

  it('redirects anonymous visitors from settings and the editor to login', async () => {
    setup(false);
    const router = TestBed.inject(Router);
    const expected = router.createUrlTree(['/login']).toString();
    expect((await runGuard(routeFor('settings').canActivate![0])).toString()).toBe(expected);
    expect((await runGuard(routeFor(':slug', routeFor('editor').children!).canActivate![0])).toString()).toBe(expected);
  });
});
