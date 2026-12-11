import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  LucideAngularModule,
  Plus,
  Search,
  Edit3,
  Trash2,
  Kanban,
  Eye,
  Calendar,
} from 'lucide-angular';
import { TaskflowStoreService } from '../../core/services/taskflow-store.service';
import { ToastService } from '../../core/services/toast.service';
import { Project } from '../../core/models/project.model';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'tf-projects',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    LucideAngularModule,
    AvatarComponent,
    ConfirmDialogComponent,
  ],
  template: `
    <div class="tf-page">
      <div class="tf-page-header">
        <div>
          <div class="tf-breadcrumb">
            <span>TASKFLOW</span>
            <span>/</span>
            <span>Projects</span>
          </div>
          <h1 class="tf-page-title">Projects</h1>
          <p class="tf-page-subtitle">
            Manage project timelines, track delivery health, and switch workspace boards.
          </p>
        </div>

        <button type="button" class="tf-btn tf-btn-primary" (click)="store.openProjectModal()">
          <lucide-icon [img]="PlusIcon" [size]="16"></lucide-icon>
          <span>Create Project</span>
        </button>
      </div>

      <!-- Filter Bar -->
      <div class="tf-card filter-bar">
        <div class="search-box">
          <lucide-icon [img]="SearchIcon" [size]="15"></lucide-icon>
          <input
            type="text"
            class="tf-input"
            style="border: none; padding-left: 6px;"
            placeholder="Search projects by name, key, or description..."
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
          />
        </div>
        <select
          class="tf-select"
          style="width: 180px;"
          [ngModel]="statusFilter()"
          (ngModelChange)="statusFilter.set($event)"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Planning">Planning</option>
          <option value="On Hold">On Hold</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      @if (filteredSummaries().length === 0) {
        <div class="tf-card tf-empty">
          No projects match your filters. Create a new project to get started!
        </div>
      } @else {
        <div class="projects-grid">
          @for (item of filteredSummaries(); track item.project.id) {
            <article class="tf-card tf-card-interactive proj-card">
              <div class="proj-card-stripe" [style.backgroundColor]="item.project.color"></div>
              <div class="proj-card-body">
                <div class="proj-card-top">
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <span class="mono key-pill" [style.backgroundColor]="item.project.color">
                      {{ item.project.key }}
                    </span>
                    <span class="tf-badge tf-badge-neutral">{{ item.project.category }}</span>
                    <span class="tf-badge tf-badge-brand">{{ item.project.status }}</span>
                  </div>
                  <span
                    class="tf-badge"
                    [class.tf-badge-success]="item.health === 'On Track'"
                    [class.tf-badge-warning]="item.health === 'At Risk'"
                    [class.tf-badge-danger]="item.health === 'Behind'"
                  >
                    {{ item.health }}
                  </span>
                </div>

                <h3 class="proj-title">
                  <a [routerLink]="['/projects', item.project.id]">{{ item.project.name }}</a>
                </h3>
                <p class="proj-desc">{{ item.project.description || 'No description provided.' }}</p>

                <div class="proj-progress">
                  <div class="progress-head">
                    <span>Completion Progress</span>
                    <strong>{{ item.completionPercent }}% ({{ item.completedTasks }}/{{ item.totalTasks }})</strong>
                  </div>
                  <div class="tf-progress-track">
                    <div
                      class="tf-progress-fill"
                      [style.width.%]="item.completionPercent"
                      [style.backgroundColor]="item.project.color"
                    ></div>
                  </div>
                </div>

                <div class="proj-meta-row">
                  <div style="display: flex; align-items: center; gap: 6px;">
                    <tf-avatar [user]="store.getUserById(item.project.leadId)" [size]="24" />
                    <span style="font-size: 12px; color: var(--text-secondary);">
                      {{ store.getUserName(item.project.leadId) }}
                    </span>
                  </div>
                  <div class="dates-pill">
                    <lucide-icon [img]="CalendarIcon" [size]="12"></lucide-icon>
                    <span>{{ item.project.startDate }} → {{ item.project.endDate }}</span>
                  </div>
                </div>

                <div class="proj-actions">
                  <button
                    type="button"
                    class="tf-btn tf-btn-primary tf-btn-sm"
                    (click)="openBoard(item.project.id)"
                  >
                    <lucide-icon [img]="KanbanIcon" [size]="14"></lucide-icon>
                    <span>Board</span>
                  </button>
                  <a [routerLink]="['/projects', item.project.id]" class="tf-btn tf-btn-secondary tf-btn-sm">
                    <lucide-icon [img]="EyeIcon" [size]="14"></lucide-icon>
                    <span>Details</span>
                  </a>
                  <button
                    type="button"
                    class="tf-icon-btn"
                    (click)="store.openProjectModal(item.project.id)"
                    title="Edit project"
                  >
                    <lucide-icon [img]="EditIcon" [size]="15"></lucide-icon>
                  </button>
                  <button
                    type="button"
                    class="tf-icon-btn"
                    style="color: var(--danger);"
                    (click)="askDelete(item.project)"
                    title="Delete project"
                  >
                    <lucide-icon [img]="TrashIcon" [size]="15"></lucide-icon>
                  </button>
                </div>
              </div>
            </article>
          }
        </div>
      }

      <tf-confirm-dialog
        [open]="projectToDelete() !== null"
        title="Delete Project"
        [message]="
          'Delete project ' +
          (projectToDelete()?.name || '') +
          ' and all of its tasks? This cannot be undone.'
        "
        confirmLabel="Delete Project"
        (confirmed)="confirmDelete()"
        (cancelled)="projectToDelete.set(null)"
      />
    </div>
  `,
  styles: [
    `
      .filter-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 14px;
        margin-bottom: 18px;
        flex-wrap: wrap;
      }
      .search-box {
        flex: 1;
        min-width: 220px;
        display: flex;
        align-items: center;
        color: var(--text-muted);
      }
      .projects-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
        gap: 18px;
      }
      .proj-card {
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      .proj-card-stripe {
        height: 6px;
      }
      .proj-card-body {
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        flex: 1;
      }
      .proj-card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .key-pill {
        padding: 2px 8px;
        border-radius: 5px;
        color: #fff;
        font-size: 11px;
        font-weight: 700;
      }
      .proj-title {
        margin: 0;
        font-size: 17px;
        font-weight: 700;
      }
      .proj-title a:hover {
        color: var(--brand-primary);
      }
      .proj-desc {
        margin: 0;
        font-size: 13px;
        color: var(--text-secondary);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .progress-head {
        display: flex;
        justify-content: space-between;
        font-size: 12px;
        margin-bottom: 6px;
        color: var(--text-muted);
      }
      .proj-meta-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .dates-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 11px;
        color: var(--text-muted);
      }
      .proj-actions {
        margin-top: auto;
        padding-top: 12px;
        border-top: 1px solid var(--border-subtle);
        display: flex;
        align-items: center;
        gap: 8px;
      }
    `,
  ],
})
export class ProjectsComponent {
  readonly store = inject(TaskflowStoreService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly EditIcon = Edit3;
  readonly TrashIcon = Trash2;
  readonly KanbanIcon = Kanban;
  readonly EyeIcon = Eye;
  readonly CalendarIcon = Calendar;

  readonly searchQuery = signal('');
  readonly statusFilter = signal('all');
  readonly projectToDelete = signal<Project | null>(null);

  readonly filteredSummaries = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.statusFilter();

    return this.store
      .projects()
      .filter((p) => {
        if (st !== 'all' && p.status !== st) return false;
        if (q) {
          const text = `${p.name} ${p.key} ${p.description} ${p.category}`.toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      })
      .map((p) => this.store.getProjectSummary(p));
  });

  openBoard(projectId: string): void {
    this.store.setActiveProject(projectId);
    this.router.navigate(['/board']);
  }

  askDelete(project: Project): void {
    if (this.store.projects().length <= 1) {
      this.toast.warning('At least one project must remain in the workspace.');
      return;
    }
    this.projectToDelete.set(project);
  }

  confirmDelete(): void {
    const target = this.projectToDelete();
    if (!target) return;
    this.store.deleteProject(target.id);
    this.projectToDelete.set(null);
    this.toast.success(`Deleted project "${target.name}"`);
  }
}
