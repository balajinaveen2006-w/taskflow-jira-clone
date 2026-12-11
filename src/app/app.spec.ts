import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';
import { TaskflowStoreService } from './core/services/taskflow-store.service';
import { ThemeService } from './core/services/theme.service';
import { ExportService } from './core/services/export.service';
import { LoginComponent } from './features/auth/login.component';
import { RegisterComponent } from './features/auth/register.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ProjectsComponent } from './features/projects/projects.component';
import { BoardComponent } from './features/board/board.component';
import { TasksListComponent } from './features/tasks/tasks-list.component';
import { CalendarComponent } from './features/calendar/calendar.component';
import { TeamComponent } from './features/team/team.component';
import { ReportsComponent } from './features/reports/reports.component';
import { NotificationsComponent } from './features/notifications/notifications.component';
import { SettingsComponent } from './features/settings/settings.component';
import { TaskModalComponent } from './shared/components/task-modal/task-modal.component';

describe('TASKFLOW Complete Application Suite', () => {
  beforeEach(async () => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('should create the root app component', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should handle demo login, registration, and logout', () => {
    const auth = TestBed.inject(AuthService);
    expect(auth.isAuthenticated()).toBeFalse();

    const invalid = auth.login({ email: 'alex.morgan@taskflow.dev', password: 'wrong' });
    expect(invalid.ok).toBeFalse();

    const ok = auth.login({ email: 'alex.morgan@taskflow.dev', password: 'demo1234' });
    expect(ok.ok).toBeTrue();
    expect(auth.isAuthenticated()).toBeTrue();
    expect(auth.currentUser()?.name).toBe('Alex Morgan');

    const reg = auth.register({
      name: 'Jordan Lee',
      email: 'jordan@taskflow.dev',
      password: 'password123',
      role: 'Developer',
    });
    expect(reg.ok).toBeTrue();
    expect(auth.currentUser()?.name).toBe('Jordan Lee');

    auth.logout();
    expect(auth.isAuthenticated()).toBeFalse();
  });

  it('should persist tasks, comments, activity, bulk updates, and projects in LocalStorage', () => {
    const store = TestBed.inject(TaskflowStoreService);
    const auth = TestBed.inject(AuthService);
    auth.loginAsDemoUser('user-1');

    const initialProjCount = store.projects().length;
    const proj = store.createProject({
      name: 'Assessment Portal',
      key: 'ASM',
      description: 'Campus portal',
      startDate: '2026-12-01',
      endDate: '2026-12-30',
      status: 'Active',
      category: 'Software',
      color: '#2563eb',
      leadId: 'user-1',
    });
    expect(store.projects().length).toBe(initialProjCount + 1);

    const task = store.createTask({
      title: 'Verify board drag persistence',
      description: 'Test lifecycle',
      type: 'story',
      status: 'TO DO',
      priority: 'high',
      assigneeId: 'user-1',
      reporterId: 'user-1',
      projectId: proj.id,
      startDate: '2026-12-01',
      dueDate: '2026-12-20',
      labels: ['Frontend'],
      estimatedEffort: 5,
    });
    expect(task.id).toBe('ASM-101');

    store.moveTaskOnBoard(task.id, 'IN REVIEW', [task.id]);
    store.addComment(task.id, 'Verified status transition');

    const updated = store.tasks().find((t) => t.id === task.id)!;
    expect(updated.status).toBe('IN REVIEW');
    expect(updated.comments.length).toBe(1);

    const copy = store.duplicateTask(task.id)!;
    expect(copy.id).toBe('ASM-102');

    store.bulkUpdateTasks([task.id, copy.id], { status: 'DONE' });
    expect(store.tasks().find((t) => t.id === task.id)?.status).toBe('DONE');
    expect(store.tasks().find((t) => t.id === copy.id)?.status).toBe('DONE');

    // Verify LocalStorage contains persisted tasks
    const rawStored = localStorage.getItem('taskflow_v1_tasks');
    expect(rawStored).toContain('ASM-101');

    store.deleteProject(proj.id);
    expect(store.projects().length).toBe(initialProjCount);
  });

  it('should detect overdue tasks and calculate dashboard metrics dynamically', () => {
    const store = TestBed.inject(TaskflowStoreService);
    const beforeTotal = store.dashboardMetrics().totalTasks;
    const beforeOverdue = store.dashboardMetrics().overdueTasks;

    const overdue = store.createTask({
      title: 'Past due defect',
      description: '',
      type: 'bug',
      status: 'TO DO',
      priority: 'critical',
      assigneeId: null,
      reporterId: 'user-1',
      projectId: 'proj-tf',
      startDate: '2020-01-01',
      dueDate: '2020-01-05',
      labels: ['Bug'],
      estimatedEffort: 2,
    });

    expect(store.isTaskOverdue(overdue)).toBeTrue();
    expect(store.dashboardMetrics().totalTasks).toBe(beforeTotal + 1);
    expect(store.dashboardMetrics().overdueTasks).toBe(beforeOverdue + 1);

    store.updateTask(overdue.id, { status: 'DONE' });
    expect(store.dashboardMetrics().overdueTasks).toBe(beforeOverdue);
  });

  it('should filter tasks across search, status, priority, assignee, and dueDate', () => {
    const store = TestBed.inject(TaskflowStoreService);
    const results = store.filterAndSortTasks(store.tasks(), {
      search: 'kanban',
      projectId: 'proj-tf',
      status: 'DONE',
      priority: 'high',
      dueDate: 'all',
      sortBy: 'smart',
    });

    expect(results.some((t) => t.id === 'TF-101')).toBeTrue();
  });

  it('should toggle dark mode and persist theme setting', () => {
    const theme = TestBed.inject(ThemeService);
    expect(theme.theme()).toBe('light');
    theme.toggleTheme();
    expect(theme.theme()).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBeTrue();
    theme.setTheme('light');
    expect(document.documentElement.classList.contains('dark')).toBeFalse();
  });

  it('should trigger CSV download helper cleanly', () => {
    const exporter = TestBed.inject(ExportService);
    const store = TestBed.inject(TaskflowStoreService);
    const clickSpy = spyOn(HTMLAnchorElement.prototype, 'click');
    exporter.exportTasksToCsv(store.tasks(), store.projects(), store.users());
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('should render all primary feature components without template errors', () => {
    const auth = TestBed.inject(AuthService);
    auth.loginAsDemoUser('user-1');
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);

    const components = [
      LoginComponent,
      RegisterComponent,
      DashboardComponent,
      ProjectsComponent,
      BoardComponent,
      TasksListComponent,
      CalendarComponent,
      TeamComponent,
      ReportsComponent,
      NotificationsComponent,
      SettingsComponent,
      TaskModalComponent,
    ];

    for (const cmp of components) {
      const fixture = TestBed.createComponent(cmp as never);
      fixture.detectChanges();
      expect(fixture.nativeElement).toBeTruthy();
      fixture.destroy();
    }
  });
});
