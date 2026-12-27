import { CurrencyPipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from './auth';

interface CartData {
  items: { id: string; name: string; size: string; custom_name: string | null; custom_number: string | null; colour: string; quantity: number; price_paise: number }[];
  totalPaise: number;
}

@Component({
  selector: 'app-cart',
  imports: [CurrencyPipe, RouterLink],
  template: `
    <h1>Your cart</h1>
    @if (!auth.token()) {
      <p><a routerLink="/login">Log in</a> to see your cart.</p>
    } @else if (cart.error()) {
      <p>Could not load your cart.</p>
    } @else if (cart.hasValue()) {
      @if (cart.value().items.length) {
        <div class="split">
          <div class="column">
            @for (i of cart.value().items; track i.id) {
              <section class="panel cart-line">
                <div class="grow">
                  <strong>{{ i.name }}</strong><br>
                  <span class="muted small">{{ i.size }}, {{ i.custom_name ? i.custom_name + ' ' + i.custom_number : i.colour }}</span>
                </div>
                <div class="stepper">
                  <button aria-label="Decrease" [disabled]="i.quantity <= 1" (click)="change(i.id, i.quantity - 1)">-</button>
                  <span>{{ i.quantity }}</span>
                  <button aria-label="Increase" (click)="change(i.id, i.quantity + 1)">+</button>
                </div>
                <strong class="amount">{{ i.price_paise * i.quantity / 100 | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
                <button (click)="remove(i.id)">Remove</button>
              </section>
            }
          </div>
          <aside class="panel">
            <div class="line total"><span>Total</span><span>{{ cart.value().totalPaise / 100 | currency: 'INR' : 'symbol' : '1.0-0' }}</span></div>
            <span class="muted small">Inclusive of all taxes</span>
            <a class="btn" routerLink="/checkout">Proceed to checkout</a>
          </aside>
        </div>
      } @else {
        <p class="panel">Your cart is empty. <a routerLink="/shop">Browse products</a></p>
      }
      <p role="alert">{{ message() }}</p>
    } @else {
      <p>Loading...</p>
    }
  `,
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

  private send(request: ReturnType<HttpClient['delete']>) {
    this.message.set('');
    request.subscribe({
      next: () => this.cart.reload(),
      error: () => this.message.set('Not enough stock, or the limit of 10 is reached.'),
    });
  }
}
