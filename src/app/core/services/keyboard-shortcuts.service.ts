import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ThemeService } from './theme.service';
import { ToastService } from './toast.service';

@Injectable({
  providedIn: 'root',
})
export class KeyboardShortcutsService {
  readonly shortcutsModalOpen = signal(false);

  private openNewTaskHandler: (() => void) | null = null;
  private openSearchHandler: (() => void) | null = null;
  private listenerAttached = false;

  constructor(
    private readonly router: Router,
    private readonly theme: ThemeService,
    private readonly toast: ToastService
  ) {}

  registerShellHandlers(handlers: { onNewTask: () => void; onOpenSearch: () => void }): void {
    this.openNewTaskHandler = handlers.onNewTask;
    this.openSearchHandler = handlers.onOpenSearch;

    if (!this.listenerAttached) {
      window.addEventListener('keydown', this.handleKeydown);
      this.listenerAttached = true;
    }
  }

  destroyShellHandlers(): void {
    if (this.listenerAttached) {
      window.removeEventListener('keydown', this.handleKeydown);
      this.listenerAttached = false;
    }
    this.openNewTaskHandler = null;
    this.openSearchHandler = null;
  }

  openModal(): void {
    this.shortcutsModalOpen.set(true);
  }

  closeModal(): void {
    this.shortcutsModalOpen.set(false);
  }

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName?.toLowerCase();
    const isEditable =
      tag === 'input' ||
      tag === 'textarea' ||
      tag === 'select' ||
      target?.isContentEditable;

    if (event.key === 'Escape') {
      this.shortcutsModalOpen.set(false);
      return;
    }

    if (isEditable || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    switch (event.key) {
      case '?':
        event.preventDefault();
        this.shortcutsModalOpen.update((v) => !v);
        break;
      case 'n':
      case 'N':
        event.preventDefault();
        this.openNewTaskHandler?.();
        break;
      case '/':
        event.preventDefault();
        this.openSearchHandler?.();
        break;
      case 'd':
      case 'D':
        event.preventDefault();
        this.router.navigate(['/dashboard']);
        break;
      case 'b':
      case 'B':
        event.preventDefault();
        this.router.navigate(['/board']);
        break;
      case 'c':
      case 'C':
        event.preventDefault();
        this.router.navigate(['/calendar']);
        break;
      case 't':
      case 'T':
        event.preventDefault();
        const mode = this.theme.toggleTheme();
        this.toast.info(`Switched to ${mode} mode`);
        break;
    }
  };
}
