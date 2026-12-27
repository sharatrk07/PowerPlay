import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './core/auth';
import { Chat } from './features/chat/chat';
import { Icon } from './shared/icon/icon';
import { CATEGORY_LIST } from './core/catalogue.models';
import { LEAGUES } from './core/league.models';
import { Theme } from './core/theme';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Icon, Chat],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  auth = inject(Auth);
  theme = inject(Theme);
  private router = inject(Router);
  readonly categories = CATEGORY_LIST;
  readonly exact = {
    paths: 'exact',
    queryParams: 'exact',
    matrixParams: 'ignored',
    fragment: 'ignored',
  } as const;
  readonly leagues = LEAGUES;
  open = signal(false); // the phone menu

  closeAfter(event: Event) {
    if ((event.target as HTMLElement).closest('a, .account button')) this.open.set(false);
  }

  search(q: string) {
    this.router.navigate(['/shop'], { queryParams: q.trim() ? { q: q.trim() } : {} });
  }
}
