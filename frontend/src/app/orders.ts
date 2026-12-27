import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PaymentStart, openRazorpay } from './razorpay';
import { StatusBadge } from './status';

interface Order {
  id: number;
  status: string;
  total_paise: number;
  created_at: string;
  expires_at: string | null;
  items: { id: string; name: string; size: string; custom_name: string | null; custom_number: string | null; quantity: number; unit_price_paise: number }[];
}

@Component({
  selector: 'app-orders',
  imports: [CurrencyPipe, DatePipe, RouterLink, StatusBadge],
  template: `
    <h1>Your orders</h1>
    @if (orders.hasValue()) {
      @for (o of orders.value(); track o.id) {
        <a class="panel order-row" [routerLink]="['/orders', o.id]">
          <span><strong>Order {{ o.id }}</strong><br><span class="muted small">{{ o.created_at | date: 'mediumDate' }}</span></span>
          <app-status [status]="o.status" />
          <strong>{{ o.total_paise / 100 | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
        </a>
      } @empty {
        <p class="panel">No orders yet. <a routerLink="/shop">Browse products</a></p>
      }
    } @else if (orders.error()) {
      <p>Log in to see your orders.</p>
    }
  `,
})
export class Orders {
  orders = httpResource<Order[]>(() => '/api/v1/orders');
}

@Component({
  selector: 'app-order-page',
  imports: [CurrencyPipe, DatePipe, RouterLink, StatusBadge],
  template: `
    <a routerLink="/orders">All orders</a>
    @if (order.hasValue()) {
      <div class="row"><h1>Order {{ order.value().id }}</h1><app-status [status]="order.value().status" /></div>
      @if (step(order.value().status); as reached) {
        <ol class="steps" aria-label="Order progress">
          @for (name of stepNames; track name; let n = $index) {
            <li [class.done]="n < reached">{{ name }}</li>
          }
        </ol>
      }
      <section class="panel">
        @for (i of order.value().items; track i.id) {
          <div class="line">
            <span>{{ i.quantity }} x {{ i.name }} ({{ i.size }}{{ i.custom_name ? ', ' + i.custom_name + ' ' + i.custom_number : '' }})</span>
            <span>{{ i.quantity * i.unit_price_paise / 100 | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
          </div>
        }
        <div class="line total"><span>Total</span><span>{{ order.value().total_paise / 100 | currency: 'INR' : 'symbol' : '1.0-0' }}</span></div>
      </section>
      @if (order.value().status === 'PENDING_PAYMENT') {
        <p>Items are held until {{ order.value().expires_at | date: 'shortTime' }}.</p>
        <button class="primary" [disabled]="busy()" (click)="pay()">{{ busy() ? 'Please wait...' : 'Pay (test, no real money)' }}</button>
      }
      @if (order.value().status === 'REFUND_REQUIRED') {
        <p>Your payment arrived after the items were released. It is marked for a refund.</p>
      }
      <p role="alert">{{ message() }}</p>
    } @else if (order.error()) {
      <p>Could not load this order.</p>
    }
  `,
})
export class OrderPage {
  private http = inject(HttpClient);
  id = input.required<string>();
  message = signal('');
  order = httpResource<Order>(() => `/api/v1/orders/${this.id()}`);

  busy = signal(false);
  readonly stepNames = ['Paid', 'Shipped', 'Delivered'];
  // How many steps are complete; unpaid, expired and refund orders show no tracker
  step(status: string) {
    return ['PAID', 'SHIPPED', 'DELIVERED'].indexOf(status) + 1;
  }

  async pay() {
    const id = this.id();
    this.busy.set(true);
    this.message.set('');
    let paid = false;
    try {
      const start = await firstValueFrom(this.http.post<PaymentStart>(`/api/v1/payments/razorpay/${id}`, {}));
      const proof = await openRazorpay(start, `Order ${id}`);
      if (proof) {
        paid = true;
        await firstValueFrom(this.http.post(`/api/v1/payments/razorpay/${id}/verify`, proof));
      }
    } catch (error) {
      // 503 means no Razorpay key is set, so the pretend payment is used
      if (error instanceof HttpErrorResponse && error.status === 503) {
        await firstValueFrom(this.http.post(`/api/v1/payments/stub/${id}`, {}))
          .catch(() => this.message.set('Payment failed. The reservation may have expired.'));
      } else {
        this.message.set(paid
          ? 'Your payment went through, but we could not confirm it yet. Do not pay again; keep your order number.'
          : 'Payment could not start. The reservation may have expired.');
      }
    } finally {
      this.busy.set(false);
      this.order.reload();
    }
  }
}
