---
name: web-react
description: Conventions for the React web client in web-app/ — structure, API client with JWT, TanStack Query, role-based routing, forms/validation, MUI, analytics charts. Use when adding or changing web screens.
---

# Web client conventions — `web-app/`

Stack: React 18 + TypeScript, Vite, React Router, TanStack Query, axios, MUI, react-hook-form + zod, Recharts, qrcode.react. Production build served by nginx (Docker), `/api` proxied to backend.

## Structure
```
src/
  api/          client.ts (axios instance + interceptors), one file per resource (requests.ts, estimates.ts, ...)
  auth/         AuthContext, useAuth, RequireRole route guard
  components/   shared UI (StatusChip, StatusTimeline, ConfirmDialog, ErrorAlert, DataTable)
  pages/        login, register, dashboard, requests (list, detail), parts, analytics, devices, admin/users, profile
  types/        DTO types mirroring backend records
  utils/        formatting, status labels (Ukrainian UI labels)
```

## Rules
- All data through backend API (`/api/...`). Never call DB or hardcode data.
- `api/client.ts`: base URL `import.meta.env.VITE_API_URL ?? '/api'`, attach `Authorization: Bearer <token>`, on 401 → logout + redirect to `/login`. Parse backend error body (`message`, `fieldErrors`) and show it.
- Server state only via TanStack Query (`useQuery`/`useMutation` + `invalidateQueries` after mutations). Status-sensitive pages use `refetchInterval: 15000` so changes made from Mobile appear without reload.
- Role-based routing with `<RequireRole roles={['TECHNICIAN','ADMIN']}>`. Hiding buttons is UX only — backend still enforces.
- Action buttons are shown according to current status + role (mirror the state machine from `project-overview`).
- Forms: react-hook-form + zod schemas matching backend validation; show field errors from backend too.
- Lists support search, filter (status, date), sort, pagination via query params passed to API.
- UI text in Ukrainian.

## Key screens
Login/Register · Dashboard (counters by status) · Request queue (filter/search/sort) · Request detail (device, photos, timeline, diagnostic form, operations, estimate builder, approval result, action buttons) · Parts inventory · Failure analytics (Recharts) · Device QR label (print) · Admin users · Profile.

## Commands
```bash
cd web-app && npm install && npm run dev    # http://localhost:5173, proxies /api to :8080
cd web-app && npm run build && npm run lint
```
