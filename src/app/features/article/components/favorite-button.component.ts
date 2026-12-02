import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, output, input } from '@angular/core';
import { Router } from '@angular/router';
import { EMPTY, switchMap } from 'rxjs';
import { ArticlesService } from '../services/articles.service';
import { UserService } from '../../../core/auth/services/user.service';
import { Article } from '../models/article.model';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-favorite-button',
  template: `
    <button
      class="btn btn-sm"
      [class]="{
        disabled: isSubmitting(),
        'btn-outline-primary': !article().favorited,
        'btn-primary': article().favorited,
      }"
      (click)="toggleFavorite()"
    >
      <i class="ion-heart"></i> <ng-content></ng-content>
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoriteButtonComponent {
  private readonly articleService = inject(ArticlesService);
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);

  destroyRef = inject(DestroyRef);
  isSubmitting = signal(false);

  readonly article = input.required<Article>();
  readonly toggle = output<boolean>();

  toggleFavorite(): void {
    this.isSubmitting.set(true);

    this.userService.isAuthenticated
      .pipe(
        switchMap(authenticated => {
          if (!authenticated) {
            void this.router.navigate(['/register']);
            return EMPTY;
          }

          const article = this.article();
          if (!article.favorited) {
            return this.articleService.favorite(article.slug);
          } else {
            return this.articleService.unfavorite(article.slug);
          }
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.toggle.emit(!this.article().favorited);
        },
        error: () => {
          this.isSubmitting.set(false);
        },
      });
  }
}
