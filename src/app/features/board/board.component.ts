import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  CdkDragDrop,
  DragDropModule,
  moveItemInArray,
  transferArrayItem,
} from '@angular/cdk/drag-drop';
import {
  LucideAngularModule,
  Plus,
  Search,
  SlidersHorizontal,
  MessageSquare,
  Paperclip,
  Calendar,
  CheckSquare,
  Bug,
  Bookmark,
  Columns3,
  Trash2,
  X,
  ArrowUp,
  ArrowDown,
  Download,
} from 'lucide-angular';
import { TaskflowStoreService } from '../../core/services/taskflow-store.service';
import { AuthService } from '../../core/services/auth.service';
import { ExportService } from '../../core/services/export.service';
import { ToastService } from '../../core/services/toast.service';
import { KanbanColumn } from '../../core/models/project.model';
import { DueDateFilter, TaskItem, TaskPriority, TaskType } from '../../core/models/task.model';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { PriorityBadgeComponent } from '../../shared/components/priority-badge/priority-badge.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'tf-board',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DragDropModule,
    LucideAngularModule,
    AvatarComponent,
    PriorityBadgeComponent,
    ConfirmDialogComponent,
  ],
  templateUrl: './board.component.html',
  styleUrl: './board.component.css',
})
export class BoardComponent {
  readonly store = inject(TaskflowStoreService);
  readonly auth = inject(AuthService);
  private readonly exportService = inject(ExportService);
  private readonly toast = inject(ToastService);

  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly SlidersIcon = SlidersHorizontal;
  readonly CommentIcon = MessageSquare;
  readonly ClipIcon = Paperclip;
  readonly CalendarIcon = Calendar;
  readonly ColumnsIcon = Columns3;
  readonly TrashIcon = Trash2;
  readonly XIcon = X;
  readonly UpIcon = ArrowUp;
  readonly DownIcon = ArrowDown;
  readonly DownloadIcon = Download;

  // Board filters
  readonly search = signal('');
  readonly selectedAssigneeIds = signal<string[]>([]);
  readonly onlyMyTasks = signal(false);
  readonly priorityFilter = signal<string>('all');
  readonly dueDateFilter = signal<DueDateFilter>('all');
  readonly boardSort = signal<'position' | 'smart' | 'dueDate' | 'priority'>('position');

  // Bulk selection
  readonly selectedTaskIds = signal<string[]>([]);
  readonly bulkStatus = signal('');
  readonly bulkPriority = signal<TaskPriority>('high');
  readonly confirmBulkDeleteOpen = signal(false);

  // Customize Columns modal
  readonly columnsModalOpen = signal(false);
  readonly editableColumns = signal<KanbanColumn[]>([]);
  readonly newColumnTitle = signal('');
  readonly newColumnColor = signal('#0891b2');

  readonly activeProject = computed(() => this.store.activeProject());
  readonly columns = computed(() => this.store.activeColumns());

