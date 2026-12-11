# TASKFLOW – Campus Recruitment Technical Interview Preparation

Detailed preparation guide covering all 20 core Angular and project-architecture questions based on the **TASKFLOW** application.

---

### 1. Explain your project.
- **Simple English**: TASKFLOW is a Jira-style project management web application built with Angular. It helps teams create projects, manage tasks on a drag-and-drop Kanban board, track deadlines on a calendar, monitor workload, view analytics charts, and export reports to CSV.
- **Technical Explanation**: It is a modular Angular 20 standalone single-page application using Angular Router with lazy loading and route guards, Reactive Forms, Angular CDK Drag & Drop, RxJS `BehaviorSubject`s paired with Angular Signals in a centralized store (`TaskflowStoreService`), and `LocalStorage` persistence.
- **Example from TASKFLOW**: Moving card `TF-102` from `IN PROGRESS` to `DONE` in `BoardComponent` invokes `store.moveTaskOnBoard()`, updates the `tasks` signal and `BehaviorSubject`, records an `ActivityItem`, creates a notification, persists to `LocalStorage`, and automatically recalculates Dashboard KPIs and Reports charts.
- **Follow-ups**: How do you keep components in sync when a task changes? Why use standalone components instead of NgModules?

### 2. Why did you choose this project?
- **Simple English**: Project management tools combine almost every real-world frontend skill—authentication, complex state, drag-and-drop, filtering, charts, and responsive design—into one practical product.
- **Technical Explanation**: Enhancing a Jira-inspired architecture tests multi-view state synchronization, optimistic UI updates, form validation, custom theming, and clean separation of concerns without hiding behind static mockups.
- **Example from TASKFLOW**: The same `TaskModalComponent` and `TaskflowStoreService` drive task edits from the Kanban Board, Calendar, Search Drawer, Team table, and Dashboard deadlines.
- **Follow-ups**: What was the hardest UX interaction to design? How did you avoid duplicating logic across views?

### 3. What problem does it solve?
- **Simple English**: Teams often lose track of who is working on what, which tasks are overdue, and who is overloaded. TASKFLOW centralizes task tracking, deadline visibility, and workload balance in one workspace.
- **Technical Explanation**: It surfaces automatic overdue detection, smart priority scoring, WIP limit warnings on Kanban columns, and team capacity metrics (`Available` / `Balanced` / `Overloaded`) computed directly from live task state.
- **Example from TASKFLOW**: `getTeamWorkload()` aggregates assigned, completed, overdue, and estimated hours per member so managers can reassign tasks directly from `/team`.
- **Follow-ups**: How is overdue detection protected against timezone bugs?

### 4. What is Angular?
- **Simple English**: Angular is a TypeScript-based frontend framework created by Google for building structured, scalable web applications.
- **Technical Explanation**: Angular provides a complete platform including component rendering, hierarchical dependency injection, a client-side router, reactive/template-driven forms, HTTP client, CDK utilities, and ahead-of-time (AOT) compilation.
- **Example from TASKFLOW**: `src/app/app.config.ts` configures `provideRouter(routes)` and zone change detection to bootstrap standalone components via `bootstrapApplication`.
- **Follow-ups**: How does Angular differ from React? What changed in modern Angular (v17–v20)?

### 5. Explain Angular components.
- **Simple English**: Components are reusable building blocks of the UI—each combines an HTML template, CSS styles, and TypeScript logic.
- **Technical Explanation**: Decorated with `@Component`, standalone components declare their own `imports` (`CommonModule`, `ReactiveFormsModule`, child components) and communicate via `@Input()`, `@Output()`, or shared injected services.
- **Example from TASKFLOW**: `PriorityBadgeComponent` (`<tf-priority-badge [priority]="task.priority" />`) and `AvatarComponent` are shared across Dashboard, Board, Tasks List, Calendar, Team, and Task Modal.
- **Follow-ups**: What is the difference between a smart (container) component and a dumb (presentational) component?

### 6. What are Angular services?
- **Simple English**: Services are shared TypeScript classes that hold business logic, state, and data operations so components stay focused on the UI.
- **Technical Explanation**: Marked with `@Injectable({ providedIn: 'root' })`, singleton services manage cross-cutting concerns like authentication, persistence, CSV generation, and state computation.
- **Example from TASKFLOW**: `TaskflowStoreService`, `AuthService`, `ThemeService`, `ExportService`, and `StorageService` in `src/app/core/services/`.
- **Follow-ups**: Why shouldn't components write directly to `localStorage`?

### 7. What is dependency injection (DI)?
- **Simple English**: Dependency injection means Angular automatically creates and hands a service to any component or service that asks for it, instead of components creating instances with `new`.
- **Technical Explanation**: Angular's hierarchical injector resolves tokens via `inject()` or constructor parameters, enabling singleton state sharing and easy mocking in unit tests (`TestBed.inject()`).
- **Example from TASKFLOW**: `BoardComponent` calls `readonly store = inject(TaskflowStoreService)` and `private readonly exportService = inject(ExportService)`.
- **Follow-ups**: What does `providedIn: 'root'` do vs providing a service in a component?

