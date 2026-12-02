import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Errors } from '../../core/models/errors.model';

@Component({
  selector: 'app-list-errors',
  templateUrl: './list-errors.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListErrorsComponent {
  readonly errors = input<Errors | null>(null);

  readonly errorList = computed(() => {
    const errorList = this.errors();
    return errorList ? Object.keys(errorList.errors || {}).map(key => `${key} ${errorList.errors[key]}`) : [];
  });
}
