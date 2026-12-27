import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Order } from '../../core/order.models';
import { PaymentStart, openRazorpay } from '../../core/razorpay';
import { StatusBadge } from '../../shared/status-badge/status-badge';

@Component({
  selector: 'app-order-page',
  imports: [CurrencyPipe, DatePipe, RouterLink, StatusBadge],
  templateUrl: './order-page.html',
  styleUrl: './order-page.css',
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
      const start = await firstValueFrom(
        this.http.post<PaymentStart>(`/api/v1/payments/razorpay/${id}`, {}),
      );
      const proof = await openRazorpay(start, `Order ${id}`);
      if (proof) {
        paid = true;
        await firstValueFrom(this.http.post(`/api/v1/payments/razorpay/${id}/verify`, proof));
      }
    } catch (error) {
      // 503 means no Razorpay key is set, so the pretend payment is used
      if (error instanceof HttpErrorResponse && error.status === 503) {
        await firstValueFrom(this.http.post(`/api/v1/payments/stub/${id}`, {})).catch(() =>
          this.message.set('Payment failed. The reservation may have expired.'),
        );
      } else {
        this.message.set(
          paid
            ? 'Your payment went through, but we could not confirm it yet. Do not pay again; keep your order number.'
            : 'Payment could not start. The reservation may have expired.',
        );
      }
    } finally {
      this.busy.set(false);
      this.order.reload();
    }
  }
}