### 8. What is Angular routing?
- **Simple English**: Routing maps browser URLs like `/board` or `/projects/proj-tf` to the matching page component without reloading the whole website.
- **Technical Explanation**: `app.routes.ts` defines lazy-loaded routes using `loadComponent`, nested child routes inside `AppShellComponent`, route parameters (`/projects/:id`), and functional route guards (`authGuard`, `guestGuard`).
- **Example from TASKFLOW**: Unauthenticated users hitting `/board` are redirected by `authGuard` to `/login?returnUrl=%2Fboard`.
- **Follow-ups**: How does lazy loading improve initial page load time?

### 9. What are Reactive Forms?
- **Simple English**: Reactive Forms are a structured way in Angular to build and validate forms in TypeScript code rather than only in HTML.
- **Technical Explanation**: Using `FormBuilder`, `FormGroup`, and `Validators`, form state is strongly typed (`nonNullable.group`), predictable, and easy to test programmatically.
- **Example from TASKFLOW**: `TaskModalComponent`, `ProjectModalComponent`, `LoginComponent`, `RegisterComponent`, and `SettingsComponent` all use `FormBuilder` with validators like `Validators.required`, `Validators.email`, and `Validators.pattern`.
- **Follow-ups**: Reactive Forms vs Template-driven Forms—when do you use each?

### 10. What is RxJS?
- **Simple English**: RxJS is a library for handling streams of data and asynchronous events over time using Observables.
- **Technical Explanation**: RxJS provides `Observable`, `BehaviorSubject`, and operators like `map` for reactive data pipelines and clean interoperability with Angular signals (`toSignal`).
- **Example from TASKFLOW**: `TaskflowStoreService` exposes `projects$` and `tasks$` via `BehaviorSubject`s, `AuthService` exposes `session$`, and `ProjectDetailComponent` converts `route.paramMap` with `toSignal(this.route.paramMap.pipe(map(...)))`.
- **Follow-ups**: What is the difference between `Subject` and `BehaviorSubject`?

### 11. How does drag-and-drop work?
- **Simple English**: Users grab a task card and drop it into another column (or reorder it), and the board immediately updates its status and saves the new order.
- **Technical Explanation**: `BoardComponent` uses `@angular/cdk/drag-drop`: `cdkDropListGroup` links all columns, each column is a `cdkDropList`, and each card is `cdkDrag` with `[cdkDragData]="task"`. On drop (`onDrop`), `moveItemInArray` or `transferArrayItem` calculates the new order and calls `store.moveTaskOnBoard()`.
- **Example from TASKFLOW**: Dropping `TF-104` into `IN PROGRESS` updates `task.status`, recalculates `listPosition`, logs an activity entry, creates a notification, and persists to `LocalStorage`.
- **Follow-ups**: How do you persist card order inside the same column?

### 12. How is task data stored?
- **Simple English**: Task data is kept in memory inside a central store service for instant UI updates and saved to the browser's `LocalStorage` so nothing is lost on refresh.
- **Technical Explanation**: Strongly typed `TaskItem` arrays (with embedded `CommentItem[]` and `AttachmentMeta[]`) live in Angular Signals + RxJS `BehaviorSubject`s inside `TaskflowStoreService` and serialize via `StorageService` under `taskflow_v1_tasks`.
- **Example from TASKFLOW**: Every CRUD call (`createTask`, `updateTask`, `deleteTask`, `addComment`) funnels through `saveTasks()` so memory and `LocalStorage` never drift.
- **Follow-ups**: Why separate `StorageService` from `TaskflowStoreService`?

### 13. How does LocalStorage work?
- **Simple English**: `LocalStorage` is a small key-value database built into every browser that keeps strings stored even after closing or refreshing the tab.
- **Technical Explanation**: `StorageService` wraps `localStorage.getItem/setItem/removeItem` with `JSON.stringify`/`JSON.parse`, a namespace prefix (`taskflow_v1_`), and try/catch fallbacks for corrupted data or storage quota limits.
- **Example from TASKFLOW**: `SettingsComponent` includes a "Reset Demo Data" button that calls `storage.clearAllAppKeys()` and re-seeds `DEMO_PROJECTS`, `DEMO_TASKS`, and `DEMO_USERS`.
- **Follow-ups**: What are the limitations of `LocalStorage` compared to a backend database?

### 14. How does search and filtering work?
- **Simple English**: Users can type keywords and pick dropdowns (status, priority, project, assignee, due date), and the list updates instantly with tasks matching every active condition.
- **Technical Explanation**: `TasksListComponent` and `BoardComponent` store filter state in Signals and compute filtered results via `computed()` calling `store.filterAndSortTasks()`, chaining case-insensitive substring matching, exact attribute predicates, date-range comparisons, and multi-mode sorting (`smart`, `dueDate`, `priority`, `updatedAt`, `title`).
- **Example from TASKFLOW**: `SearchDrawerComponent` also links directly to `/tasks?q=...` so a quick drawer search transitions seamlessly into full multi-filter triage.
- **Follow-ups**: How would you optimize filtering if there were 50,000 tasks? (Server-side pagination + debounced search).

