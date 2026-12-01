---
name: project-overview
description: Domain overview of Smart Repair Service (coursework topic #27) — roles, repair request state machine, entities, repo layout and run commands. Load before any work in this repository.
---

# Smart Repair Service — project overview

Coursework system: clients hand in devices for repair, technicians (майстри) diagnose, estimate, get client approval, repair.
**Hard rule of the topic:** the system must implement the full process
`diagnostics → estimate → client approval → repair`, never just a list of requests.

## Repository layout (`smart-repair-service/`)
| Folder | Tech | Purpose |
|---|---|---|
| `backend-app/` | Java 21, Spring Boot 3, PostgreSQL, Flyway | REST API `/api/**`, all business logic and authorization |
| `web-app/` | React + TS + Vite + MUI | Technician / admin workplace (client can also use it) |
| `mobile-app/` | Expo (React Native) + TS | Client app: create request with photos, approve estimate, status, QR |
| `docs/` | Markdown (Ukrainian) | Coursework deliverables KT1–KT3 |
| `docker-compose.yml` | Docker | db + backend + web (+ optional mobile dev server) |

Architecture rule: **Web/Mobile → API → Backend → Database**. Clients never touch the DB.

## Roles
- `CLIENT` — own devices and requests only; creates requests, uploads photos, approves/rejects estimates, cancels (before approval), reads notifications, scans device QR.
- `TECHNICIAN` — request queue, accept, diagnostics, repair operations, parts, estimates, status changes, parts stock, failure analytics.
- `ADMIN` — technical role: users (create technicians, block/unblock), parts catalog, read-only access to everything.

## Request state machine
```
SUBMITTED → ACCEPTED → DIAGNOSING → AWAITING_APPROVAL → APPROVED → IN_REPAIR → READY → COMPLETED
AWAITING_APPROVAL → REJECTED → AWAITING_APPROVAL (new estimate version) | CLOSED_UNREPAIRED
SUBMITTED | ACCEPTED | DIAGNOSING | AWAITING_APPROVAL → CANCELLED (client)
```
| Transition | Who | Preconditions |
|---|---|---|
| SUBMITTED→ACCEPTED | TECHNICIAN | request unassigned; sets technician |
| ACCEPTED→DIAGNOSING | assigned technician | — |
| DIAGNOSING→AWAITING_APPROVAL | assigned technician | diagnostic exists, estimate has ≥1 item |
| AWAITING_APPROVAL→APPROVED | owning CLIENT | latest estimate version, parts stock sufficient (reserve) |
| AWAITING_APPROVAL→REJECTED | owning CLIENT | comment required |
| REJECTED→AWAITING_APPROVAL | assigned technician | new estimate version |
| REJECTED→CLOSED_UNREPAIRED | assigned technician | — |
| APPROVED→IN_REPAIR | assigned technician | approval exists |
| IN_REPAIR→READY | assigned technician | all repair operations DONE (≥1) |
| READY→COMPLETED | assigned technician | stock decremented, completedAt set |
| *→CANCELLED | owning CLIENT | status before APPROVED; releases reservations |

Every transition: validated in `RepairWorkflowService`, writes `status_history`, creates `notifications` for the other party. Invalid transition → HTTP 409.

## Entities (tables)
`users`, `devices`, `repair_requests`, `diagnostics`, `repair_operations`, `parts`, `estimates`, `estimate_items`, `approvals`, `attachments`, `status_history`, `notifications`.
Full logical model: `docs/07-database-logical-model.md`.

## Run
```bash
docker compose up --build          # db:5433 (host), backend:8080 (swagger: /swagger-ui.html), web:3000
cd mobile-app && npx expo start    # scan QR in Expo Go on the phone (same Wi-Fi)
```
Seed users (dev only): `admin@repair.local / Admin123!`, `tech@repair.local / Tech123!`, `client@repair.local / Client123!`.

## Conventions
- Code, identifiers, commits: English. Coursework docs (`docs/`): Ukrainian.
- Never put authorization only in UI — backend checks every operation.
- Keep `docs/` in sync with implementation (use case model, API spec, matrix must match reality).
- Related skills: `backend-spring`, `web-react`, `mobile-expo`, `docker-compose`, `coursework-docs`.
