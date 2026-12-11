import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import {
  LucideAngularModule,
  FolderKanban,
  ListTodo,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  Plus,
  Kanban,
  ArrowRight,
  Calendar,
  Activity,
  History,
} from 'lucide-angular';
import { TaskflowStoreService } from '../../core/services/taskflow-store.service';
import { AuthService } from '../../core/services/auth.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { PriorityBadgeComponent } from '../../shared/components/priority-badge/priority-badge.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { RelativeTimePipe } from '../../shared/pipes/relative-time.pipe';

@Component({
  selector: 'tf-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    LucideAngularModule,
    AvatarComponent,
    PriorityBadgeComponent,
    StatusBadgeComponent,
    RelativeTimePipe,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  readonly store = inject(TaskflowStoreService);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly FolderIcon = FolderKanban;
  readonly TasksIcon = ListTodo;
  readonly DoneIcon = CheckCircle2;
  readonly ClockIcon = Clock;
  readonly AlertIcon = AlertTriangle;
  readonly TrendIcon = TrendingUp;
  readonly PlusIcon = Plus;
  readonly KanbanIcon = Kanban;
  readonly ArrowIcon = ArrowRight;
  readonly CalendarIcon = Calendar;
  readonly ActivityIcon = Activity;
  readonly HistoryIcon = History;

  readonly projectSummaries = computed(() =>
    this.store.projects().map((p) => this.store.getProjectSummary(p))
  );

  readonly upcomingAndOverdueTasks = computed(() => {
    return this.store
      .tasks()
      .filter((t) => !this.store.isTaskDone(t) && Boolean(t.dueDate))
      .slice()
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 7);
  });

  readonly recentActivities = computed(() => this.store.activities().slice(0, 8));

  readonly strokeDasharray = computed(() => {
    const pct = this.store.dashboardMetrics().completionPercentage;
    const circumference = 2 * Math.PI * 36;
    const filled = (pct / 100) * circumference;
    return `${filled} ${circumference}`;
  });

  openProjectBoard(projectId: string): void {
    this.store.setActiveProject(projectId);
    this.router.navigate(['/board']);
  }
}
