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

## Demo accounts (dev profile)
| Role | Email | Password |
|---|---|---|
| Admin | admin@repair.local | Admin123! |
| Technician | tech@repair.local / tech2@repair.local | Tech123! |
| Client | client@repair.local / client2@repair.local | Client123! |

## Tests
```bash
cd backend-app && ./mvnw test           # JUnit + Testcontainers (Docker must be running, JDK 21)
./scripts/smoke-test.sh                 # 52 end-to-end API checks against a running backend
```

## Run
```bash
cp .env.example .env   # optional, defaults work for local dev
docker compose up --build        # db :5433, backend :8080 (/swagger-ui.html), web :3000
cd mobile-app && npm install && npx expo start   # scan QR with Expo Go (SDK 58), same Wi-Fi — see mobile-app/README.md
```

## Status
- [x] KT1 — analysis & design (`docs/`)
- [x] KT2 — database + backend/API + web
- [x] KT3 — mobile + integration + advanced (on-device camera/QR/notification check pending — see docs/13)
