import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../core/auth';

@Component({
  selector: 'app-login',
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private auth = inject(Auth);
  private router = inject(Router);
  name?: HTMLInputElement;
  isNew = signal(false);
  message = signal('');

  submit(email: string, password: string, name?: string) {
    const body = this.isNew() ? { email, password, name } : { email, password };
    this.auth.submit(this.isNew() ? 'register' : 'login', body).subscribe({
      next: () => this.router.navigateByUrl('/'),
      error: (e) =>
        this.message.set(
          e.status === 401
            ? 'Wrong email or password.'
            : e.status === 409
              ? 'That email is already registered.'
              : e.status === 429
                ? 'Too many attempts. Wait a minute and try again.'
                : 'Could not continue. Check your details and try again.',
        ),
    });
  }
}
