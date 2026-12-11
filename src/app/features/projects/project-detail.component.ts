import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs/operators';
import {
  LucideAngularModule,
  ArrowLeft,
  Kanban,
  Edit3,
  Plus,
  Calendar,
} from 'lucide-angular';
import { TaskflowStoreService } from '../../core/services/taskflow-store.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { PriorityBadgeComponent } from '../../shared/components/priority-badge/priority-badge.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'tf-project-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    LucideAngularModule,
    AvatarComponent,
    PriorityBadgeComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="tf-page">
      @if (summary(); as s) {
        <div class="tf-page-header">
          <div>
            <a routerLink="/projects" class="back-link">
              <lucide-icon [img]="BackIcon" [size]="14"></lucide-icon>
              Back to Projects
            </a>
            <div style="display: flex; align-items: center; gap: 10px; margin-top: 6px;">
              <span class="mono key-pill" [style.backgroundColor]="s.project.color">
                {{ s.project.key }}
              </span>
              <h1 class="tf-page-title">{{ s.project.name }}</h1>
              <span class="tf-badge tf-badge-brand">{{ s.project.status }}</span>
              <span
                class="tf-badge"
                [class.tf-badge-success]="s.health === 'On Track'"
                [class.tf-badge-warning]="s.health === 'At Risk'"
                [class.tf-badge-danger]="s.health === 'Behind'"
              >
                {{ s.health }}
              </span>
            </div>
            <p class="tf-page-subtitle">{{ s.project.description }}</p>
          </div>

          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <button type="button" class="tf-btn tf-btn-secondary" (click)="store.openProjectModal(s.project.id)">
              <lucide-icon [img]="EditIcon" [size]="15"></lucide-icon>
              <span>Edit Project</span>
            </button>
            <button type="button" class="tf-btn tf-btn-secondary" (click)="openBoard(s.project.id)">
              <lucide-icon [img]="KanbanIcon" [size]="15"></lucide-icon>
              <span>Open Board</span>
            </button>
            <button
              type="button"
              class="tf-btn tf-btn-primary"
              (click)="store.openCreateTaskModal({ presetProjectId: s.project.id })"
            >
              <lucide-icon [img]="PlusIcon" [size]="15"></lucide-icon>
              <span>Add Task</span>
            </button>
          </div>
        </div>

        <div class="stats-row">
          <div class="tf-card stat-box">
            <div class="stat-label">Completion</div>
            <div class="stat-val">{{ s.completionPercent }}%</div>
            <div class="tf-progress-track" style="margin-top: 8px;">
              <div
                class="tf-progress-fill"
                [style.width.%]="s.completionPercent"
                [style.backgroundColor]="s.project.color"
              ></div>
            </div>
          </div>
          <div class="tf-card stat-box">
            <div class="stat-label">Tasks Breakdown</div>
            <div class="stat-val">{{ s.totalTasks }} total</div>
            <div class="stat-sub">{{ s.completedTasks }} done · {{ s.inProgressTasks }} active</div>
          </div>
          <div class="tf-card stat-box">
            <div class="stat-label">Overdue Tasks</div>
            <div class="stat-val" [style.color]="s.overdueTasks > 0 ? 'var(--danger)' : 'inherit'">
              {{ s.overdueTasks }}
            </div>
            <div class="stat-sub">Immediate priority</div>
          </div>
          <div class="tf-card stat-box">
            <div class="stat-label">Schedule & Lead</div>
            <div class="stat-sub" style="display: flex; align-items: center; gap: 6px; margin-top: 4px;">
              <lucide-icon [img]="CalendarIcon" [size]="13"></lucide-icon>
              {{ s.project.startDate }} → {{ s.project.endDate }}
            </div>
            <div style="display: flex; align-items: center; gap: 6px; margin-top: 8px;">
              <tf-avatar [user]="store.getUserById(s.project.leadId)" [size]="22" />
              <span style="font-size: 12px;">{{ store.getUserName(s.project.leadId) }}</span>
            </div>
          </div>
        </div>

        <div class="tf-card" style="margin-top: 18px; overflow: hidden;">
          <div style="padding: 16px 18px; border-bottom: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center;">
            <h2 style="margin: 0; font-size: 16px;">Project Tasks ({{ projectTasks().length }})</h2>
          </div>

          @if (projectTasks().length === 0) {
            <div class="tf-empty">No tasks in this project yet.</div>
          } @else {
            <div class="tf-table-wrap">
              <table class="tf-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Assignee</th>
                    <th>Due Date</th>
                  </tr>
                </thead>
                <tbody>
                  @for (task of projectTasks(); track task.id) {
                    <tr style="cursor: pointer;" (click)="store.openEditTaskModal(task.id)">
                      <td class="mono" style="font-weight: 700;">{{ task.id }}</td>
                      <td style="font-weight: 600;">{{ task.title }}</td>
                      <td><tf-status-badge [status]="task.status" /></td>
                      <td><tf-priority-badge [priority]="task.priority" /></td>
                      <td>
                        <div style="display: flex; align-items: center; gap: 6px;">
                          <tf-avatar [user]="store.getUserById(task.assigneeId)" [size]="22" />
                          <span>{{ store.getUserName(task.assigneeId) }}</span>
                        </div>
                      </td>
                      <td class="mono" [style.color]="store.isTaskOverdue(task) ? 'var(--danger)' : 'inherit'">
                        {{ task.dueDate || '—' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      } @else {
        <div class="tf-card tf-empty">
          Project not found. <a routerLink="/projects" style="color: var(--brand-primary);">Return to Projects</a>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .back-link {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        font-weight: 600;
        color: var(--brand-primary);
      }
      .key-pill {
        padding: 3px 9px;
        border-radius: 6px;
        color: #fff;
        font-size: 12px;
        font-weight: 700;
      }
      .stats-row {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 14px;
      }
      .stat-box {
        padding: 16px;
      }
      .stat-label {
        font-size: 12px;
        color: var(--text-muted);
        font-weight: 600;
      }
      .stat-val {
        font-size: 24px;
        font-weight: 800;
        margin-top: 4px;
      }
      .stat-sub {
        font-size: 12px;
        color: var(--text-muted);
        margin-top: 4px;
      }
    `,
  ],
})
export class ProjectDetailComponent {
  readonly store = inject(TaskflowStoreService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly BackIcon = ArrowLeft;
  readonly KanbanIcon = Kanban;
  readonly EditIcon = Edit3;
  readonly PlusIcon = Plus;
  readonly CalendarIcon = Calendar;

  private readonly projectId = toSignal(
    this.route.paramMap.pipe(map((p) => p.get('id') ?? '')),
    { initialValue: '' }
  );

  readonly summary = computed(() => {
    const proj = this.store.getProjectById(this.projectId());
    return proj ? this.store.getProjectSummary(proj) : null;
  });

  readonly projectTasks = computed(() =>
    this.store.tasks().filter((t) => t.projectId === this.projectId())
  );

  openBoard(projectId: string): void {
    this.store.setActiveProject(projectId);
    this.router.navigate(['/board']);
  }
}