### 15. How are dashboard statistics calculated?
- **Simple English**: Every number and chart on the Dashboard and Reports pages is computed live from the actual tasks in the store—nothing is hardcoded.
- **Technical Explanation**: `dashboardMetrics` is a `computed()` signal in `TaskflowStoreService` deriving total projects, total tasks, completed (`isTaskDone`), in-progress, pending, overdue (`isTaskOverdue`), and completion percentage whenever `tasks()` or `projects()` changes.
- **Example from TASKFLOW**: Completing a task on `/board` immediately updates the circular SVG completion gauge on `/dashboard` and the Donut/Bar charts on `/reports`.
- **Follow-ups**: Why use `computed()` signals for derived stats instead of storing duplicate counter fields?

### 16. What challenges did you face?
- **Simple English**: Keeping 10+ screens synchronized without duplicating logic, handling overdue date comparisons across timezones, and keeping CSS clean across both Light and Dark modes.
- **Technical Explanation**: (1) Local vs UTC date parsing bugs were avoided by comparing local `YYYY-MM-DD` strings (`getLocalDateString()`). (2) Shared CSS design tokens in `src/styles.css` prevented component style bloat and kept Dark Mode consistent. (3) Centralizing modal triggers in `TaskflowStoreService` allowed any page to open the same `TaskModalComponent`.
- **Example from TASKFLOW**: `isTaskOverdue()` explicitly ignores tasks in `DONE` columns and compares `task.dueDate < getLocalDateString()`.
- **Follow-ups**: How did you handle deleting a custom Kanban column that still contains tasks?

### 17. What additional features did you implement?
- **Simple English**: Beyond the core Jira board, we added a KPI Dashboard, Multi-Project management, Calendar view, Team workload balancing, SVG Analytics charts, CSV exports, Notifications, Dark Mode, Keyboard Shortcuts, Bulk actions, Task duplication, and Customizable Kanban columns.
- **Technical Explanation**: Each extra feature integrates into the shared `TaskflowStoreService`—for example, Smart Priority Scoring combines priority weight and deadline urgency, and `KeyboardShortcutsService` provides global hotkeys (`N`, `/`, `D`, `B`, `C`, `T`, `?`) while safely ignoring input fields.
- **Example from TASKFLOW**: In `BoardComponent`, users can check multiple cards to bulk-migrate status, bulk-update priority, or bulk-delete, and click "Customize Columns" to add/reorder columns with WIP limits.
- **Follow-ups**: Which enhancement provides the highest value for engineering managers?

### 18. How would you connect a backend?
- **Simple English**: Replace the `StorageService` calls inside `TaskflowStoreService` with Angular `HttpClient` calls to REST API endpoints like `/api/projects` and `/api/tasks`.
- **Technical Explanation**: Introduce an abstract repository interface (`TaskRepository`), implement `HttpTaskRepository` using Angular's `HttpClient` (`provideHttpClient()`), add an `HttpInterceptor` for auth headers and error handling, and keep optimistic updates with rollback on API failure.
- **Example from TASKFLOW**: Because components only talk to `TaskflowStoreService` (not `localStorage`), the entire UI remains unchanged when swapping to a NestJS, Express, or Spring Boot REST API.
- **Follow-ups**: How would you handle optimistic UI rollback if a drag-and-drop `PATCH /tasks/:id` request fails?

### 19. How would you implement real authentication?
- **Simple English**: Real authentication verifies passwords on a secure backend server and issues signed tokens (like JWT in `HttpOnly` cookies) rather than checking demo credentials in the browser.
- **Technical Explanation**: Move password hashing (bcrypt/Argon2) and verification to the backend, return short-lived access tokens + refresh tokens via `HttpOnly; Secure; SameSite=Strict` cookies, attach an Angular `authInterceptor` for 401 refresh flow, and enforce role-based authorization (RBAC) on both API endpoints and Angular route guards.
- **Example from TASKFLOW**: `AuthService` and `authGuard` already isolate authentication checks, and our Login screen explicitly warns that the current client-side auth is for demo purposes only.
- **Follow-ups**: Why shouldn't JWTs be stored in `localStorage` in high-security production apps? (XSS exposure).

### 20. How would you deploy the application?
- **Simple English**: Build the optimized production files using `ng build`, then host the static `dist/` folder on a CDN or cloud platform like Vercel, Netlify, Firebase Hosting, or Nginx.
- **Technical Explanation**: Run `npx ng build` to generate tree-shaken, minified, hashed bundles in `dist/taskflow/browser`. Configure SPA fallback routing (`/* -> /index.html`) so deep links like `/board` or `/projects/proj-tf` resolve properly, set cache-control headers for hashed assets, and automate build + unit tests (`ng test`) in a GitHub Actions CI/CD pipeline.
- **Example from TASKFLOW**: `angular.json` already configures production output hashing (`"outputHashing": "all"`) and bundle size budgets (`500kB` warning / `1MB` error).
- **Follow-ups**: Why do Angular SPAs need a fallback rewrite to `index.html` on the web server?
