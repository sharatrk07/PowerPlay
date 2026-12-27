# Where things live

## Frontend (`frontend/src/app`)

| Folder | What is inside |
| --- | --- |
| `app.ts`, `app.html`, `app.css` | The frame: top bar, menu and footer |
| `app.routes.ts` | Which address opens which page |
| `core/` | Sign-in, theme, payments and data types |
| `shared/` | Small pieces used by many pages: icons, product card, status badge |
| `features/` | One folder per page or feature |
| `player3d/` | All 3D: the player, team-page entrance, the 360° view (`turntable.ts`), clothing (`garments.ts`) and item models (`items.ts`) |

Every component folder has a `.ts` file (logic), a `.html` file (layout) and a `.css` file (look).
Rules used by several pages are in `src/styles.css`.

## Backend

| Service | Folder | What is inside |
| --- | --- | --- |
| store | `auth` | Register, log in, security rules |
| store | `catalog` | Products, teams, categories, league |
| store | `cart` | Cart and addresses |
| store | `order` | Checkout, orders, expiry job |
| store | `payment` | Razorpay, webhook, test payment |
| store | `admin` | Admin endpoints |
| chat | `engine` | The rules that answer a message (plain Java) |
| chat | `store` | Reads data from the store service |
| chat | `web` | The WebSocket the browser connects to |

Tests sit in the same folder name under `src/test`.

## When something breaks

A page problem is in `features/<page>`. An API problem is in the backend folder with the same subject.
