import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-angular';
import { ToastService, ToastVariant } from '../../../core/services/toast.service';

@Component({
  selector: 'tf-toast-container',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast-item" [class]="'toast-' + toast.variant">
          <lucide-icon [img]="getIcon(toast.variant)" [size]="16"></lucide-icon>
          <span class="toast-msg">{{ toast.message }}</span>
          <button
            type="button"
            class="toast-close"
            (click)="toastService.dismiss(toast.id)"
            aria-label="Dismiss notification"
          >
            <lucide-icon [img]="XIcon" [size]="14"></lucide-icon>
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        bottom: 20px;
        right: 20px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        z-index: 1500;
        max-width: 360px;
      }
      .toast-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 11px 14px;
        border-radius: var(--radius-md);
        background: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-md);
        font-size: 13px;
        font-weight: 500;
        animation: tfScaleIn 150ms ease-out;
      }
      .toast-success {
        border-left: 4px solid var(--success);
      }
      .toast-info {
        border-left: 4px solid var(--brand-primary);
      }
      .toast-warning {
        border-left: 4px solid var(--warning);
      }
      .toast-error {
        border-left: 4px solid var(--danger);
      }
      .toast-msg {
        flex: 1;
      }
      .toast-close {
        border: none;
        background: transparent;
        color: var(--text-muted);
        cursor: pointer;
        padding: 2px;
        display: inline-flex;
      }
    `,
  ],
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
  readonly XIcon = X;

  getIcon(variant: ToastVariant) {
    switch (variant) {
      case 'success':
        return CheckCircle2;
      case 'warning':
        return AlertTriangle;
      case 'error':
        return XCircle;
      default:
        return Info;
    }
  }
}
