import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { CATEGORY_LIST, ProductPage } from '../../core/catalogue.models';
import { LeagueTeam } from '../../core/league.models';
import { ProductCard } from '../../shared/product-card/product-card';

const PRICES: Record<string, { label: string; params: Record<string, number> }> = {
  pocket: { label: 'Under ₹300', params: { maxPrice: 299 } },
  budget: { label: '₹300 to ₹999', params: { minPrice: 300, maxPrice: 999 } },
  mid: { label: '₹1,000 to ₹1,999', params: { minPrice: 1000, maxPrice: 1999 } },
  high: { label: '₹2,000 and above', params: { minPrice: 2000 } },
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
  private league = httpResource<LeagueTeam[]>(() => '/api/v1/league');
  private teams = computed(() => (this.league.hasValue() ? this.league.value() : []));
  readonly countries = computed(() =>
    [
      { code: 'IN', name: 'India' },
      { code: 'AU', name: 'Australia' },
    ].map((c) => ({ ...c, teams: this.teams().filter((t) => t.country === c.code) })),
  );
  readonly sizes = ['S', 'M', 'L', 'XL', 'XXL', 'SH', 'LH', 'ONE'];
  readonly prices = Object.entries(PRICES);
  readonly pageSize = 12;

  current = computed(() => Number(this.page()) || 0);
  heading = computed(() =>
    this.q()
      ? `Results for "${this.q()}"`
      : [
          this.teams().find((t) => t.code === this.team())?.name,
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
