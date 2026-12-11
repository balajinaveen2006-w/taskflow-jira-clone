import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Mail, Plus, UserCheck, AlertTriangle } from 'lucide-angular';
import { MemberWorkloadStats, TaskflowStoreService } from '../../core/services/taskflow-store.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { PriorityBadgeComponent } from '../../shared/components/priority-badge/priority-badge.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'tf-team',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    AvatarComponent,
    PriorityBadgeComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="tf-page">
      <div class="tf-page-header">
        <div>
          <div class="tf-breadcrumb">
            <span>TASKFLOW</span>
            <span>/</span>
            <span>Team & Workload</span>
          </div>
          <h1 class="tf-page-title">Team Management & Workload</h1>
          <p class="tf-page-subtitle">
            Monitor member capacity, completion rates, and balance task assignments across the team.
          </p>
        </div>

        <button type="button" class="tf-btn tf-btn-primary" (click)="store.openCreateTaskModal()">
          <lucide-icon [img]="PlusIcon" [size]="15"></lucide-icon>
          <span>Assign New Task</span>
        </button>
      </div>

      <!-- Workload Member Cards -->
      <div class="team-grid">
        @for (m of workload(); track m.user.id) {
          <article
            class="tf-card tf-card-interactive member-card"
            [class.selected-member]="selectedMemberId() === m.user.id"
            (click)="selectedMemberId.set(m.user.id)"
          >
            <div class="member-top">
              <div style="display: flex; align-items: center; gap: 12px;">
                <tf-avatar [user]="m.user" [size]="44" />
                <div>
                  <h3 style="margin: 0; font-size: 15px;">{{ m.user.name }}</h3>
                  <div style="font-size: 12px; color: var(--text-muted);">{{ m.user.role }}</div>
                </div>
              </div>
              <span
                class="tf-badge"
                [class.tf-badge-success]="m.workloadStatus === 'Available'"
                [class.tf-badge-brand]="m.workloadStatus === 'Balanced'"
                [class.tf-badge-danger]="m.workloadStatus === 'Overloaded'"
              >
                {{ m.workloadStatus }}
              </span>
            </div>

            <div class="member-email">
              <lucide-icon [img]="MailIcon" [size]="13"></lucide-icon>
              <span>{{ m.user.email }}</span>
            </div>

            <div class="member-metrics">
              <div class="metric-pill">
                <span>Assigned</span>
                <strong>{{ m.assignedCount }}</strong>
              </div>
              <div class="metric-pill">
                <span>Active</span>
                <strong>{{ m.inProgressCount }}</strong>
              </div>
              <div class="metric-pill">
                <span>Completed</span>
                <strong style="color: var(--success);">{{ m.completedCount }}</strong>
              </div>
              <div class="metric-pill">
                <span>Overdue</span>
                <strong [style.color]="m.overdueCount > 0 ? 'var(--danger)' : 'inherit'">{{ m.overdueCount }}</strong>
              </div>
            </div>

            <div>
              <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 5px;">
                <span style="color: var(--text-muted);">Completion Rate</span>
                <strong>{{ m.completionRate }}% · {{ m.totalEffortHours }}h active est.</strong>
              </div>
              <div class="tf-progress-track">
                <div class="tf-progress-fill" [style.width.%]="m.completionRate" [style.backgroundColor]="m.user.avatarColor"></div>
              </div>
            </div>

            <div class="member-footer">
              <button
                type="button"
                class="tf-btn tf-btn-secondary tf-btn-sm"
                (click)="$event.stopPropagation(); store.openCreateTaskModal({ presetAssigneeId: m.user.id })"
              >
                <lucide-icon [img]="PlusIcon" [size]="13"></lucide-icon>
                <span>Assign Task</span>
              </button>
              <button
                type="button"
                class="tf-btn tf-btn-ghost tf-btn-sm"
                (click)="$event.stopPropagation(); selectedMemberId.set(m.user.id)"
              >
                <lucide-icon [img]="UserCheckIcon" [size]="13"></lucide-icon>
                <span>Inspect Tasks</span>
              </button>
            </div>
          </article>
        }
      </div>

      <!-- Selected Member Assigned Tasks & Quick Reassignment -->
      @if (selectedMember(); as member) {
        <section class="tf-card" style="margin-top: 20px; overflow: hidden;">
          <div style="padding: 16px 18px; border-bottom: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <div style="display: flex; align-items: center; gap: 10px;">
              <tf-avatar [user]="member.user" [size]="32" />
              <div>
                <h2 style="margin: 0; font-size: 16px;">{{ member.user.name }}'s Assigned Tasks ({{ memberTasks().length }})</h2>
                <div style="font-size: 12px; color: var(--text-muted);">
                  Reassign tasks to balance team workload directly from this table.
                </div>
              </div>
            </div>
            <button
              type="button"
              class="tf-btn tf-btn-primary tf-btn-sm"
              (click)="store.openCreateTaskModal({ presetAssigneeId: member.user.id })"
            >
              + Assign Task to {{ member.user.name }}
            </button>
          </div>

          @if (memberTasks().length === 0) {
            <div class="tf-empty">No tasks currently assigned to {{ member.user.name }}.</div>
          } @else {
            <div class="tf-table-wrap">
              <table class="tf-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Task</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Due Date</th>
                    <th>Reassign To</th>
                  </tr>
                </thead>
                <tbody>
                  @for (t of memberTasks(); track t.id) {
                    <tr>
                      <td class="mono" style="font-weight: 700;">{{ t.id }}</td>
                      <td style="font-weight: 600; cursor: pointer;" (click)="store.openEditTaskModal(t.id)">
                        {{ t.title }}
                      </td>
                      <td><tf-status-badge [status]="t.status" /></td>
                      <td><tf-priority-badge [priority]="t.priority" /></td>
                      <td class="mono">
                        {{ t.dueDate || '—' }}
                        @if (store.isTaskOverdue(t)) {
                          <span class="tf-badge tf-badge-danger" style="margin-left: 4px;">Overdue</span>
                        }
                      </td>
                      <td>
                        <select
                          class="tf-select"
                          style="padding: 4px 8px; font-size: 12px; width: 170px;"
                          [ngModel]="t.assigneeId ?? ''"
                          (ngModelChange)="reassignTask(t.id, $event)"
                        >
                          <option value="">Unassigned</option>
                          @for (u of store.users(); track u.id) {
                            <option [value]="u.id">{{ u.name }}</option>
                          }
                        </select>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }
    </div>
  `,
  styles: [
    `
      .team-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
        gap: 16px;
      }
      .member-card {
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        cursor: pointer;
      }
      .member-card.selected-member {
        border-color: var(--brand-primary);
        box-shadow: 0 0 0 2px var(--brand-soft);
      }
      .member-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
      }
      .member-email {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: var(--text-muted);
      }
      .member-metrics {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 8px;
      }
      .metric-pill {
        padding: 8px 6px;
        border-radius: var(--radius-sm);
        background: var(--bg-subtle);
        text-align: center;
      }
      .metric-pill span {
        display: block;
        font-size: 10px;
        color: var(--text-muted);
        text-transform: uppercase;
        font-weight: 600;
      }
      .metric-pill strong {
        font-size: 16px;
      }
      .member-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-top: 10px;
        border-top: 1px solid var(--border-subtle);
      }
    `,
  ],
})
export class TeamComponent {
  readonly store = inject(TaskflowStoreService);
  private readonly toast = inject(ToastService);

  readonly MailIcon = Mail;
  readonly PlusIcon = Plus;
  readonly UserCheckIcon = UserCheck;
  readonly AlertIcon = AlertTriangle;

  readonly selectedMemberId = signal('user-1');

  readonly workload = computed<MemberWorkloadStats[]>(() => this.store.getTeamWorkload());

  readonly selectedMember = computed(() =>
    this.workload().find((m) => m.user.id === this.selectedMemberId()) ?? this.workload()[0]
  );

  readonly memberTasks = computed(() => {
    const id = this.selectedMember()?.user.id;
    return id ? this.store.tasks().filter((t) => t.assigneeId === id) : [];
  });

  reassignTask(taskId: string, newAssigneeId: string): void {
    this.store.updateTask(taskId, { assigneeId: newAssigneeId || null });
    this.toast.success(`Reassigned ${taskId} to ${this.store.getUserName(newAssigneeId || null)}`);
  }
}
