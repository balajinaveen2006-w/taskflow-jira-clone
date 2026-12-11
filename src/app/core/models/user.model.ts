export type UserRole = 'Admin' | 'Project Manager' | 'Tech Lead' | 'Developer' | 'Designer' | 'QA Engineer';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  avatarColor: string;
  role: UserRole;
  title?: string;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface AuthSession {
  userId: string;
  token: string;
  isDemo: boolean;
  loggedInAt: string;
}
