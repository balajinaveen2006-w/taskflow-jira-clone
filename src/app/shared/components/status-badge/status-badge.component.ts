import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'tf-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="status-pill" [class]="statusClass">
      <span class="status-dot"></span>
      {{ status }}
    </span>
  `,
  styles: [
    `
      .status-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 2px 9px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.02em;
        white-space: nowrap;
      }
      .status-dot {
        width: 6px;
        height: 6px;
        border-radius: 999px;
        background: currentColor;
      }
      .st-backlog {
        background: var(--bg-subtle);
        color: var(--text-muted);
      }
      .st-todo {
        background: var(--brand-soft);
        color: var(--brand-soft-text);
      }
      .st-progress {
        background: var(--warning-soft);
        color: var(--warning);
      }
      .st-review {
        background: var(--purple-soft);
        color: var(--purple);
      }
      .st-done {
        background: var(--success-soft);
        color: var(--success);
      }
    `,
  ],
})
export class StatusBadgeComponent {
  @Input() status = 'TO DO';

  get statusClass(): string {
    const s = (this.status || '').toUpperCase();
    if (s === 'BACKLOG') return 'st-backlog';
    if (s === 'TO DO') return 'st-todo';
    if (s === 'IN PROGRESS') return 'st-progress';
    if (s === 'IN REVIEW') return 'st-review';
    if (s === 'DONE') return 'st-done';
    return 'st-todo';
  }
}
