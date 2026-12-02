import { DestroyRef, Directive, inject, input, OnInit, signal, TemplateRef, ViewContainerRef } from '@angular/core';
import { UserService } from './services/user.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Directive({
  selector: '[ifAuthenticated]',
  standalone: true,
})
export class IfAuthenticatedDirective<T> implements OnInit {
  private templateRef = inject<TemplateRef<T>>(TemplateRef);
  private userService = inject(UserService);
  private viewContainer = inject(ViewContainerRef);

  destroyRef = inject(DestroyRef);

  readonly ifAuthenticated = input(false);
  hasView = signal(false);

  ngOnInit() {
    this.userService.isAuthenticated.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((isAuthenticated: boolean) => {
      const authRequired = isAuthenticated && this.ifAuthenticated();
      const unauthRequired = !isAuthenticated && !this.ifAuthenticated();

      if ((authRequired || unauthRequired) && !this.hasView()) {
        this.viewContainer.createEmbeddedView(this.templateRef);
        this.hasView.set(true);
      } else if (this.hasView()) {
        this.viewContainer.clear();
        this.hasView.set(false);
      }
    });
  }
}
