import { Component, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  LucideAngularModule,
  Sun,
  Moon,
  RotateCcw,
  Save,
  User as UserIcon,
  Bell,
  Sliders,
} from 'lucide-angular';
import { TaskflowStoreService } from '../../core/services/taskflow-store.service';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../core/services/toast.service';
import { UserRole } from '../../core/models/user.model';
import { AppPreferences } from '../../core/models/settings.model';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';

@Component({
  selector: 'tf-settings',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    LucideAngularModule,
    ConfirmDialogComponent,
    AvatarComponent,
  ],
  template: `
    <div class="tf-page">
      <div class="tf-page-header">
        <div>
          <div class="tf-breadcrumb">
            <span>TASKFLOW</span>
            <span>/</span>
            <span>Settings</span>
          </div>
          <h1 class="tf-page-title">Workspace & Profile Settings</h1>
          <p class="tf-page-subtitle">
            Manage your user profile, light/dark appearance, notification preferences, and demo data.
          </p>
        </div>
      </div>

      <div class="settings-grid">
        <!-- User Profile Settings -->
        <section class="tf-card settings-card">
          <div class="card-head">
            <lucide-icon [img]="UserIcon" [size]="18"></lucide-icon>
            <h2>User Profile</h2>
          </div>

          <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 16px;">
            <tf-avatar [user]="auth.currentUser()" [size]="52" />
            <div>
              <strong style="font-size: 16px;">{{ auth.currentUser()?.name }}</strong>
              <div style="font-size: 12px; color: var(--text-muted);">
                {{ auth.currentUser()?.email }} · {{ auth.currentUser()?.role }}
              </div>
            </div>
          </div>

          <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" style="display: flex; flex-direction: column; gap: 12px;">
            <div class="tf-field">
              <label class="tf-label">Full Name *</label>
              <input class="tf-input" formControlName="name" />
            </div>

            <div class="tf-field">
              <label class="tf-label">Email *</label>
              <input type="email" class="tf-input" formControlName="email" />
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
              <div class="tf-field">
                <label class="tf-label">Role</label>
                <select class="tf-select" formControlName="role">
                  @for (r of roles; track r) {
                    <option [value]="r">{{ r }}</option>
                  }
                </select>
              </div>
              <div class="tf-field">
                <label class="tf-label">Job Title</label>
                <input class="tf-input" formControlName="title" />
              </div>
            </div>

            <div class="tf-field">
              <label class="tf-label">Avatar Accent</label>
              <div style="display: flex; gap: 8px;">
                @for (c of avatarPalette; track c) {
                  <button
                    type="button"
                    class="swatch"
                    [style.backgroundColor]="c"
                    [class.active]="profileForm.controls.avatarColor.value === c"
                    (click)="profileForm.controls.avatarColor.setValue(c)"
                  ></button>
                }
              </div>
            </div>

            <div style="display: flex; justify-content: flex-end; margin-top: 6px;">
              <button type="submit" class="tf-btn tf-btn-primary">
                <lucide-icon [img]="SaveIcon" [size]="15"></lucide-icon>
                <span>Save Profile</span>
              </button>
            </div>
          </form>
        </section>

        <!-- Theme & Application Preferences -->
        <section class="tf-card settings-card">
          <div class="card-head">
            <lucide-icon [img]="SlidersIcon" [size]="18"></lucide-icon>
            <h2>Appearance & Preferences</h2>
          </div>

          <div class="tf-field" style="margin-bottom: 16px;">
            <label class="tf-label">Theme Mode</label>
            <div class="theme-cards">
              <button
                type="button"
                class="theme-option"
                [class.selected]="theme.theme() === 'light'"
                (click)="setTheme('light')"
              >
                <lucide-icon [img]="SunIcon" [size]="18"></lucide-icon>
                <div>
                  <strong>Light Theme</strong>
                  <span>Default crisp Jira workspace</span>
                </div>
              </button>

              <button
                type="button"
                class="theme-option"
                [class.selected]="theme.theme() === 'dark'"
                (click)="setTheme('dark')"
              >
                <lucide-icon [img]="MoonIcon" [size]="18"></lucide-icon>
                <div>
                  <strong>Dark Theme</strong>
                  <span>Low-glare slate surface</span>
                </div>
              </button>
            </div>
          </div>

          <div class="tf-field" style="margin-bottom: 14px;">
            <label class="tf-label">Default Landing Page</label>
            <select
              class="tf-select"
              [ngModel]="store.settings().preferences.defaultRoute"
              (ngModelChange)="updatePref('defaultRoute', $event)"
            >
              <option value="/dashboard">Dashboard</option>
              <option value="/board">Kanban Board</option>
              <option value="/tasks">Tasks & Search</option>
            </select>
          </div>

          <div class="toggle-list">
            <label class="toggle-row">
              <div>
                <strong>Compact Kanban Cards</strong>
                <span>Hide description previews on board cards for higher density</span>
              </div>
              <input
                type="checkbox"
                [checked]="store.settings().preferences.compactCards"
                (change)="updatePref('compactCards', $any($event.target).checked)"
              />
            </label>

            <label class="toggle-row">
              <div>
                <strong>Confirm Before Deleting</strong>
                <span>Show confirmation modal before removing tasks or projects</span>
              </div>
              <input
                type="checkbox"
                [checked]="store.settings().preferences.confirmBeforeDelete"
                (change)="updatePref('confirmBeforeDelete', $any($event.target).checked)"
              />
            </label>
          </div>
        </section>

        <!-- Notification Preferences -->
        <section class="tf-card settings-card">
          <div class="card-head">
            <lucide-icon [img]="BellIcon" [size]="18"></lucide-icon>
            <h2>Notification Preferences</h2>
          </div>

          <div class="toggle-list">
            <label class="toggle-row">
              <div>
                <strong>Task Assignments</strong>
                <span>Notify when a task is assigned or reassigned</span>
              </div>
              <input
                type="checkbox"
                [checked]="store.settings().notifications.taskAssigned"
                (change)="updateNotif('taskAssigned', $any($event.target).checked)"
              />
            </label>

            <label class="toggle-row">
              <div>
                <strong>Upcoming Deadlines</strong>
                <span>Highlight tasks due today or within 48 hours</span>
              </div>
              <input
                type="checkbox"
                [checked]="store.settings().notifications.upcomingDeadlines"
                (change)="updateNotif('upcomingDeadlines', $any($event.target).checked)"
              />
            </label>

            <label class="toggle-row">
              <div>
                <strong>Overdue Alerts</strong>
                <span>Surface overdue task notifications</span>
              </div>
              <input
                type="checkbox"
                [checked]="store.settings().notifications.overdueAlerts"
                (change)="updateNotif('overdueAlerts', $any($event.target).checked)"
              />
            </label>

            <label class="toggle-row">
              <div>
                <strong>Board Status Updates</strong>
                <span>Notify when tasks move across workflow columns</span>
              </div>
              <input
                type="checkbox"
                [checked]="store.settings().notifications.statusUpdates"
                (change)="updateNotif('statusUpdates', $any($event.target).checked)"
              />
            </label>

            <label class="toggle-row">
              <div>
                <strong>Comments Activity</strong>
                <span>Notify when team members post task comments</span>
              </div>
              <input
                type="checkbox"
                [checked]="store.settings().notifications.commentMentions"
                (change)="updateNotif('commentMentions', $any($event.target).checked)"
              />
            </label>
          </div>
        </section>

        <!-- Demo Data Management -->
        <section class="tf-card settings-card danger-card">
          <div class="card-head">
            <lucide-icon [img]="ResetIcon" [size]="18" style="color: var(--danger);"></lucide-icon>
            <h2>Demo Data Management</h2>
          </div>
          <p style="margin: 0 0 16px; color: var(--text-secondary); font-size: 13px; line-height: 1.55;">
            All changes are persisted locally in your browser's LocalStorage. Resetting restores the
            initial sample projects, tasks, comments, activity history, and default light theme.
          </p>
          <button type="button" class="tf-btn tf-btn-danger" (click)="confirmResetOpen.set(true)">
            <lucide-icon [img]="ResetIcon" [size]="15"></lucide-icon>
            <span>Reset Demo Data</span>
          </button>
        </section>
      </div>

      <tf-confirm-dialog
        [open]="confirmResetOpen()"
        title="Reset All Demo Data"
        message="This will clear your custom projects, tasks, comments, and settings from LocalStorage and restore the original demo dataset. Continue?"
        confirmLabel="Reset Demo Data"
        (confirmed)="confirmReset()"
        (cancelled)="confirmResetOpen.set(false)"
      />
    </div>
  `,
  styles: [
    `
      .settings-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
        gap: 18px;
      }
      @media (max-width: 520px) {
        .settings-grid {
          grid-template-columns: 1fr;
        }
      }
      .settings-card {
        padding: 20px;
      }
      .card-head {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 16px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--border-subtle);
      }
      .card-head h2 {
        margin: 0;
        font-size: 16px;
      }
      .swatch {
        width: 26px;
        height: 26px;
        border-radius: 999px;
        border: none;
        cursor: pointer;
      }
      .swatch.active {
        outline: 2px solid var(--brand-primary);
        outline-offset: 2px;
      }
      .theme-cards {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      .theme-option {
        display: flex;
        align-items: center;
        gap: 10px;
        text-align: left;
        padding: 12px;
        border-radius: var(--radius-md);
        border: 1px solid var(--border-subtle);
        background: var(--bg-subtle);
        cursor: pointer;
      }
      .theme-option.selected {
        border-color: var(--brand-primary);
        background: var(--brand-soft);
      }
      .theme-option strong {
        display: block;
        font-size: 13px;
      }
      .theme-option span {
        font-size: 11px;
        color: var(--text-muted);
      }
      .toggle-list {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .toggle-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 8px 10px;
        border-radius: var(--radius-sm);
        background: var(--bg-subtle);
        cursor: pointer;
      }
      .toggle-row strong {
        display: block;
        font-size: 13px;
      }
      .toggle-row span {
        font-size: 11px;
        color: var(--text-muted);
      }
      .danger-card {
        border-color: rgba(222, 53, 11, 0.35);
      }
    `,
  ],
})
export class SettingsComponent {
  readonly store = inject(TaskflowStoreService);
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly SunIcon = Sun;
  readonly MoonIcon = Moon;
  readonly ResetIcon = RotateCcw;
  readonly SaveIcon = Save;
  readonly UserIcon = UserIcon;
  readonly BellIcon = Bell;
  readonly SlidersIcon = Sliders;

