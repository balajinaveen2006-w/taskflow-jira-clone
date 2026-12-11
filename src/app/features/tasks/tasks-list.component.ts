import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  LucideAngularModule,
  Search,
  Plus,
  Download,
  RotateCcw,
  Copy,
  Trash2,
  Edit3,
  MessageSquare,
} from 'lucide-angular';
import { TaskflowStoreService } from '../../core/services/taskflow-store.service';
import { ExportService } from '../../core/services/export.service';
import { ToastService } from '../../core/services/toast.service';
import { DueDateFilter, TaskItem, TaskPriority, TaskSortBy } from '../../core/models/task.model';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { PriorityBadgeComponent } from '../../shared/components/priority-badge/priority-badge.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'tf-tasks-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    AvatarComponent,
    PriorityBadgeComponent,
    ConfirmDialogComponent,
  ],
  template: `
    <div class="tf-page">
      <div class="tf-page-header">
        <div>
          <div class="tf-breadcrumb">
            <span>TASKFLOW</span>
            <span>/</span>
            <span>Tasks & Global Search</span>
          </div>
          <h1 class="tf-page-title">All Tasks & Filters</h1>
          <p class="tf-page-subtitle">
            Search across all projects, combine multi-field filters, sort by smart priority, or perform bulk updates.
          </p>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <button type="button" class="tf-btn tf-btn-secondary" (click)="exportFiltered()">
            <lucide-icon [img]="DownloadIcon" [size]="15"></lucide-icon>
            <span>Export CSV ({{ filteredTasks().length }})</span>
          </button>
          <button type="button" class="tf-btn tf-btn-primary" (click)="store.openCreateTaskModal()">
            <lucide-icon [img]="PlusIcon" [size]="15"></lucide-icon>
            <span>Create Task</span>
          </button>
        </div>
      </div>

      <!-- Comprehensive Filters Panel -->
      <div class="tf-card filters-panel">
        <div class="filters-grid">
          <div class="search-field">
            <lucide-icon [img]="SearchIcon" [size]="15"></lucide-icon>
            <input
              type="text"
              class="tf-input"
              style="border: none; padding-left: 6px;"
              placeholder="Search title, description, ID, or label..."
              [ngModel]="search()"
              (ngModelChange)="search.set($event)"
            />
          </div>

          <select class="tf-select" [ngModel]="projectId()" (ngModelChange)="projectId.set($event)">
            <option value="all">All Projects</option>
            @for (p of store.projects(); track p.id) {
              <option [value]="p.id">{{ p.key }} · {{ p.name }}</option>
            }
          </select>

          <select class="tf-select" [ngModel]="status()" (ngModelChange)="status.set($event)">
            <option value="all">All Statuses</option>
            @for (st of allStatuses(); track st) {
              <option [value]="st">{{ st }}</option>
            }
          </select>

          <select class="tf-select" [ngModel]="priority()" (ngModelChange)="priority.set($event)">
            <option value="all">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select class="tf-select" [ngModel]="assigneeId()" (ngModelChange)="assigneeId.set($event)">
            <option value="all">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            @for (u of store.users(); track u.id) {
              <option [value]="u.id">{{ u.name }}</option>
            }
          </select>

          <select class="tf-select" [ngModel]="dueDate()" (ngModelChange)="dueDate.set($event)">
            <option value="all">All Due Dates</option>
            <option value="overdue">Overdue</option>
            <option value="today">Due Today</option>
            <option value="week">Due Within 7 Days</option>
            <option value="upcoming">All Upcoming</option>
            <option value="none">No Due Date</option>
          </select>

          <select class="tf-select" [ngModel]="sortBy()" (ngModelChange)="sortBy.set($event)">
            <option value="smart">Sort: Smart Priority</option>
            <option value="dueDate">Sort: Due Date</option>
            <option value="priority">Sort: Priority</option>
            <option value="updatedAt">Sort: Recently Updated</option>
            <option value="title">Sort: Title (A–Z)</option>
          </select>

          <button type="button" class="tf-btn tf-btn-secondary" (click)="clearAll()">
            <lucide-icon [img]="ResetIcon" [size]="14"></lucide-icon>
            <span>Clear All</span>
          </button>
        </div>
      </div>

      <!-- Bulk Actions -->
      @if (selectedIds().length > 0) {
        <div class="tf-card bulk-banner">
          <strong>{{ selectedIds().length }} task(s) selected</strong>
          <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
            <select class="tf-select" style="width: auto;" [ngModel]="bulkStatus()" (ngModelChange)="bulkStatus.set($event)">
              <option value="">Change Status...</option>
              @for (st of allStatuses(); track st) {
                <option [value]="st">{{ st }}</option>
              }
            </select>
            <button type="button" class="tf-btn tf-btn-primary tf-btn-sm" [disabled]="!bulkStatus()" (click)="applyBulkStatus()">
              Apply
            </button>
            <button type="button" class="tf-btn tf-btn-danger tf-btn-sm" (click)="bulkDeleteConfirm.set(true)">
              Delete Selected
            </button>
            <button type="button" class="tf-btn tf-btn-ghost tf-btn-sm" (click)="selectedIds.set([])">
              Cancel
            </button>
          </div>
        </div>
      }

      <!-- Tasks Table -->
      <div class="tf-card" style="overflow: hidden;">
        @if (filteredTasks().length === 0) {
          <div class="tf-empty">
            No tasks match your current filters. Try clearing filters or create a new task.
          </div>
        } @else {
          <div class="tf-table-wrap">
            <table class="tf-table">
              <thead>
                <tr>
                  <th style="width: 34px;">
                    <input
                      type="checkbox"
                      [checked]="allSelected()"
                      (change)="toggleSelectAll($event)"
                      aria-label="Select all visible tasks"
                    />
                  </th>
                  <th>ID</th>
                  <th>Title & Labels</th>
                  <th>Project</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Assignee</th>
                  <th>Due Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (task of filteredTasks(); track task.id) {
                  <tr>
                    <td>
                      <input
                        type="checkbox"
                        [checked]="selectedIds().includes(task.id)"
                        (change)="toggleRow(task.id)"
                        aria-label="Select task row"
                      />
                    </td>
                    <td class="mono" style="font-weight: 700; white-space: nowrap;">
                      <button type="button" class="id-link" (click)="store.openEditTaskModal(task.id)">
                        {{ task.id }}
                      </button>
                    </td>
                    <td style="min-width: 240px;">
                      <div class="row-title" (click)="store.openEditTaskModal(task.id)">
                        {{ task.title }}
                      </div>
                      <div style="display: flex; gap: 4px; flex-wrap: wrap; margin-top: 4px;">
                        @for (lbl of task.labels.slice(0, 3); track lbl) {
                          <span class="tf-badge tf-badge-neutral">{{ lbl }}</span>
                        }
                        @if (task.comments.length > 0) {
                          <span class="tf-badge tf-badge-brand">
                            <lucide-icon [img]="CommentIcon" [size]="11"></lucide-icon>
                            {{ task.comments.length }}
                          </span>
                        }
                      </div>
                    </td>
                    <td>{{ store.getProjectById(task.projectId)?.key }}</td>
                    <td>
                      <select
                        class="tf-select inline-select"
                        [ngModel]="task.status"
                        (ngModelChange)="changeStatus(task, $event)"
                      >
                        @for (col of getColumnsForTask(task); track col.id) {
                          <option [value]="col.id">{{ col.title }}</option>
                        }
                      </select>
                    </td>
                    <td><tf-priority-badge [priority]="task.priority" /></td>
                    <td>
                      <div style="display: flex; align-items: center; gap: 6px; white-space: nowrap;">
                        <tf-avatar [user]="store.getUserById(task.assigneeId)" [size]="22" />
                        <span>{{ store.getUserName(task.assigneeId) }}</span>
                      </div>
                    </td>
                    <td class="mono" style="white-space: nowrap;">
                      @if (task.dueDate) {
                        <span [style.color]="store.isTaskOverdue(task) ? 'var(--danger)' : 'inherit'" [style.fontWeight]="store.isTaskOverdue(task) ? '700' : '400'">
                          {{ task.dueDate }}
                        </span>
                        @if (store.isTaskOverdue(task)) {
                          <span class="tf-badge tf-badge-danger" style="margin-left: 4px;">Overdue</span>
                        }
                      } @else {
                        <span style="color: var(--text-muted);">—</span>
                      }
                    </td>
                    <td>
                      <div style="display: flex; gap: 2px;">
                        <button type="button" class="tf-icon-btn" (click)="store.openEditTaskModal(task.id)" title="Edit">
                          <lucide-icon [img]="EditIcon" [size]="14"></lucide-icon>
                        </button>
                        <button type="button" class="tf-icon-btn" (click)="duplicate(task)" title="Duplicate">
                          <lucide-icon [img]="CopyIcon" [size]="14"></lucide-icon>
                        </button>
                        <button type="button" class="tf-icon-btn" style="color: var(--danger);" (click)="taskToDelete.set(task)" title="Delete">
                          <lucide-icon [img]="TrashIcon" [size]="14"></lucide-icon>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <tf-confirm-dialog
        [open]="taskToDelete() !== null"
        title="Delete Task"
        [message]="'Delete ' + (taskToDelete()?.id || '') + '? This cannot be undone.'"
        confirmLabel="Delete Task"
        (confirmed)="confirmDeleteSingle()"
        (cancelled)="taskToDelete.set(null)"
      />

      <tf-confirm-dialog
        [open]="bulkDeleteConfirm()"
        title="Delete Selected Tasks"
        [message]="'Delete ' + selectedIds().length + ' selected tasks?'"
        confirmLabel="Delete All Selected"
        (confirmed)="confirmBulkDelete()"
        (cancelled)="bulkDeleteConfirm.set(false)"
      />
    </div>
  `,
  styles: [
    `
      .filters-panel {
        padding: 14px;
        margin-bottom: 16px;
      }
      .filters-grid {
        display: grid;
        grid-template-columns: 1.8fr repeat(6, minmax(125px, 1fr)) auto;
        gap: 10px;
        align-items: center;
      }
      @media (max-width: 1200px) {
        .filters-grid {
          grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        }
      }
      .search-field {
        display: flex;
        align-items: center;
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-sm);
        padding-left: 10px;
        background: var(--bg-surface);
        color: var(--text-muted);
      }
      .bulk-banner {
        padding: 10px 14px;
        margin-bottom: 14px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        background: var(--brand-soft);
        border-color: var(--brand-primary);
      }
      .id-link {
        border: none;
        background: transparent;
        color: var(--brand-primary);
        font-weight: 700;
        cursor: pointer;
        padding: 0;
      }
      .row-title {
        font-weight: 600;
        cursor: pointer;
      }
      .row-title:hover {
        color: var(--brand-primary);
      }
      .inline-select {
        padding: 4px 8px;
        font-size: 12px;
        min-width: 125px;
      }
    `,
  ],
})
export class TasksListComponent implements OnInit {
  readonly store = inject(TaskflowStoreService);
  private readonly exportService = inject(ExportService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  readonly SearchIcon = Search;
  readonly PlusIcon = Plus;
  readonly DownloadIcon = Download;
  readonly ResetIcon = RotateCcw;
  readonly CopyIcon = Copy;
  readonly TrashIcon = Trash2;
  readonly EditIcon = Edit3;
  readonly CommentIcon = MessageSquare;

  readonly search = signal('');
  readonly projectId = signal('all');
  readonly status = signal('all');
  readonly priority = signal('all');
  readonly assigneeId = signal('all');
  readonly dueDate = signal<DueDateFilter>('all');
  readonly sortBy = signal<TaskSortBy>('smart');

  readonly selectedIds = signal<string[]>([]);
  readonly bulkStatus = signal('');
  readonly taskToDelete = signal<TaskItem | null>(null);
  readonly bulkDeleteConfirm = signal(false);

  readonly allStatuses = computed(() => {
    const set = new Set<string>();
    this.store.projects().forEach((p) => p.columns.forEach((c) => set.add(c.id)));
    return Array.from(set);
  });

  readonly filteredTasks = computed(() =>
    this.store.filterAndSortTasks(this.store.tasks(), {
      search: this.search(),
      projectId: this.projectId(),
      status: this.status(),
      priority: this.priority(),
      assigneeId: this.assigneeId(),
      dueDate: this.dueDate(),
      sortBy: this.sortBy(),
    })
  );

  readonly allSelected = computed(() => {
    const list = this.filteredTasks();
    return list.length > 0 && list.every((t) => this.selectedIds().includes(t.id));
  });

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap.get('q');
    if (q) this.search.set(q);
  }

