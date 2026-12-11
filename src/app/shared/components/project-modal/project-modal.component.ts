import { Component, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule, FolderKanban, X } from 'lucide-angular';
import { TaskflowStoreService } from '../../../core/services/taskflow-store.service';
import { ToastService } from '../../../core/services/toast.service';
import { ProjectCategory, ProjectStatus } from '../../../core/models/project.model';

@Component({
  selector: 'tf-project-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule],
  template: `
    @if (store.projectModalState().open) {
      <div class="tf-modal-backdrop" (click)="close()">
        <div class="tf-modal project-modal" (click)="$event.stopPropagation()">
          <div class="tf-modal-header">
            <div style="display: flex; align-items: center; gap: 10px;">
              <lucide-icon [img]="FolderIcon" [size]="18"></lucide-icon>
              <h3 style="margin: 0; font-size: 17px;">
                {{ editingProjectId ? 'Edit Project' : 'Create New Project' }}
              </h3>
            </div>
            <button type="button" class="tf-icon-btn" (click)="close()">
              <lucide-icon [img]="XIcon" [size]="16"></lucide-icon>
            </button>
          </div>

          <form [formGroup]="form" (ngSubmit)="submit()">
            <div class="tf-modal-body" style="display: flex; flex-direction: column; gap: 14px;">
              <div class="form-grid-2">
                <div class="tf-field">
                  <label class="tf-label">Project Name *</label>
                  <input
                    class="tf-input"
                    formControlName="name"
                    placeholder="e.g. Customer Portal v2"
                  />
                  @if (form.controls.name.touched && form.controls.name.invalid) {
                    <span class="tf-error-text">Project name is required (min 2 chars).</span>
                  }
                </div>

                <div class="tf-field">
                  <label class="tf-label">Project Key *</label>
                  <input
                    class="tf-input mono"
                    formControlName="key"
                    placeholder="e.g. CP"
                    maxlength="6"
                    style="text-transform: uppercase;"
                  />
                  @if (form.controls.key.touched && form.controls.key.invalid) {
                    <span class="tf-error-text">Key must be 2–6 letters/numbers.</span>
                  }
                </div>
              </div>

              <div class="tf-field">
                <label class="tf-label">Description</label>
                <textarea
                  class="tf-textarea"
                  formControlName="description"
                  placeholder="Describe the project goals, scope, and deliverables..."
                ></textarea>
              </div>

              <div class="form-grid-2">
                <div class="tf-field">
                  <label class="tf-label">Start Date *</label>
                  <input type="date" class="tf-input" formControlName="startDate" />
                </div>
                <div class="tf-field">
                  <label class="tf-label">Target End Date *</label>
                  <input type="date" class="tf-input" formControlName="endDate" />
                </div>
              </div>

              <div class="form-grid-3">
                <div class="tf-field">
                  <label class="tf-label">Status</label>
                  <select class="tf-select" formControlName="status">
                    @for (st of statuses; track st) {
                      <option [value]="st">{{ st }}</option>
                    }
                  </select>
                </div>

                <div class="tf-field">
                  <label class="tf-label">Category</label>
                  <select class="tf-select" formControlName="category">
                    @for (cat of categories; track cat) {
                      <option [value]="cat">{{ cat }}</option>
                    }
                  </select>
                </div>

                <div class="tf-field">
                  <label class="tf-label">Project Lead</label>
                  <select class="tf-select" formControlName="leadId">
                    @for (u of store.users(); track u.id) {
                      <option [value]="u.id">{{ u.name }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="tf-field">
                <label class="tf-label">Accent Color</label>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                  @for (c of palette; track c) {
                    <button
                      type="button"
                      class="color-swatch"
                      [style.backgroundColor]="c"
                      [class.selected]="form.controls.color.value === c"
                      (click)="form.controls.color.setValue(c)"
                    ></button>
                  }
                </div>
              </div>
            </div>

            <div class="tf-modal-footer">
              <button type="button" class="tf-btn tf-btn-secondary" (click)="close()">Cancel</button>
              <button type="submit" class="tf-btn tf-btn-primary">
                {{ editingProjectId ? 'Save Project' : 'Create Project' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .project-modal {
        max-width: 600px;
      }
      .form-grid-2 {
        display: grid;
        grid-template-columns: 2fr 1fr;
        gap: 12px;
      }
      .form-grid-3 {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
      }
      @media (max-width: 640px) {
        .form-grid-2,
        .form-grid-3 {
          grid-template-columns: 1fr;
        }
      }
      .color-swatch {
        width: 26px;
        height: 26px;
        border-radius: 999px;
        border: 2px solid transparent;
        cursor: pointer;
      }
      .color-swatch.selected {
        outline: 2px solid var(--brand-primary);
        outline-offset: 2px;
      }
    `,
  ],
})
export class ProjectModalComponent {
  readonly store = inject(TaskflowStoreService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly FolderIcon = FolderKanban;
  readonly XIcon = X;

  readonly statuses: ProjectStatus[] = ['Active', 'Planning', 'On Hold', 'Completed'];
  readonly categories: ProjectCategory[] = ['Software', 'Mobile', 'Platform', 'Security', 'Design'];
  readonly palette = ['#2563eb', '#7c3aed', '#059669', '#db2777', '#d97706', '#0891b2', '#dc2626'];

  editingProjectId: string | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    key: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9]{2,6}$/)]],
    description: [''],
    startDate: [this.store.getLocalDateString(), Validators.required],
    endDate: ['', Validators.required],
    status: ['Active' as ProjectStatus],
    category: ['Software' as ProjectCategory],
    leadId: ['user-1'],
    color: ['#2563eb'],
  });

  constructor() {
    effect(() => {
      const state = this.store.projectModalState();
      if (!state.open) return;

      if (state.projectId) {
        const proj = this.store.getProjectById(state.projectId);
        if (proj) {
          this.editingProjectId = proj.id;
          this.form.reset({
            name: proj.name,
            key: proj.key,
            description: proj.description,
            startDate: proj.startDate,
            endDate: proj.endDate,
            status: proj.status,
            category: proj.category,
            leadId: proj.leadId,
            color: proj.color,
          });
          return;
        }
      }

      this.editingProjectId = null;
      const future = new Date();
      future.setDate(future.getDate() + 30);
      this.form.reset({
        name: '',
        key: '',
        description: '',
        startDate: this.store.getLocalDateString(),
        endDate: this.store.getLocalDateString(future),
        status: 'Active',
        category: 'Software',
        leadId: this.store.users()[0]?.id ?? 'user-1',
        color: '#2563eb',
      });
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const val = this.form.getRawValue();
    if (this.editingProjectId) {
      this.store.updateProject(this.editingProjectId, {
        ...val,
        key: val.key.toUpperCase(),
      });
      this.toast.success(`Project "${val.name}" updated`);
    } else {
      const created = this.store.createProject({
        ...val,
        key: val.key.toUpperCase(),
      });
      this.toast.success(`Project "${created.name}" created`);
    }
    this.close();
  }

  close(): void {
    this.store.closeProjectModal();
  }
}
