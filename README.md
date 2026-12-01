# Smart Repair Service

Coursework project #27: a repair service system with client and technician roles.
Process: **request → diagnostics → estimate → client approval → repair → pickup**.

| Folder | What |
|---|---|
| `backend-app/` | Spring Boot 3 (Java 21) REST API + PostgreSQL |
| `web-app/` | React + Vite web client (technician / admin / client) |
| `mobile-app/` | Expo React Native client app (test on phone with **Expo Go**) |
| `docs/` | Coursework documents (Ukrainian): requirements, use cases, architecture, DB model, API, tests |
| `.claude/skills/` | Project skills for Claude Code |

## Run (from KT2 on)
```bash
cp .env.example .env
docker compose up --build        # db :5432, backend :8080 (/swagger-ui.html), web :3000
cd mobile-app && npm install && npx expo start   # scan QR with Expo Go, same Wi-Fi
```

## Status
- [x] KT1 — analysis & design (`docs/`)
- [ ] KT2 — database + backend/API + web
- [ ] KT3 — mobile + integration + advanced
