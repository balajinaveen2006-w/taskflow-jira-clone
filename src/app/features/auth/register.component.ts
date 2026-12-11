import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule, UserPlus, ArrowLeft, Sun, Moon } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { TaskflowStoreService } from '../../core/services/taskflow-store.service';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../core/services/toast.service';
import { UserRole } from '../../core/models/user.model';

@Component({
  selector: 'tf-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="auth-shell">
      <button type="button" class="auth-theme-btn tf-btn tf-btn-secondary tf-btn-sm" (click)="theme.toggleTheme()">
        <lucide-icon [img]="theme.theme() === 'dark' ? SunIcon : MoonIcon" [size]="15"></lucide-icon>
        <span>{{ theme.theme() === 'dark' ? 'Light' : 'Dark' }}</span>
      </button>

      <div class="register-card tf-card">
        <a routerLink="/login" class="back-link">
          <lucide-icon [img]="BackIcon" [size]="14"></lucide-icon>
          Back to Sign In
        </a>

        <h2 style="margin: 12px 0 4px; font-size: 22px;">Create Demo Account</h2>
        <p style="margin: 0 0 18px; color: var(--text-muted); font-size: 13px;">
          Register a local workspace member (persisted in LocalStorage for demo purposes).
        </p>

        @if (errorMessage()) {
          <div class="auth-error">{{ errorMessage() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" style="display: flex; flex-direction: column; gap: 14px;">
          <div class="tf-field">
            <label class="tf-label">Full Name *</label>
            <input class="tf-input" formControlName="name" placeholder="e.g. Jordan Lee" />
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <span class="tf-error-text">Full name is required (min 2 chars).</span>
            }
          </div>

          <div class="tf-field">
            <label class="tf-label">Work Email *</label>
            <input type="email" class="tf-input" formControlName="email" placeholder="jordan@company.com" />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <span class="tf-error-text">Please provide a valid email address.</span>
            }
          </div>

          <div class="tf-field">
            <label class="tf-label">Role *</label>
            <select class="tf-select" formControlName="role">
              @for (r of roles; track r) {
                <option [value]="r">{{ r }}</option>
              }
            </select>
          </div>

          <div class="tf-field">
            <label class="tf-label">Password *</label>
            <input type="password" class="tf-input" formControlName="password" placeholder="Min 6 characters" />
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <span class="tf-error-text">Password must be at least 6 characters.</span>
            }
          </div>

          <button type="submit" class="tf-btn tf-btn-primary" style="width: 100%; padding: 10px;">
            <lucide-icon [img]="RegisterIcon" [size]="16"></lucide-icon>
            <span>Create Account & Enter Workspace</span>
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [
    `
      .auth-shell {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        background: var(--bg-app);
        position: relative;
      }
      .auth-theme-btn {
        position: absolute;
        top: 18px;
        right: 18px;
      }
      .register-card {
        width: 100%;
        max-width: 460px;
        padding: 30px;
      }
      .back-link {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        font-weight: 600;
        color: var(--brand-primary);
      }
      .auth-error {
        padding: 10px 12px;
        border-radius: var(--radius-sm);
        background: var(--danger-soft);
        color: var(--danger);
        font-size: 13px;
        margin-bottom: 14px;
      }
    `,
  ],
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly store = inject(TaskflowStoreService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly theme = inject(ThemeService);

  readonly RegisterIcon = UserPlus;
  readonly BackIcon = ArrowLeft;
  readonly SunIcon = Sun;
  readonly MoonIcon = Moon;

  readonly errorMessage = signal('');
  readonly roles: UserRole[] = [
    'Developer',
    'Project Manager',
    'Tech Lead',
    'Designer',
    'QA Engineer',
  ];

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    role: ['Developer' as UserRole, Validators.required],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  submit(): void {
    this.errorMessage.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const res = this.auth.register(this.form.getRawValue());
    if (!res.ok) {
      this.errorMessage.set(res.error ?? 'Could not create account.');
      return;
    }

    this.store.syncUsersFromStorage();
    this.toast.success(`Account created! Welcome, ${res.user?.name}.`);
    this.router.navigate(['/dashboard']);
  }
}
