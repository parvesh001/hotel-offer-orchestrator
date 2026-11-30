# Hotel Offer Orchestrator

An Express + TypeScript service that asks two hotel suppliers for offers in parallel through a Temporal workflow, keeps the cheaper offer for each hotel, and stores the result in Redis so it can be filtered by price.

## How it works

```
GET /api/hotels?city=delhi
        |
        v
   Express API --starts--> hotelOffersWorkflow (Temporal worker)
                               |
                 +-------------+-------------+
                 v                           v
         Supplier A (HTTP)           Supplier B (HTTP)      in parallel
                 +-------------+-------------+
                               v
                 dedupe by name, cheaper offer wins
                               v
               save to Redis sorted set hotels:<city>
                               |
   API <------- deduped list --+
   if minPrice/maxPrice given: ZRANGEBYSCORE hotels:<city>
```

Every request starts a new workflow. The workflow calls both mock supplier endpoints as activities, merges the results, and saves them to Redis in a third activity. The API returns the workflow result directly, or, if a price range is given, reads the matching hotels back from Redis.

## Running it

You only need Docker.

```bash
docker compose up --build
```

| Service | Where |
| --- | --- |
| API | http://localhost:3000 |
| Temporal Web UI | http://localhost:8233 |
| Redis | localhost:6379 |

The worker runs from the same image as the API with a different command. For local development (Node 22, pnpm), start only the infrastructure with `docker compose up -d redis temporal`, then run `pnpm install`, `pnpm dev` and `pnpm dev:worker` in two terminals.

## Deployment

Everything ships as Docker images described in `docker-compose.yml`: the app image (API and worker), Redis, and the Temporal dev server. Configuration is through environment variables only; they are listed with defaults in `.env.example`, and `docker-compose.yml` sets them per service.

## API

| Endpoint | Description |
| --- | --- |
| `GET /api/hotels?city=` | Runs the workflow and returns deduped offers sorted by price. `city` is required. |
| `GET /api/hotels?city=&minPrice=&maxPrice=` | Same, filtered by price in Redis. Either bound is optional; both are inclusive. |
| `GET /supplierA/hotels?city=` | Mock Supplier A (city filter optional). |
| `GET /supplierB/hotels?city=` | Mock Supplier B (city filter optional). |
| `GET /health` | Supplier and Redis status. 200 when all up, 503 otherwise. |

Errors return `{ "error": "..." }`: 400 for invalid query parameters, 404 for unknown routes, 502 when all suppliers are down, 500 otherwise.

```bash
curl "localhost:3000/api/hotels?city=delhi&minPrice=4000&maxPrice=6000"
```

```json
[
  { "name": "Connaught Residency", "price": 4200, "supplier": "Supplier A", "commissionPct": 9 },
  { "name": "Aerocity Transit Hotel", "price": 4500, "supplier": "Supplier B", "commissionPct": 10 },
  { "name": "Radison Blu Delhi", "price": 5500, "supplier": "Supplier A", "commissionPct": 12 },
  { "name": "Holtin Grand Delhi", "price": 5800, "supplier": "Supplier B", "commissionPct": 13 }
]
```

## Simulating a supplier outage

```bash
SUPPLIER_B_DOWN=true docker compose up -d api                     # Supplier B returns 503
SUPPLIER_A_DOWN=true SUPPLIER_B_DOWN=true docker compose up -d api # both down
docker compose up -d api                                          # back to normal
```

With one supplier down, `/api/hotels?city=delhi` still returns 200 with the other supplier's hotels (after about 2s of retries), and `/health` returns 503 with that supplier marked `down`. With both down, it returns 502 `{ "error": "All suppliers are unavailable" }` and the run shows as Failed in the Temporal UI.

## Design decisions

- Hotels are matched by name, case-insensitively and ignoring surrounding whitespace. The output keeps the winning supplier's original name.
- When both suppliers have the same price, I keep Supplier A so the result is deterministic.
- Redis holds a sorted set per city with price as the score, so price filtering is a single `ZRANGEBYSCORE`. It is not a cache: the workflow runs on every request and overwrites the set; the 10-minute TTL only cleans up old keys.
- Saving to Redis is a workflow activity, so it is retried by Temporal and shows up in the workflow history.
- Supplier calls use a 2s HTTP timeout and up to 3 attempts. The workflow uses `Promise.allSettled`: one failed supplier is logged and skipped, both failing is a non-retryable `AllSuppliersUnavailable` failure. The API waits at most 15s for a workflow.
- `/health` checks both suppliers and Redis in parallel with a 2s timeout each. A check never throws; it just reports `down`.

## Tests

`pnpm test` runs unit tests for the dedupe rules, query validation, combining supplier results, and the `/health` and 404 responses (with stubbed dependencies).

To try the API by hand, import `postman_collection.json` into Postman (File > Import). Every request has tests, and the "Supplier down" folder needs the outage command above.

## Known limitations

- If Redis is down during a request, the save activity times out and retries, and the API returns 500 after about 10s.
- Temporal runs as the single-node dev server (`temporal server start-dev`) with in-memory state, not a production cluster.
- Supplier data is hardcoded and the outage switches only exist on the mock endpoints.
