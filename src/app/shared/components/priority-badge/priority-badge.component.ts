import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Flame, ArrowUp, ArrowRight, ArrowDown } from 'lucide-angular';
import { TaskPriority } from '../../../core/models/task.model';

@Component({
  selector: 'tf-priority-badge',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <span class="prio-pill" [class]="'prio-' + priority">
      <lucide-icon [img]="icon" [size]="12"></lucide-icon>
      <span>{{ label }}</span>
    </span>
  `,
  styles: [
    `
      .prio-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 600;
        text-transform: capitalize;
        white-space: nowrap;
      }
      .prio-critical {
        background: var(--danger-soft);
        color: var(--danger);
      }
      .prio-high {
        background: rgba(234, 88, 12, 0.14);
        color: #ea580c;
      }
      .prio-medium {
        background: var(--warning-soft);
        color: var(--warning);
      }
      .prio-low {
        background: var(--bg-subtle);
        color: var(--text-muted);
      }
    `,
  ],
})
export class PriorityBadgeComponent {
  @Input() priority: TaskPriority = 'medium';

  get icon() {
    switch (this.priority) {
      case 'critical':
        return Flame;
      case 'high':
        return ArrowUp;
      case 'medium':
        return ArrowRight;
      default:
        return ArrowDown;
    }
  }

  get label(): string {
    return this.priority.charAt(0).toUpperCase() + this.priority.slice(1);
  }
}
