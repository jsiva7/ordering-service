# Ordering Service

Menu management and order placement for a single F&B merchant. TypeScript on Node, Fastify for HTTP, PostgreSQL via Prisma, BullMQ for async order events.

It's built ports-and-adapters (hexagonal). Nothing under `domain/` or `port/` imports a framework, a driver, or an SDK, and that rule is checked by the linter in CI rather than left to good intentions (see [Enforced boundary](#enforced-boundary)). Postgres, Redis/BullMQ and Fastify all live at the edges as adapters.

## Running it

```bash
docker compose up --build
```

The `api` container applies migrations (`prisma migrate deploy`), seeds the menu, and listens on `http://localhost:3000`. The `worker` container consumes order events and logs a structured kitchen-display summary for each one.

- API docs (Swagger UI): <http://localhost:3000/docs>
- OpenAPI spec: <http://localhost:3000/docs/json>
- Health: <http://localhost:3000/health>

> Postgres and Redis are published on host ports **5433** and **6380** to avoid clashing with local installs. Inside the Compose network they still use the standard ports.

### Local development (app outside Docker)

```bash
cp .env.example .env            # points at localhost:5433 / 6380
docker compose up -d postgres redis
npm install
npm run prisma:generate           # generate the Prisma client
npm run prisma:deploy && npm run db:seed
npm run dev          # API (tsx watch)
npm run dev:worker   # worker, separate terminal
```

### Tests

```bash
npm test
```

Vitest, no DB or Redis needed. The shape I follow: one `describe` per module with a `describe` per method under it, strict Arrange/Act/Assert, and one `fixtures/*.fixture.ts` per test file holding the builders and `build*Port` mocks. Services run against those port mocks. Normally I'd test them against the real adapter on an in-process Postgres, but that's a Drizzle trick (pglite) and Prisma has no in-process mode, so adapter-level coverage would want Testcontainers, which I left out here. What's covered is the part that would actually hurt if it broke: the order rules (total, the missing/unavailable guards, the status transitions), both services, and the error-to-status mapping.

## API

