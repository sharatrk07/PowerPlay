import { Component, computed, input } from '@angular/core';

export const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: 'Waiting for payment',
  PAID: 'Paid',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  EXPIRED: 'Expired',
  REFUND_REQUIRED: 'Refund due',
};

@Component({
  selector: 'app-status',
  template: `<span class="badge" [class]="'badge ' + status().toLowerCase()">{{ label() }}</span>`,
})
export class StatusBadge {
  status = input.required<string>();
  label = computed(() => STATUS_LABEL[this.status()] ?? this.status());
}
