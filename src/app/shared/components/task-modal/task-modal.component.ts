import { Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  LucideAngularModule,
  X,
  Trash2,
  Copy,
  CheckSquare,
  Bug,
  Bookmark,
  MessageSquare,
  Clock,
  Paperclip,
  Plus,
  AlertTriangle,
  Send,
  Tag,
} from 'lucide-angular';
import { TaskflowStoreService } from '../../../core/services/taskflow-store.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { TaskItem, TaskPriority, TaskType } from '../../../core/models/task.model';
import { AvatarComponent } from '../avatar/avatar.component';
import { PriorityBadgeComponent } from '../priority-badge/priority-badge.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { RelativeTimePipe } from '../../pipes/relative-time.pipe';

@Component({
  selector: 'tf-task-modal',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    LucideAngularModule,
    AvatarComponent,
    PriorityBadgeComponent,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    RelativeTimePipe,
  ],
  templateUrl: './task-modal.component.html',
  styleUrl: './task-modal.component.css',
})
export class TaskModalComponent {
  readonly store = inject(TaskflowStoreService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly XIcon = X;
  readonly TrashIcon = Trash2;
  readonly CopyIcon = Copy;
  readonly TaskIcon = CheckSquare;
  readonly BugIcon = Bug;
  readonly StoryIcon = Bookmark;
  readonly CommentIcon = MessageSquare;
  readonly ClockIcon = Clock;
  readonly ClipIcon = Paperclip;
  readonly PlusIcon = Plus;
  readonly AlertIcon = AlertTriangle;
  readonly SendIcon = Send;
  readonly TagIcon = Tag;

  readonly priorities: TaskPriority[] = ['low', 'medium', 'high', 'critical'];
  readonly types: Array<{ value: TaskType; label: string }> = [
    { value: 'story', label: 'Story' },
    { value: 'task', label: 'Task' },
    { value: 'bug', label: 'Bug' },
  ];
  readonly quickLabels = ['Frontend', 'Backend', 'UI/UX', 'API', 'Security', 'Bug', 'QA', 'Performance'];

  readonly activeTab = signal<'comments' | 'activity'>('comments');
  readonly labels = signal<string[]>([]);
  readonly newLabel = signal('');
  readonly newComment = signal('');
  readonly newAttachmentName = signal('');
  readonly confirmDeleteOpen = signal(false);

  readonly currentTask = computed<TaskItem | undefined>(() => {
    const req = this.store.taskModalRequest();
    if (!req || req.mode !== 'edit' || !req.taskId) return undefined;
    return this.store.tasks().find((t) => t.id === req.taskId);
  });

  readonly taskActivities = computed(() => {
    const task = this.currentTask();
    if (!task) return [];
    return this.store.activities().filter((a) => a.taskId === task.id);
  });

  readonly availableColumns = computed(() => {
    const projId = this.form.controls.projectId.value || this.store.activeProjectId();
    const proj = this.store.getProjectById(projId) ?? this.store.activeProject();
    return (proj?.columns ?? []).slice().sort((a, b) => a.order - b.order);
  });

  readonly form = this.fb.nonNullable.group({
    projectId: ['', Validators.required],
    type: ['task' as TaskType, Validators.required],
    title: ['', [Validators.required, Validators.minLength(3)]],
    description: [''],
    status: ['TO DO', Validators.required],
    priority: ['medium' as TaskPriority, Validators.required],
    assigneeId: [''],
    reporterId: ['user-1', Validators.required],
    startDate: [''],
    dueDate: [''],
    estimatedEffort: [4, [Validators.min(0), Validators.max(200)]],
  });

  constructor() {
    effect(() => {
      const req = this.store.taskModalRequest();
      if (!req) return;

      this.activeTab.set('comments');
      this.newComment.set('');
      this.newLabel.set('');
      this.newAttachmentName.set('');

      if (req.mode === 'edit' && req.taskId) {
        const task = this.store.tasks().find((t) => t.id === req.taskId);
        if (task) {
          this.form.reset({
            projectId: task.projectId,
            type: task.type,
            title: task.title,
            description: task.description,
            status: task.status,
            priority: task.priority,
            assigneeId: task.assigneeId ?? '',
            reporterId: task.reporterId,
            startDate: task.startDate,
            dueDate: task.dueDate,
            estimatedEffort: task.estimatedEffort,
          });
          this.labels.set([...task.labels]);
          return;
        }
      }

      const today = this.store.getLocalDateString();
      const defaultDue = new Date();
      defaultDue.setDate(defaultDue.getDate() + 5);
      this.form.reset({
        projectId: req.presetProjectId ?? this.store.activeProjectId(),
        type: 'task',
        title: '',
        description: '',
        status: req.presetStatus ?? 'TO DO',
        priority: 'medium',
        assigneeId: req.presetAssigneeId ?? '',
        reporterId: this.auth.currentUser()?.id ?? 'user-1',
        startDate: today,
        dueDate: req.presetDueDate ?? this.store.getLocalDateString(defaultDue),
        estimatedEffort: 4,
      });
      this.labels.set(['Frontend']);
    });
  }

  getTypeIcon(type: TaskType) {
    switch (type) {
      case 'bug':
        return Bug;
      case 'story':
        return Bookmark;
      default:
        return CheckSquare;
    }
  }

  addLabel(labelValue?: string): void {
    const clean = (labelValue ?? this.newLabel()).trim();
    if (!clean) return;
    if (!this.labels().includes(clean)) {
      this.labels.update((list) => [...list, clean]);
    }
    this.newLabel.set('');
  }

  removeLabel(label: string): void {
    this.labels.update((list) => list.filter((l) => l !== label));
  }

  submitComment(): void {
    const task = this.currentTask();
    if (!task) return;
    const text = this.newComment().trim();
    if (!text) return;
    this.store.addComment(task.id, text);
    this.newComment.set('');
    this.toast.success('Comment posted');
  }

  addAttachment(): void {
    const task = this.currentTask();
    const name = this.newAttachmentName().trim();
    if (!task || !name) return;
    this.store.addAttachmentMeta(task.id, name, '420 KB', 'application/octet-stream');
    this.newAttachmentName.set('');
    this.toast.info(`Attached "${name}"`);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const task = this.currentTask();
    if (!file || !task) return;
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const formattedSize = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
    this.store.addAttachmentMeta(task.id, file.name, formattedSize, file.type || 'application/octet-stream');
    input.value = '';
    this.toast.info(`Attached "${file.name}"`);
  }

  duplicateCurrentTask(): void {
    const task = this.currentTask();
    if (!task) return;
    const copy = this.store.duplicateTask(task.id);
    if (copy) {
      this.toast.success(`Duplicated as ${copy.id}`);
      this.store.openEditTaskModal(copy.id);
    }
  }

  requestDelete(): void {
    const task = this.currentTask();
    if (!task) return;
    if (this.store.settings().preferences.confirmBeforeDelete) {
      this.confirmDeleteOpen.set(true);
    } else {
      this.confirmDelete();
    }
  }

  confirmDelete(): void {
    const task = this.currentTask();
    if (!task) return;
    this.store.deleteTask(task.id);
    this.confirmDeleteOpen.set(false);
    this.toast.success(`Deleted ${task.id}`);
    this.close();
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const req = this.store.taskModalRequest();

    if (req?.mode === 'edit' && req.taskId) {
      this.store.updateTask(req.taskId, {
        projectId: v.projectId,
        type: v.type,
        title: v.title.trim(),
        description: v.description.trim(),
        status: v.status,
        priority: v.priority,
        assigneeId: v.assigneeId || null,
        reporterId: v.reporterId,
        startDate: v.startDate,
        dueDate: v.dueDate,
        estimatedEffort: Number(v.estimatedEffort) || 0,
        labels: this.labels(),
      });
      this.toast.success(`Updated ${req.taskId}`);
    } else {
      const created = this.store.createTask({
        projectId: v.projectId,
        type: v.type,
        title: v.title.trim(),
        description: v.description.trim(),
        status: v.status,
        priority: v.priority,
        assigneeId: v.assigneeId || null,
        reporterId: v.reporterId,
        startDate: v.startDate,
        dueDate: v.dueDate,
        estimatedEffort: Number(v.estimatedEffort) || 0,
        labels: this.labels(),
      });
      this.toast.success(`Created ${created.id}`);
    }

    this.close();
  }

  close(): void {
    this.store.closeTaskModal();
  }
}
