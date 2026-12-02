import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { configureTestBed } from '../../../../../testing/test-bed';
import { makeProfile, makeUser } from '../../../../../testing/fixtures';
import { ProfileComponent } from './profile.component';
import { ProfileService } from '../../services/profile.service';
import { UserService } from '../../../../core/auth/services/user.service';
import { User } from '../../../../core/auth/user.model';

describe('ProfileComponent', () => {
  const profileService = { get: vi.fn(), follow: vi.fn(), unfollow: vi.fn() };
  let currentUser: User | null = null;

  function setup() {
    configureTestBed({
      providers: [
        provideRouter([]),
        { provide: ProfileService, useValue: profileService },
        { provide: UserService, useValue: { currentUser: of(currentUser), isAuthenticated: of(!!currentUser) } },
        { provide: ActivatedRoute, useValue: { snapshot: { params: { username: 'jane' } } } },
      ],
    });
    const fixture = TestBed.createComponent(ProfileComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    currentUser = null;
    profileService.get.mockReturnValue(of(makeProfile()));
  });

  afterEach(() => TestBed.resetTestingModule());

  it('renders the profile of another user with a follow button', () => {
    const fixture = setup();
    expect(profileService.get).toHaveBeenCalledWith('jane');
    expect(fixture.componentInstance.isUser()).toBe(false);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('jane');
    expect(el.querySelector('app-follow-button')).not.toBeNull();
  });

  it('marks the profile as the current user when it is their own', () => {
    currentUser = makeUser({ username: 'jane' });
    expect(setup().componentInstance.isUser()).toBe(true);
  });

  it('shows the server errors when the profile cannot be loaded', () => {
    profileService.get.mockReturnValue(throwError(() => ({ errors: { profile: 'not found' } })));
    const fixture = setup();
    expect(fixture.componentInstance.errors()).toEqual({ profile: 'not found' });
    expect(fixture.componentInstance.profile()).toBeNull();
  });

  it('falls back to a generic error message', () => {
    profileService.get.mockReturnValue(throwError(() => ({})));
    expect(setup().componentInstance.errors()).toEqual({ error: ['Failed to load profile'] });
  });

  it('replaces the profile when following is toggled', () => {
    const fixture = setup();
    const followed = makeProfile({ following: true });
    fixture.componentInstance.onToggleFollowing(followed);
    expect(fixture.componentInstance.profile()).toBe(followed);
  });
});
