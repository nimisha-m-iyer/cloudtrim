# CloudTrim

CloudTrim finds wasted cloud spend. It tracks cloud resources (compute, storage, databases, networks), flags the ones that are idle, orphaned, oversized or unowned, and shows how much money could be saved each month.

![Dashboard](docs/screenshots/dashboard.png)
![Inventory](docs/screenshots/inventory.png)

## Features
- Dashboard: total monthly cost, potential savings, waste percentage, biggest savings, cost by provider
- Inventory: search, filter by provider and environment, "only wasteful" filter, pagination
- Add, edit and delete resources, with validation errors shown next to each field
- "Keep" a flagged resource on purpose, and review it again later
- Duplicate protection: the same name is allowed in another provider, region or environment, but not twice in the same one

## Tech stack
- MongoDB with Mongoose, Express 5, React (Vite), Node.js
- Validation with Zod, tests with Jest and Supertest
- Docker, Docker Compose and GitHub Actions

## How waste is detected
The rules live in `server/src/[path to your analyzer file]`, separate from Express so they can be unit tested.

| Finding | Rule |
|---|---|
| Orphaned | [your rule] |
| Idle | [your rule] |
| Oversized | [your rule] |
| No owner | [your rule] |

## Run with Docker
```bash
docker compose up --build
docker compose exec server node src/seed.js
```
Open http://localhost:8080. The seed data has 12 resources, $3,109 monthly cost and $1,358 potential savings.

## Run locally
Needs Node 22 and a MongoDB database.
```bash
cd server
cp .env.example .env      # fill in MONGODB_URI
npm install
npm run seed
npm run dev               # API on http://localhost:5000

cd ../client
npm install
npm run dev               # app on http://localhost:5173
```
The Vite dev server forwards `/api` calls to port 5000.

## API
| Method | Path | Purpose |
|---|---|---|
| GET | /api/resources | List, with `search`, `provider`, `environment`, `wasteOnly`, `page`, `limit` |
| POST | /api/resources | Create |
| GET | /api/resources/:id | Read one |
| PUT | /api/resources/:id | Update |
| PATCH | /api/resources/:id/dismiss | Toggle "keep on purpose" |
| DELETE | /api/resources/:id | Delete |
| GET | /api/stats/summary | Dashboard numbers |

Errors return JSON with a `message` and, for validation, a list of `errors` with `field` and `message`.

## Tests
```bash
cd server
npm test
```
Unit tests cover the waste rules. API tests run against a separate database when `TEST_MONGODB_URI` is set (it must end in `_test`, because the tests delete data). Otherwise they use an in-memory MongoDB. CI runs them against a MongoDB service container.

## Decisions and trade-offs
- [Why the waste rules are in their own module]
- [Why one file of validation with Zod]
- [What you would add with more time: authentication, real cloud billing import, charts over time]

## Debugging notes
- The health check passed but every query failed. The cause was a double slash in the connection string (`mongodb.net//cloudtrim`), which made the database name `/cloudtrim`. Fixed by correcting the URI.
- - API tests could not connect to the in-memory MongoDB on my Windows machine, and later failed in CI with "Missing required sub-document 'driver'". The cause was a bug in MongoDB Node driver 7.6 when running under Jest (NODE-7832). I worked around it by passing `runtimeAdapters: { os: require('os') }` in the test connection, and I also added `TEST_MONGODB_URI` with a safety check that refuses databases not ending in `_test`.
- [Add one frontend bug you found, for example the out-of-order search responses]

## Use of AI tools
[Say honestly what Code0 and Claude helped with, what you accepted or rejected, and what you changed yourself. Copy your Code0 log here.]
