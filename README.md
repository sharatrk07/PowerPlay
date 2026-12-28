# PowerPlay

A cricket apparel store with T20 teams from India and Australia. A learning project: the teams are
fictional and no real money is taken.

## Demo
![A short walk through PowerPlay: leagues, a 3D player with a name on the jersey, the 360 degree view and the shop](docs/screenshots/demo.gif)

| Home | India T20 League |
| --- | --- |
| ![Home page](docs/screenshots/home.jpg) | ![League page](docs/screenshots/league.jpg) |
| **Team page** | **360 degree product view** |
| ![3D player on a team page](docs/screenshots/team.jpg) | ![Hoodie on a 3D player](docs/screenshots/product.jpg) |

![Shop with filters](docs/screenshots/shop.jpg)

The pictures use sample data.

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