  readonly projectTasks = computed(() => {
    const project = this.activeProject();
    if (!project) return [];
    const raw = this.store.tasks().filter((t) => t.projectId === project.id);

    const assignees = this.selectedAssigneeIds();
    const q = this.search().trim().toLowerCase();
    const prio = this.priorityFilter();
    const due = this.dueDateFilter();
    const onlyMe = this.onlyMyTasks();
    const meId = this.auth.currentUser()?.id;

    return raw.filter((task) => {
      if (q) {
        const hay = `${task.id} ${task.title} ${task.description} ${task.labels.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (assignees.length > 0 && (!task.assigneeId || !assignees.includes(task.assigneeId))) {
        return false;
      }
      if (onlyMe && meId && task.assigneeId !== meId) {
        return false;
      }
      if (prio !== 'all' && task.priority !== prio) {
        return false;
      }
      if (due !== 'all') {
        if (due === 'overdue' && !this.store.isTaskOverdue(task)) return false;
        if (due === 'today' && !this.store.isTaskDueToday(task)) return false;
        if (due === 'week' && !this.store.isTaskDueWithinDays(task, 7)) return false;
      }
      return true;
    });
  });

  readonly tasksByColumn = computed(() => {
    const map = new Map<string, TaskItem[]>();
    for (const col of this.columns()) {
      map.set(col.id, []);
    }

    const sortMode = this.boardSort();
    const prioRank: Record<TaskPriority, number> = { critical: 4, high: 3, medium: 2, low: 1 };

    for (const task of this.projectTasks()) {
      const list = map.get(task.status) ?? map.get(this.columns()[0]?.id ?? 'BACKLOG');
      if (list) list.push(task);
    }

    for (const [, list] of map) {
      list.sort((a, b) => {
        if (sortMode === 'smart') {
          return this.store.getSmartPriorityScore(b) - this.store.getSmartPriorityScore(a);
        }
        if (sortMode === 'priority') {
          return prioRank[b.priority] - prioRank[a.priority];
        }
        if (sortMode === 'dueDate') {
          return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
        }
        return a.listPosition - b.listPosition;
      });
    }
    return map;
  });

  readonly hasActiveFilters = computed(
    () =>
      Boolean(this.search().trim()) ||
      this.selectedAssigneeIds().length > 0 ||
      this.onlyMyTasks() ||
      this.priorityFilter() !== 'all' ||
      this.dueDateFilter() !== 'all'
  );

  getColumnTasks(columnId: string): TaskItem[] {
    return this.tasksByColumn().get(columnId) ?? [];
  }

  toggleAssigneeFilter(userId: string): void {
    this.selectedAssigneeIds.update((list) =>
      list.includes(userId) ? list.filter((id) => id !== userId) : [...list, userId]
    );
  }

  clearFilters(): void {
    this.search.set('');
    this.selectedAssigneeIds.set([]);
    this.onlyMyTasks.set(false);
    this.priorityFilter.set('all');
    this.dueDateFilter.set('all');
  }

  onDrop(event: CdkDragDrop<TaskItem[]>, targetStatus: string): void {
    const movedTask = event.item.data as TaskItem;
    if (!movedTask) return;

    if (event.previousContainer === event.container) {
      const list = [...event.container.data];
      moveItemInArray(list, event.previousIndex, event.currentIndex);
      this.store.moveTaskOnBoard(
        movedTask.id,
        targetStatus,
        list.map((t) => t.id)
      );
    } else {
      const prev = [...event.previousContainer.data];
      const next = [...event.container.data];
      transferArrayItem(prev, next, event.previousIndex, event.currentIndex);
      this.store.moveTaskOnBoard(
        movedTask.id,
        targetStatus,
        next.map((t) => t.id)
      );
      this.toast.success(`Moved ${movedTask.id} to ${targetStatus}`);
    }
  }

  getTypeIcon(type: TaskType) {
    if (type === 'bug') return Bug;
    if (type === 'story') return Bookmark;
    return CheckSquare;
  }

  // Bulk selection helpers
  isSelected(taskId: string): boolean {
    return this.selectedTaskIds().includes(taskId);
  }

  toggleSelection(taskId: string, event: Event): void {
    event.stopPropagation();
    this.selectedTaskIds.update((list) =>
      list.includes(taskId) ? list.filter((id) => id !== taskId) : [...list, taskId]
    );
  }

  clearSelection(): void {
    this.selectedTaskIds.set([]);
  }

  applyBulkStatus(): void {
    const st = this.bulkStatus();
    const ids = this.selectedTaskIds();
    if (!st || ids.length === 0) return;
    this.store.bulkUpdateTasks(ids, { status: st });
    this.toast.success(`Moved ${ids.length} task(s) to ${st}`);
    this.clearSelection();
  }

  applyBulkPriority(): void {
    const prio = this.bulkPriority();
    const ids = this.selectedTaskIds();
    if (ids.length === 0) return;
    this.store.bulkUpdateTasks(ids, { priority: prio });
    this.toast.success(`Updated priority for ${ids.length} task(s)`);
    this.clearSelection();
  }

  confirmBulkDelete(): void {
    const ids = this.selectedTaskIds();
    if (ids.length === 0) return;
    this.store.bulkDeleteTasks(ids);
    this.confirmBulkDeleteOpen.set(false);
    this.toast.success(`Deleted ${ids.length} task(s)`);
    this.clearSelection();
  }

  // Customize Columns
  openColumnsModal(): void {
    this.editableColumns.set(this.columns().map((c) => ({ ...c })));
    this.columnsModalOpen.set(true);
  }

  addColumn(): void {
    const title = this.newColumnTitle().trim().toUpperCase();
    if (!title) return;
    if (this.editableColumns().some((c) => c.id === title)) {
      this.toast.warning(`Column "${title}" already exists.`);
      return;
    }
    this.editableColumns.update((cols) => [
      ...cols,
      {
        id: title,
        title,
        color: this.newColumnColor(),
        order: cols.length,
        wipLimit: 0,
      },
    ]);
    this.newColumnTitle.set('');
  }

  moveColumn(index: number, direction: -1 | 1): void {
    const target = index + direction;
    const cols = [...this.editableColumns()];
    if (target < 0 || target >= cols.length) return;
    const [item] = cols.splice(index, 1);
    cols.splice(target, 0, item);
    this.editableColumns.set(cols);
  }

  removeColumn(colId: string): void {
    if (this.editableColumns().length <= 2) {
      this.toast.warning('A board requires at least 2 columns.');
      return;
    }
    this.editableColumns.update((cols) => cols.filter((c) => c.id !== colId));
  }

  saveColumns(): void {
    const proj = this.activeProject();
    if (!proj) return;
    const cols = this.editableColumns().map((c, idx) => ({
      ...c,
      title: c.title.trim().toUpperCase() || c.id,
      order: idx,
    }));

    // Migrate tasks whose old column was removed into the first column
    const validIds = new Set(cols.map((c) => c.id));
    const fallbackStatus = cols[0].id;
    this.store
      .tasks()
      .filter((t) => t.projectId === proj.id && !validIds.has(t.status))
      .forEach((t) => this.store.updateTask(t.id, { status: fallbackStatus }));

    this.store.updateProjectColumns(proj.id, cols);
    this.columnsModalOpen.set(false);
    this.toast.success('Kanban board columns updated');
  }

  exportProjectTasks(): void {
    const proj = this.activeProject();
    const tasks = this.projectTasks();
    this.exportService.exportTasksToCsv(
      tasks,
      this.store.projects(),
      this.store.users(),
      `${(proj?.key || 'board').toLowerCase()}-board-tasks.csv`
    );
    this.toast.success(`Exported ${tasks.length} tasks to CSV`);
  }
}
