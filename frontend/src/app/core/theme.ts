import { Injectable, signal } from '@angular/core';

const KEY = 'bw-theme';

// Dark unless the visitor chose light. index.html applies the choice before the app loads.
@Injectable({ providedIn: 'root' })
export class Theme {
  dark = signal(document.documentElement.dataset['theme'] !== 'light');

  toggle() {
    const theme = this.dark() ? 'light' : 'dark';
    document.documentElement.dataset['theme'] = theme;
    this.dark.set(theme === 'dark');
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* private window: the choice just isn't kept */
    }
  }
}
