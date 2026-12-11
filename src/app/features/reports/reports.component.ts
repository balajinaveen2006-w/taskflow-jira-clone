import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Download, BarChart3, AlertTriangle, FileSpreadsheet } from 'lucide-angular';
import { TaskflowStoreService } from '../../core/services/taskflow-store.service';
import { ExportService } from '../../core/services/export.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { PriorityBadgeComponent } from '../../shared/components/priority-badge/priority-badge.component';

interface DonutSegment {
  label: string;
  count: number;
  percent: number;
  color: string;
  dashArray: string;
  dashOffset: number;
}

@Component({
  selector: 'tf-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, AvatarComponent, PriorityBadgeComponent],
  template: `
    <div class="tf-page">
      <div class="tf-page-header">
        <div>
          <div class="tf-breadcrumb">
            <span>TASKFLOW</span>
            <span>/</span>
            <span>Reports & Analytics</span>
          </div>
          <h1 class="tf-page-title">Reports & Analytics</h1>
          <p class="tf-page-subtitle">
            Real-time metrics computed from live project and task data, with one-click CSV exports.
          </p>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
          <select class="tf-select" style="width: 190px;" [ngModel]="projectFilter()" (ngModelChange)="projectFilter.set($event)">
            <option value="all">All Projects</option>
            @for (p of store.projects(); track p.id) {
              <option [value]="p.id">{{ p.key }} · {{ p.name }}</option>
            }
          </select>
          <button type="button" class="tf-btn tf-btn-secondary" (click)="exportTasksCsv()">
            <lucide-icon [img]="DownloadIcon" [size]="15"></lucide-icon>
            <span>Tasks CSV</span>
          </button>
          <button type="button" class="tf-btn tf-btn-secondary" (click)="exportProjectSummaryCsv()">
            <lucide-icon [img]="SheetIcon" [size]="15"></lucide-icon>
            <span>Projects CSV</span>
          </button>
          <button type="button" class="tf-btn tf-btn-primary" (click)="exportFullReportCsv()">
            <lucide-icon [img]="BarIcon" [size]="15"></lucide-icon>
            <span>Export Report CSV</span>
          </button>
        </div>
      </div>

      <!-- Completed vs Pending Top Summary -->
      <div class="summary-strip">
        <div class="tf-card sum-card">
          <span class="sum-label">Scoped Tasks</span>
          <strong class="sum-val">{{ scopedTasks().length }}</strong>
        </div>
        <div class="tf-card sum-card">
          <span class="sum-label">Completed</span>
          <strong class="sum-val" style="color: var(--success);">{{ completedCount() }}</strong>
        </div>
        <div class="tf-card sum-card">
          <span class="sum-label">Pending</span>
          <strong class="sum-val" style="color: var(--brand-primary);">{{ pendingCount() }}</strong>
        </div>
        <div class="tf-card sum-card">
          <span class="sum-label">Overdue</span>
          <strong class="sum-val" style="color: var(--danger);">{{ overdueTasks().length }}</strong>
        </div>
      </div>

      <div class="charts-grid">
        <!-- Task Status Distribution Donut -->
        <section class="tf-card chart-card">
          <h2 class="chart-title">Task Status Distribution</h2>
          <div class="donut-layout">
            <svg viewBox="0 0 120 120" width="160" height="160" class="donut-svg">
              <circle cx="60" cy="60" r="44" fill="none" stroke="var(--bg-subtle)" stroke-width="18" />
              @for (seg of statusDonutSegments(); track seg.label) {
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="none"
                  [attr.stroke]="seg.color"
                  stroke-width="18"
                  [attr.stroke-dasharray]="seg.dashArray"
                  [attr.stroke-dashoffset]="seg.dashOffset"
                  transform="rotate(-90 60 60)"
                />
              }
              <text x="60" y="57" text-anchor="middle" fill="var(--text-primary)" font-size="18" font-weight="800">
                {{ scopedTasks().length }}
              </text>
              <text x="60" y="72" text-anchor="middle" fill="var(--text-muted)" font-size="9" font-weight="600">
                TOTAL
              </text>
            </svg>

            <div class="legend-list">
              @for (seg of statusDonutSegments(); track seg.label) {
                <div class="legend-row">
                  <span class="legend-dot" [style.backgroundColor]="seg.color"></span>
                  <span style="flex: 1;">{{ seg.label }}</span>
                  <strong>{{ seg.count }} ({{ seg.percent }}%)</strong>
                </div>
              }
            </div>
          </div>
        </section>

        <!-- Priority Distribution Bar Chart -->
        <section class="tf-card chart-card">
          <h2 class="chart-title">Priority Distribution</h2>
          <div class="bars-list">
            @for (p of priorityDistribution(); track p.label) {
              <div class="bar-row">
                <div class="bar-head">
                  <span>{{ p.label }}</span>
                  <strong>{{ p.count }} ({{ p.percent }}%)</strong>
                </div>
                <div class="tf-progress-track" style="height: 10px;">
                  <div class="tf-progress-fill" [style.width.%]="p.percent" [style.backgroundColor]="p.color"></div>
                </div>
              </div>
            }
          </div>
        </section>

        <!-- Project Completion Chart -->
        <section class="tf-card chart-card">
          <h2 class="chart-title">Project Completion Chart</h2>
          <div class="bars-list">
            @for (ps of projectSummaries(); track ps.project.id) {
              <div class="bar-row">
                <div class="bar-head">
                  <span>
                    <strong class="mono">{{ ps.project.key }}</strong> · {{ ps.project.name }}
                  </span>
                  <strong>{{ ps.completionPercent }}% ({{ ps.completedTasks }}/{{ ps.totalTasks }})</strong>
                </div>
                <div class="tf-progress-track" style="height: 10px;">
                  <div
                    class="tf-progress-fill"
                    [style.width.%]="ps.completionPercent"
                    [style.backgroundColor]="ps.project.color"
                  ></div>
                </div>
              </div>
            }
          </div>
        </section>

        <!-- Weekly Task Activity -->
        <section class="tf-card chart-card">
          <h2 class="chart-title">Weekly Task Activity (Last 7 Days)</h2>
          <div class="weekly-bars">
            @for (day of weeklyActivity(); track day.date) {
              <div class="week-col">
                <div class="week-bar-group">
                  <div
                    class="week-bar created"
                    [style.height.px]="day.created * 18 + 6"
                    [title]="day.created + ' created/updated'"
                  ></div>
                  <div
                    class="week-bar completed"
                    [style.height.px]="day.completed * 18 + 6"
                    [title]="day.completed + ' completed'"
                  ></div>
                </div>
                <div class="week-counts">{{ day.created }}/{{ day.completed }}</div>
                <div class="week-label">{{ day.label }}</div>
              </div>
            }
          </div>
          <div class="weekly-legend">
            <span><i class="dot-c"></i> Activity Events</span>
            <span><i class="dot-d"></i> Completions</span>
          </div>
        </section>
      </div>

      <!-- Team Workload Chart -->
      <section class="tf-card chart-card" style="margin-top: 18px;">
        <h2 class="chart-title">Team Workload Distribution</h2>
        <div class="team-bars">
          @for (m of teamWorkload(); track m.user.id) {
            <div class="team-bar-row">
              <div class="team-member-info">
                <tf-avatar [user]="m.user" [size]="28" />
                <div>
                  <div style="font-weight: 600; font-size: 13px;">{{ m.user.name }}</div>
                  <div style="font-size: 11px; color: var(--text-muted);">{{ m.user.role }}</div>
                </div>
              </div>
              <div class="stacked-track">
                @if (m.assignedCount > 0) {
                  <div
                    class="seg-done"
                    [style.width.%]="(m.completedCount / maxMemberTasks()) * 100"
                    [title]="m.completedCount + ' completed'"
                  ></div>
                  <div
                    class="seg-active"
                    [style.width.%]="((m.assignedCount - m.completedCount - m.overdueCount) / maxMemberTasks()) * 100"
                    [title]="m.assignedCount - m.completedCount - m.overdueCount + ' active on track'"
                  ></div>
                  <div
                    class="seg-overdue"
                    [style.width.%]="(m.overdueCount / maxMemberTasks()) * 100"
                    [title]="m.overdueCount + ' overdue'"
                  ></div>
                }
              </div>
              <div class="team-counts mono">
                {{ m.completedCount }} done · {{ m.assignedCount }} total
              </div>
            </div>
          }
        </div>
      </section>

      <!-- Overdue Task Report -->
      <section class="tf-card" style="margin-top: 18px; overflow: hidden;">
        <div style="padding: 16px 18px; border-bottom: 1px solid var(--border-subtle); display: flex; align-items: center; gap: 8px;">
          <lucide-icon [img]="AlertIcon" [size]="17" style="color: var(--danger);"></lucide-icon>
          <h2 style="margin: 0; font-size: 16px;">Overdue Task Report ({{ overdueTasks().length }})</h2>
        </div>

        @if (overdueTasks().length === 0) {
          <div class="tf-empty">Zero overdue tasks in the selected scope!</div>
        } @else {
          <div class="tf-table-wrap">
            <table class="tf-table">
              <thead>
                <tr>
                  <th>Task ID</th>
                  <th>Title</th>
                  <th>Project</th>
                  <th>Priority</th>
                  <th>Assignee</th>
                  <th>Due Date</th>
                </tr>
              </thead>
              <tbody>
                @for (t of overdueTasks(); track t.id) {
                  <tr style="cursor: pointer;" (click)="store.openEditTaskModal(t.id)">
                    <td class="mono" style="font-weight: 700;">{{ t.id }}</td>
                    <td style="font-weight: 600;">{{ t.title }}</td>
                    <td>{{ store.getProjectById(t.projectId)?.name }}</td>
                    <td><tf-priority-badge [priority]="t.priority" /></td>
                    <td>{{ store.getUserName(t.assigneeId) }}</td>
                    <td class="mono" style="color: var(--danger); font-weight: 700;">{{ t.dueDate }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>
  `,
  styles: [
    `
      .summary-strip {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 14px;
        margin-bottom: 18px;
      }
      .sum-card {
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .sum-label {
        font-size: 12px;
        font-weight: 600;
        color: var(--text-muted);
      }
      .sum-val {
        font-size: 26px;
        font-weight: 800;
      }
      .charts-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
        gap: 18px;
      }
      .chart-card {
        padding: 18px 20px;
      }
      .chart-title {
        margin: 0 0 14px;
        font-size: 15px;
        font-weight: 700;
      }
      .donut-layout {
        display: flex;
        align-items: center;
        gap: 20px;
        flex-wrap: wrap;
      }
      .legend-list {
        flex: 1;
        min-width: 170px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .legend-row {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
      }
      .legend-dot {
        width: 10px;
        height: 10px;
        border-radius: 999px;
      }
      .bars-list {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .bar-head {
        display: flex;
        justify-content: space-between;
        font-size: 12px;
        margin-bottom: 5px;
      }
      .weekly-bars {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 8px;
        align-items: end;
        height: 145px;
        padding-top: 14px;
      }
      .week-col {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
      }
      .week-bar-group {
        display: flex;
        align-items: flex-end;
        gap: 4px;
        height: 92px;
      }
      .week-bar {
        width: 12px;
        border-radius: 4px 4px 0 0;
        max-height: 90px;
      }
      .week-bar.created {
        background: var(--brand-primary);
      }
      .week-bar.completed {
        background: var(--success);
      }
      .week-counts {
        font-size: 10px;
        color: var(--text-muted);
      }
      .week-label {
        font-size: 11px;
        font-weight: 600;
      }
      .weekly-legend {
        display: flex;
        gap: 16px;
        font-size: 12px;
        color: var(--text-muted);
        margin-top: 10px;
      }
      .dot-c,
      .dot-d {
        display: inline-block;
        width: 10px;
        height: 10px;
        border-radius: 2px;
        margin-right: 4px;
      }
      .dot-c {
        background: var(--brand-primary);
      }
      .dot-d {
        background: var(--success);
      }
      .team-bars {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .team-bar-row {
        display: grid;
        grid-template-columns: 200px 1fr 130px;
        gap: 14px;
        align-items: center;
      }
      @media (max-width: 720px) {
        .team-bar-row {
          grid-template-columns: 1fr;
          gap: 6px;
        }
      }
      .team-member-info {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .stacked-track {
        height: 14px;
        background: var(--bg-subtle);
        border-radius: 999px;
        overflow: hidden;
        display: flex;
      }
      .seg-done {
        background: var(--success);
      }
      .seg-active {
        background: var(--brand-primary);
      }
      .seg-overdue {
        background: var(--danger);
      }
      .team-counts {
        font-size: 12px;
        text-align: right;
        color: var(--text-secondary);
      }
    `,
  ],
})
export class ReportsComponent {
  readonly store = inject(TaskflowStoreService);
  private readonly exportService = inject(ExportService);
  private readonly toast = inject(ToastService);