Versioning is per-resource: only the **menu** is versioned, because only it has a breaking change. Orders carry no breaking change, so they stay unversioned at `/orders` (see [Versioning](#design-questions), design note 2). Full request/response schemas are in Swagger at `/docs`.

| Method | Path | Description |
| ------ | ---- | ----------- |
| GET | `/v1/menu` | Active menu: merchant, categories, items, availability |
| GET | `/v1/menu/items/:id` | A single menu item |
| PATCH | `/v1/menu/items/:id` | Toggle availability — body `{ "available": boolean }` |
| GET | `/v2/menu` | Same menu, v2 item shape (see below) |
| GET | `/v2/menu/items/:id` | A single menu item, v2 shape |
| PATCH | `/v2/menu/items/:id` | Toggle availability, returns v2 shape |
| GET | `/orders` | List orders — cursor-paginated; query: `status`, `limit` (1–100, default 20), `cursor` |
| POST | `/orders` | Place an order (validates items, calculates total, publishes an event) |
| GET | `/orders/:id` | Order details and current status |
| PATCH | `/orders/:id/status` | Advance status: `received → preparing → ready → completed` |

`/v2/menu` is the worked example of a breaking change: the item `price` went from `{ amount, currency }` to `{ minorUnits, currency, display }` and `available` became `inStock`. Orders weren't touched, so they aren't versioned at all.

`GET /orders` is **cursor (keyset) paginated**, not offset — offset re-scans and double-counts when orders are inserted mid-scroll. It orders by `(created_at desc, id desc)` (the `id` tiebreaker matters — timestamps collide), caps `limit` at 100, returns lightweight summaries (no line items), and skips a `COUNT`. The response is `{ data, page: { limit, nextCursor, hasMore } }`; pass `page.nextCursor` back as `?cursor=` for the next page. The cursor is opaque — a malformed one is a `400`.

Money is always integer minor units plus a currency, so `{ "amount": 700, "currency": "MYR" }` means MYR 7.00. There's more on why in design note 1.

Requests are validated by the same Zod schemas that define the DTOs, at the Fastify boundary — and those schemas are what generate the OpenAPI spec. One source of truth for shape, validation, and docs.

### Status codes

- `400` — request failed schema validation (bad body, non-UUID path id)
- `404` — menu item or order not found
- `409` — well-formed request that conflicts with current state: ordering an unavailable item, or an illegal status transition

### Example: place an order

```bash
curl -X POST http://localhost:3000/orders \
  -H 'content-type: application/json' \
  -d '{
    "customerName": "Aisha",
    "items": [
      { "menuItemId": "30000000-0000-4000-8000-000000000001", "quantity": 2 },
      { "menuItemId": "30000000-0000-4000-8000-000000000003", "quantity": 1 }
    ]
  }'
```

The seed uses stable IDs, so these work out of the box. `30000000-0000-4000-8000-000000000005` (Chocolate Muffin) is seeded **out of stock** to exercise the `409` path.

## Architecture

```
src/
  domain/              Business core. No framework, driver, or SDK imports.
    menu/
      types/           Zod DTOs (source of truth; types are z.infer)
      menu.service.ts  Orchestration: (port) => async (input) => result
      menu.handler.ts  Pure mapping (row → DTO)
    order/
      types/           DTOs + OrderStatus / OrderEvent enums
      order.service.ts Orchestration
      order.handler.ts Rules: total calc, availability/existence guard, status transitions
  port/                Port interfaces — what the domain needs from the outside
  infra/               Adapters — the only place that knows Prisma / BullMQ / Fastify
    database/          Prisma client
    adapter/           MenuAdapter, OrderAdapter (implement the ports)
    messaging/         BullMQ queue client
    worker/            BullMQ worker (inbound messaging adapter)
    http/              Fastify server (+ OpenAPI/Swagger), routes, error handler
  shared/              config (Zod-validated env), utils (errors, logger, id generator)
  server.ts            HTTP entrypoint
  worker.ts            Worker entrypoint
```

A few conventions I leaned on, all deliberate:

- **Services are factories**, `(port) => async (input) => result`. Stateless, no `this`, and easy to test with an in-memory fake of the port.
- **Ports are defined by their consumer**, not by the technology behind them. `OrderPort` covers everything placing an order needs, both the persistence and the event publish, so there's one seam to swap.
- **Rules live in handlers and services, I/O lives in adapters.** Total calculation, the unavailable-item guard and the status state machine are plain functions in `order.handler.ts`. Adapters just run queries and hand back rows.
- **DTOs are Zod-first.** The schema is the source of truth, the type comes from `z.infer`, the route validates against it, and the OpenAPI spec is generated from it. IDs are branded (`MenuItemId`, `OrderId`) so you can't pass one where another belongs.
- **The domain throws domain errors, never HTTP errors.** Services raise `NotFoundError`, `ConflictError` or `ValidationError`, and the Fastify error handler is the only place that turns those into status codes. Put a different transport in front and the domain doesn't change.

### Enforced boundary

`oxlint.json` blocks `@infra/*`, `@prisma/client`, `bullmq`, `ioredis`, and `fastify` from being imported inside `src/domain/**` or `src/port/**`:

```bash
npm run lint
```

CI runs `lint`, `typecheck`, `test`, and `build` on every push ([.github/workflows/ci.yml](.github/workflows/ci.yml)), so a driver sneaking into the domain fails the pipeline — the boundary holds without relying on review.

## Why these choices

**Prisma.** The model is small and relational, and Prisma hands you a typed schema, a generated client and real migrations without much ceremony. Only the repositories touch it, so replacing it later stays behind the ports.

**BullMQ.** It runs on the Redis we'd already be running, the TypeScript API is clean, and retries and dead-lettering come for free. The `order.placed` payload carries everything the worker needs, so the worker never reads back from the database.

**Fastify.** Faster than Express, and with `fastify-type-provider-zod` the Zod DTOs drive request validation and the OpenAPI document at once — no second schema to keep in sync.

## Design questions

**1. API contract decisions.** Prices are integer minor units plus a currency code (`{ "amount": 700, "currency": "MYR" }`), not decimals. Floating-point money is the bug you find in production, not in review, so I keep it out of the system entirely. The less obvious one: ordering an out-of-stock item is a `409`, not a `400`. The request is valid, the state changed under it. That's a `ConflictError` in the domain, and the HTTP layer is the only thing that knows it maps to 409.

**2. Versioning.** It's live, not hypothetical: `GET /v1/menu` and `GET /v2/menu` both run and `/docs` shows both. I version per-resource — only the menu has a breaking change, so only the menu is versioned; orders carry no break and stay at `/orders`. The v2 change is on the item shape (`price` → `{ minorUnits, currency, display }`, `available` → `inStock`). The shapes live in the domain, not the router: the v2 schema is a Zod DTO in `menu.dto.ts`, the mapping is a `mapTo*` in `menu.handler.ts`, and `MenuService` exposes `getMenuV2` etc., so the route stays declarative — pick a path, point it at a service and a schema. `/v1` keeps serving until the logs say nobody's on it, then a `Sunset` header and a removal date; additive changes (a new optional field) don't need a version at all. I didn't build a presenter-registry abstraction for one diverging resource — that's the layer I'd add only when several resources version together, and at real scale I'd push the routing and response transform out to the API gateway.

**3. What I'd do differently with more time.** Right now the only way for a customer to watch an order go from `received` to `ready` is to poll `GET /v1/orders/:id`, which is wasteful and laggy. I'd push status instead. The transitions already run through the queue, so the customer's client just becomes another subscriber to those events the same way the kitchen screen is — SSE or a WebSocket for a browser, a mobile push (APNs/FCM) if there's an app. Same event, two readers.

**4. Production gap.** Idempotency on `POST /v1/orders`. Bad connection, the client retries a request it never saw a response to, and now there are two orders and a double charge. `Idempotency-Key` header, stored with the order, retry returns the original. Related: the DB write and the queue publish aren't atomic, so a crash between them leaves an order the kitchen never hears about. Outbox pattern if I wanted that watertight.

## Notes on scope

This is roughly how I build services day to day (hexagonal, ports defined by their consumer, Zod-first DTOs, lint-enforced boundary), scaled down to the brief. One thing I simplified on purpose: it builds to CommonJS instead of my usual ESM setup, one less thing to trip over when someone runs it locally.
