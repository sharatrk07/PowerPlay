import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { STATUS_LABEL, StatusBadge } from '../../shared/status-badge/status-badge';

interface AdminOrder {
  id: number;
  status: string;
  total_paise: number;
  created_at: string;
  email: string;
  address: string;
  items: {
    id: string;
    name: string;
    size: string;
    quantity: number;
    custom_name: string | null;
    custom_number: string | null;
  }[];
}
interface AdminProduct {
  id: string;
  name: string;
  category_code: string;
  price_paise: number;
  active: boolean;
  stock: number;
}
interface Variant {
  id: string;
  size: string;
  colour: string;
  fit: string;
  stock: number;
  held: number;
}

const NEXT: Record<string, string> = { PAID: 'SHIPPED', SHIPPED: 'DELIVERED' };

@Component({
  selector: 'app-admin',
  imports: [CurrencyPipe, DatePipe, StatusBadge],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class AdminPage {
  private http = inject(HttpClient);
  readonly statuses = [
    'PAID',
    'SHIPPED',
    'DELIVERED',
    'PENDING_PAYMENT',
    'EXPIRED',
    'REFUND_REQUIRED',
  ];
  readonly next = NEXT;
  readonly label = STATUS_LABEL;
  tab = signal<'orders' | 'products'>('orders');
  filter = signal('');
  query = signal('');
  open = signal('');
  message = signal('');

  orders = httpResource<AdminOrder[]>(() => ({
    url: '/api/v1/admin/orders',
    params: { status: this.filter() },
  }));
  products = httpResource<AdminProduct[]>(() =>
    this.tab() === 'products'
      ? { url: '/api/v1/admin/products', params: { q: this.query() } }
      : undefined,
  );
  variants = httpResource<Variant[]>(() =>
    this.open() ? `/api/v1/admin/products/${this.open()}/variants` : undefined,
  );

  move(id: number, status: string) {
    return this.send(
      `orders/${id}/status`,
      { status },
      `Order ${id} marked ${status.toLowerCase()}.`,
    );
  }

  saveProduct(id: string, priceRupees: number, active: boolean) {
    if (!Number.isInteger(priceRupees) || priceRupees < 1)
      return this.message.set('Enter a price in whole rupees.');
    return this.send(`products/${id}`, { priceRupees, active }, 'Product saved.');
  }

  saveStock(id: string, stock: number) {
    if (!Number.isInteger(stock) || stock < 0)
      return this.message.set('Enter a stock count of 0 or more.');
    return this.send(`variants/${id}`, { stock }, 'Stock saved.');
  }

  private async send(path: string, body: object, done: string) {
    try {
      await firstValueFrom(this.http.put(`/api/v1/admin/${path}`, body));
      this.message.set(done);
    } catch (error) {
      this.message.set(
        error instanceof HttpErrorResponse && error.status === 409
          ? 'Not saved: the order has changed, or that many items are held in unpaid orders.'
          : 'Not saved. Please try again.',
      );
    } finally {
      this.orders.reload();
      this.products.reload();
      this.variants.reload();
    }
  }
}
