import { httpResource } from '@angular/common/http';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CATEGORY_LIST, ProductPage, TEAM_LIST } from '../../core/catalogue.models';
import { ProductCard } from '../../shared/product-card/product-card';

@Component({
  selector: 'app-home',
  imports: [RouterLink, ProductCard],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  teams = TEAM_LIST;
  categories = CATEGORY_LIST;
  latest = httpResource<ProductPage>(() => '/api/v1/products?pageSize=8');
}