  readonly DownloadIcon = Download;
  readonly BarIcon = BarChart3;
  readonly AlertIcon = AlertTriangle;
  readonly SheetIcon = FileSpreadsheet;

  readonly projectFilter = signal('all');

  readonly scopedTasks = computed(() => {
    const pf = this.projectFilter();
    return this.store.tasks().filter((t) => pf === 'all' || t.projectId === pf);
  });

  readonly completedCount = computed(
    () => this.scopedTasks().filter((t) => this.store.isTaskDone(t)).length
  );
  readonly pendingCount = computed(() => this.scopedTasks().length - this.completedCount());
  readonly overdueTasks = computed(() =>
    this.scopedTasks().filter((t) => this.store.isTaskOverdue(t))
  );

  readonly projectSummaries = computed(() =>
    this.store.projects().map((p) => this.store.getProjectSummary(p))
  );

  readonly teamWorkload = computed(() => this.store.getTeamWorkload());
  readonly maxMemberTasks = computed(() =>
    Math.max(1, ...this.teamWorkload().map((m) => m.assignedCount))
  );

  readonly statusDistribution = computed(() => {
    const tasks = this.scopedTasks();
    const counts = new Map<string, number>();
    for (const t of tasks) {
      counts.set(t.status, (counts.get(t.status) ?? 0) + 1);
    }
    const colors: Record<string, string> = {
      BACKLOG: '#64748b',
      'TO DO': '#3b82f6',
      'IN PROGRESS': '#f59e0b',
      'IN REVIEW': '#8b5cf6',
      DONE: '#10b981',
    };
    const total = Math.max(1, tasks.length);
    return Array.from(counts.entries()).map(([label, count]) => ({
      label,
      count,
      percent: Math.round((count / total) * 100),
      color: colors[label] ?? '#0891b2',
    }));
  });

