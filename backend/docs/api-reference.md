# API reference

Base URL: `http://localhost:3000/api`

All non-public endpoints require `Authorization: Bearer <jwt>`. See [`authentication.md`](./authentication.md) for the role/permission matrix.

Conventions:
- Request and response bodies are JSON unless stated otherwise.
- All IDs are UUID v4 strings (e.g. `f7b7a353-773b-4b57-90fa-bf4f7cddd247`).
- Date/timestamp fields are ISO 8601 strings (`2026-04-26T01:11:09.000Z`).
- The `@Exclude()`-decorated `password` field is **never** in any response.
- Validation errors return `400` with `{ message: string[] }`.

## High-level endpoint map

```mermaid
flowchart LR
    subgraph Auth [/api/auth]
        AL[POST /login]
        AR[POST /register]
        AP[GET /profile<br/>auth]
    end
    subgraph Users [/api/users]
        UL[GET /<br/>Admin]
        UG[GET /:id<br/>auth]
        UP[PATCH /:id<br/>Admin]
        UD[DELETE /:id<br/>Admin]
    end
    subgraph Warehouses [/api/warehouses]
        WL[GET /<br/>auth]
        WG[GET /:id<br/>auth]
        WC[POST /<br/>Admin]
        WP[PATCH /:id<br/>Admin]
        WD[DELETE /:id<br/>Admin]
    end
    subgraph Packages [/api/packages]
        PL[GET /<br/>auth]
        PG[GET /:id<br/>auth]
        PC[POST /<br/>auth]
        PP[PATCH /:id<br/>auth]
        PD[DELETE /:id<br/>auth]
    end
    subgraph PkgLogs [/api/package-logs]
        LL[GET /<br/>auth]
        LBP[GET /by-package/:packageId<br/>auth]
        LG[GET /:id<br/>auth]
        LC[POST /<br/>auth]
        LP[PATCH /:id<br/>auth]
        LD[DELETE /:id<br/>auth]
    end
```

---

## Auth

### POST `/api/auth/register`
Public. Creates a new user with role `User` (always — the field cannot be overridden) and returns a fresh JWT.

**Body**
```json
{
  "name": "Juan Test",
  "email": "juan@test.com",
  "password": "password123"
}
```

**Validation**
- `name`: non-empty string, max 255 chars
- `email`: must be a valid email (lowercased before insertion)
- `password`: string, min 8 chars, max 255 chars

**Response — 201**
```json
{ "access_token": "eyJhbGciOiJIUzI1NiIs..." }
```

**Errors**
- `400` — `email is already in use` / validation failure
- `400` — payload contains an unknown field (e.g. `role`)

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Juan Test","email":"juan@test.com","password":"password123"}'
```

### POST `/api/auth/login`
Public. Issues a JWT for valid credentials.

**Body**
```json
{ "email": "juan@test.com", "password": "password123" }
```

**Response — 200**
```json
{ "access_token": "eyJ..." }
```

**Errors**
- `401` — `Invalid credentials` (used for both unknown email and wrong password)

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"juan@test.com","password":"password123"}'
```

### GET `/api/auth/profile`
Auth required (any role). Returns the authenticated user.

**Response — 200**
```json
{
  "id": "f7b7a353-773b-4b57-90fa-bf4f7cddd247",
  "name": "Juan Test",
  "email": "juan@test.com",
  "role": "User",
  "avatarUrl": null,
  "createdAt": "2026-04-26T01:11:09.000Z",
  "updatedAt": "2026-04-26T01:11:09.000Z"
}
```

```bash
curl http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer $TOKEN"
```

---

## Users

### GET `/api/users`
**Admin** only. Returns every user (without `password`).

```bash
curl http://localhost:3000/api/users -H "Authorization: Bearer $ADMIN_TOKEN"
```

### GET `/api/users/:id`
Auth required. Returns the user with the given UUID: your own account, or any if you are an Admin.

**Errors**
- `403` — it is someone else's account
- `404` — `User <id> not found`

### PATCH `/api/users/:id`
**Admin** only. Updates a user's fields. Body is `Partial<CreateUserDto>` — any subset of `name`, `email`, `password`, `role`, `avatarUrl`. Changing your own role, or demoting the last admin, answers `409`.

