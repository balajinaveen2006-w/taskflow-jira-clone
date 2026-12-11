import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule,
  Bell,
  CheckCheck,
  Trash2,
  AlertTriangle,
  Clock,
  UserCheck,
  MessageSquare,
  RefreshCw,
} from 'lucide-angular';
import { TaskflowStoreService } from '../../core/services/taskflow-store.service';
import { ToastService } from '../../core/services/toast.service';
import { NotificationItem, NotificationType } from '../../core/models/notification.model';
import { RelativeTimePipe } from '../../shared/pipes/relative-time.pipe';

@Component({
  selector: 'tf-notifications',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, RelativeTimePipe],
  template: `
    <div class="tf-page">
      <div class="tf-page-header">
        <div>
          <div class="tf-breadcrumb">
            <span>TASKFLOW</span>
            <span>/</span>
            <span>Notifications</span>
          </div>
          <h1 class="tf-page-title">Notifications Center</h1>
          <p class="tf-page-subtitle">
            Stay updated on task assignments, upcoming deadlines, overdue alerts, and team activity.
          </p>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <button
            type="button"
            class="tf-btn tf-btn-secondary"
            [disabled]="store.unreadNotificationCount() === 0"
            (click)="markAllRead()"
          >
            <lucide-icon [img]="CheckAllIcon" [size]="15"></lucide-icon>
            <span>Mark All Read</span>
          </button>
          <button type="button" class="tf-btn tf-btn-ghost" (click)="clearRead()">
            <lucide-icon [img]="TrashIcon" [size]="15"></lucide-icon>
            <span>Clear Read</span>
          </button>
        </div>
      </div>

      <!-- Filter Pills -->
      <div class="filter-pills">
        @for (f of filters; track f.value) {
          <button
            type="button"
            class="tf-btn tf-btn-sm"
            [class.tf-btn-primary]="activeFilter() === f.value"
            [class.tf-btn-secondary]="activeFilter() !== f.value"
            (click)="activeFilter.set(f.value)"
          >
            {{ f.label }}
          </button>
        }
      </div>

      <div class="tf-card" style="overflow: hidden;">
        @if (filteredNotifications().length === 0) {
          <div class="tf-empty">
            <lucide-icon [img]="BellIcon" [size]="28" style="opacity: 0.4; margin-bottom: 8px;"></lucide-icon>
            <div>No notifications in this category.</div>
          </div>
        } @else {
          <div class="notif-list">
            @for (n of filteredNotifications(); track n.id) {
              <div class="notif-row" [class.unread]="!n.read">
                <span class="notif-icon" [class]="'type-' + n.type">
                  <lucide-icon [img]="getIcon(n.type)" [size]="16"></lucide-icon>
                </span>

                <div class="notif-body" (click)="openNotification(n)">
                  <div class="notif-title-row">
                    <strong>{{ n.title }}</strong>
                    @if (!n.read) {
                      <span class="unread-dot"></span>
                    }
                    <span class="notif-time">{{ n.createdAt | relativeTime }}</span>
                  </div>
                  <div class="notif-msg">{{ n.message }}</div>
                </div>

                <div class="notif-actions">
                  <button
                    type="button"
                    class="tf-btn tf-btn-ghost tf-btn-sm"
                    (click)="store.markNotificationRead(n.id, !n.read)"
                  >
                    {{ n.read ? 'Mark Unread' : 'Mark Read' }}
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .filter-pills {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 16px;
      }
      .notif-list {
        display: flex;
        flex-direction: column;
      }
      .notif-row {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 14px 18px;
        border-bottom: 1px solid var(--border-subtle);
        transition: background var(--transition);
      }
      .notif-row:last-child {
        border-bottom: none;
      }
      .notif-row.unread {
        background: var(--brand-soft);
      }
      .notif-row:hover {
        background: var(--bg-subtle);
      }
      .notif-icon {
        width: 34px;
        height: 34px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .type-overdue {
        background: var(--danger-soft);
        color: var(--danger);
      }
      .type-deadline {
        background: var(--warning-soft);
        color: var(--warning);
      }
      .type-assigned {
        background: var(--brand-soft);
        color: var(--brand-soft-text);
      }
      .type-comment {
        background: var(--purple-soft);
        color: var(--purple);
      }
      .type-update {
        background: var(--success-soft);
        color: var(--success);
      }
      .notif-body {
        flex: 1;
        min-width: 0;
        cursor: pointer;
      }
      .notif-title-row {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 3px;
      }
      .unread-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
        background: var(--brand-primary);
      }
      .notif-time {
        font-size: 11px;
        color: var(--text-muted);
        margin-left: auto;
      }
      .notif-msg {
        font-size: 13px;
        color: var(--text-secondary);
      }
    `,
  ],
})
export class NotificationsComponent {
  readonly store = inject(TaskflowStoreService);
  private readonly toast = inject(ToastService);

  readonly BellIcon = Bell;
  readonly CheckAllIcon = CheckCheck;
  readonly TrashIcon = Trash2;

  readonly activeFilter = signal<'all' | 'unread' | NotificationType>('all');
  readonly filters: Array<{ value: 'all' | 'unread' | NotificationType; label: string }> = [
    { value: 'all', label: 'All' },
    { value: 'unread', label: 'Unread' },
    { value: 'assigned', label: 'Assigned' },
    { value: 'deadline', label: 'Deadlines' },
    { value: 'overdue', label: 'Overdue' },
    { value: 'update', label: 'Updates' },
  ];

  readonly filteredNotifications = computed(() => {
    const f = this.activeFilter();
    return this.store.notifications().filter((n) => {
      if (f === 'all') return true;
      if (f === 'unread') return !n.read;
      return n.type === f;
    });
  });

  getIcon(type: NotificationType) {
    switch (type) {
      case 'overdue':
        return AlertTriangle;
      case 'deadline':
        return Clock;
      case 'assigned':
        return UserCheck;
      case 'comment':
        return MessageSquare;
      default:
        return RefreshCw;
    }
  }

  openNotification(n: NotificationItem): void {
    this.store.markNotificationRead(n.id, true);
    if (n.taskId) {
      this.store.openEditTaskModal(n.taskId);
    }
  }

  markAllRead(): void {
    this.store.markAllNotificationsRead();
    this.toast.success('Marked all notifications as read');
  }

  clearRead(): void {
    this.store.clearReadNotifications();
    this.toast.info('Cleared read notifications');
  }
}
