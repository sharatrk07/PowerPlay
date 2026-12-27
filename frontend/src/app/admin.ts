import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { STATUS_LABEL, StatusBadge } from './status';

interface AdminOrder {
  id: number;
  status: string;
  total_paise: number;
  created_at: string;
  email: string;
  address: string;
  items: { id: string; name: string; size: string; quantity: number; custom_name: string | null; custom_number: string | null }[];
}
interface AdminProduct { id: string; name: string; category_code: string; price_paise: number; active: boolean; stock: number }
interface Variant { id: string; size: string; colour: string; fit: string; stock: number; held: number }

const NEXT: Record<string, string> = { PAID: 'SHIPPED', SHIPPED: 'DELIVERED' };

@Component({
  selector: 'app-admin',
  imports: [CurrencyPipe, DatePipe, StatusBadge],
  template: `
    <h1>Admin</h1>
    <div class="row">
      <button [class.on]="tab() === 'orders'" (click)="tab.set('orders')">Orders</button>
      <button [class.on]="tab() === 'products'" (click)="tab.set('products')">Products and stock</button>
    </div>
    <p role="alert">{{ message() }}</p>

    @if (tab() === 'orders') {
      <div class="row">
        <label>Show
          <select (change)="filter.set(status.value)" #status>
            <option value="">All orders</option>
            @for (s of statuses; track s) { <option [value]="s">{{ label[s] }}</option> }
          </select>
        </label>
      </div>
      @if (orders.hasValue()) {
        @for (o of orders.value(); track o.id) {
          <section class="panel admin-card">
            <div class="row">
              <strong>Order {{ o.id }}</strong> <app-status [status]="o.status" />
              <span class="spacer"></span>
              <strong>{{ o.total_paise / 100 | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
            </div>
            <div class="muted small">{{ o.created_at | date: 'medium' }} · {{ o.email }} · {{ o.address }}</div>
            @for (i of o.items; track i.id) {
              <div>{{ i.quantity }} x {{ i.name }} ({{ i.size }}{{ i.custom_name ? ', print ' + i.custom_name + ' ' + i.custom_number : '' }})</div>
            }
            @if (next[o.status]; as to) {
              <div><button (click)="move(o.id, to)">Mark {{ to.toLowerCase() }}</button></div>
            }
          </section>
        } @empty {
          <p>No orders here.</p>
        }
      } @else if (orders.error()) {
        <p>Admins only. Log in with an admin account.</p>
      }
    } @else {
      <input type="search" placeholder="Search by product name" aria-label="Search products" (input)="query.set(find.value)" #find>
      @if (products.hasValue()) {
        @for (p of products.value(); track p.id) {
          <section class="panel admin-card">
            <div class="row">
              <strong>{{ p.name }}</strong> <span class="muted small">{{ p.category_code }} · {{ p.stock }} in stock</span>
              <span class="spacer"></span>
              <label>₹ <input class="num" type="number" min="1" #price [value]="p.price_paise / 100"></label>
              <label><input type="checkbox" #active [checked]="p.active"> On sale</label>
              <button (click)="saveProduct(p.id, price.valueAsNumber, active.checked)">Save</button>
              <button [class.on]="open() === p.id" (click)="open.set(open() === p.id ? '' : p.id)">Stock</button>
            </div>
            @if (open() === p.id && variants.hasValue()) {
              @for (v of variants.value(); track v.id) {
                <div class="row">
                  <span class="grow">{{ v.colour }}, {{ v.size }}{{ v.fit === 'regular' ? '' : ', ' + v.fit }}</span>
                  @if (v.held) { <span class="muted small">{{ v.held }} held</span> }
                  <input class="num" type="number" min="0" aria-label="Stock" #stock [value]="v.stock">
                  <button (click)="saveStock(v.id, stock.valueAsNumber)">Set</button>
                </div>
              }
            }
          </section>
        } @empty {
          <p>No products match.</p>
        }
      } @else if (products.error()) {
        <p>Admins only. Log in with an admin account.</p>
      }
    }
  `,
})
export class AdminPage {
  private http = inject(HttpClient);
  readonly statuses = ['PAID', 'SHIPPED', 'DELIVERED', 'PENDING_PAYMENT', 'EXPIRED', 'REFUND_REQUIRED'];
  readonly next = NEXT;
  readonly label = STATUS_LABEL;
  tab = signal<'orders' | 'products'>('orders');
  filter = signal('');
  query = signal('');
  open = signal('');
  message = signal('');

  orders = httpResource<AdminOrder[]>(() => ({ url: '/api/v1/admin/orders', params: { status: this.filter() } }));
  products = httpResource<AdminProduct[]>(() =>
    this.tab() === 'products' ? { url: '/api/v1/admin/products', params: { q: this.query() } } : undefined);
  variants = httpResource<Variant[]>(() => (this.open() ? `/api/v1/admin/products/${this.open()}/variants` : undefined));

  move(id: number, status: string) {
    return this.send(`orders/${id}/status`, { status }, `Order ${id} marked ${status.toLowerCase()}.`);
  }

  saveProduct(id: string, priceRupees: number, active: boolean) {
    if (!Number.isInteger(priceRupees) || priceRupees < 1) return this.message.set('Enter a price in whole rupees.');
    return this.send(`products/${id}`, { priceRupees, active }, 'Product saved.');
  }

  saveStock(id: string, stock: number) {
    if (!Number.isInteger(stock) || stock < 0) return this.message.set('Enter a stock count of 0 or more.');
    return this.send(`variants/${id}`, { stock }, 'Stock saved.');
  }

  private async send(path: string, body: object, done: string) {
    try {
      await firstValueFrom(this.http.put(`/api/v1/admin/${path}`, body));
      this.message.set(done);
    } catch (error) {
      this.message.set(error instanceof HttpErrorResponse && error.status === 409
        ? 'Not saved: the order has changed, or that many items are held in unpaid orders.'
        : 'Not saved. Please try again.');
    } finally {
      this.orders.reload();
      this.products.reload();
      this.variants.reload();
    }
  }
}
