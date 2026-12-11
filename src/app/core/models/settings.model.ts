export type ThemeMode = 'light' | 'dark';

export interface AppPreferences {
  defaultRoute: '/dashboard' | '/board' | '/tasks';
  compactCards: boolean;
  confirmBeforeDelete: boolean;
  showSubtleAnimations: boolean;
}

export interface AppSettings {
  theme: ThemeMode;
  notifications: {
    taskAssigned: boolean;
    upcomingDeadlines: boolean;
    overdueAlerts: boolean;
    statusUpdates: boolean;
    commentMentions: boolean;
  };
  preferences: AppPreferences;
}
