import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { configureTestBed } from '../../../testing/test-bed';
import { makeUser } from '../../../testing/fixtures';
import SettingsComponent from './settings.component';
import { UserService } from '../../core/auth/services/user.service';
import { User } from '../../core/auth/user.model';

describe('SettingsComponent', () => {
  const userService = { getCurrentUserSync: vi.fn(), update: vi.fn(), logout: vi.fn() };
  const router = { navigate: vi.fn() };

  function setup(user: User | null) {
    userService.getCurrentUserSync.mockReturnValue(user);
    configureTestBed({
      providers: [
        { provide: UserService, useValue: userService },
        { provide: Router, useValue: router },
      ],
    });
    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => TestBed.resetTestingModule());

  it('prefills the form from the current user', () => {
    const fixture = setup(makeUser());
    expect(fixture.componentInstance.settingsForm.value).toMatchObject({
      username: 'jane',
      email: 'jane@example.com',
      bio: 'bio',
      image: 'https://example.com/jane.png',
    });
  });

  it('uses empty strings for a user without bio or image', () => {
    const fixture = setup(makeUser({ bio: null, image: null }));
    expect(fixture.componentInstance.settingsForm.value).toMatchObject({ bio: '', image: '' });
  });

  it('leaves the form empty when there is no current user', () => {
    expect(setup(null).componentInstance.settingsForm.value.username).toBe('');
  });

  it('saves the settings and navigates to the profile', () => {
    userService.update.mockReturnValue(of({ user: makeUser({ username: 'jane2' }) }));
    const fixture = setup(makeUser());

    fixture.componentInstance.settingsForm.patchValue({ username: 'jane2', password: 'secret' });
    fixture.componentInstance.submitForm();

    expect(userService.update).toHaveBeenCalledWith(expect.objectContaining({ username: 'jane2', password: 'secret' }));
    expect(router.navigate).toHaveBeenCalledWith(['/profile/', 'jane2']);
  });

  it('does not send an empty password', () => {
    userService.update.mockReturnValue(of({ user: makeUser() }));
    const fixture = setup(makeUser());

    fixture.componentInstance.settingsForm.patchValue({ bio: 'new bio' });
    fixture.componentInstance.submitForm();

    const payload = userService.update.mock.calls[0][0];
    expect(payload).toMatchObject({ bio: 'new bio', username: 'jane' });
    expect(payload).not.toHaveProperty('password');
  });

  it('is valid without a new password', () => {
    expect(setup(makeUser()).componentInstance.settingsForm.valid).toBe(true);
  });

  it('shows the server errors when saving fails', () => {
    userService.update.mockReturnValue(throwError(() => ({ errors: { email: 'is already taken' } })));
    const fixture = setup(makeUser());

    fixture.componentInstance.submitForm();
    fixture.detectChanges();

    expect(fixture.componentInstance.isSubmitting()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('email is already taken');
  });

  it('logs out through the user service', () => {
    setup(makeUser()).componentInstance.logout();
    expect(userService.logout).toHaveBeenCalledOnce();
  });
});
