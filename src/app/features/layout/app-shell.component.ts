import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  LucideAngularModule,
  Search,
  Plus,
  LayoutDashboard,
  Kanban,
  ListTodo,
  FolderKanban,
  Calendar,
  Users,
  BarChart3,
  Bell,
  Settings,
  Sun,
  Moon,
  LogOut,
  Keyboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
} from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { TaskflowStoreService } from '../../core/services/taskflow-store.service';
import { ThemeService } from '../../core/services/theme.service';
import { KeyboardShortcutsService } from '../../core/services/keyboard-shortcuts.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { TaskModalComponent } from '../../shared/components/task-modal/task-modal.component';
import { ProjectModalComponent } from '../../shared/components/project-modal/project-modal.component';
import { SearchDrawerComponent } from '../../shared/components/search-drawer/search-drawer.component';
import { ShortcutsModalComponent } from '../../shared/components/shortcuts-modal/shortcuts-modal.component';

@Component({
  selector: 'tf-app-shell',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LucideAngularModule,
    AvatarComponent,
    TaskModalComponent,
    ProjectModalComponent,
    SearchDrawerComponent,
    ShortcutsModalComponent,
  ],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.css',
})
export class AppShellComponent implements OnInit, OnDestroy {
  readonly store = inject(TaskflowStoreService);
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  readonly shortcuts = inject(KeyboardShortcutsService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly sidebarCollapsed = signal(false);
  readonly mobileMenuOpen = signal(false);

  readonly SearchIcon = Search;
  readonly PlusIcon = Plus;
  readonly SunIcon = Sun;
  readonly MoonIcon = Moon;
  readonly BellIcon = Bell;
  readonly LogOutIcon = LogOut;
  readonly KeyboardIcon = Keyboard;
  readonly MenuIcon = Menu;
  readonly CollapseIcon = PanelLeftClose;
  readonly ExpandIcon = PanelLeftOpen;
  readonly ChevronDownIcon = ChevronDown;

  readonly navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/board', label: 'Kanban Board', icon: Kanban },
    { path: '/tasks', label: 'Tasks & Search', icon: ListTodo },
    { path: '/projects', label: 'Projects', icon: FolderKanban },
    { path: '/calendar', label: 'Calendar', icon: Calendar },
    { path: '/team', label: 'Team', icon: Users },
    { path: '/reports', label: 'Reports', icon: BarChart3 },
    { path: '/notifications', label: 'Notifications', icon: Bell, showBadge: true },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  ngOnInit(): void {
    this.shortcuts.registerShellHandlers({
      onNewTask: () => this.store.openCreateTaskModal(),
      onOpenSearch: () => this.store.openSearchDrawer(),
    });
  }

  ngOnDestroy(): void {
    this.shortcuts.destroyShellHandlers();
  }

  onProjectChange(event: Event): void {
    const projectId = (event.target as HTMLSelectElement).value;
    this.store.setActiveProject(projectId);
    const proj = this.store.getProjectById(projectId);
    if (proj) {
      this.toast.info(`Switched active project to ${proj.name}`);
    }
  }

  toggleTheme(): void {
    const mode = this.theme.toggleTheme();
    this.store.updateSettings({ theme: mode });
  }

  logout(): void {
    this.auth.logout();
    this.toast.info('Signed out of TASKFLOW demo session');
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  goToNotifications(): void {
    this.closeMobileMenu();
    this.router.navigate(['/notifications']);
  }
}
