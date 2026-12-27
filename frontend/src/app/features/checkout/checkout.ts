import { HttpClient, httpResource } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

interface Address {
  id: string;
  line1: string;
  city: string;
  pincode: string;
}

@Component({
  selector: 'app-checkout',
  imports: [RouterLink],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class Checkout {
  private http = inject(HttpClient);
  private router = inject(Router);
  // One key per visit: a double click or retry cannot create a second order
  private key = crypto.randomUUID();
  busy = signal(false);
  message = signal('');
  addresses = httpResource<Address[]>(() => '/api/v1/addresses');

  save(line1: string, city: string, state: string, pincode: string) {
    this.http.post('/api/v1/addresses', { line1, city, state, pincode }).subscribe({
      next: () => this.addresses.reload(),
      error: () => this.message.set('Could not save. Check every field.'),
    });
  }

  place(addressId: string) {
    this.busy.set(true);
    this.http
      .post<{ id: number }>(
        '/api/v1/checkout',
        { addressId },
        { headers: { 'Idempotency-Key': this.key } },
      )
      .subscribe({
        next: (order) => this.router.navigate(['/orders', order.id]),
        error: (e) => {
          this.busy.set(false);
          this.message.set(
            e.status === 409
              ? 'Your cart is empty or an item is out of stock.'
              : 'Checkout failed. Try again.',
          );
        },
      });
  }
}
