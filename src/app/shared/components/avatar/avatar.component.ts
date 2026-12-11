import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { User } from '../../../core/models/user.model';

@Component({
  selector: 'tf-avatar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      class="tf-avatar"
      [style.width.px]="size"
      [style.height.px]="size"
      [style.fontSize.px]="size * 0.4"
      [style.backgroundColor]="user?.avatarColor || '#64748b'"
      [title]="user ? user.name + ' (' + user.role + ')' : 'Unassigned'"
    >
      {{ user?.avatar || '?' }}
    </span>
  `,
  styles: [
    `
      .tf-avatar {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 999px;
        color: #ffffff;
        font-weight: 700;
        letter-spacing: 0.02em;
        flex-shrink: 0;
        border: 2px solid var(--bg-surface);
        user-select: none;
      }
    `,
  ],
})
export class AvatarComponent {
  @Input() user?: User | null;
  @Input() size = 28;
}
