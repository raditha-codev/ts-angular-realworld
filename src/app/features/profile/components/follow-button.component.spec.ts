import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { configureTestBed } from '../../../../testing/test-bed';
import { makeProfile } from '../../../../testing/fixtures';
import { FollowButtonComponent } from './follow-button.component';
import { ProfileService } from '../services/profile.service';
import { UserService } from '../../../core/auth/services/user.service';

describe('FollowButtonComponent', () => {
  const profileService = { follow: vi.fn(), unfollow: vi.fn() };
  const router = { navigate: vi.fn() };
  let authenticated = true;

  beforeEach(() => {
    vi.clearAllMocks();
    authenticated = true;
    configureTestBed({
      providers: [
        { provide: ProfileService, useValue: profileService },
        { provide: Router, useValue: router },
        {
          provide: UserService,
          useValue: {
            get isAuthenticated() {
              return of(authenticated);
            },
          },
        },
      ],
    });
  });

  afterEach(() => TestBed.resetTestingModule());

  function render(following = false) {
    const fixture = TestBed.createComponent(FollowButtonComponent);
    fixture.componentRef.setInput('profile', makeProfile({ following }));
    fixture.detectChanges();
    return fixture;
  }

  it('labels the button from the following state', () => {
    expect((render(false).nativeElement as HTMLElement).textContent).toContain('Follow jane');
    TestBed.resetTestingModule();
  });

  it('follows a profile that is not followed yet', () => {
    const followed = makeProfile({ following: true });
    profileService.follow.mockReturnValue(of(followed));
    const fixture = render(false);
    const toggled = vi.fn();
    fixture.componentInstance.toggle.subscribe(toggled);

    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();

    expect(profileService.follow).toHaveBeenCalledWith('jane');
    expect(toggled).toHaveBeenCalledWith(followed);
  });

  it('unfollows a profile that is already followed', () => {
    profileService.unfollow.mockReturnValue(of(makeProfile({ following: false })));
    const fixture = render(true);
    fixture.componentInstance.toggleFollowing();
    expect(profileService.unfollow).toHaveBeenCalledWith('jane');
  });

  it('redirects anonymous users to the login page', () => {
    authenticated = false;
    render(false).componentInstance.toggleFollowing();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
    expect(profileService.follow).not.toHaveBeenCalled();
  });

  it('stops submitting when the request fails', () => {
    profileService.follow.mockReturnValue(throwError(() => new Error('boom')));
    const fixture = render(false);
    fixture.componentInstance.toggleFollowing();
    expect(fixture.componentInstance.isSubmitting()).toBe(false);
  });
});
