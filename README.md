# ExesManen – Expense Approval System

## Overview
ExesManen is a full-stack MERN-style expense approval platform that ships with a Vite-powered React client, and an Express + TypeScript API with shared Zod schemas.

## Prerequisites
- Node.js 20 or newer (v22+ tested)
- npm 10+

## Initial Setup
```bash
npm install
```

## Environment Variables
Create a `.env` file in the project root to override defaults as needed:

```bash
PORT=8080          # Change if 8080 is in use locally
JWT_SECRET=change-me
MONGODB_URI=mongodb+srv://...
MONGODB_DB=expesmane
```

> The server falls back to an in-memory data store when a database is not configured, so you can explore the app without provisioning Mongo.

## Running in Development
```bash
npm run dev
```

This boots both the Express API (defaulting to port `8080`) and the Vite dev server (on port `8081`) in parallel. If you want to run just one side, use `npm run dev:server` or `npm run dev:client`. Should port `8080` be occupied, set `PORT` to a free value before starting, for example `PORT=5000 npm run dev`.

### Use MongoDB (preferred)

1. Set `MONGODB_URI` (and optionally `MONGODB_DB`) in `.env`.
2. Start the app. The server automatically uses Mongo when `MONGODB_URI` is present.
3. No migrations required.

Notes:
- By default (no env), API uses in-memory storage (resets on restart).
- Uploaded receipts are still stored on local disk under `uploads/`; for durability, use S3/GCS.
## Building for Production
```bash
npm run build
```

Outputs the client bundle to `dist/public` and the server bundle to `dist/index.js`.

## Type Checking
```bash
npm run check
```

Runs `tsc` in no-emit mode against the server, client, and shared code.

## Demo Data & Credentials
The development server seeds an in-memory dataset on startup so the dashboards feel realistic. All demo accounts share the password `12345678`.

| Role    | Email                  | Notes |
|---------|------------------------|-------|
| Admin   | `adminuser1@gmail.com` | Full admin dashboard access |
| Admin   | `adminuser2@gmail.com` | Alternate admin account |
| Manager | `manager1@gmail.com`   | Approves North America team |
| Manager | `manager2@gmail.com`   | Approves Marketing team |
| Employee| `employee1@gmail.com`  | Has approved & pending expenses |
| Employee| `employee2@gmail.com`  | Mix of approved and draft expenses |
| Employee| `employee3@gmail.com`  | Shows rejected expense scenario |
| Employee| `employee4@gmail.com`  | Demonstrates pending workflow |

Employees land on the expense upload screen (`/employee/create`) so you can test receipt uploads, OCR, and submissions immediately.

## Project Structure
- `client/` – React 18 + Tailwind front-end
- `server/` – Express API, middleware, and services
- `shared/` – Reusable types and schemas shared between client and server

## Next Steps
- Move receipt storage to S3/GCS for durability
- Add authentication UI for the remaining flows (user invites, password reset)
- Implement integration tests for critical approval workflows
- Introduce feature flags or seed data scripts to demo the platform quickly

Enjoy hacking on ExesManen locally!
