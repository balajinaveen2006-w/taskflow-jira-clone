import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LucideAngularModule, Search, X, Clock, ArrowRight } from 'lucide-angular';
import { TaskflowStoreService } from '../../../core/services/taskflow-store.service';
import { PriorityBadgeComponent } from '../priority-badge/priority-badge.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { AvatarComponent } from '../avatar/avatar.component';

@Component({
  selector: 'tf-search-drawer',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    PriorityBadgeComponent,
    StatusBadgeComponent,
    AvatarComponent,
  ],
  template: `
    @if (store.searchDrawerOpen()) {
      <div class="drawer-backdrop" (click)="close()">
        <aside class="search-drawer" (click)="$event.stopPropagation()">
          <div class="drawer-header">
            <div class="search-input-wrap">
              <lucide-icon [img]="SearchIcon" [size]="16" class="search-icon"></lucide-icon>
              <input
                type="text"
                class="search-input"
                placeholder="Search tasks by ID, title, description, or label..."
                [ngModel]="query()"
                (ngModelChange)="query.set($event)"
                autofocus
              />
              @if (query()) {
                <button type="button" class="tf-icon-btn" (click)="query.set('')">
                  <lucide-icon [img]="XIcon" [size]="14"></lucide-icon>
                </button>
              }
            </div>
            <button type="button" class="tf-icon-btn" (click)="close()" aria-label="Close search">
              <lucide-icon [img]="XIcon" [size]="18"></lucide-icon>
            </button>
          </div>

          <div class="drawer-body">
            @if (!query().trim() && store.recentlyViewedTasks().length > 0) {
              <div class="section-label">
                <lucide-icon [img]="ClockIcon" [size]="13"></lucide-icon>
                <span>Recently Viewed Tasks</span>
              </div>
              <div class="result-list" style="margin-bottom: 18px;">
                @for (task of store.recentlyViewedTasks(); track task.id) {
                  <button type="button" class="result-item" (click)="openTask(task.id)">
                    <div class="result-top">
                      <span class="mono result-id">{{ task.id }}</span>
                      <tf-status-badge [status]="task.status" />
                    </div>
                    <div class="result-title">{{ task.title }}</div>
                  </button>
                }
              </div>
            }

            <div class="section-label">
              <span>{{ query().trim() ? 'Matching Tasks (' + results().length + ')' : 'Recent Tasks' }}</span>
              <button type="button" class="view-all-link" (click)="goToAdvancedSearch()">
                Advanced Filters <lucide-icon [img]="ArrowIcon" [size]="12"></lucide-icon>
              </button>
            </div>

            @if (results().length === 0) {
              <div class="tf-empty">No matching tasks found for "{{ query() }}".</div>
            } @else {
              <div class="result-list">
                @for (task of results(); track task.id) {
                  <button type="button" class="result-item" (click)="openTask(task.id)">
                    <div class="result-top">
                      <span class="mono result-id">{{ task.id }}</span>
                      <div style="display: flex; align-items: center; gap: 6px;">
                        <tf-priority-badge [priority]="task.priority" />
                        <tf-status-badge [status]="task.status" />
                      </div>
                    </div>
                    <div class="result-title">{{ task.title }}</div>
                    <div class="result-meta">
                      <span>{{ store.getProjectById(task.projectId)?.name }}</span>
                      <tf-avatar [user]="store.getUserById(task.assigneeId)" [size]="20" />
                    </div>
                  </button>
                }
              </div>
            }
          </div>
        </aside>
      </div>
    }
  `,
  styles: [
    `
      .drawer-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(9, 30, 66, 0.45);
        z-index: 950;
        display: flex;
        justify-content: flex-start;
      }
      .search-drawer {
        width: 100%;
        max-width: 460px;
        height: 100%;
        background: var(--bg-elevated);
        border-right: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-lg);
        display: flex;
        flex-direction: column;
      }
      .drawer-header {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 16px;
        border-bottom: 1px solid var(--border-subtle);
      }
      .search-input-wrap {
        flex: 1;
        position: relative;
        display: flex;
        align-items: center;
        border: 1px solid var(--brand-primary);
        border-radius: var(--radius-sm);
        background: var(--bg-surface);
        padding: 0 8px;
      }
      .search-icon {
        color: var(--text-muted);
      }
      .search-input {
        flex: 1;
        border: none;
        outline: none;
        background: transparent;
        padding: 9px 8px;
        font-size: 13px;
      }
      .drawer-body {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
      }
      .section-label {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--text-muted);
        margin-bottom: 10px;
      }
      .view-all-link {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        border: none;
        background: transparent;
        color: var(--brand-primary);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        text-transform: none;
      }
      .result-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .result-item {
        width: 100%;
        text-align: left;
        padding: 10px 12px;
        border-radius: var(--radius-md);
        border: 1px solid var(--border-subtle);
        background: var(--bg-surface);
        cursor: pointer;
        transition: border-color var(--transition), background var(--transition);
      }
      .result-item:hover {
        border-color: var(--brand-primary);
        background: var(--bg-subtle);
      }
      .result-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 4px;
      }
      .result-id {
        font-size: 11px;
        font-weight: 600;
        color: var(--text-muted);
      }
      .result-title {
        font-size: 13px;
        font-weight: 600;
        color: var(--text-primary);
        margin-bottom: 6px;
      }
      .result-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12px;
        color: var(--text-muted);
      }
    `,
  ],
})
export class SearchDrawerComponent {
  readonly store = inject(TaskflowStoreService);
  private readonly router = inject(Router);

  readonly SearchIcon = Search;
  readonly XIcon = X;
  readonly ClockIcon = Clock;
  readonly ArrowIcon = ArrowRight;

  readonly query = signal('');

  readonly results = computed(() => {
    return this.store
      .filterAndSortTasks(this.store.tasks(), {
        search: this.query(),
        sortBy: 'smart',
      })
      .slice(0, 14);
  });

  openTask(taskId: string): void {
    this.close();
    this.store.openEditTaskModal(taskId);
  }

  goToAdvancedSearch(): void {
    const q = this.query().trim();
    this.close();
    this.router.navigate(['/tasks'], q ? { queryParams: { q } } : undefined);
  }

  close(): void {
    this.store.closeSearchDrawer();
  }
}
