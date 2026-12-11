import { Injectable, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { DEMO_USERS } from '../data/seed-data';
import { AuthCredentials, AuthSession, RegisterPayload, User } from '../models/user.model';
import { StorageService } from './storage.service';

interface StoredCredential {
  email: string;
  password: string;
  userId: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly sessionKey = 'auth_session';
  private readonly credentialsKey = 'demo_credentials';
  private readonly usersKey = 'users';

  private readonly sessionSubject = new BehaviorSubject<AuthSession | null>(null);
  readonly session$ = this.sessionSubject.asObservable();

  readonly session = signal<AuthSession | null>(null);
  readonly currentUser = computed<User | null>(() => {
    const sess = this.session();
    if (!sess) return null;
    const users = this.storage.get<User[]>(this.usersKey, DEMO_USERS);
    return users.find((u) => u.id === sess.userId) ?? users[0] ?? null;
  });
  readonly isAuthenticated = computed(() => this.session() !== null);

  constructor(
    private readonly storage: StorageService,
    private readonly router: Router
  ) {
    this.ensureDefaultCredentials();
    const savedSession = this.storage.get<AuthSession | null>(this.sessionKey, null);
    if (savedSession) {
      this.setSession(savedSession);
    }
  }

  login(credentials: AuthCredentials): { ok: boolean; error?: string } {
    const email = credentials.email.trim().toLowerCase();
    const password = credentials.password;

    if (!email || !password) {
      return { ok: false, error: 'Email and password are required.' };
    }

    const creds = this.storage.get<StoredCredential[]>(this.credentialsKey, []);
    const matched = creds.find((c) => c.email.toLowerCase() === email);

    if (!matched || matched.password !== password) {
      return {
        ok: false,
        error: 'Invalid demo credentials. Try alex.morgan@taskflow.dev / demo1234 or use Demo Quick Login.',
      };
    }

    const session: AuthSession = {
      userId: matched.userId,
      token: `demo-token-${Date.now()}`,
      isDemo: true,
      loggedInAt: new Date().toISOString(),
    };

    this.setSession(session);
    return { ok: true };
  }

  loginAsDemoUser(userId = 'user-1'): void {
    const users = this.storage.get<User[]>(this.usersKey, DEMO_USERS);
    const target = users.find((u) => u.id === userId) ?? users[0];
    const session: AuthSession = {
      userId: target.id,
      token: `demo-token-${Date.now()}`,
      isDemo: true,
      loggedInAt: new Date().toISOString(),
    };
    this.setSession(session);
  }

  register(payload: RegisterPayload): { ok: boolean; error?: string; user?: User } {
    const email = payload.email.trim().toLowerCase();
    const name = payload.name.trim();

    if (!name || !email || payload.password.length < 6) {
      return { ok: false, error: 'Please complete all fields (password min 6 chars).' };
    }

    const users = this.storage.get<User[]>(this.usersKey, DEMO_USERS);
    if (users.some((u) => u.email.toLowerCase() === email)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    const initials = name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');

    const palette = ['#2563eb', '#7c3aed', '#059669', '#db2777', '#d97706', '#0891b2'];
    const newUser: User = {
      id: `user-${Date.now()}`,
      name,
      email,
      avatar: initials || 'TF',
      avatarColor: palette[users.length % palette.length],
      role: payload.role,
      title: `${payload.role} (Demo Account)`,
    };

    const updatedUsers = [...users, newUser];
    this.storage.set(this.usersKey, updatedUsers);

    const creds = this.storage.get<StoredCredential[]>(this.credentialsKey, []);
    creds.push({ email, password: payload.password, userId: newUser.id });
    this.storage.set(this.credentialsKey, creds);

    const session: AuthSession = {
      userId: newUser.id,
      token: `demo-token-${Date.now()}`,
      isDemo: true,
      loggedInAt: new Date().toISOString(),
    };
    this.setSession(session);
    return { ok: true, user: newUser };
  }

  logout(): void {
    this.session.set(null);
    this.sessionSubject.next(null);
    this.storage.remove(this.sessionKey);
    this.router.navigate(['/login']);
  }

  refreshCurrentUserSignal(): void {
    const current = this.session();
    if (current) {
      this.session.set({ ...current });
    }
  }

  private setSession(session: AuthSession): void {
    this.session.set(session);
    this.sessionSubject.next(session);
    this.storage.set(this.sessionKey, session);
  }

  private ensureDefaultCredentials(): void {
    const existing = this.storage.get<StoredCredential[] | null>(this.credentialsKey, null);
    if (!existing) {
      const defaults: StoredCredential[] = DEMO_USERS.map((u) => ({
        email: u.email,
        password: 'demo1234',
        userId: u.id,
      }));
      this.storage.set(this.credentialsKey, defaults);
    }
  }
}
