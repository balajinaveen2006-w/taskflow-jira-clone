import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule,
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  AlertTriangle,
} from 'lucide-angular';
import { TaskflowStoreService } from '../../core/services/taskflow-store.service';
import { TaskItem } from '../../core/models/task.model';
import { PriorityBadgeComponent } from '../../shared/components/priority-badge/priority-badge.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';

interface CalendarDayCell {
  dateStr: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  tasks: TaskItem[];
}

@Component({
  selector: 'tf-calendar',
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
    <div class="tf-page">
      <div class="tf-page-header">
        <div>
          <div class="tf-breadcrumb">
            <span>TASKFLOW</span>
            <span>/</span>
            <span>Calendar</span>
          </div>
          <h1 class="tf-page-title">Schedule & Deadlines Calendar</h1>
          <p class="tf-page-subtitle">
            Track monthly due dates, inspect overdue tasks, and schedule tasks directly on target dates.
          </p>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
          <select class="tf-select" style="width: 190px;" [ngModel]="projectFilter()" (ngModelChange)="projectFilter.set($event)">
            <option value="all">All Projects</option>
            @for (p of store.projects(); track p.id) {
              <option [value]="p.id">{{ p.key }} · {{ p.name }}</option>
            }
          </select>
          <button type="button" class="tf-btn tf-btn-primary" (click)="store.openCreateTaskModal({ presetDueDate: selectedDate() })">
            <lucide-icon [img]="PlusIcon" [size]="15"></lucide-icon>
            <span>Add Task</span>
          </button>
        </div>
      </div>

      <div class="calendar-layout">
        <!-- Monthly Grid -->
        <section class="tf-card cal-card">
          <div class="cal-nav">
            <div style="display: flex; align-items: center; gap: 8px;">
              <button type="button" class="tf-btn tf-btn-secondary tf-btn-sm" (click)="shiftMonth(-1)">
                <lucide-icon [img]="PrevIcon" [size]="15"></lucide-icon>
              </button>
              <h2 style="margin: 0; font-size: 18px; min-width: 170px; text-align: center;">
                {{ monthLabel() }}
              </h2>
              <button type="button" class="tf-btn tf-btn-secondary tf-btn-sm" (click)="shiftMonth(1)">
                <lucide-icon [img]="NextIcon" [size]="15"></lucide-icon>
              </button>
            </div>
            <button type="button" class="tf-btn tf-btn-secondary tf-btn-sm" (click)="goToday()">
              Today
            </button>
          </div>

          <div class="cal-weekdays">
            @for (d of weekdays; track d) {
              <div>{{ d }}</div>
            }
          </div>

          <div class="cal-grid">
            @for (cell of calendarCells(); track cell.dateStr) {
              <div
                class="cal-cell"
                [class.other-month]="!cell.inCurrentMonth"
                [class.is-today]="cell.isToday"
                [class.is-selected]="selectedDate() === cell.dateStr"
                (click)="selectedDate.set(cell.dateStr)"
              >
                <div class="cell-head">
                  <span class="day-num">{{ cell.dayNumber }}</span>
                  @if (cell.tasks.length > 0) {
                    <span class="day-count">{{ cell.tasks.length }}</span>
                  }
                </div>
                <div class="cell-tasks">
                  @for (t of cell.tasks.slice(0, 3); track t.id) {
                    <button
                      type="button"
                      class="cal-chip"
                      [class.chip-overdue]="store.isTaskOverdue(t)"
                      [class.chip-done]="store.isTaskDone(t)"
                      (click)="$event.stopPropagation(); store.openEditTaskModal(t.id)"
                      [title]="t.id + ': ' + t.title"
                    >
                      <span class="mono">{{ t.id }}</span> {{ t.title }}
                    </button>
                  }
                  @if (cell.tasks.length > 3) {
                    <div class="more-count">+{{ cell.tasks.length - 3 }} more</div>
                  }
                </div>
              </div>
            }
          </div>
        </section>

        <!-- Day Details + Overdue / Upcoming Sidebar -->
        <aside class="cal-side">
          <div class="tf-card side-panel">
            <div class="side-header">
              <div>
                <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 700;">
                  Selected Date
                </div>
                <h3 style="margin: 2px 0 0; font-size: 16px;" class="mono">{{ selectedDate() }}</h3>
              </div>
              <button
                type="button"
                class="tf-btn tf-btn-secondary tf-btn-sm"
                (click)="store.openCreateTaskModal({ presetDueDate: selectedDate() })"
              >
                <lucide-icon [img]="PlusIcon" [size]="13"></lucide-icon>
                <span>Add</span>
              </button>
            </div>

            @if (selectedDayTasks().length === 0) {
              <div class="muted-empty">No tasks due on {{ selectedDate() }}.</div>
            } @else {
              <div class="side-task-list">
                @for (t of selectedDayTasks(); track t.id) {
                  <div class="side-task-card" (click)="store.openEditTaskModal(t.id)">
                    <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
                      <span class="mono" style="font-size: 11px; font-weight: 700; color: var(--brand-primary);">
                        {{ t.id }}
                      </span>
                      <tf-status-badge [status]="t.status" />
                    </div>
                    <div style="font-weight: 600; font-size: 13px; margin: 4px 0;">{{ t.title }}</div>
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                      <tf-priority-badge [priority]="t.priority" />
                      <tf-avatar [user]="store.getUserById(t.assigneeId)" [size]="22" />
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <div class="tf-card side-panel">
            <div class="side-header">
              <div style="display: flex; align-items: center; gap: 6px; color: var(--danger);">
                <lucide-icon [img]="AlertIcon" [size]="15"></lucide-icon>
                <h3 style="margin: 0; font-size: 15px;">Overdue ({{ overdueTasks().length }})</h3>
              </div>
            </div>
            @if (overdueTasks().length === 0) {
              <div class="muted-empty">No overdue tasks!</div>
            } @else {
              <div class="side-task-list">
                @for (t of overdueTasks(); track t.id) {
                  <div class="side-task-card overdue-border" (click)="store.openEditTaskModal(t.id)">
                    <div style="display: flex; justify-content: space-between; font-size: 11px;">
                      <span class="mono" style="font-weight: 700;">{{ t.id }}</span>
                      <span class="mono" style="color: var(--danger); font-weight: 700;">{{ t.dueDate }}</span>
                    </div>
                    <div style="font-weight: 600; font-size: 12px; margin-top: 3px;">{{ t.title }}</div>
                  </div>
                }
              </div>
            }
          </div>
        </aside>
      </div>
    </div>
  `,
  styles: [
    `
      .calendar-layout {
        display: grid;
        grid-template-columns: 1.75fr 1fr;
        gap: 18px;
        align-items: start;
      }
      @media (max-width: 1050px) {
        .calendar-layout {
          grid-template-columns: 1fr;
        }
      }
      .cal-card {
        padding: 16px;
      }
      .cal-nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 14px;
      }
      .cal-weekdays {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        text-align: center;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--text-muted);
        padding-bottom: 8px;
      }
      .cal-grid {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        border-top: 1px solid var(--border-subtle);
        border-left: 1px solid var(--border-subtle);
      }
      .cal-cell {
        min-height: 102px;
        padding: 6px;
        border-right: 1px solid var(--border-subtle);
        border-bottom: 1px solid var(--border-subtle);
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 4px;
        background: var(--bg-surface);
        min-width: 0;
      }
      .cal-cell:hover {
        background: var(--bg-subtle);
      }
      .cal-cell.other-month {
        opacity: 0.45;
        background: var(--bg-subtle);
      }
      .cal-cell.is-selected {
        outline: 2px solid var(--brand-primary);
        outline-offset: -2px;
      }
      .cal-cell.is-today .day-num {
        background: var(--brand-primary);
        color: #fff;
        border-radius: 999px;
        padding: 1px 6px;
      }
      .cell-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 12px;
        font-weight: 600;
      }
      .day-count {
        font-size: 10px;
        padding: 0 5px;
        border-radius: 999px;
        background: var(--brand-soft);
        color: var(--brand-soft-text);
      }
      .cell-tasks {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .cal-chip {
        width: 100%;
        text-align: left;
        border: none;
        border-radius: 4px;
        padding: 2px 5px;
        font-size: 10px;
        font-weight: 600;
        background: var(--brand-soft);
        color: var(--brand-soft-text);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        cursor: pointer;
      }
      .cal-chip.chip-overdue {
        background: var(--danger-soft);
        color: var(--danger);
      }
      .cal-chip.chip-done {
        background: var(--success-soft);
        color: var(--success);
        text-decoration: line-through;
      }
      .more-count {
        font-size: 10px;
        color: var(--text-muted);
      }
      .cal-side {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .side-panel {
        padding: 16px;
      }
      .side-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;
      }
      .side-task-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .side-task-card {
        padding: 10px;
        border-radius: var(--radius-md);
        border: 1px solid var(--border-subtle);
        cursor: pointer;
      }
      .side-task-card:hover {
        border-color: var(--brand-primary);
        background: var(--bg-subtle);
      }
      .overdue-border {
        border-left: 3px solid var(--danger);
      }
      .muted-empty {
        font-size: 13px;
        color: var(--text-muted);
        padding: 12px 0;
      }
    `,
  ],
})
export class CalendarComponent {
  readonly store = inject(TaskflowStoreService);

  readonly PrevIcon = ChevronLeft;
  readonly NextIcon = ChevronRight;
  readonly PlusIcon = Plus;
  readonly CalendarIcon = CalendarIcon;
  readonly AlertIcon = AlertTriangle;

  readonly weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  readonly currentMonthDate = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  readonly selectedDate = signal(this.store.getLocalDateString());
  readonly projectFilter = signal('all');

  readonly monthLabel = computed(() =>
    this.currentMonthDate().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  );

  readonly scopedTasks = computed(() => {
    const pf = this.projectFilter();
    return this.store.tasks().filter((t) => pf === 'all' || t.projectId === pf);
  });

  readonly calendarCells = computed<CalendarDayCell[]>(() => {
    const anchor = this.currentMonthDate();
    const year = anchor.getFullYear();
    const month = anchor.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const startDate = new Date(year, month, 1 - firstDayOfWeek);
    const todayStr = this.store.getLocalDateString();

    const byDate = new Map<string, TaskItem[]>();
    for (const task of this.scopedTasks()) {
      if (!task.dueDate) continue;
      const list = byDate.get(task.dueDate) ?? [];
      list.push(task);
      byDate.set(task.dueDate, list);
    }

    const cells: CalendarDayCell[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const dateStr = this.store.getLocalDateString(d);
      cells.push({
        dateStr,
        dayNumber: d.getDate(),
        inCurrentMonth: d.getMonth() === month,
        isToday: dateStr === todayStr,
        tasks: byDate.get(dateStr) ?? [],
      });
    }
    return cells;
  });

  readonly selectedDayTasks = computed(() =>
    this.scopedTasks().filter((t) => t.dueDate === this.selectedDate())
  );

  readonly overdueTasks = computed(() =>
    this.scopedTasks()
      .filter((t) => this.store.isTaskOverdue(t))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  );

  shiftMonth(delta: number): void {
    const cur = this.currentMonthDate();
    this.currentMonthDate.set(new Date(cur.getFullYear(), cur.getMonth() + delta, 1));
  }

  goToday(): void {
    const now = new Date();
    this.currentMonthDate.set(new Date(now.getFullYear(), now.getMonth(), 1));
    this.selectedDate.set(this.store.getLocalDateString(now));
  }
}
