import { CurrencyPipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';

interface CartData {
  items: {
    id: string;
    name: string;
    size: string;
    custom_name: string | null;
    custom_number: string | null;
    colour: string;
    quantity: number;
    price_paise: number;
  }[];
  totalPaise: number;
}

@Component({
  selector: 'app-cart',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './cart.html',
  styleUrl: './cart.css',
})
export class CartPage {
  auth = inject(Auth);
  private http = inject(HttpClient);
  message = signal('');
  cart = httpResource<CartData>(() => (this.auth.token() ? '/api/v1/cart' : undefined));

  change(id: string, quantity: number) {
    this.send(this.http.patch(`/api/v1/cart/items/${id}`, { quantity }));
  }

  remove(id: string) {
    this.send(this.http.delete(`/api/v1/cart/items/${id}`));
  }

  private send(request: Observable<unknown>) {
    this.message.set('');
    request.subscribe({
      next: () => this.cart.reload(),
      error: () => this.message.set('Not enough stock, or the limit of 10 is reached.'),
    });
  }
}
