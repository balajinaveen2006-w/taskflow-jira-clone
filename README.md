# TASKFLOW – Smart Project Management (Jira-Style Angular Application)

> An independently implemented, full-featured Jira-inspired project management SaaS application built with **Angular 20**, **TypeScript**, **Angular CDK Drag & Drop**, **Reactive Forms**, **RxJS + Signals**, and **Lucide Icons**, inspired by [`trungvose/jira-clone-angular`](https://github.com/trungvose/jira-clone-angular) and [`jira.trungk18.com/project/board`](https://jira.trungk18.com/project/board).

---

## Disclaimer on Origin & Demo Persistence

- **Independent Implementation**: Inspired by the layout, dual-rail navigation, Kanban board interaction, and issue modal UX of `trungvose/jira-clone-angular`, this project was implemented from scratch using Angular 20 standalone architecture (`app.routes.ts`, `app.config.ts`) so all 14 assessment modules could be cleanly unified.
- **Demo Authentication & LocalStorage**: Authentication and data persistence use client-side demo accounts and browser `LocalStorage` (`taskflow_v1_*`) for assessment demonstration. They do **not** provide production-grade security, and services are structured so HTTP/REST API calls can replace `StorageService` cleanly.

---

## Key Features Implemented

### Core Modules
1. **Authentication UI (`/login`, `/register`)**: Demo login, user registration, Reactive Forms validation, one-click demo login (`alex.morgan@taskflow.dev` / `demo1234`), protected routes (`authGuard` / `guestGuard`), and logout.
2. **Main Dashboard (`/dashboard`)**: Live KPI metrics (Total Projects, Total Tasks, Completed, Pending, In Progress, Overdue, Completion % SVG donut), Project Progress & Health bars, Upcoming Deadlines, Recently Viewed Tasks, and Recent Activity Feed.
3. **Project Management (`/projects`, `/projects/:id`)**: Create, edit, delete (with confirmation), filter, inspect project details, set start/end dates, track progress, and switch active projects.
4. **Kanban Board (`/board`)**: 5 default columns (`BACKLOG`, `TO DO`, `IN PROGRESS`, `IN REVIEW`, `DONE`) powered by Angular CDK Drag & Drop (`cdkDropListGroup`, `cdkDropList`, `cdkDrag`), customizable columns (add/rename/reorder/remove/WIP limits), filter bar (search, avatar filters, "Only My Tasks", priority, due date, sort), and bulk selection actions.
5. **Advanced Task Management**: Unified Jira-style Task Modal (`Create` / `Edit` / `Duplicate` / `Delete`) supporting Task ID (`TF-101`), Type (`story`, `task`, `bug`), Priority (`low`, `medium`, `high`, `critical`), Assignee, Reporter, Start/Due Dates, Estimated Effort, Labels, Attachments metadata, Comments, and Activity Timeline.
6. **Global Search & Filters (`/tasks` & Search Drawer)**: Search across ID/title/description/labels combined with project, status, priority, assignee, due date, and sorting filters.
7. **Calendar View (`/calendar`)**: Monthly calendar grid displaying task due dates, overdue highlights, month navigation, project filtering, and selected-day task drawer.
8. **Team Management (`/team`)**: Team directory with assigned/active/completed/overdue counts, effort hours, completion rate bars, workload status (`Available`, `Balanced`, `Overloaded`), and inline task reassignment.
9. **Reports & Analytics (`/reports`)**: Live SVG charts (Status Distribution Donut, Priority Distribution, Project Completion, Team Workload Stacked Bars, Weekly Activity) + Overdue Task Report table.
10. **Activity & Comments**: Timestamped comments and task-level audit trail (`created`, `status_changed`, `assigned`, `priority_changed`, `commented`, `duplicated`).
11. **Notifications Center (`/notifications`)**: Filterable alerts for assignments, upcoming deadlines, overdue tasks, and updates with read/unread state and mark-all-read.
12. **Data Export**: RFC-4180 CSV export for filtered tasks, board tasks, project summary, and full analytics reports.
13. **Settings (`/settings`)**: Profile editing, notification toggles, application preferences, and Reset Demo Data with confirmation.
14. **Light & Dark Mode**: Full CSS custom property theming persisted across sessions (`T` shortcut or UI toggle).

### Standout Enhancements
- Smart Priority Scoring & Urgency Badges (`Overdue`, `Due Today`, `Urgent`, `Due Soon`)
- Automatic Local-Timezone Overdue Detection
- Project Health Indicator (`On Track`, `At Risk`, `Behind`)
- Team Workload Balancing Overview
- Recently Viewed Tasks Quick Strip
- Global Keyboard Shortcuts (`N` new task, `/` search, `D` dashboard, `B` board, `C` calendar, `T` theme, `?` help)
- Bulk Task Selection & Batch Status/Priority/Delete
- Duplicate Task & Customizable Kanban Columns

---

## Project Folder Structure

```text
src/
├── index.html
├── styles.css                         # Global design tokens (Light & Dark themes) + shared UI primitives
└── app/
    ├── app.config.ts
    ├── app.routes.ts                  # Lazy-loaded routes with authGuard & guestGuard
    ├── app.ts / app.html              # Root shell + ToastContainer
    ├── app.spec.ts                    # Unit tests for Auth & TaskflowStore
    ├── core/
    │   ├── data/seed-data.ts          # Relative-date demo projects, tasks, users, activities
    │   ├── guards/auth.guard.ts
    │   ├── models/                    # user, project, task, notification, settings interfaces
    │   └── services/
    │       ├── auth.service.ts
    │       ├── export.service.ts
    │       ├── keyboard-shortcuts.service.ts
    │       ├── storage.service.ts
    │       ├── taskflow-store.service.ts
    │       ├── theme.service.ts
    │       └── toast.service.ts
    ├── shared/
    │   ├── components/                # avatar, badges, confirm-dialog, project-modal, search-drawer, shortcuts-modal, task-modal, toast-container
    │   └── pipes/relative-time.pipe.ts
    └── features/
        ├── auth/                      # login.component.ts, register.component.ts
        ├── layout/                    # app-shell.component.*
        ├── dashboard/                 # dashboard.component.*
        ├── projects/                  # projects.component.ts, project-detail.component.ts
        ├── board/                     # board.component.*
        ├── tasks/                     # tasks-list.component.ts
        ├── calendar/                  # calendar.component.ts
        ├── team/                      # team.component.ts
        ├── reports/                   # reports.component.ts
        ├── notifications/             # notifications.component.ts
        └── settings/                  # settings.component.ts
```

---

## Installation, Run & Build Instructions

### Prerequisites
- Node.js `v20+` or `v22+`
- npm `v10+`

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npx ng serve -o
```
Open `http://localhost:4200/` in your browser.

### 3. Build for Production
```bash
npx ng build
```
Production artifacts are emitted to `dist/taskflow/`.

### 4. Run Unit Tests
```bash
npx ng test
```

---

## Test Checklist

- [ ] **Authentication**: Login validation, invalid credentials error, demo quick login, register new user, logout, protected route redirect.
- [ ] **Dashboard**: Verify KPI totals, completion donut, project health bars, and deadlines reflect live task mutations.
- [ ] **Projects**: Create, edit, inspect details (`/projects/:id`), delete with confirmation, switch active project.
- [ ] **Kanban Board**: Drag cards within/between columns, verify reload persistence, customize columns, bulk select & move/delete.
- [ ] **Task Modal**: Create, edit, validate mandatory fields, add labels/attachments, post comments, inspect activity timeline, duplicate, delete.
- [ ] **Search & Filters**: Combine text search + project + status + priority + assignee + due date + sort; verify Clear All.
- [ ] **Calendar**: Navigate months, click dates, inspect overdue chips, create task on selected date.
- [ ] **Team**: Inspect workload status and reassign tasks inline.
- [ ] **Reports & Export**: Verify charts update on task completion and download CSV files.
- [ ] **Notifications & Settings**: Filter/mark-read notifications, update profile, toggle dark mode, reset demo data.
