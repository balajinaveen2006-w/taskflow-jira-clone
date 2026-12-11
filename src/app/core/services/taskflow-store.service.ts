import { Injectable, computed, signal } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import {
  DEFAULT_SETTINGS,
  DEMO_ACTIVITIES,
  DEMO_NOTIFICATIONS,
  DEMO_PROJECTS,
  DEMO_TASKS,
  DEMO_USERS,
} from '../data/seed-data';
import { NotificationItem } from '../models/notification.model';
import {
  DEFAULT_KANBAN_COLUMNS,
  KanbanColumn,
  Project,
  ProjectHealth,
} from '../models/project.model';
import { AppSettings } from '../models/settings.model';
import {
  ActivityAction,
  ActivityItem,
  AttachmentMeta,
  CommentItem,
  TaskFilter,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from '../models/task.model';
import { User } from '../models/user.model';
import { AuthService } from './auth.service';
import { StorageService } from './storage.service';
import { ThemeService } from './theme.service';

export interface ProjectSummaryStats {
  project: Project;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  completionPercent: number;
  health: ProjectHealth;
}

export interface MemberWorkloadStats {
  user: User;
  assignedCount: number;
  inProgressCount: number;
  completedCount: number;
  overdueCount: number;
  totalEffortHours: number;
  completionRate: number;
  workloadStatus: 'Available' | 'Balanced' | 'Overloaded';
}

export interface TaskModalRequest {
  mode: 'create' | 'edit';
  taskId?: string;
  presetStatus?: TaskStatus;
  presetProjectId?: string;
  presetDueDate?: string;
  presetAssigneeId?: string;
}

@Injectable({
  providedIn: 'root',
})
export class TaskflowStoreService {
  private readonly keys = {
    projects: 'projects',
    tasks: 'tasks',
    users: 'users',
    activities: 'activities',
    notifications: 'notifications',
    settings: 'settings',
    activeProjectId: 'active_project_id',
    recentlyViewed: 'recently_viewed',
  };

  // RxJS subjects for stream consumers & future REST API interoperability
  private readonly projectsSubject = new BehaviorSubject<Project[]>([]);
  private readonly tasksSubject = new BehaviorSubject<TaskItem[]>([]);
  readonly projects$ = this.projectsSubject.asObservable();
  readonly tasks$ = this.tasksSubject.asObservable();

  // Reactive Signals
  readonly projects = signal<Project[]>([]);
  readonly tasks = signal<TaskItem[]>([]);
  readonly users = signal<User[]>([]);
  readonly activities = signal<ActivityItem[]>([]);
  readonly notifications = signal<NotificationItem[]>([]);
  readonly settings = signal<AppSettings>(DEFAULT_SETTINGS);
  readonly activeProjectId = signal<string>('proj-tf');
  readonly recentlyViewedTaskIds = signal<string[]>([]);

  // Global UI Modal Triggers
  readonly taskModalRequest = signal<TaskModalRequest | null>(null);
  readonly projectModalState = signal<{ open: boolean; projectId?: string }>({ open: false });
  readonly searchDrawerOpen = signal<boolean>(false);

  // Derived Signals
  readonly activeProject = computed<Project | undefined>(() => {
    const id = this.activeProjectId();
    const list = this.projects();
    return list.find((p) => p.id === id) ?? list[0];
  });

  readonly activeColumns = computed<KanbanColumn[]>(() => {
    const proj = this.activeProject();
    return (proj?.columns?.length ? proj.columns : DEFAULT_KANBAN_COLUMNS)
      .slice()
      .sort((a, b) => a.order - b.order);
  });

  readonly unreadNotificationCount = computed(
    () => this.notifications().filter((n) => !n.read).length
  );

  readonly recentlyViewedTasks = computed<TaskItem[]>(() => {
    const taskMap = new Map(this.tasks().map((t) => [t.id, t]));
    return this.recentlyViewedTaskIds()
      .map((id) => taskMap.get(id))
      .filter((t): t is TaskItem => Boolean(t));
  });

  readonly dashboardMetrics = computed(() => {
    const allTasks = this.tasks();
    const allProjects = this.projects();
    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter((t) => this.isTaskDone(t)).length;
    const inProgressTasks = allTasks.filter(
      (t) => t.status === 'IN PROGRESS' || t.status === 'IN REVIEW'
    ).length;
    const pendingTasks = allTasks.filter((t) => !this.isTaskDone(t)).length;
    const overdueTasks = allTasks.filter((t) => this.isTaskOverdue(t)).length;
    const completionPercentage =
      totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    return {
      totalProjects: allProjects.length,
      activeProjects: allProjects.filter((p) => p.status === 'Active').length,
      totalTasks,
      completedTasks,
      pendingTasks,
      inProgressTasks,
      overdueTasks,
      completionPercentage,
    };
  });

  constructor(
    private readonly storage: StorageService,
    private readonly auth: AuthService,
    private readonly themeService: ThemeService
  ) {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    const users = this.storage.get<User[]>(this.keys.users, DEMO_USERS);
    const projects = this.storage.get<Project[]>(this.keys.projects, DEMO_PROJECTS);
    const tasks = this.storage.get<TaskItem[]>(this.keys.tasks, DEMO_TASKS);
    const activities = this.storage.get<ActivityItem[]>(this.keys.activities, DEMO_ACTIVITIES);
    const notifications = this.storage.get<NotificationItem[]>(
      this.keys.notifications,
      DEMO_NOTIFICATIONS
    );
    const settings = this.storage.get<AppSettings>(this.keys.settings, DEFAULT_SETTINGS);
    const activeProjId = this.storage.get<string>(
      this.keys.activeProjectId,
      projects[0]?.id ?? 'proj-tf'
    );
    const recentIds = this.storage.get<string[]>(this.keys.recentlyViewed, ['TF-102', 'TF-105']);

    // Ensure initial seed is persisted if first visit
    this.storage.set(this.keys.users, users);
    this.storage.set(this.keys.projects, projects);
    this.storage.set(this.keys.tasks, tasks);
    this.storage.set(this.keys.activities, activities);
    this.storage.set(this.keys.notifications, notifications);
    this.storage.set(this.keys.settings, settings);

    this.users.set(users);
    this.projects.set(projects);
    this.projectsSubject.next(projects);
    this.tasks.set(tasks);
    this.tasksSubject.next(tasks);
    this.activities.set(activities);
    this.notifications.set(notifications);
    this.settings.set(settings);
    this.activeProjectId.set(
      projects.some((p) => p.id === activeProjId) ? activeProjId : projects[0]?.id ?? ''
    );
    this.recentlyViewedTaskIds.set(recentIds);
  }

  // Reload users if auth registered a new user
  syncUsersFromStorage(): void {
    const users = this.storage.get<User[]>(this.keys.users, DEMO_USERS);
    this.users.set(users);
  }

  setActiveProject(projectId: string): void {
    this.activeProjectId.set(projectId);
    this.storage.set(this.keys.activeProjectId, projectId);
  }

  // Modal helpers
  openCreateTaskModal(preset?: Omit<TaskModalRequest, 'mode'>): void {
    this.taskModalRequest.set({
      mode: 'create',
      presetProjectId: preset?.presetProjectId ?? this.activeProjectId(),
      presetStatus: preset?.presetStatus ?? 'TO DO',
      presetDueDate: preset?.presetDueDate,
      presetAssigneeId: preset?.presetAssigneeId,
    });
  }

  openEditTaskModal(taskId: string): void {
    this.trackRecentlyViewed(taskId);
    this.taskModalRequest.set({ mode: 'edit', taskId });
  }

  closeTaskModal(): void {
    this.taskModalRequest.set(null);
  }

  openProjectModal(projectId?: string): void {
    this.projectModalState.set({ open: true, projectId });
  }

  closeProjectModal(): void {
    this.projectModalState.set({ open: false });
  }

  openSearchDrawer(): void {
    this.searchDrawerOpen.set(true);
  }

  closeSearchDrawer(): void {
    this.searchDrawerOpen.set(false);
  }

  trackRecentlyViewed(taskId: string): void {
    const updated = [taskId, ...this.recentlyViewedTaskIds().filter((id) => id !== taskId)].slice(
      0,
      6
    );
    this.recentlyViewedTaskIds.set(updated);
    this.storage.set(this.keys.recentlyViewed, updated);
  }

  // --- Date & Status Helpers ---
  getLocalDateString(date = new Date()): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  isTaskDone(task: TaskItem): boolean {
    if (task.status === 'DONE') return true;
    const project = this.projects().find((p) => p.id === task.projectId);
    const col = project?.columns.find((c) => c.id === task.status);
    return Boolean(col?.isDoneColumn);
  }

  isTaskOverdue(task: TaskItem): boolean {
    if (!task.dueDate || this.isTaskDone(task)) {
      return false;
    }
    const today = this.getLocalDateString();
    return task.dueDate < today;
  }

  isTaskDueToday(task: TaskItem): boolean {
    if (!task.dueDate || this.isTaskDone(task)) {
      return false;
    }
    return task.dueDate === this.getLocalDateString();
  }

  isTaskDueWithinDays(task: TaskItem, days: number): boolean {
    if (!task.dueDate || this.isTaskDone(task)) {
      return false;
    }
    const today = this.getLocalDateString();
    const limit = new Date();
    limit.setDate(limit.getDate() + days);
    const limitStr = this.getLocalDateString(limit);
    return task.dueDate >= today && task.dueDate <= limitStr;
  }

  getSmartPriorityScore(task: TaskItem): number {
    if (this.isTaskDone(task)) return 0;
    const priorityWeights: Record<TaskPriority, number> = {
      critical: 45,
      high: 30,
      medium: 18,
      low: 8,
    };
    let score = priorityWeights[task.priority] ?? 10;
    if (this.isTaskOverdue(task)) score += 35;
    else if (this.isTaskDueToday(task)) score += 22;
    else if (this.isTaskDueWithinDays(task, 3)) score += 12;
    return score;
  }

  getSmartUrgencyLabel(task: TaskItem): string | null {
    if (this.isTaskDone(task)) return null;
    if (this.isTaskOverdue(task)) return 'Overdue';
    if (this.isTaskDueToday(task)) return 'Due Today';
    if (task.priority === 'critical') return 'Urgent';
    if (this.isTaskDueWithinDays(task, 2)) return 'Due Soon';
    return null;
  }

  // --- Filtering & Sorting ---
  filterAndSortTasks(tasks: TaskItem[], filter: Partial<TaskFilter>): TaskItem[] {
    const currentUserId = this.auth.currentUser()?.id;
    const search = (filter.search ?? '').trim().toLowerCase();

    const filtered = tasks.filter((task) => {
      if (search) {
        const hay = `${task.id} ${task.title} ${task.description} ${task.labels.join(' ')}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (filter.projectId && filter.projectId !== 'all' && task.projectId !== filter.projectId) {
        return false;
      }
      if (filter.status && filter.status !== 'all' && task.status !== filter.status) {
        return false;
      }
      if (filter.priority && filter.priority !== 'all' && task.priority !== filter.priority) {
        return false;
      }
      if (filter.assigneeId && filter.assigneeId !== 'all') {
        if (filter.assigneeId === 'unassigned') {
          if (task.assigneeId !== null) return false;
        } else if (task.assigneeId !== filter.assigneeId) {
          return false;
        }
      }
      if (filter.onlyMyTasks && currentUserId && task.assigneeId !== currentUserId) {
        return false;
      }
      if (filter.dueDate && filter.dueDate !== 'all') {
        switch (filter.dueDate) {
          case 'overdue':
            if (!this.isTaskOverdue(task)) return false;
            break;
          case 'today':
            if (!this.isTaskDueToday(task)) return false;
            break;
          case 'week':
            if (!this.isTaskDueWithinDays(task, 7)) return false;
            break;
          case 'upcoming':
            if (!task.dueDate || task.dueDate < this.getLocalDateString() || this.isTaskDone(task)) {
              return false;
            }
            break;
          case 'none':
            if (task.dueDate) return false;
            break;
        }
      }
      return true;
    });

    const sortBy = filter.sortBy ?? 'smart';
    const priorityRank: Record<TaskPriority, number> = {
      critical: 4,
      high: 3,
      medium: 2,
      low: 1,
    };

    return filtered.slice().sort((a, b) => {
      switch (sortBy) {
        case 'smart':
          return this.getSmartPriorityScore(b) - this.getSmartPriorityScore(a);
        case 'priority':
          return priorityRank[b.priority] - priorityRank[a.priority];
        case 'dueDate': {
          const da = a.dueDate || '9999-12-31';
          const db = b.dueDate || '9999-12-31';
          return da.localeCompare(db);
        }
        case 'title':
          return a.title.localeCompare(b.title);
        case 'updatedAt':
        default:
          return b.updatedAt.localeCompare(a.updatedAt);
      }
    });
  }

  // --- Project CRUD & Stats ---
  getProjectSummary(project: Project): ProjectSummaryStats {
    const projectTasks = this.tasks().filter((t) => t.projectId === project.id);
    const totalTasks = projectTasks.length;
    const completedTasks = projectTasks.filter((t) => this.isTaskDone(t)).length;
    const inProgressTasks = projectTasks.filter(
      (t) => t.status === 'IN PROGRESS' || t.status === 'IN REVIEW'
    ).length;
    const pendingTasks = totalTasks - completedTasks;
    const overdueTasks = projectTasks.filter((t) => this.isTaskOverdue(t)).length;
    const completionPercent =
      totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    let health: ProjectHealth = 'On Track';
    if (overdueTasks >= 2 || (totalTasks > 0 && overdueTasks / totalTasks >= 0.25)) {
      health = 'Behind';
    } else if (overdueTasks === 1 || (project.endDate && project.endDate < this.getLocalDateString() && completionPercent < 100)) {
      health = 'At Risk';
    }

    return {
      project,
      totalTasks,
      completedTasks,
      inProgressTasks,
      pendingTasks,
      overdueTasks,
      completionPercent,
      health,
    };
  }

  createProject(input: {
    name: string;
    key: string;
    description: string;
    startDate: string;
    endDate: string;
    status: Project['status'];
    category: Project['category'];
    color: string;
    leadId: string;
  }): Project {
    const now = new Date().toISOString();
    const cleanKey = input.key.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'PRJ';
    const newProject: Project = {
      id: `proj-${Date.now()}`,
      key: cleanKey,
      name: input.name.trim(),
      description: input.description.trim(),
      startDate: input.startDate,
      endDate: input.endDate,
      status: input.status,
      category: input.category,
      leadId: input.leadId,
      color: input.color,
      columns: DEFAULT_KANBAN_COLUMNS.map((c) => ({ ...c })),
      createdAt: now,
      updatedAt: now,
    };

    const next = [newProject, ...this.projects()];
    this.saveProjects(next);
    this.setActiveProject(newProject.id);
    return newProject;
  }

  updateProject(
    projectId: string,
    patch: Partial<
      Pick<
        Project,
        'name' | 'key' | 'description' | 'startDate' | 'endDate' | 'status' | 'category' | 'color' | 'leadId' | 'columns'
      >
    >
  ): void {
    const next = this.projects().map((p) =>
      p.id === projectId ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
    );
    this.saveProjects(next);
  }

  deleteProject(projectId: string): void {
    const nextProjects = this.projects().filter((p) => p.id !== projectId);
    const nextTasks = this.tasks().filter((t) => t.projectId !== projectId);
    this.saveProjects(nextProjects);
    this.saveTasks(nextTasks);

    if (this.activeProjectId() === projectId) {
      this.setActiveProject(nextProjects[0]?.id ?? '');
    }
  }

  updateProjectColumns(projectId: string, columns: KanbanColumn[]): void {
    const normalized = columns.map((col, idx) => ({ ...col, order: idx }));
    this.updateProject(projectId, { columns: normalized });
  }

  // --- Task CRUD, Drag & Drop, Bulk Actions ---
  createTask(input: {
    title: string;
    description: string;
    type: TaskItem['type'];
    status: TaskStatus;
    priority: TaskPriority;
    assigneeId: string | null;
    reporterId: string;
    projectId: string;
    startDate: string;
    dueDate: string;
    labels: string[];
    estimatedEffort: number;
    attachments?: AttachmentMeta[];
  }): TaskItem {
    const now = new Date().toISOString();
    const project = this.projects().find((p) => p.id === input.projectId);
    const prefix = project?.key || 'TF';

    // Generate next unique sequential ID like TF-109
    const existingNumbers = this.tasks()
      .filter((t) => t.id.startsWith(`${prefix}-`))
      .map((t) => parseInt(t.id.split('-')[1] || '100', 10))
      .filter((n) => !Number.isNaN(n));
    const nextNumber = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 101;
    const id = `${prefix}-${nextNumber}`;

    const columnTasks = this.tasks().filter(
      (t) => t.projectId === input.projectId && t.status === input.status
    );

    const newTask: TaskItem = {
      id,
      title: input.title.trim(),
      description: input.description.trim(),
      type: input.type,
      status: input.status,
      priority: input.priority,
      assigneeId: input.assigneeId,
      reporterId: input.reporterId,
      projectId: input.projectId,
      startDate: input.startDate,
      dueDate: input.dueDate,
      labels: input.labels,
      estimatedEffort: input.estimatedEffort || 0,
      listPosition: columnTasks.length,
      comments: [],
      attachments: input.attachments ?? [],
      createdAt: now,
      updatedAt: now,
    };

    this.saveTasks([newTask, ...this.tasks()]);
    this.logActivity(id, 'created', `Created ${id}: "${newTask.title}"`);

    if (newTask.assigneeId) {
      const assigneeName = this.getUserName(newTask.assigneeId);
      this.pushNotification({
        type: 'assigned',
        title: `New Task ${id}`,
        message: `"${newTask.title}" was assigned to ${assigneeName}.`,
        taskId: id,
        projectId: newTask.projectId,
      });
    }

    return newTask;
  }

  updateTask(taskId: string, patch: Partial<TaskItem>): void {
    const existing = this.tasks().find((t) => t.id === taskId);
    if (!existing) return;

    const now = new Date().toISOString();
    const updated: TaskItem = {
      ...existing,
      ...patch,
      updatedAt: now,
    };

    this.saveTasks(this.tasks().map((t) => (t.id === taskId ? updated : t)));

    // Log specific activity transitions
    if (patch.status && patch.status !== existing.status) {
      this.logActivity(
        taskId,
        'status_changed',
        `Moved ${taskId} from ${existing.status} to ${patch.status}`
      );
      this.pushNotification({
        type: 'update',
        title: `Task ${taskId} Updated`,
        message: `"${updated.title}" moved to ${patch.status}.`,
        taskId,
        projectId: updated.projectId,
      });
    } else if (patch.assigneeId !== undefined && patch.assigneeId !== existing.assigneeId) {
      const name = patch.assigneeId ? this.getUserName(patch.assigneeId) : 'Unassigned';
      this.logActivity(taskId, 'assigned', `Assigned ${taskId} to ${name}`);
      if (patch.assigneeId) {
        this.pushNotification({
          type: 'assigned',
          title: `Task Assigned: ${taskId}`,
          message: `"${updated.title}" assigned to ${name}.`,
          taskId,
          projectId: updated.projectId,
        });
      }
    } else if (patch.priority && patch.priority !== existing.priority) {
      this.logActivity(
        taskId,
        'priority_changed',
        `Changed ${taskId} priority from ${existing.priority} to ${patch.priority}`
      );
    } else {
      this.logActivity(taskId, 'updated', `Updated details for ${taskId}`);
    }
  }

  moveTaskOnBoard(taskId: string, targetStatus: TaskStatus, targetOrderedIds: string[]): void {
    const existing = this.tasks().find((t) => t.id === taskId);
    if (!existing) return;

    const now = new Date().toISOString();
    const positionMap = new Map<string, number>();
    targetOrderedIds.forEach((id, index) => positionMap.set(id, index));

    const next = this.tasks().map((task) => {
      if (task.id === taskId) {
        return {
          ...task,
          status: targetStatus,
          listPosition: positionMap.get(task.id) ?? 0,
          updatedAt: now,
        };
      }
      if (positionMap.has(task.id)) {
        return {
          ...task,
          listPosition: positionMap.get(task.id)!,
        };
      }
      return task;
    });

    this.saveTasks(next);

    if (existing.status !== targetStatus) {
      this.logActivity(
        taskId,
        'status_changed',
        `Moved ${taskId} from ${existing.status} to ${targetStatus}`
      );
      this.pushNotification({
        type: 'update',
        title: `Board Update: ${taskId}`,
        message: `"${existing.title}" moved to ${targetStatus}.`,
        taskId,
        projectId: existing.projectId,
      });
    }
  }

  duplicateTask(taskId: string): TaskItem | null {
    const src = this.tasks().find((t) => t.id === taskId);
    if (!src) return null;

    const duplicated = this.createTask({
      title: `${src.title} (Copy)`,
      description: src.description,
      type: src.type,
      status: src.status,
      priority: src.priority,
      assigneeId: src.assigneeId,
      reporterId: this.auth.currentUser()?.id ?? src.reporterId,
      projectId: src.projectId,
      startDate: src.startDate,
      dueDate: src.dueDate,
      labels: [...src.labels],
      estimatedEffort: src.estimatedEffort,
      attachments: src.attachments.map((a) => ({ ...a })),
    });

    this.logActivity(duplicated.id, 'duplicated', `Duplicated from ${src.id}`);
    return duplicated;
  }

  deleteTask(taskId: string): void {
    const target = this.tasks().find((t) => t.id === taskId);
    this.saveTasks(this.tasks().filter((t) => t.id !== taskId));
    this.recentlyViewedTaskIds.set(
      this.recentlyViewedTaskIds().filter((id) => id !== taskId)
    );
    this.storage.set(this.keys.recentlyViewed, this.recentlyViewedTaskIds());
    if (target) {
      this.logActivity(taskId, 'updated', `Deleted ${taskId}: "${target.title}"`);
    }
  }

  bulkUpdateTasks(
    taskIds: string[],
    patch: { status?: TaskStatus; priority?: TaskPriority; assigneeId?: string | null }
  ): void {
    const idSet = new Set(taskIds);
    const now = new Date().toISOString();
    const next = this.tasks().map((t) => (idSet.has(t.id) ? { ...t, ...patch, updatedAt: now } : t));
    this.saveTasks(next);

    taskIds.forEach((id) => {
      if (patch.status) {
        this.logActivity(id, 'status_changed', `Bulk updated ${id} status to ${patch.status}`);
      } else if (patch.priority) {
        this.logActivity(id, 'priority_changed', `Bulk updated ${id} priority to ${patch.priority}`);
      }
    });
  }

  bulkDeleteTasks(taskIds: string[]): void {
    const idSet = new Set(taskIds);
    this.saveTasks(this.tasks().filter((t) => !idSet.has(t.id)));
  }

  // --- Comments & Attachments ---
  addComment(taskId: string, message: string): CommentItem | null {
    const clean = message.trim();
    if (!clean) return null;

    const authorId = this.auth.currentUser()?.id ?? 'user-1';
    const comment: CommentItem = {
      id: `cmt-${Date.now()}`,
      taskId,
      authorId,
      message: clean,
      createdAt: new Date().toISOString(),
    };

    const next = this.tasks().map((t) =>
      t.id === taskId
        ? { ...t, comments: [...t.comments, comment], updatedAt: new Date().toISOString() }
        : t
    );
    this.saveTasks(next);
    this.logActivity(
      taskId,
      'commented',
      `Commented on ${taskId}: "${clean.slice(0, 60)}${clean.length > 60 ? '...' : ''}"`
    );

    const task = this.tasks().find((t) => t.id === taskId);
    if (task) {
      this.pushNotification({
        type: 'comment',
        title: `New Comment on ${taskId}`,
        message: `${this.getUserName(authorId)} commented: "${clean.slice(0, 50)}"`,
        taskId,
        projectId: task.projectId,
      });
    }

    return comment;
  }

  addAttachmentMeta(taskId: string, name: string, size = '256 KB', type = 'application/octet-stream'): void {
    const uploader = this.auth.currentUser()?.id ?? 'user-1';
    const attachment: AttachmentMeta = {
      id: `att-${Date.now()}`,
      name: name.trim(),
      size,
      type,
      uploadedBy: uploader,
      uploadedAt: new Date().toISOString(),
    };
    const next = this.tasks().map((t) =>
      t.id === taskId
        ? { ...t, attachments: [...t.attachments, attachment], updatedAt: new Date().toISOString() }
        : t
    );
    this.saveTasks(next);
    this.logActivity(taskId, 'updated', `Attached "${attachment.name}" to ${taskId}`);
  }

  removeAttachmentMeta(taskId: string, attachmentId: string): void {
    const next = this.tasks().map((t) =>
      t.id === taskId
        ? {
            ...t,
            attachments: t.attachments.filter((a) => a.id !== attachmentId),
            updatedAt: new Date().toISOString(),
          }
        : t
    );
    this.saveTasks(next);
  }

  // --- Team & Workload ---
  getTeamWorkload(): MemberWorkloadStats[] {
    const allTasks = this.tasks();
    return this.users().map((user) => {
      const assigned = allTasks.filter((t) => t.assigneeId === user.id);
      const completed = assigned.filter((t) => this.isTaskDone(t));
      const inProgress = assigned.filter(
        (t) => t.status === 'IN PROGRESS' || t.status === 'IN REVIEW'
      );
      const overdue = assigned.filter((t) => this.isTaskOverdue(t));
      const activeCount = assigned.length - completed.length;
      const totalEffortHours = assigned
        .filter((t) => !this.isTaskDone(t))
        .reduce((acc, t) => acc + (t.estimatedEffort || 0), 0);
      const completionRate =
        assigned.length === 0 ? 0 : Math.round((completed.length / assigned.length) * 100);

      let workloadStatus: MemberWorkloadStats['workloadStatus'] = 'Balanced';
      if (activeCount <= 1) workloadStatus = 'Available';
      else if (activeCount >= 5 || totalEffortHours >= 30 || overdue.length >= 2) {
        workloadStatus = 'Overloaded';
      }

      return {
        user,
        assignedCount: assigned.length,
        inProgressCount: inProgress.length,
        completedCount: completed.length,
        overdueCount: overdue.length,
        totalEffortHours,
        completionRate,
        workloadStatus,
      };
    });
  }

  getUserById(userId: string | null | undefined): User | undefined {
    if (!userId) return undefined;
    return this.users().find((u) => u.id === userId);
  }

  getUserName(userId: string | null | undefined): string {
    return this.getUserById(userId)?.name ?? 'Unassigned';
  }

  getProjectById(projectId: string): Project | undefined {
    return this.projects().find((p) => p.id === projectId);
  }

  // --- Notifications ---
  markNotificationRead(notificationId: string, read = true): void {
    const next = this.notifications().map((n) => (n.id === notificationId ? { ...n, read } : n));
    this.notifications.set(next);
    this.storage.set(this.keys.notifications, next);
  }

  markAllNotificationsRead(): void {
    const next = this.notifications().map((n) => ({ ...n, read: true }));
    this.notifications.set(next);
    this.storage.set(this.keys.notifications, next);
  }

  clearReadNotifications(): void {
    const next = this.notifications().filter((n) => !n.read);
    this.notifications.set(next);
    this.storage.set(this.keys.notifications, next);
  }

  // --- Settings & Profile ---
  updateSettings(patch: Partial<AppSettings>): void {
    const current = this.settings();
    const merged: AppSettings = {
      ...current,
      ...patch,
      notifications: {
        ...current.notifications,
        ...(patch.notifications ?? {}),
      },
      preferences: {
        ...current.preferences,
        ...(patch.preferences ?? {}),
      },
    };
    this.settings.set(merged);
    this.storage.set(this.keys.settings, merged);
    if (patch.theme) {
      this.themeService.setTheme(patch.theme);
    }
  }

  updateCurrentUserProfile(patch: Partial<Pick<User, 'name' | 'email' | 'role' | 'avatarColor' | 'title'>>): void {
    const currentUser = this.auth.currentUser();
    if (!currentUser) return;

    const cleanName = (patch.name ?? currentUser.name).trim();
    const initials = cleanName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('');

    const updatedUsers = this.users().map((u) =>
      u.id === currentUser.id
        ? {
            ...u,
            ...patch,
            name: cleanName,
            avatar: initials || u.avatar,
          }
        : u
    );
    this.users.set(updatedUsers);
    this.storage.set(this.keys.users, updatedUsers);
    this.auth.refreshCurrentUserSignal();
  }

  resetDemoData(): void {
    const currentSession = this.auth.session();
    this.storage.clearAllAppKeys();
    this.storage.set(this.keys.users, DEMO_USERS);
    this.storage.set(this.keys.projects, DEMO_PROJECTS);
    this.storage.set(this.keys.tasks, DEMO_TASKS);
    this.storage.set(this.keys.activities, DEMO_ACTIVITIES);
    this.storage.set(this.keys.notifications, DEMO_NOTIFICATIONS);
    this.storage.set(this.keys.settings, DEFAULT_SETTINGS);

    if (currentSession) {
      const validUser = DEMO_USERS.some((u) => u.id === currentSession.userId)
        ? currentSession.userId
        : DEMO_USERS[0].id;
      this.storage.set('auth_session', { ...currentSession, userId: validUser });
    }

    this.themeService.setTheme('light');
    this.loadFromStorage();
    this.auth.refreshCurrentUserSignal();
  }

  // --- Internal Persistence & Logging ---
  private saveProjects(projects: Project[]): void {
    this.projects.set(projects);
    this.projectsSubject.next(projects);
    this.storage.set(this.keys.projects, projects);
  }

  private saveTasks(tasks: TaskItem[]): void {
    this.tasks.set(tasks);
    this.tasksSubject.next(tasks);
    this.storage.set(this.keys.tasks, tasks);
  }

  private logActivity(taskId: string, action: ActivityAction, description: string): void {
    const userId = this.auth.currentUser()?.id ?? 'user-1';
    const item: ActivityItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      taskId,
      action,
      description,
      userId,
      timestamp: new Date().toISOString(),
    };
    const next = [item, ...this.activities()].slice(0, 120);
    this.activities.set(next);
    this.storage.set(this.keys.activities, next);
  }

  private pushNotification(
    input: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>
  ): void {
    const prefs = this.settings().notifications;
    if (input.type === 'assigned' && !prefs.taskAssigned) return;
    if (input.type === 'update' && !prefs.statusUpdates) return;
    if (input.type === 'comment' && !prefs.commentMentions) return;

    const notif: NotificationItem = {
      ...input,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      read: false,
      createdAt: new Date().toISOString(),
    };
    const next = [notif, ...this.notifications()].slice(0, 50);
    this.notifications.set(next);
    this.storage.set(this.keys.notifications, next);
  }
}
