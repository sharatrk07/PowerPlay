import { Routes } from '@angular/router';
import { AdminPage } from './features/admin/admin';
import { CartPage } from './features/cart/cart';
import { Catalogue } from './features/catalogue/catalogue';
import { Home } from './features/home/home';
import { LeaguePage } from './features/league-page/league-page';
import { Login } from './features/login/login';
import { ProductPage } from './features/product-page/product-page';
import { TeamPage } from './features/team-page/team-page';
import { Checkout } from './features/checkout/checkout';
import { OrderList } from './features/order-list/order-list';
import { OrderPage } from './features/order-page/order-page';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'shop', component: Catalogue },
  { path: 't20', component: LeaguePage },
  { path: 't20/:code', component: TeamPage },
  { path: 'products/:id', component: ProductPage },
  { path: 'login', component: Login },
  { path: 'cart', component: CartPage },
  { path: 'checkout', component: Checkout },
  { path: 'orders', component: OrderList },
  { path: 'admin', component: AdminPage },
  { path: 'orders/:id', component: OrderPage },
  { path: '**', redirectTo: '' },
];
