import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Keyboard, X } from 'lucide-angular';
import { KeyboardShortcutsService } from '../../../core/services/keyboard-shortcuts.service';

@Component({
  selector: 'tf-shortcuts-modal',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    @if (shortcuts.shortcutsModalOpen()) {
      <div class="tf-modal-backdrop" (click)="shortcuts.closeModal()">
        <div class="tf-modal shortcuts-modal" (click)="$event.stopPropagation()">
          <div class="tf-modal-header">
            <div style="display: flex; align-items: center; gap: 10px;">
              <lucide-icon [img]="KeyboardIcon" [size]="18"></lucide-icon>
              <h3 style="margin: 0; font-size: 16px;">Keyboard Shortcuts</h3>
            </div>
            <button type="button" class="tf-icon-btn" (click)="shortcuts.closeModal()">
              <lucide-icon [img]="XIcon" [size]="16"></lucide-icon>
            </button>
          </div>
          <div class="tf-modal-body">
            <div class="shortcut-list">
              @for (item of items; track item.key) {
                <div class="shortcut-row">
                  <span>{{ item.description }}</span>
                  <kbd class="shortcut-kbd">{{ item.key }}</kbd>
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .shortcuts-modal {
        max-width: 440px;
      }
      .shortcut-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .shortcut-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 10px;
        border-radius: var(--radius-sm);
        background: var(--bg-subtle);
        font-size: 13px;
      }
      .shortcut-kbd {
        padding: 3px 8px;
        border-radius: 5px;
        background: var(--bg-surface);
        border: 1px solid var(--border-strong);
        font-family: 'JetBrains Mono', monospace;
        font-size: 12px;
        font-weight: 600;
      }
    `,
  ],
})
export class ShortcutsModalComponent {
  readonly shortcuts = inject(KeyboardShortcutsService);
  readonly KeyboardIcon = Keyboard;
  readonly XIcon = X;

  readonly items = [
    { key: 'N', description: 'Create a new task' },
    { key: '/', description: 'Open global search drawer' },
    { key: 'D', description: 'Go to Dashboard' },
    { key: 'B', description: 'Go to Kanban Board' },
    { key: 'C', description: 'Go to Calendar View' },
    { key: 'T', description: 'Toggle Light / Dark theme' },
    { key: '?', description: 'Toggle keyboard shortcuts dialog' },
    { key: 'Esc', description: 'Close active dialog or drawer' },
  ];
}
