export type ProjectStatus = 'Active' | 'Planning' | 'On Hold' | 'Completed';
export type ProjectCategory = 'Software' | 'Mobile' | 'Platform' | 'Security' | 'Design';
export type ProjectHealth = 'On Track' | 'At Risk' | 'Behind';

export interface KanbanColumn {
  id: string;
  title: string;
  color: string;
  order: number;
  wipLimit?: number;
  isDoneColumn?: boolean;
}

export interface Project {
  id: string;
  key: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  status: ProjectStatus;
  category: ProjectCategory;
  leadId: string;
  color: string;
  columns: KanbanColumn[];
  createdAt: string;
  updatedAt: string;
}

export const DEFAULT_KANBAN_COLUMNS: KanbanColumn[] = [
  { id: 'BACKLOG', title: 'BACKLOG', color: '#64748b', order: 0 },
  { id: 'TO DO', title: 'TO DO', color: '#3b82f6', order: 1 },
  { id: 'IN PROGRESS', title: 'IN PROGRESS', color: '#f59e0b', order: 2, wipLimit: 6 },
  { id: 'IN REVIEW', title: 'IN REVIEW', color: '#8b5cf6', order: 3, wipLimit: 4 },
  { id: 'DONE', title: 'DONE', color: '#10b981', order: 4, isDoneColumn: true },
];
