# PackTrack — Package Monitoring Dashboard

See where every package is, and what is holding it up. A **Vue 3** app with a **NestJS** API.

- **Flow**: every warehouse is a conveyor belt and every package a box on it. Only the belts in use between two warehouses roll.
- **The way of a package**, always forward: check in, send to a city, deliver. While it waits at the warehouse it can be put on hold. A day after delivery it leaves the flow and stays in Packages.
- **Packages**: search, history and a printed label with a scannable Code 128.
- **Warehouses**: every box on a rack is a package that is there now.

The two halves live in [`frontend/`](./frontend/) and [`backend/`](./backend/).

## Live demo

Deployed on **Render** (single-container: nginx + NestJS + Vue):

- **URL:** https://packtrack-qxr5.onrender.com

> **Authentication is disabled on the live demo** so visitors can explore every
> section (including admin views) without logging in. To re-enable it, set
> `AUTH_DISABLED=false` in the backend and `VITE_AUTH_DISABLED=false` in the
> frontend build, then redeploy.

If the demo opens and the API does not answer, it runs on sample data in the
browser and says so ("Demo, sample data"). With accounts enabled this never
happens: errors are shown as they are.

## Tech stack (frontend)

Vue 3, TypeScript, Vite, Pinia and Vue Router. The map, the racks, the barcode
and the animations are plain SVG and CSS, without chart, map or UI libraries.

> The backend is documented in [`backend/README.md`](./backend/README.md).

## Prerequisites

- Node.js ≥ 20
- npm ≥ 9
- The backend running locally on port 3000 — required for login, data fetches, and every CRUD action. See [`backend/README.md`](./backend/README.md) for setup.

## Getting started

**Demo**, without accounts and with sample data in its own database:

```bash
cd backend && npm install && npm run build && npm run start:demo   # :3105
cd frontend && npm install && npm run dev:demo                     # http://localhost:5185
```

**With accounts:**

```bash
cd backend && npm install && npm run start:dev    # http://localhost:3000
cd frontend && npm install && npm run dev         # http://localhost:5173
```

The first start creates an admin account (see [authentication](./backend/docs/authentication.md#default-admin-account)). Anyone who signs up gets a normal account and only sees their own packages.

## Environment variables

| Variable | Default | What it does |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:3000/api/` | Address of the API (must end with `/`) |
| `VITE_AUTH_DISABLED` | `false` | `true` skips the login: every visitor is a demo admin |

To override, copy the template and edit:

```bash
cd frontend
cp .env.example .env
# edit the value, then restart the dev server
npm run dev
```

`.env` is gitignored; `.env.example` is committed.

## Routes

| Route | Description | Access |
|---|---|---|
| `/` | Home | Public |
| `/login`, `/signup` | Account | Public |
| `/dashboard`, `/dashboard/:id` | The flow, with a package open | Auth |
| `/packages`, `/packages/:id` | List with filters, with a package open | Auth |
| `/warehouses` | Racks and load | Auth (Admin to edit) |
| `/users` | Accounts and access | Admin |

## Docker

To run the whole stack (backend + frontend + persistent SQLite volume) in containers:

```bash
docker compose up -d
```

This builds and starts both services:

- **Backend** — http://localhost:3000/api
- **Frontend** — http://localhost:5173

The SQLite file lives in a Docker volume named `backend-data`, so your users and packages survive container restarts.

```bash
# Stop everything (keeps the database)
docker compose down

# Stop and wipe the database too
docker compose down -v

# Tail logs
docker compose logs -f
```

> Since we use SQLite (a single file), there is no separate database container — the file is just persisted in a Docker volume mounted into the backend.

## Other commands

Inside `frontend/`:

```bash
# Type-check + production build
npm run build

# Preview the production build locally
npm run preview

# Lint (oxlint + eslint)
npm run lint

# Prettier formatter
npm run format
```

## See also

- **[Backend README](./backend/README.md)** — NestJS API setup, env vars, database configuration, scripts.
- **[Backend architecture](./backend/docs/architecture.md)** — class diagram, ER diagram, module graph.
- **[Backend authentication](./backend/docs/authentication.md)** — JWT flow, role enforcement, permissions matrix.
- **[Backend API reference](./backend/docs/api-reference.md)** — endpoint catalog with curl examples.