```bash
curl -X PATCH http://localhost:3000/api/users/$USER_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"role":"Admin"}'
```

### DELETE `/api/users/:id`
**Admin** only. Removes the user.

**Errors**
- `409` — it is your own account, the last admin, or the user still owns packages
- `404` — user doesn't exist

---

## Warehouses

### GET `/api/warehouses`
Auth required. Lists all warehouses.

### GET `/api/warehouses/:id`
Auth required.

**Errors**
- `404` — `Warehouse #<id> not found`

### POST `/api/warehouses`
**Admin** only.

**Body**
```json
{
  "name": "Hub North",
  "location": "Bogota",
  "capacity": 1000,
  "managerName": "Alex",
  "imageUrl": "https://..."
}
```

**Validation**
- `name` / `location` / `managerName`: non-empty, max 255
- `capacity`: integer ≥ 0
- `currentLoad` is not accepted: it is always the number of packages standing in the warehouse
- `imageUrl`: optional string

```bash
curl -X POST http://localhost:3000/api/warehouses \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Hub North","location":"Bogota","capacity":1000,"managerName":"Alex"}'
```

### PATCH `/api/warehouses/:id`
**Admin** only. `Partial<CreateWarehouseDto>`. `capacity` cannot go below the packages it holds (`400`).

### DELETE `/api/warehouses/:id`
**Admin** only. Answers `409` while packages, or their history, use the warehouse.

---

## Packages

### GET `/api/packages`
Auth required. Returns your packages (every package if you are an Admin) with `user` and `warehouse` eager-loaded.

```json
[
  {
    "id": "c7a683d5-79b9-410f-9b6f-8948e690a538",
    "description": "Test package",
    "status": "Pending",
    "price": 99.99,
    "createdAt": "2026-04-26T01:11:55.000Z",
    "updatedAt": "2026-04-26T01:11:55.000Z",
    "user":      { "id": "...", "name": "Juan Test", "email": "...", "role": "Admin", "avatarUrl": null, "createdAt": "...", "updatedAt": "..." },
    "warehouse": { "id": "...", "name": "Hub North", "location": "Bogota", "capacity": 1000, "currentLoad": 0, "managerName": "Alex", "imageUrl": null, "createdAt": "...", "updatedAt": "..." }
  }
]
```

### GET `/api/packages/:id`
Auth required.

**Errors**
- `404` — `Package <id> not found`, also when it belongs to someone else

### POST `/api/packages`
Auth required.

**Body**
```json
{
  "description": "Industrial parts",
  "status": "Pending",
  "price": 99.99,
  "userId": "f7b7a353-773b-4b57-90fa-bf4f7cddd247",
  "warehouseId": "a83ea5d2-e6c3-45ab-b206-f90a53cc639f"
}
```

**Validation**
- `description`: non-empty, max 500
- `status`: must be one of `Pending`, `In Transit`, `Delivered`, `Exception`, `At Warehouse`
- `price`: number ≥ 0, max 2 decimals
- `userId` / `warehouseId`: must be valid UUIDs of existing rows (otherwise `404`). A User always becomes the owner, whatever `userId` says

**Effects**: a package starts `Pending` or `At Warehouse` (`409` otherwise). It writes the first event of the history and, unless the package is `In Transit` or `Delivered`, takes a slot in the warehouse (`409` if it is full).

