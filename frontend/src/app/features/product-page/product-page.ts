import { CurrencyPipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { Icon } from '../../shared/icon/icon';
import { ProductDetail, ProductPage as Page } from '../../core/catalogue.models';
import { ProductCard } from '../../shared/product-card/product-card';
import { ANGLES, TurnView } from './turn-view/turn-view';

@Component({
  selector: 'app-product-page',
  imports: [CurrencyPipe, RouterLink, ProductCard, Icon, TurnView],
  templateUrl: './product-page.html',
  styleUrl: './product-page.css',
})
export class ProductPage {
  private http = inject(HttpClient);
  private router = inject(Router);
  private auth = inject(Auth);
  id = input.required<string>();

  // Everything chosen on the page resets when the product changes
  /** A flat picture by its number, or the turning 3D model. */
  shown = linkedSignal<number | 'live'>(() => {
    this.id();
    return 'live';
  });
  /** Pictures of the 3D model from each side. */
  turned = linkedSignal<string[]>(() => {
    this.id();
    return [];
  });
  noModel = linkedSignal(() => {
    this.id();
    return false;
  });
  readonly angles = ANGLES;
  picked = linkedSignal(() => {
    this.id();
    return '';
  });
  message = linkedSignal(() => {
    this.id();
    return '';
  });
  added = linkedSignal(() => {
    this.id();
    return false;
  });

  product = httpResource<ProductDetail>(() => `/api/v1/products/${this.id()}`);
  private sameTeam = httpResource<Page>(() => {
    const code = this.product.hasValue() ? this.product.value().team_code : null;
    return code ? { url: '/api/v1/products', params: { team: code, pageSize: 5 } } : undefined;
  });
  related = computed(() =>
    this.sameTeam.hasValue()
      ? this.sameTeam
          .value()
          .items.filter((p) => p.id !== this.id())
          .slice(0, 4)
      : [],
  );
  selected = computed(() =>
    this.product.hasValue()
      ? this.product.value().variants.find((v) => v.id === this.picked())
      : undefined,
  );

  choose(id: string) {
    this.picked.set(id);
    this.message.set('');
    this.added.set(false);
  }

  add() {
    if (!this.picked()) {
      this.message.set('Select a size first.');
      return;
    }
    if (!this.auth.current()) {
      this.router.navigateByUrl('/login');
      return;
    }
    this.http.post('/api/v1/cart/items', { variantId: this.picked(), quantity: 1 }).subscribe({
      next: () => {
        this.message.set('Added to your cart.');
        this.added.set(true);
      },
      error: () => this.message.set('Not enough stock, or the limit of 10 is reached.'),
    });
  }
}
