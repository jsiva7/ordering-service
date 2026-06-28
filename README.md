# Ordering Service

Menu management and order placement for a single F&B merchant. TypeScript, Fastify, PostgreSQL (Prisma), BullMQ — built ports-and-adapters, with the domain isolated from frameworks and drivers (enforced by lint in CI).

## Run

```bash
docker compose up --build
```

Starts Postgres, Redis, the API (runs migrations + seeds on boot), and the worker.

- Swagger UI: <http://localhost:3000/docs>
- Health: <http://localhost:3000/health>

Tests: `npm test` (Vitest — no DB or Redis needed). Running the app outside Docker: `cp .env.example .env`, `docker compose up -d postgres redis`, then `npm run prisma:generate && npm run prisma:deploy && npm run db:seed` and `npm run dev` / `npm run dev:worker`.

> Postgres and Redis are published on host ports **5433** / **6380** to avoid clashing with local installs.

## API

Full request/response schemas are in Swagger at `/docs`. Money is integer minor units plus a currency — `{ "amount": 700, "currency": "MYR" }` is MYR 7.00. A seeded item is out of stock to exercise the `409` path.

| Method | Path | Description |
| ------ | ---- | ----------- |
| GET | `/v1/menu`, `/v2/menu` | Active menu (v2 reshapes the item — see design note 2) |
| GET | `/v1/menu/items/:id`, `/v2/menu/items/:id` | A single item |
| PATCH | `/v1/menu/items/:id`, `/v2/menu/items/:id` | Toggle availability |
| GET | `/orders` | List orders — cursor-paginated; query: `status`, `limit`, `cursor` |
| POST | `/orders` | Place an order |
| GET | `/orders/:id` | Order details and status |
| PATCH | `/orders/:id/status` | Advance status: `received → preparing → ready → completed` |

**Status codes:** `400` validation · `404` not found · `409` conflict (unavailable item, or illegal status transition).

## Design questions

**1. API contract.** Money is integer minor units plus a currency, never a float — float money is the bug you find in production, not in review. Ordering an out-of-stock item returns `409`, not `400`: the request is valid, the state changed under it. That's a `ConflictError` in the domain; only the HTTP layer knows it maps to 409.

**2. Versioning.** Per-resource — only the menu has a breaking change, so only the menu is versioned (`/v1` and `/v2`, both live in `/docs`); orders stay at `/orders`. In v2 the item `price` went from `{ amount, currency }` to `{ minorUnits, currency, display }` and `available` became `inStock`. The shape lives in the domain (a Zod DTO + a `mapTo*`, exposed via `MenuService`), so the route stays declarative. `/v1` keeps serving until the logs say nobody's on it, then a `Sunset` header; at real scale this routing/transform belongs at the API gateway.

**3. With more time.** I'd push order status instead of making clients poll `GET /orders/:id`. The transitions already flow through the queue, so the customer's client just becomes another subscriber — SSE or a WebSocket for a browser, a mobile push if there's an app — reading the same events the kitchen worker does.

**4. Production gap.** No idempotency on `POST /orders`: a client on a flaky connection retries a request it never got a response to, and you get a duplicate order and a double charge. I'd add an `Idempotency-Key` stored with the order. Related — the DB write and the event publish aren't atomic, so a crash between them loses the kitchen notification; an outbox would make that at-least-once.

## Architecture

Ports and adapters. `domain/` (rules + Zod DTOs) and `port/` (interfaces) import nothing from `infra/` — `oxlint` enforces it and CI runs `lint`, `typecheck`, `test`, `build` on every push. Services are `(port) => async (input) => result`; rules live in handlers, I/O lives in Prisma/BullMQ adapters, and the Fastify error handler is the only place domain errors become status codes. `GET /orders` is keyset-paginated (not offset), with a stable `(createdAt, id)` order, a capped limit, and an opaque cursor.

**Prisma** — small relational model; typed client and real migrations, contained behind the repositories. **BullMQ** — runs on Redis, retries and dead-lettering for free, and the `order.placed` payload is self-contained so the worker never reads back. **Fastify** with `fastify-type-provider-zod` — the Zod DTOs drive request validation and the OpenAPI spec from one source.
