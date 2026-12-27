import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { CATEGORY_LIST, ProductPage, TEAM_LIST } from '../../core/catalogue.models';
import { ProductCard } from '../../shared/product-card/product-card';

const PRICES: Record<string, { label: string; params: Record<string, number> }> = {
  budget: { label: 'Under ₹500', params: { maxPrice: 500 } },
  low: { label: 'Under ₹1,000', params: { maxPrice: 999 } },
  mid: { label: '₹1,000 to ₹2,000', params: { minPrice: 1000, maxPrice: 2000 } },
  high: { label: 'Above ₹2,000', params: { minPrice: 2001 } },
};

@Component({
  selector: 'app-catalogue',
  imports: [ProductCard],
  templateUrl: './catalogue.html',
  styleUrl: './catalogue.css',
})
export class Catalogue {
  private router = inject(Router);
  // All filters live in the URL, so links, refresh and the back button work
  category = input<string>();
  team = input<string>();
  size = input<string>();
  price = input<string>();
  sort = input<string>();
  q = input<string>();
  page = input<string>();

  readonly categories = CATEGORY_LIST;
  readonly teams = TEAM_LIST;
  readonly sizes = ['S', 'M', 'L', 'XL', 'XXL', 'SH', 'LH', 'ONE'];
  readonly prices = Object.entries(PRICES);
  readonly pageSize = 12;

  current = computed(() => Number(this.page()) || 0);
  heading = computed(() =>
    this.q()
      ? `Results for "${this.q()}"`
      : [
          TEAM_LIST.find((t) => t.code === this.team())?.name,
          CATEGORY_LIST.find((c) => c.code === this.category())?.name,
        ]
          .filter(Boolean)
          .join(' ') || 'All products',
  );

  products = httpResource<ProductPage>(() => {
    const params: Record<string, string | number> = {
      page: this.current(),
      pageSize: this.pageSize,
      ...PRICES[this.price() ?? '']?.params,
    };
    for (const [key, value] of Object.entries({
      category: this.category(),
      team: this.team(),
      size: this.size(),
      sort: this.sort(),
      q: this.q(),
    })) {
      if (value) params[key] = value;
    }
    return { url: '/api/v1/products', params };
  });
  pages = computed(() =>
    this.products.hasValue() ? Math.ceil(this.products.value().total / this.pageSize) : 0,
  );

  set(change: Record<string, string | null>) {
    this.router.navigate([], {
      queryParams: { ...change, page: null },
      queryParamsHandling: 'merge',
    });
  }
  go(page: number) {
    this.router.navigate([], { queryParams: { page }, queryParamsHandling: 'merge' });
  }
  clear() {
    this.router.navigate([], { queryParams: {} });
  }
}
