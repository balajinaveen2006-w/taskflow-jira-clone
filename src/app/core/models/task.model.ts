export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type TaskType = 'task' | 'bug' | 'story';
export type TaskStatus = string; // Matches column id e.g. 'BACKLOG' | 'TO DO' | 'IN PROGRESS' | 'IN REVIEW' | 'DONE'

export interface CommentItem {
  id: string;
  taskId: string;
  authorId: string;
  message: string;
  createdAt: string;
}

export type ActivityAction =
  | 'created'
  | 'status_changed'
  | 'assigned'
  | 'priority_changed'
  | 'commented'
  | 'updated'
  | 'duplicated';

export interface ActivityItem {
  id: string;
  taskId: string;
  action: ActivityAction;
  description: string;
  userId: string;
  timestamp: string;
  metadata?: Record<string, string>;
}

export interface AttachmentMeta {
  id: string;
  name: string;
  size: string;
  type: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface TaskItem {
  id: string; // e.g. TF-101
  title: string;
  description: string;
  type: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  reporterId: string;
  projectId: string;
  startDate: string;
  dueDate: string;
  labels: string[];
  estimatedEffort: number; // hours
  listPosition: number;
  comments: CommentItem[];
  attachments: AttachmentMeta[];
  createdAt: string;
  updatedAt: string;
}

export type DueDateFilter = 'all' | 'overdue' | 'today' | 'week' | 'upcoming' | 'none';
export type TaskSortBy = 'smart' | 'dueDate' | 'priority' | 'updatedAt' | 'title';

export interface TaskFilter {
  search: string;
  status: string;
  priority: string;
  assigneeId: string;
  projectId: string;
  dueDate: DueDateFilter;
  onlyMyTasks: boolean;
  sortBy: TaskSortBy;
}