  getColumnsForTask(task: TaskItem) {
    return this.store.getProjectById(task.projectId)?.columns ?? this.store.activeColumns();
  }

  changeStatus(task: TaskItem, newStatus: string): void {
    this.store.updateTask(task.id, { status: newStatus });
    this.toast.success(`Moved ${task.id} to ${newStatus}`);
  }

  duplicate(task: TaskItem): void {
    const copy = this.store.duplicateTask(task.id);
    if (copy) this.toast.success(`Duplicated as ${copy.id}`);
  }

  toggleRow(id: string): void {
    this.selectedIds.update((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
    );
  }

  toggleSelectAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.selectedIds.set(checked ? this.filteredTasks().map((t) => t.id) : []);
  }

  applyBulkStatus(): void {
    const st = this.bulkStatus();
    const ids = this.selectedIds();
    if (!st || ids.length === 0) return;
    this.store.bulkUpdateTasks(ids, { status: st });
    this.toast.success(`Updated ${ids.length} tasks to ${st}`);
    this.selectedIds.set([]);
  }

  confirmDeleteSingle(): void {
    const target = this.taskToDelete();
    if (!target) return;
    this.store.deleteTask(target.id);
    this.taskToDelete.set(null);
    this.toast.success(`Deleted ${target.id}`);
  }

  confirmBulkDelete(): void {
    const ids = this.selectedIds();
    this.store.bulkDeleteTasks(ids);
    this.bulkDeleteConfirm.set(false);
    this.toast.success(`Deleted ${ids.length} tasks`);
    this.selectedIds.set([]);
  }

  clearAll(): void {
    this.search.set('');
    this.projectId.set('all');
    this.status.set('all');
    this.priority.set('all');
    this.assigneeId.set('all');
    this.dueDate.set('all');
    this.sortBy.set('smart');
  }

  exportFiltered(): void {
    const list = this.filteredTasks();
    this.exportService.exportTasksToCsv(
      list,
      this.store.projects(),
      this.store.users(),
      'taskflow-filtered-tasks.csv'
    );
    this.toast.success(`Exported ${list.length} tasks to CSV`);
  }
}
