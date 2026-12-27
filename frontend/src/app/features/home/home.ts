import { httpResource } from '@angular/common/http';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CATEGORY_LIST, ProductPage } from '../../core/catalogue.models';
import { LEAGUES, LeagueTeam } from '../../core/league.models';
import { ProductCard } from '../../shared/product-card/product-card';

@Component({
  selector: 'app-home',
  imports: [RouterLink, ProductCard],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  league = httpResource<LeagueTeam[]>(() => '/api/v1/league');
  categories = CATEGORY_LIST;
  leagues = LEAGUES;
  teamsOf(country: 'IN' | 'AU') {
    return this.league.hasValue() ? this.league.value().filter((t) => t.country === country) : [];
  }
  latest = httpResource<ProductPage>(() => '/api/v1/products?pageSize=8');
}
