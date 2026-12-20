# Tracksuit Couture

Tracksuit Couture is an online shop for premium tracksuits. Customers can browse tracksuits by category, pick a size and colour, see prices in their own currency, place orders and leave reviews. Admins manage products, variants, categories, orders, users and reviews from an admin dashboard.

Built as a single-page application for **IT 2001 Web Programming** (International Burch University).

> Status: **Milestone 4** (JWT authentication, role-based authorization, middleware, logging, fully connected frontend). This README is updated in every milestone.

## Tech stack

- **Frontend:** HTML, CSS, JavaScript, jQuery (AJAX), spapp (hash-based SPA router), Bootstrap 5, Bootstrap Icons, Toastr (messages)
- **Backend:** PHP, FlightPHP (REST API), PDO
- **Database:** MySQL
- **Auth:** JWT (firebase/php-jwt), passwords hashed with bcrypt
- **API docs:** OpenAPI / Swagger (Milestone 3)

## Entities

| Entity | Description |
|---|---|
| users | Customers and admins |
| categories | Tracksuit categories (Velour, Retro, Lounge, Performance) |
| products | Tracksuit models, each in one category |
| product_variants | Size + colour of a product with its own stock |
| orders | Orders placed by users |
| order_items | Lines of an order (variant, quantity, price at purchase) |
| reviews | Product ratings and comments by users |

Relationships: a user has many orders and reviews, a category has many products, a product has many variants and reviews, an order has many order items, and each order item points to one product variant.

The full draft ERD is in [docs/ERD.md](docs/ERD.md).

## Roles

| Role | Can do |
|---|---|
| guest (not logged in) | Browse the shop, products, sizes and reviews, use the cart and the currency picker. Must log in to check out. |
| customer | Everything a guest can, plus: place orders, see and cancel **own** orders (while processing), write, edit and delete **own** reviews, edit own profile (not email or role) |
| admin | Full CRUD on all entities in the admin dashboard: products, variants, categories, orders and their items, users, reviews; change order status |

Everybody who registers becomes a **customer**; a role sent by the client is ignored. Admins can create other admins in the dashboard.

**How it is enforced (backend, not only hidden buttons):**
- `AuthMiddleware` checks the JWT on every protected route: missing, invalid or expired token → **401**.
- `RoleMiddleware([Roles::ADMIN])` on admin-only routes: logged in but not an admin → **403**.
- Ownership checks in the routes (`CurrentUser::requireSelfOrAdmin`): a customer opening someone else's order or review → **403**. A customer's orders and reviews are always saved with their own user id.

Test accounts (created by the sample data in the `.sql` file):

| Role | Email | Password |
|---|---|---|
| admin | admin@tracksuitcouture.ba | Admin123! |
| customer | amar@example.com | Customer123! |
| customer | lejla@example.com | Customer123! |

## External API