### PATCH `/api/packages/:id`
Auth required. `Partial<CreatePackageDto>`. Only an Admin can change the owner. Changing `status` or `warehouseId` is a move, with the same rules as [recording one](#post-apipackage-logs): it writes the history and updates the load of both warehouses.

### DELETE `/api/packages/:id`
Auth required. Its history goes with it and its slot is freed.

---

## Package Logs

### GET `/api/package-logs`
Auth required. Returns the logs of your packages (all if you are an Admin), newest first, with all three relations (`package`, `fromWarehouse`, `toWarehouse`) eager-loaded — and `package.user`, `package.warehouse` further nested.

### GET `/api/package-logs/by-package/:packageId`
Auth required. Returns only the logs for the given package (validates the package exists first; `404` if not).

```bash
curl "http://localhost:3000/api/package-logs/by-package/$PKG_ID" \
  -H "Authorization: Bearer $TOKEN"
```

### GET `/api/package-logs/:id`
Auth required.

### POST `/api/package-logs`
Auth required. Records a move **and applies it**: status, warehouse, load and history change in one transaction.

**Body**
```json
{
  "packageId": "c7a683d5-79b9-410f-9b6f-8948e690a538",
  "fromWarehouseId": "a83ea5d2-e6c3-45ab-b206-f90a53cc639f",
  "toWarehouseId": "63b8d915-c5ea-46ef-a0a7-1b4f995c27df",
  "previousStatus": "At Warehouse",
  "newStatus": "In Transit",
  "description": "Picked up from origin"
}
```

**Validation**
- All three IDs must be valid UUID v4 strings of existing rows
- `previousStatus` / `newStatus`: optional, must be one of the five `PackageStatus` values
- `description`: optional, max 500
- The warehouse or the status must change; otherwise `400`

**The way of a package** (anything else answers `409`)

| From | To |
|---|---|
| `Pending` | `At Warehouse` |
| `At Warehouse` | `In Transit`, `Exception` |
| `Exception` | `At Warehouse` |
| `In Transit` | `Delivered` |
| `Delivered` | `In Transit` (a delivery marked by mistake) |

- `toWarehouseId` is the city it goes to. It only changes when the package goes `In Transit`; the same one is a local delivery
- `409` if `fromWarehouseId` or `previousStatus` no longer match the package: somebody moved it first

### PATCH `/api/package-logs/:id`
Auth required. `Partial<CreatePackageLogDto>`. Corrects what was written; it does not move the package.

### DELETE `/api/package-logs/:id`
Auth required.

---

## End-to-end example: create a complete delivery chain

The default admin seeder creates `admin@packtrack.local` / `Admin12345!` on first boot, so we can log in directly without manual SQL promotion.

```bash
# 1. Login as the default admin
ADMIN_TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@packtrack.local","password":"Admin12345!"}' | jq -r .access_token)

# 2. Create two warehouses
W1=$(curl -s -X POST http://localhost:3000/api/warehouses \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Origin","location":"Bogota","capacity":1000,"managerName":"Alex"}' | jq -r .id)
W2=$(curl -s -X POST http://localhost:3000/api/warehouses \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Destination","location":"Medellin","capacity":500,"managerName":"Maria"}' | jq -r .id)

# 3. Get the admin's own UUID (used as the package owner)
USER_ID=$(curl -s http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq -r .id)

# 4. Create a package starting at the origin warehouse
PKG=$(curl -s -X POST http://localhost:3000/api/packages \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d "{\"description\":\"Demo box\",\"status\":\"Pending\",\"price\":42,\"userId\":\"$USER_ID\",\"warehouseId\":\"$W1\"}" \
  | jq -r .id)

# 5. Log the move from origin to destination
curl -s -X POST http://localhost:3000/api/package-logs \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d "{\"packageId\":\"$PKG\",\"fromWarehouseId\":\"$W1\",\"toWarehouseId\":\"$W2\",\"previousStatus\":\"Pending\",\"newStatus\":\"In Transit\",\"description\":\"Outbound\"}"

# 6. Inspect the package timeline
curl -s "http://localhost:3000/api/package-logs/by-package/$PKG" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.[] | {from: .fromWarehouse.name, to: .toWarehouse.name, status: .newStatus}'
```

> Need a fresh User-role token instead? Register a new account via `POST /api/auth/register` and use the returned `access_token` directly — no admin promotion needed for User-level endpoints.

## Common error responses

| Status | When |
|---|---|
| `400` | Validation failure, unknown payload field, a move that changes nothing |
| `401` | Missing/invalid/expired bearer token, wrong credentials |
| `403` | Endpoint requires `Admin` and the JWT carries `User` |
| `409` | Warehouse full, or the record is still in use |
| `404` | Resource ID not found (User, Warehouse, Package, PackageLog) |
| `500` | Unhandled exception — check `npm run start:dev` logs |
