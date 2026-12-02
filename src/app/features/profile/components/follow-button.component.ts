import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, output, input } from '@angular/core';
import { Router } from '@angular/router';
import { switchMap } from 'rxjs/operators';
import { EMPTY } from 'rxjs';
import { ProfileService } from '../services/profile.service';
import { UserService } from '../../../core/auth/services/user.service';
import { Profile } from '../models/profile.model';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-follow-button',
  template: `
    <button
      class="btn btn-sm action-btn"
      [class]="{
        disabled: isSubmitting(),
        'btn-outline-secondary': !profile().following,
        'btn-secondary': profile().following,
      }"
      (click)="toggleFollowing()"
    >
      <i class="ion-plus-round"></i>
      &nbsp;
      {{ profile().following ? 'Unfollow' : 'Follow' }} {{ profile().username }}
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FollowButtonComponent {
  private readonly profileService = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);

  readonly profile = input.required<Profile>();
  readonly toggle = output<Profile>();
  isSubmitting = signal(false);
  destroyRef = inject(DestroyRef);

  toggleFollowing(): void {
    this.isSubmitting.set(true);

    this.userService.isAuthenticated
      .pipe(
        switchMap((isAuthenticated: boolean) => {
          if (!isAuthenticated) {
            void this.router.navigate(['/login']);
            return EMPTY;
          }

          const profile = this.profile();
          if (!profile.following) {
            return this.profileService.follow(profile.username);
          } else {
            return this.profileService.unfollow(profile.username);
          }
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: profile => {
          this.isSubmitting.set(false);
          this.toggle.emit(profile);
        },
        error: () => {
          this.isSubmitting.set(false);
        },
      });
  }
}
