---
name: web-react
description: Conventions for the React web client in web-app/ — structure, API client with JWT, TanStack Query, role-based routing, forms/validation, MUI, analytics charts. Use when adding or changing web screens.
---

# Web client conventions — `web-app/`

Stack (pinned in package.json — don't bump majors casually): React 18.3, TypeScript 5.7, Vite 6, MUI 6 (`Grid2`), TanStack Query 5, react-router-dom 6, axios, react-hook-form + zod 3, Recharts 2, qrcode.react. Production build served by nginx (Docker), `/api` proxied to backend.

## Structure
```
src/
  api/          client.ts (axios + JWT interceptor, errorMessage), endpoints.ts (all API calls), types.ts (DTOs)
  auth/         AuthContext, useAuth, RequireRole route guard
  components/   Layout, StatusChip, StatusTimeline, ConfirmDialog, ErrorAlert, AuthImage, Loading
  pages/        login, register, dashboard, requests (list, detail), parts, analytics, devices, admin/users, profile
  types/        DTO types mirroring backend records
  utils/        formatting, status labels (Ukrainian UI labels)
```

## Rules
- All data through backend API (`/api/...`). Never call DB or hardcode data.
- `api/client.ts`: base URL `import.meta.env.VITE_API_URL ?? '/api'`, attach `Authorization: Bearer <token>`, on 401 → logout + redirect to `/login`. Parse backend error body (`message`, `fieldErrors`) and show it.
- Server state only via TanStack Query (`useQuery`/`useMutation` + `invalidateQueries` after mutations). Status-sensitive pages use `refetchInterval: 15000` so changes made from Mobile appear without reload.
- Role-based routing with `<RequireRole roles={['TECHNICIAN','ADMIN']}>`. Hiding buttons is UX only — backend still enforces.
- Forms: react-hook-form + zod schemas matching backend validation; show field errors from backend too.
- Lists support search, filter (status, date), sort, pagination via query params passed to API.
- UI text in Ukrainian.

- Images from `/api/attachments/{id}` need the JWT → use `components/AuthImage` (fetch blob via axios + `URL.createObjectURL`), never a bare `<img src>`.
- Action buttons on the request page come from `RequestDetail.allowedActions` computed by the backend — do not re-implement the state machine in the UI.
- Dev server proxies `/api` → `localhost:8080`; Docker image serves `dist` via nginx which proxies `/api` → `backend:8080`.

## Key screens
Login/Register · Dashboard (counters by status) · Request queue (filter/search/sort) · Request detail (device, photos, timeline, diagnostic form, operations, estimate builder, approval result, action buttons) · Parts inventory · Failure analytics (Recharts) · Device QR label (print) · Admin users · Profile.

## Commands
```bash
cd web-app && npm install && npm run dev    # http://localhost:5173, proxies /api to :8080
cd web-app && npm run build               # tsc type-check + production build
```
