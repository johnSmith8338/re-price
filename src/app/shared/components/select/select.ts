import { CdkOverlayOrigin, ConnectedPosition, CdkConnectedOverlay } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, signal, viewChild, viewChildren } from '@angular/core';
import { SvgIcon } from '../../directives/svg-icon';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

@Component({
  selector: 'app-select',
  imports: [CdkOverlayOrigin, SvgIcon, CdkConnectedOverlay],
  templateUrl: './select.html',
  styleUrl: './select.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Select {
  readonly options = input.required<readonly SelectOption[]>();
  readonly value = input.required<string>();

  readonly placeholder = input('Выберите значение');
  readonly label = input('Выбор значения');
  readonly disabled = input(false);

  readonly valueChange = output<string>();

  readonly opened = input(false);

  readonly isOpen = signal(false);

  private readonly trigger = viewChild(CdkOverlayOrigin);
  private readonly optionButtons = viewChildren<ElementRef<HTMLButtonElement>>('optionButton');

  readonly selectedOption = computed(() =>
    this.options().find(option => option.value === this.value())
  )

  readonly positions: ConnectedPosition[] = [
    {
      originX: 'start',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'top',
      offsetY: 6
    },
    {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetY: -6
    }
  ];

  toggle() {
    if (this.disabled()) return;

    this.isOpen.update(open => !open);
  }

  close() {
    this.isOpen.set(false);
  }

  select(option: SelectOption) {
    if (option.disabled) return;

    this.valueChange.emit(option.value);
    this.close();
    this.focusTrigger();
  }

  onTriggerKeydown(event: KeyboardEvent) {
    if (this.disabled()) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this.isOpen()) this.isOpen.set(true);
    }
  }

  onOptionsKeydown(event: KeyboardEvent): void {
    const buttons = this.optionButtons()
      .map(button => button.nativeElement)
      .filter(button => !button.disabled);

    const current = (event.target as HTMLElement)
      .closest<HTMLButtonElement>('[role="option"]');

    const currentIndex = buttons.indexOf(current!);

    let nextIndex = currentIndex;

    switch (event.key) {
      case 'ArrowDown':
        nextIndex = Math.min(currentIndex + 1, buttons.length - 1);
        break;

      case 'ArrowUp':
        nextIndex = Math.max(currentIndex - 1, 0);
        break;

      case 'Home':
        nextIndex = 0;
        break;

      case 'End':
        nextIndex = buttons.length - 1;
        break;

      case 'Enter':
      case ' ':
        event.preventDefault();
        current?.click();
        return;

      case 'Escape':
        event.preventDefault();
        this.close();
        this.focusTrigger();
        return;

      default:
        return;
    }

    event.preventDefault();
    buttons[nextIndex]?.focus();
  }

  focusTrigger() {
    this.trigger()?.elementRef.nativeElement.focus();
  }
}