  readonly statusDonutSegments = computed<DonutSegment[]>(() => {
    const dist = this.statusDistribution();
    const total = this.scopedTasks().length;
    if (total === 0) return [];
    const circumference = 2 * Math.PI * 44;
    let offset = 0;

    return dist.map((item) => {
      const len = (item.count / total) * circumference;
      const seg: DonutSegment = {
        label: item.label,
        count: item.count,
        percent: item.percent,
        color: item.color,
        dashArray: `${len} ${circumference - len}`,
        dashOffset: -offset,
      };
      offset += len;
      return seg;
    });
  });

  readonly priorityDistribution = computed(() => {
    const tasks = this.scopedTasks();
    const total = Math.max(1, tasks.length);
    const items = [
      { key: 'critical', label: 'Critical', color: '#de350b' },
      { key: 'high', label: 'High', color: '#ea580c' },
      { key: 'medium', label: 'Medium', color: '#d97706' },
      { key: 'low', label: 'Low', color: '#64748b' },
    ];
    return items.map((item) => {
      const count = tasks.filter((t) => t.priority === item.key).length;
      return {
        label: item.label,
        count,
        percent: Math.round((count / total) * 100),
        color: item.color,
      };
    });
  });

  readonly weeklyActivity = computed(() => {
    const activities = this.store.activities();
    const days: Array<{ date: string; label: string; created: number; completed: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = this.store.getLocalDateString(d);
      const label = d.toLocaleDateString(undefined, { weekday: 'short' });
      const dayActs = activities.filter((a) => a.timestamp.startsWith(dateStr));
      const completed = dayActs.filter((a) =>
        a.description.toLowerCase().includes('done')
      ).length;
      days.push({
        date: dateStr,
        label,
        created: dayActs.length,
        completed,
      });
    }
    return days;
  });