**Frankfurter** (https://frankfurter.dev): free currency exchange rates from the European Central Bank. No API key is needed; the base URL and timeout are in `config.php`.

**Feature:** all prices are stored in BAM. Anyone can pick a currency (BAM, EUR, USD, GBP) in the navbar, and all prices in the shop, product page, cart, checkout, orders and admin revenue are shown converted. Logged-in users get their preferred currency (saved in their profile) automatically.

**How it works:**
- The ECB does not publish BAM, but BAM is pegged to the euro (1 EUR = 1.95583 BAM). So BAM to EUR always works with the fixed rate, and USD/GBP use the live EUR rates from Frankfurter.
- Backend endpoints: `GET /currency/rates` and `GET /currency/convert?amount=289&to=USD` (see Swagger).
- **Failures:** the call has a 5 second timeout. On a timeout, HTTP error or bad response, the failure is written to `logs/error.log`, `/currency/rates` still returns BAM and EUR with `"live": false` and a friendly message, and converting to USD/GBP returns `503` with a friendly message. The shop keeps working in BAM and EUR.

## Project structure

```
tracksuit-couture/
├── backend/
│   ├── config/        # config.example.php (real config.php is not committed)
│   ├── dao/           # Database.php (PDO connection), BaseDao.php + one DAO per entity
│   ├── logs/          # info.log, error.log (not committed)
│   ├── middleware/    # AuthMiddleware (JWT, 401), RoleMiddleware (403), RequestLogMiddleware, ErrorMiddleware
│   ├── openapi/       # shared OpenAPI definitions (info, schemas, common responses)
│   ├── routes/        # FlightPHP routes, one file per entity, documented with #[OA\...] attributes
│   ├── services/      # business logic and validation, one service per entity + CurrencyService
│   ├── swagger/       # Swagger UI page
│   ├── utils/         # Config, ApiException, Logger, Http helpers
│   ├── composer.json
│   └── index.php      # API entry point: registers services, error handling and routes
├── frontend/
│   ├── assets/img/
│   ├── css/           # style.css, spapp.css
│   ├── js/            # config, auth (JWT), rest-client (the only $.ajax), utils, currency, cart, app.js
│   │   ├── pages/     # one script per view: loads its data with AJAX and handles its buttons
│   │   └── lib/       # jquery.spapp.js (SPA router)
│   ├── views/         # HTML views, loaded by spapp into the <section>s of index.html
│   └── index.html     # SPA shell
├── database/
│   └── tracksuit_couture.sql   # schema + sample data
├── docs/
│   ├── AI_LOG.md
│   └── ERD.md
├── server.php         # dev router: frontend + backend on one address (php -S)
├── AGENTS.md
└── README.md
```

## Running locally

### Requirements

- XAMPP (PHP 8.1 or newer with the `pdo_mysql`, `curl`, `openssl` and `mbstring` extensions, MySQL/MariaDB)
- Composer

### 1. Database

1. Start **MySQL** in the XAMPP Control Panel.
2. Import `database/tracksuit_couture.sql`:
   - **DBeaver:** connect to `localhost:3306` (user `root`, empty password by default), open a new SQL editor, open the file and run it as a script (**Alt+X**).
   - **phpMyAdmin:** Import tab, choose the file, Go.
   The script creates the `tracksuit_couture` database, all tables and sample data (including the test accounts).

### 2. Configuration

```bash
cp backend/config/config.example.php backend/config/config.php
```
Fill in your database user and password and set `jwt.secret` to a long random string (**at least 32 characters**). `config.php` is in `.gitignore` and is never committed.

### 3. Backend dependencies

```bash
cd backend
composer install
```

### 4. Run (frontend and backend together)

From the **project root**:
```bash
php -S localhost:8000 server.php
```

| What | URL |
|---|---|
| Application | `http://localhost:8000/frontend/` |
| API | `http://localhost:8000/backend/` |
| Swagger documentation | `http://localhost:8000/backend/swagger/` |
| OpenAPI spec (JSON) | `http://localhost:8000/backend/openapi.json` |

`server.php` sends `/backend/...` to FlightPHP and serves `/frontend/...` as static files, so both run on one address (no CORS issues). The frontend finds the API automatically (`frontend/js/config.js`).

**With XAMPP (Apache) instead:** put the project in `htdocs` and open `http://localhost/tracksuit-couture/frontend/`. `backend/.htaccess` does the routing, so `server.php` is not needed.

In Swagger, log in with `POST /auth/login`, copy the `token`, click **Authorize** and paste it to try the protected endpoints.

### API overview

All responses are JSON. Errors look like `{"error": "Validation failed", "details": {"price": "Price must be a number of 0 or more."}}`.

| Resource | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login` (public); `GET/PUT /auth/me` (logged in) |
| Users | `GET/POST /users`, `GET/PUT/DELETE /users/{id}`, `GET /users/{id}/orders` |
| Categories | `GET/POST /categories`, `GET/PUT/DELETE /categories/{id}` |
| Products | `GET/POST /products`, `GET/PUT/DELETE /products/{id}`, `GET /products/{id}/variants`, `GET /products/{id}/reviews` |
| Variants | `GET/POST /variants`, `GET/PUT/DELETE /variants/{id}` |
| Orders | `GET/POST /orders`, `GET/PUT/DELETE /orders/{id}` |
| Order items | `GET/POST /order-items`, `GET/PUT/DELETE /order-items/{id}` |
| Reviews | `GET/POST /reviews`, `GET/PUT/DELETE /reviews/{id}` |
| Currency (external API) | `GET /currency/rates`, `GET /currency/convert` |

Status codes: `200` OK, `201` created, `400` validation or business rule error, `401` not logged in / invalid or expired token, `403` logged in but not allowed, `404` not found, `405` wrong method, `500` server error (details only in the error log), `503` external API unavailable.

Access: product, variant, category, review and currency **reads are public**; orders, own reviews and `/auth/me` need a login; everything else (create/update/delete of the catalogue, users, order items, deleting orders) is **admin only**. Swagger marks protected endpoints with a lock.

### Middleware and logging

| Middleware | File | What it does |
|---|---|---|
| Authentication | `middleware/AuthMiddleware.php` | Reads `Authorization: Bearer <token>`, verifies the JWT, stores the user. Missing/invalid/expired → 401 |
| Authorization | `middleware/RoleMiddleware.php` | Reusable role check, e.g. `new RoleMiddleware([Roles::ADMIN])`. Wrong role → 403 |
| Request logging | `middleware/RequestLogMiddleware.php` | Writes every request to `logs/info.log` |
| Error handling | `middleware/ErrorMiddleware.php` | Catches every exception, writes it to `logs/error.log`, returns JSON without stack traces, SQL or paths |

Auth and role middleware are registered on **groups** of routes in the route files (public / logged in / admin only); request logging and error handling are registered once in `index.php`.

**`backend/logs/info.log`**: every request (time, method, route, status, user, role, duration), successful logins and registrations, external API calls. Examples:
```
[2026-12-20 16:33:35] INFO LOGIN user=2 role=customer
[2026-12-20 16:33:38] INFO POST /orders 201 user=2 role=customer 9ms
[2026-12-20 16:33:22] INFO Currency API call OK: https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD,GBP (date 2026-12-18)
```
**`backend/logs/error.log`**: unhandled exceptions and database errors (500), failed logins, rejected requests (401/403), external API failures. Examples:
```
[2026-12-20 16:33:32] ERROR LOGIN FAILED email=amar@example.com
[2026-12-20 16:33:51] ERROR GET /orders 401 user=- role=- REJECTED Invalid authentication token.
[2026-12-20 16:40:02] ERROR GET /users 403 user=2 role=customer REJECTED You do not have permission to do this.
```

### Frontend

- Every page loads its data with AJAX from the API; there is no hard-coded data left. `js/rest-client.js` is the only file that calls `$.ajax`.
- The JWT is saved in `localStorage` after login/registration and sent as `Authorization: Bearer <token>` with every request. On **401** the user is sent to the login page; on **403** a message is shown.
- The UI follows the role: guests see Log in, customers see My Orders and their profile, admins also see the Admin dashboard. Pages are guarded in `js/app.js`, and the backend checks everything again.
- Personalised: greeting on the home page, profile with own order stats, prices in the user's preferred currency after login.
- The selected product id is stored in `localStorage` before opening `#product`, because spapp URLs cannot carry parameters.

### Business rules (examples)

- Placing an order: prices come from the products (never from the client), the total is calculated by the server, stock is checked and lowered, and everything is saved in one transaction.
- Order status can only move forward: processing → shipped → delivered, or to cancelled. Cancelling puts the stock back.
- Order items can only be changed while the order is processing. Every change updates stock and the order total.
- A category with products, a product or variant that was ordered, and a user with orders cannot be deleted (products can be hidden with `is_active = false` instead).
- One review per user per product, rating 1 to 5. Emails and category names are unique. Passwords are hashed with bcrypt.

## Links

- Swagger documentation: `http://localhost:8000/backend/swagger/` (local); deployed link in Milestone 5
- Deployed application: _Milestone 5_
