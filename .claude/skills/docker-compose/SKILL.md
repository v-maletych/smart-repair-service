---
name: docker-compose
description: How the Smart Repair Service runs in Docker — services, ports, env vars, volumes, Dockerfiles, rebuild/reset commands. Use when changing docker-compose.yml, Dockerfiles or run instructions.
---

# Docker / Docker Compose — `smart-repair-service/docker-compose.yml`

## Services
| Service | Build / image | Port | Notes |
|---|---|---|---|
| `db` | `postgres:16-alpine` | 5433 (host) → 5432 | volume `pgdata`, healthcheck `pg_isready` |
| `backend` | `./backend-app` (multi-stage: maven build → eclipse-temurin:21-jre) | 8080 | `depends_on: db (service_healthy)`, volume `uploads:/data/uploads` |
| `web` | `./web-app` (multi-stage: node build → nginx:alpine) | 3000→80 | nginx proxies `/api` → `backend:8080` |
| `mobile` | `./mobile-app` (node) | 8081 | profile `mobile` only; usually run on host with `npx expo start` |

## Environment (`.env`, template in `.env.example`)
```
POSTGRES_DB=smartrepair
POSTGRES_USER=smartrepair
POSTGRES_PASSWORD=smartrepair
JWT_SECRET=change-me-to-a-long-random-string-at-least-32-bytes
SPRING_PROFILES_ACTIVE=dev
EXPO_PUBLIC_API_URL=http://<your-LAN-IP>:8080/api
```
Backend reads `SPRING_DATASOURCE_URL=jdbc:postgresql://db:5432/${POSTGRES_DB}` etc. Never commit `.env`.

## Commands
```bash
docker compose up --build -d          # start db + backend + web
docker compose logs -f backend
docker compose up -d db               # only DB for local backend development
docker compose --profile mobile up    # also run Expo dev server in container
docker compose down                   # stop
docker compose down -v                # stop AND delete DB + uploads (full reset)
```

## Rules
- Clients reach the DB only through backend; DB port exposed only for development tools.
- Dockerfiles use multi-stage builds and `.dockerignore` (node_modules, target, .env).
- Backend container must start even on empty DB (Flyway migrates on startup).