  exportTasksCsv(): void {
    const list = this.scopedTasks();
    this.exportService.exportTasksToCsv(list, this.store.projects(), this.store.users());
    this.toast.success(`Exported ${list.length} tasks to CSV`);
  }

  exportProjectSummaryCsv(): void {
    const summaries = this.projectSummaries().map((s) => ({
      key: s.project.key,
      name: s.project.name,
      status: s.project.status,
      startDate: s.project.startDate,
      endDate: s.project.endDate,
      totalTasks: s.totalTasks,
      completedTasks: s.completedTasks,
      inProgressTasks: s.inProgressTasks,
      overdueTasks: s.overdueTasks,
      completionPercent: s.completionPercent,
      health: s.health,
    }));
    this.exportService.exportProjectSummaryToCsv(summaries);
    this.toast.success('Exported project summary CSV');
  }

  exportFullReportCsv(): void {
    this.exportService.exportReportToCsv(
      this.statusDistribution().map((s) => ({ label: s.label, count: s.count })),
      this.priorityDistribution().map((p) => ({ label: p.label, count: p.count })),
      this.teamWorkload().map((m) => ({
        name: m.user.name,
        role: m.user.role,
        assigned: m.assignedCount,
        completed: m.completedCount,
        overdue: m.overdueCount,
      }))
    );
    this.toast.success('Exported analytics report CSV');
  }
}
