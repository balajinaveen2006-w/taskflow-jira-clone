import { Injectable } from '@angular/core';
import { Project } from '../models/project.model';
import { TaskItem } from '../models/task.model';
import { User } from '../models/user.model';

@Injectable({
  providedIn: 'root',
})
export class ExportService {
  exportTasksToCsv(tasks: TaskItem[], projects: Project[], users: User[], filename = 'taskflow-tasks.csv'): void {
    const headers = [
      'Task ID',
      'Title',
      'Type',
      'Status',
      'Priority',
      'Project',
      'Assignee',
      'Reporter',
      'Start Date',
      'Due Date',
      'Estimated Effort (h)',
      'Labels',
      'Comments',
      'Created At',
      'Updated At',
    ];

    const rows = tasks.map((task) => {
      const project = projects.find((p) => p.id === task.projectId)?.name ?? task.projectId;
      const assignee = users.find((u) => u.id === task.assigneeId)?.name ?? 'Unassigned';
      const reporter = users.find((u) => u.id === task.reporterId)?.name ?? 'Unknown';
      return [
        task.id,
        task.title,
        task.type,
        task.status,
        task.priority,
        project,
        assignee,
        reporter,
        task.startDate || '',
        task.dueDate || '',
        String(task.estimatedEffort ?? 0),
        task.labels.join('; '),
        String(task.comments.length),
        task.createdAt,
        task.updatedAt,
      ];
    });

    this.downloadCsv(headers, rows, filename);
  }

  exportProjectSummaryToCsv(
    summaries: Array<{
      key: string;
      name: string;
      status: string;
      startDate: string;
      endDate: string;
      totalTasks: number;
      completedTasks: number;
      inProgressTasks: number;
      overdueTasks: number;
      completionPercent: number;
      health: string;
    }>,
    filename = 'taskflow-project-summary.csv'
  ): void {
    const headers = [
      'Project Key',
      'Project Name',
      'Status',
      'Start Date',
      'End Date',
      'Total Tasks',
      'Completed Tasks',
      'In Progress Tasks',
      'Overdue Tasks',
      'Completion %',
      'Health',
    ];

    const rows = summaries.map((p) => [
      p.key,
      p.name,
      p.status,
      p.startDate,
      p.endDate,
      String(p.totalTasks),
      String(p.completedTasks),
      String(p.inProgressTasks),
      String(p.overdueTasks),
      `${p.completionPercent}%`,
      p.health,
    ]);

    this.downloadCsv(headers, rows, filename);
  }

  exportReportToCsv(
    statusStats: Array<{ label: string; count: number }>,
    priorityStats: Array<{ label: string; count: number }>,
    teamStats: Array<{ name: string; role: string; assigned: number; completed: number; overdue: number }>,
    filename = 'taskflow-analytics-report.csv'
  ): void {
    const headers = ['Section', 'Metric', 'Value', 'Details'];
    const rows: string[][] = [
      ...statusStats.map((s) => ['Task Status Distribution', s.label, String(s.count), '']),
      ...priorityStats.map((p) => ['Priority Distribution', p.label, String(p.count), '']),
      ...teamStats.map((m) => [
        'Team Workload',
        m.name,
        String(m.assigned),
        `Role: ${m.role} | Completed: ${m.completed} | Overdue: ${m.overdue}`,
      ]),
    ];
    this.downloadCsv(headers, rows, filename);
  }

  private downloadCsv(headers: string[], rows: string[][], filename: string): void {
    const escapeCell = (value: string): string => {
      const normalized = (value ?? '').replace(/\r?\n/g, ' ');
      if (normalized.includes(',') || normalized.includes('"') || normalized.includes('\n')) {
        return `"${normalized.replace(/"/g, '""')}"`;
      }
      return normalized;
    };

    const csvLines = [
      headers.map(escapeCell).join(','),
      ...rows.map((row) => row.map(escapeCell).join(',')),
    ];

    const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
