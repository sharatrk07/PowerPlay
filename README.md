# PowerPlay

A cricket apparel store with T20 teams from India and Australia. A learning project: the teams are
fictional and no real money is taken.

## What it does
- Shop by team and category, with search and filters
- 3D players with your name and number on the jersey, and a 360 degree view of every product
- Cart, checkout with stock locking, Razorpay test payments with a signed webhook
- Rule-based shopping chat that learns teams, categories and products from the store
- Admin page for products, stock and order status

## Built with
Angular, Three.js, Spring Boot (Java 21), PostgreSQL, Flyway, nginx, Docker Compose, GitHub Actions.

## Run it
Put `DB_PASSWORD`, `JWT_SECRET` (32 characters or more) and `MQ_PASSWORD` in `infra/compose/.env`, then:

    docker compose up -d --build

Open http://localhost:4200.

## Check it
    bash scripts/quality.sh

## Put it online
See [docs/deploy.md](docs/deploy.md).
