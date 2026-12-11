import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, AlertTriangle, X } from 'lucide-angular';

@Component({
  selector: 'tf-confirm-dialog',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    @if (open) {
      <div class="tf-modal-backdrop" (click)="cancelled.emit()">
        <div class="tf-modal confirm-modal" (click)="$event.stopPropagation()">
          <div class="tf-modal-header">
            <div class="confirm-title-wrap">
              <span class="confirm-icon" [class.danger]="variant === 'danger'">
                <lucide-icon [img]="AlertIcon" [size]="18"></lucide-icon>
              </span>
              <h3 style="margin: 0; font-size: 16px;">{{ title }}</h3>
            </div>
            <button type="button" class="tf-icon-btn" (click)="cancelled.emit()">
              <lucide-icon [img]="XIcon" [size]="16"></lucide-icon>
            </button>
          </div>
          <div class="tf-modal-body">
            <p style="margin: 0; color: var(--text-secondary); line-height: 1.55;">
              {{ message }}
            </p>
          </div>
          <div class="tf-modal-footer">
            <button type="button" class="tf-btn tf-btn-secondary" (click)="cancelled.emit()">
              {{ cancelLabel }}
            </button>
            <button
              type="button"
              class="tf-btn"
              [class.tf-btn-danger]="variant === 'danger'"
              [class.tf-btn-primary]="variant !== 'danger'"
              (click)="confirmed.emit()"
            >
              {{ confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .confirm-modal {
        max-width: 440px;
      }
      .confirm-title-wrap {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .confirm-icon {
        width: 32px;
        height: 32px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: var(--warning-soft);
        color: var(--warning);
      }
      .confirm-icon.danger {
        background: var(--danger-soft);
        color: var(--danger);
      }
    `,
  ],
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() title = 'Confirm Action';
  @Input() message = 'Are you sure you want to continue?';
  @Input() confirmLabel = 'Confirm';
  @Input() cancelLabel = 'Cancel';
  @Input() variant: 'danger' | 'primary' = 'danger';

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  readonly AlertIcon = AlertTriangle;
  readonly XIcon = X;
}
