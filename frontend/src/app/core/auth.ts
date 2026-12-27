import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';

const KEY = 'bw-token';

function claims(token: string): { exp: number; role?: string } {
  return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
}

function usable(token: string | null): string | null {
  try {
    return claims(token!).exp * 1000 > Date.now() ? token : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private http = inject(HttpClient);
  token = signal(usable(localStorage.getItem(KEY)));
  // Only decides whether to show the link; the server checks the role on every admin request
  admin = computed(() => !!this.token() && claims(this.token()!).role === 'ADMIN');

  submit(path: 'login' | 'register', body: object) {
    return this.http
      .post<{ token: string }>(`/api/v1/auth/${path}`, body)
      .pipe(tap((r) => this.save(r.token)));
  }

  // An expired token would be rejected even on public pages, so drop it first
  current(): string | null {
    const token = this.token();
    if (token && !usable(token)) {
      this.save(null);
      return null;
    }
    return token;
  }

  save(token: string | null) {
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
    this.token.set(token);
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const isAuthCall = req.url.startsWith('/api/v1/auth/');
  const token = isAuthCall ? null : auth.current();
  const out = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(out).pipe(
    catchError((e: HttpErrorResponse) => {
      if (e.status === 401 && !isAuthCall) {
        auth.save(null);
        router.navigateByUrl('/login');
      }
      return throwError(() => e);
    }),
  );
};
