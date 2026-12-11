import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucideAngularModule, LogIn, Sparkles, ShieldAlert, Sun, Moon } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../core/services/toast.service';
import { TaskflowStoreService } from '../../core/services/taskflow-store.service';

@Component({
  selector: 'tf-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="auth-shell">
      <button type="button" class="auth-theme-btn tf-btn tf-btn-secondary tf-btn-sm" (click)="theme.toggleTheme()">
        <lucide-icon [img]="theme.theme() === 'dark' ? SunIcon : MoonIcon" [size]="15"></lucide-icon>
        <span>{{ theme.theme() === 'dark' ? 'Light' : 'Dark' }}</span>
      </button>

      <div class="auth-container">
        <div class="auth-hero">
          <div class="auth-logo">
            <svg width="34" height="34" viewBox="0 0 28 28" fill="none">
              <rect width="28" height="28" rx="7" fill="white" fill-opacity="0.2" />
              <path d="M7 9.5L13 15.5L21 7.5" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M7 16.5L13 21.5L21 14" stroke="#93C5FD" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <div>
              <div style="font-size: 18px; font-weight: 800; letter-spacing: 0.04em;">TASKFLOW</div>
              <div style="font-size: 12px; opacity: 0.85;">Smart Project Management</div>
            </div>
          </div>

          <h1>Plan sprints, balance team workload, and ship on time.</h1>
          <p>
            A Jira-inspired Angular workspace featuring interactive CDK Kanban boards, analytics charts,
            calendar scheduling, CSV exports, and full LocalStorage persistence.
          </p>

          <div class="demo-notice">
            <lucide-icon [img]="ShieldIcon" [size]="16"></lucide-icon>
            <div>
              <strong>Demo Authentication Notice:</strong> Uses client-side demo accounts and LocalStorage for assessment demonstration (not production security).
            </div>
          </div>
        </div>

        <div class="auth-card tf-card">
          <h2 style="margin: 0 0 4px; font-size: 22px;">Welcome back</h2>
          <p style="margin: 0 0 20px; color: var(--text-muted); font-size: 13px;">
            Sign in to access your projects and Kanban boards.
          </p>

          @if (errorMessage()) {
            <div class="auth-error">{{ errorMessage() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" style="display: flex; flex-direction: column; gap: 14px;">
            <div class="tf-field">
              <label class="tf-label">Email Address *</label>
              <input
                type="email"
                class="tf-input"
                formControlName="email"
                placeholder="alex.morgan@taskflow.dev"
              />
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <span class="tf-error-text">Please enter a valid email address.</span>
              }
            </div>

            <div class="tf-field">
              <label class="tf-label">Password *</label>
              <input
                type="password"
                class="tf-input"
                formControlName="password"
                placeholder="Enter password (min 6 chars)"
              />
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <span class="tf-error-text">Password must be at least 6 characters.</span>
              }
            </div>

            <button type="submit" class="tf-btn tf-btn-primary" style="width: 100%; padding: 10px;">
              <lucide-icon [img]="LoginIcon" [size]="16"></lucide-icon>
              <span>Sign In</span>
            </button>
          </form>

          <div class="demo-box">
            <div class="demo-box-header">
              <span>Demo Account Credentials</span>
              <button type="button" class="tf-btn tf-btn-secondary tf-btn-sm" (click)="fillDemo()">
                Fill Credentials
              </button>
            </div>
            <div class="mono" style="font-size: 12px; color: var(--text-secondary);">
              Email: alex.morgan&#64;taskflow.dev<br />
              Password: demo1234
            </div>
            <button
              type="button"
              class="tf-btn tf-btn-secondary"
              style="width: 100%; margin-top: 10px;"
              (click)="quickDemoLogin()"
            >
              <lucide-icon [img]="SparklesIcon" [size]="15"></lucide-icon>
              <span>One-Click Demo Login (Alex Morgan)</span>
            </button>
          </div>

          <p style="margin: 18px 0 0; text-align: center; font-size: 13px; color: var(--text-muted);">
            New to TASKFLOW?
            <a routerLink="/register" style="color: var(--brand-primary); font-weight: 600;">Create an account</a>
          </p>
        </div>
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
      .auth-container {
        width: 100%;
        max-width: 960px;
        display: grid;
        grid-template-columns: 1.05fr 1fr;
        gap: 24px;
        align-items: stretch;
      }
      @media (max-width: 820px) {
        .auth-container {
          grid-template-columns: 1fr;
        }
      }
      .auth-hero {
        background: linear-gradient(145deg, #0747a6, #0052cc 55%, #2563eb);
        color: #fff;
        border-radius: var(--radius-lg);
        padding: 32px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 18px;
      }
      .auth-logo {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .auth-hero h1 {
        margin: 0;
        font-size: 28px;
        line-height: 1.25;
      }
      .auth-hero p {
        margin: 0;
        opacity: 0.9;
        line-height: 1.6;
      }
      .demo-notice {
        display: flex;
        gap: 10px;
        align-items: flex-start;
        padding: 12px;
        border-radius: var(--radius-md);
        background: rgba(255, 255, 255, 0.14);
        font-size: 12px;
        line-height: 1.45;
      }
      .auth-card {
        padding: 32px;
      }
      .auth-error {
        padding: 10px 12px;
        border-radius: var(--radius-sm);
        background: var(--danger-soft);
        color: var(--danger);
        font-size: 13px;
        margin-bottom: 14px;
      }
      .demo-box {
        margin-top: 18px;
        padding: 14px;
        border-radius: var(--radius-md);
        background: var(--bg-subtle);
        border: 1px solid var(--border-subtle);
      }
      .demo-box-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12px;
        font-weight: 700;
        margin-bottom: 6px;
      }
    `,
  ],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly store = inject(TaskflowStoreService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  readonly theme = inject(ThemeService);

  readonly LoginIcon = LogIn;
  readonly SparklesIcon = Sparkles;
  readonly ShieldIcon = ShieldAlert;
  readonly SunIcon = Sun;
  readonly MoonIcon = Moon;

  readonly errorMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  fillDemo(): void {
    this.form.patchValue({
      email: 'alex.morgan@taskflow.dev',
      password: 'demo1234',
    });
  }

  quickDemoLogin(): void {
    this.auth.loginAsDemoUser('user-1');
    this.toast.success('Signed in as Demo User (Alex Morgan)');
    this.navigateAfterLogin();
  }

  submit(): void {
    this.errorMessage.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const res = this.auth.login(this.form.getRawValue());
    if (!res.ok) {
      this.errorMessage.set(res.error ?? 'Authentication failed.');
      return;
    }

    this.toast.success(`Welcome back, ${this.auth.currentUser()?.name}!`);
    this.navigateAfterLogin();
  }

  private navigateAfterLogin(): void {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    const fallback = this.store.settings().preferences.defaultRoute || '/dashboard';
    this.router.navigateByUrl(returnUrl || fallback);
  }
}
