# Leave Management API

A production-style REST API for employee leave workflows: apply, manager approve/reject, and role-based leave history. Built with **TypeScript**, **Express**, **SQLite**, and **JWT** authentication — suitable to demo in technical interviews.

## Features

| Capability | Employee | Manager |
|------------|----------|---------|
| Register / Login | ✓ | ✓ |
| Apply for leave | ✓ | ✓ |
| Cancel pending leave | ✓ | ✓ |
| View own leave history | ✓ | — |
| View all team leave history | — | ✓ |
| Approve / Reject leave | — | ✓ |

**Business rules**

- Overlapping pending/approved leave dates are blocked
- Past start dates are rejected
- Maximum 30 days per request
- Managers cannot approve their own requests

## Tech stack

- **Runtime:** Node.js 18+
- **Framework:** Express 4
- **Language:** TypeScript (strict mode)
- **Database:** SQLite (better-sqlite3)
- **Auth:** JWT + bcrypt
- **Validation:** Zod
- **API docs:** Swagger UI at `/api/docs`
- **Tests:** Vitest + Supertest

## Architecture

```
src/
├── config/         # Environment validation
├── controllers/    # HTTP layer
├── db/             # SQLite schema & connection
├── domain/         # Types & enums
├── middleware/     # Auth, validation, errors
├── repositories/   # Data access
├── routes/         # Route wiring
├── services/       # Business logic
├── validators/     # Zod schemas
└── scripts/        # Seed data
```

Layered design separates HTTP concerns from business rules and persistence — a common interview talking point.

## Quick start

```bash
# Install dependencies
npm install

# Copy environment file and set a strong JWT secret
cp .env.example .env

# Seed demo users and sample leave requests
npm run seed

# Start development server
npm run dev
```

Server: `http://localhost:3000`  
Swagger: `http://localhost:3000/api/docs`

### Demo accounts

| Role | Email | Password |
|------|-------|----------|
| Manager | manager@acme.com | Password123! |
| Employee | alice@acme.com | Password123! |
| Employee | bob@acme.com | Password123! |

## API overview

### Auth

```http
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me          # Bearer token required
```

### Leaves

```http
POST   /api/leaves              # Apply for leave
GET    /api/leaves              # History (filtered by role)
GET    /api/leaves/:id
PATCH  /api/leaves/:id/review   # Manager: approve or reject
PATCH  /api/leaves/:id/cancel   # Employee: cancel pending
```

All leave endpoints require `Authorization: Bearer <token>`.

### Example: employee applies for leave

```bash
# 1. Login
curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@acme.com","password":"Password123!"}'

# 2. Apply (use token from step 1)
curl -s -X POST http://localhost:3000/api/leaves \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "leaveType": "ANNUAL",
    "startDate": "2026-08-01",
    "endDate": "2026-08-05",
    "reason": "Summer vacation"
  }'
```

### Example: manager approves leave

```bash
curl -s -X PATCH http://localhost:3000/api/leaves/LEAVE_ID/review \
  -H "Authorization: Bearer MANAGER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"APPROVED","managerComment":"Enjoy your time off!"}'
```

### Example: leave history with filters

```bash
# Employee sees only their records
curl -s "http://localhost:3000/api/leaves?status=PENDING&fromDate=2026-01-01" \
  -H "Authorization: Bearer EMPLOYEE_TOKEN"

# Manager sees all; optional employeeId filter
curl -s "http://localhost:3000/api/leaves?status=APPROVED" \
  -H "Authorization: Bearer MANAGER_TOKEN"
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start with hot reload |
| `npm run build` | Compile TypeScript |
| `npm start` | Run compiled build |
| `npm run seed` | Insert demo data |
| `npm test` | Run integration tests |

## Interview talking points

1. **Layered architecture** — controllers stay thin; services own business rules; repositories isolate SQL.
2. **Role-based access** — JWT carries role; middleware enforces permissions at the route level.
3. **Validation at the edge** — Zod schemas reject bad input before it hits services.
4. **Consistent API responses** — `{ success, data }` / `{ success, error }` shape throughout.
5. **Conflict detection** — date-range overlap query prevents double-booking leave.
6. **Testability** — integration tests spin up the real app against an isolated SQLite file.

## License

MIT
