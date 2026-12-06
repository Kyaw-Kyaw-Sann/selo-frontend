# Selo POS Frontend

React frontend for a single-store retail POS learning project. Uses MMK currency and Owner/Cashier roles, with a simple light interface and a dedicated POS checkout screen.

This project is still in development. Core workflows are connected to the backend; final browser verification is ongoing.

## Features

- Login, session recovery, and role-based navigation
- Products, categories, units, and staff management
- Inventory, stock movements, and manual adjustments
- Suppliers and purchase receiving
- POS checkout with Cash or manually confirmed QR, sale history, and receipts
- Customers, loyalty redemption, returns, and refunds
- Reports and role-based dashboard

Actions and sensitive information are restricted by role. Backend permissions remain authoritative.

## Stack

React, TypeScript, Vite, Tailwind CSS, React Router, Axios, TanStack Query, React Hook Form, Zod, Lucide React, and Sonner.

## Local setup

Requires Node.js 22.12+ and npm. Set up and start the [Selo backend](https://github.com/Kyaw-Kyaw-Sann/selo-backend#readme) first, including its database and demo seed.

### 1. Install

```bash
git clone https://github.com/Kyaw-Kyaw-Sann/selo-frontend.git
cd selo-frontend
npm ci
```

### 2. Configure

Copy `.env.example` to `.env`. In PowerShell:

```powershell
Copy-Item .env.example .env
```

Use this value for the default local backend:

```dotenv
VITE_API_URL=http://localhost:3000/api
```

Only public configuration belongs in frontend environment variables. Never put database credentials or JWT secrets here.

### 3. Run

```bash
npm run dev
```

Open `http://localhost:5173`. The development server uses this fixed port; if it is occupied, stop the other process before restarting.

Keep the backend running at `http://localhost:3000`, with `FRONTEND_ORIGIN=http://localhost:5173`. Use `localhost` consistently for both apps. Restart Vite after changing `.env`.

### 4. Sign in

After running the backend demo catalog seed:

| Role | Username | Password |
| --- | --- | --- |
| Owner | demo.owner | SeloDemo123! |
| Cashier | demo.aung | SeloDemo123! |

These accounts are for local demonstrations only. Login opens the Dashboard. Catalog stock starts at zero unless you receive purchases or import the optional backend sample transactions.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run lint` | Run ESLint |
| `npm run build` | Check TypeScript and build to `dist/` |
| `npm run preview` | Preview the built app locally |

## Project layout

- `src/features/`: feature pages, forms, API calls, queries, and types
- `src/components/ui/`: reusable UI controls
- `src/components/shared/`: shared page states and other useful components
- `src/layouts/`: management layout and sidebar
- `src/lib/api.ts`: shared Axios client
- `src/index.css`: global styles and theme

## Connection notes

The app uses HttpOnly cookie authentication. Axios sends credentials and adds `X-Selo-Request: 1` to write requests automatically; no manual browser header setup is needed.

If login or API requests fail, check that both servers are running, the API URL ends in `/api`, and the backend frontend-origin setting matches the browser address. An expired session requires signing in again.

Amounts are displayed in MMK. Transaction timestamps and report date ranges use UTC. QR transfers are confirmed manually; the app does not verify them through a payment gateway.
