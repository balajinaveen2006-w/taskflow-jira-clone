export type NotificationType = 'assigned' | 'deadline' | 'overdue' | 'update' | 'comment';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  taskId?: string;
  projectId?: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  taskAssigned: boolean;
  upcomingDeadlines: boolean;
  overdueAlerts: boolean;
  statusUpdates: boolean;
  commentMentions: boolean;
}
