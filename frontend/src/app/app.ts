import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './auth';
import { Chat } from './chat';
import { Icon } from './icon';
import { CATEGORY_LIST } from './models';
import { Theme } from './theme';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Icon, Chat],
  template: `
    <div class="offer">New: the T20 League, ten city teams. Original designs.</div>
    <header class="site-header">
      <a class="logo" routerLink="/">BOUNDARY <span>WEAR</span></a>
      <button class="icon-button theme-button" (click)="theme.toggle()"
        [attr.aria-label]="theme.dark() ? 'Switch to light mode' : 'Switch to dark mode'">
        <app-icon [name]="theme.dark() ? 'sun' : 'moon'" />
      </button>
      <a class="nav-link cart-link" routerLink="/cart" routerLinkActive="on"><app-icon name="cart" />Cart</a>
      <button class="icon-button menu-button" aria-controls="menu" [attr.aria-label]="open() ? 'Close menu' : 'Menu'" [attr.aria-expanded]="open()" (click)="open.set(!open())">
        <app-icon [name]="open() ? 'close' : 'menu'" />
      </button>
      <div id="menu" class="menu" [class.open]="open()" (click)="closeAfter($event)">
        <a class="t20" routerLink="/t20" routerLinkActive="on">T20 League</a>
        <form role="search" (submit)="$event.preventDefault(); search(q.value); open.set(false)">
          <app-icon name="search" />
          <input #q type="search" placeholder="Search jerseys, teams" aria-label="Search">
        </form>
        <div class="account">
          @if (auth.admin()) { <a class="nav-link" routerLink="/admin" routerLinkActive="on"><app-icon name="admin" />Admin</a> }
          <a class="nav-link" routerLink="/orders" routerLinkActive="on"><app-icon name="orders" />Orders</a>
          @if (auth.token()) {
            <button class="nav-link" (click)="auth.save(null)"><app-icon name="logout" />Log out</button>
          } @else {
            <a class="nav-link" routerLink="/login" routerLinkActive="on"><app-icon name="login" />Log in</a>
          }
        </div>
        <nav aria-label="Categories">
          @for (c of categories; track c.code) {
            <a class="nav-link" routerLink="/shop" [queryParams]="{ category: c.code }" routerLinkActive="on" [routerLinkActiveOptions]="exact">{{ c.name }}</a>
          }
        </nav>
      </div>
    </header>
    <main><router-outlet /></main>
    <footer>Boundary Wear is a learning project. Teams are fictional and no real money is taken.</footer>
    <app-chat />
  `,
})
export class App {
  auth = inject(Auth);
  theme = inject(Theme);
  private router = inject(Router);
  readonly categories = CATEGORY_LIST;
  readonly exact = { paths: 'exact', queryParams: 'exact', matrixParams: 'ignored', fragment: 'ignored' } as const;
  open = signal(false); // the phone menu

  closeAfter(event: Event) {
    if ((event.target as HTMLElement).closest('a, .account button')) this.open.set(false);
  }

  search(q: string) {
    this.router.navigate(['/shop'], { queryParams: q.trim() ? { q: q.trim() } : {} });
  }
}
