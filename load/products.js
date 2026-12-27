// 50 shoppers browsing for 30 seconds. Target: 95% of requests answered within 300 ms.
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://store-service:8080';

export const options = {
  vus: 50,
  duration: '30s',
  thresholds: { http_req_duration: ['p(95)<300'], http_req_failed: ['rate<0.01'] },
};

const paths = [
  '/api/v1/products',
  '/api/v1/products?category=jerseys',
  '/api/v1/products?q=jersey&sort=cheapest',
  '/api/v1/products?page=1',
];

export default function () {
  const res = http.get(BASE + paths[Math.floor(Math.random() * paths.length)]);
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);
}