  readonly roles: UserRole[] = [
    'Project Manager',
    'Tech Lead',
    'Developer',
    'Designer',
    'QA Engineer',
    'Admin',
  ];
  readonly avatarPalette = ['#2563eb', '#7c3aed', '#059669', '#db2777', '#d97706', '#0891b2'];
  readonly confirmResetOpen = signal(false);

  readonly profileForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    role: ['Project Manager' as UserRole],
    title: [''],
    avatarColor: ['#2563eb'],
  });

  constructor() {
    effect(() => {
      const user = this.auth.currentUser();
      if (user) {
        this.profileForm.patchValue(
          {
            name: user.name,
            email: user.email,
            role: user.role,
            title: user.title ?? '',
            avatarColor: user.avatarColor,
          },
          { emitEvent: false }
        );
      }
    });
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }
    this.store.updateCurrentUserProfile(this.profileForm.getRawValue());
    this.toast.success('Profile updated');
  }

  setTheme(mode: 'light' | 'dark'): void {
    this.store.updateSettings({ theme: mode });
    this.toast.info(`Switched to ${mode} theme`);
  }

  updatePref<K extends keyof AppPreferences>(key: K, value: AppPreferences[K]): void {
    this.store.updateSettings({
      preferences: {
        ...this.store.settings().preferences,
        [key]: value,
      },
    });
    this.toast.info('Preferences saved');
  }

  updateNotif(
    key: 'taskAssigned' | 'upcomingDeadlines' | 'overdueAlerts' | 'statusUpdates' | 'commentMentions',
    value: boolean
  ): void {
    this.store.updateSettings({
      notifications: {
        ...this.store.settings().notifications,
        [key]: value,
      },
    });
  }

  confirmReset(): void {
    this.store.resetDemoData();
    this.confirmResetOpen.set(false);
    this.toast.success('Demo data restored to initial state');
  }
}
