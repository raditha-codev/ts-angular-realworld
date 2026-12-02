import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { configureTestBed } from '../testing/test-bed';
import { AppComponent } from './app.component';
import { UserService } from './core/auth/services/user.service';

describe('AppComponent', () => {
  beforeEach(() =>
    configureTestBed({
      providers: [
        provideRouter([]),
        { provide: UserService, useValue: { authState: of('unauthenticated'), currentUser: of(null) } },
      ],
    }),
  );

  afterEach(() => TestBed.resetTestingModule());

  it('renders the header, the router outlet and the footer', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-layout-header')).not.toBeNull();
    expect(el.querySelector('router-outlet')).not.toBeNull();
    expect(el.querySelector('app-layout-footer')).not.toBeNull();
  });
});
