import { Injectable, signal } from '@angular/core';
import { ThemeMode } from '../models/settings.model';
import { StorageService } from './storage.service';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly storageKey = 'theme';
  readonly theme = signal<ThemeMode>('light');

  constructor(private readonly storage: StorageService) {
    const saved = this.storage.get<ThemeMode>(this.storageKey, 'light');
    this.applyTheme(saved);
  }

  setTheme(mode: ThemeMode): void {
    this.applyTheme(mode);
    this.storage.set(this.storageKey, mode);
  }

  toggleTheme(): ThemeMode {
    const next: ThemeMode = this.theme() === 'light' ? 'dark' : 'light';
    this.setTheme(next);
    return next;
  }

  private applyTheme(mode: ThemeMode): void {
    this.theme.set(mode);
    const root = document.documentElement;
    if (mode === 'dark') {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
    }
  }
}
