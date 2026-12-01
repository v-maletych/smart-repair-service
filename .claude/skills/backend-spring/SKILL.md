---
name: backend-spring
description: Conventions for the Spring Boot backend in backend-app/ — package layout, layering, DTO validation, error format, JWT security and RBAC, Flyway migrations, workflow service and tests. Use when adding or changing any backend code or endpoint.
---

# Backend (Spring Boot) conventions — `backend-app/`

Stack: Java 21, Spring Boot 3.x, Maven wrapper, Spring Web, Spring Security (stateless JWT, BCrypt), Spring Data JPA (Hibernate), Bean Validation, Flyway, PostgreSQL 16, springdoc-openapi, JUnit 5, MockMvc, Testcontainers.

## Package layout (`com.smartrepair`)
```
config/        SecurityConfig, OpenApiConfig, WebConfig (CORS), StorageProperties
security/      JwtService, JwtAuthFilter, CurrentUser (helper to get authenticated user)
common/        ApiError, GlobalExceptionHandler, exceptions (NotFound, Forbidden, Conflict, BusinessRule)
user/          User, Role, UserRepository, AuthController, UserController, AdminController, services, dto/
device/        Device, DeviceRepository, DeviceService, DeviceController, dto/
request/       RepairRequest, RequestStatus, StatusHistory, RepairRequestService, RepairWorkflowService, controllers, dto/
diagnostic/    Diagnostic, FaultCategory, ...
operation/     RepairOperation, ...
part/          Part, ...
estimate/      Estimate, EstimateItem, Approval, EstimateService, ...
attachment/    Attachment, FileStorageService (local volume /data/uploads)
notification/  Notification, NotificationService, NotificationController
analytics/     AnalyticsService, AnalyticsController (aggregate queries)
```

## Layering rules
- Controller: HTTP only — `@Valid` request DTOs, call service, return response DTO + status. No repository access, never return entities.
- Service: business logic, `@Transactional`, ownership checks, state transitions.
- **All status changes go through `RepairWorkflowService`** which checks: actor role, actor is owner / assigned technician, transition allowed (`RequestStatus.canTransitionTo`), preconditions (diagnostic, estimate, approval, stock). Then writes `StatusHistory` and calls `NotificationService.notify(...)`.
- `@Version` (optimistic locking) on `RepairRequest`, `Part`, `Estimate`.
- DTOs are Java `record`s with Bean Validation; map manually with static `from(entity)`.

## Security
- Public: `/api/auth/**`, `/swagger-ui/**`, `/v3/api-docs/**`, `/actuator/health`. Everything else authenticated.
- `@PreAuthorize("hasRole('TECHNICIAN')")` on controller methods **and** ownership checks in services (client sees only own devices/requests/attachments → otherwise 404).
- JWT HS256, secret from env `JWT_SECRET`, TTL 24h, claims `sub=userId`, `role`.
- Blocked users (`active=false`) cannot log in and their tokens are rejected.

## Errors
`GlobalExceptionHandler` body:
```json
{"timestamp":"...","status":409,"error":"Conflict","message":"Cannot start repair before client approval","path":"/api/requests/5/start-repair","fieldErrors":[]}
```
validation → 400 (fieldErrors), bad credentials → 401, forbidden → 403, not found → 404, invalid transition / optimistic lock / duplicate → 409, business rule (e.g. insufficient stock) → 422, upload too large → 413.

## Database / Flyway
- `src/main/resources/db/migration/V{n}__description.sql`. Never edit an applied migration — add a new one.
- `spring.jpa.hibernate.ddl-auto=validate`.
- Constraints in SQL (CHECK, UNIQUE, FK ON DELETE RESTRICT, indexes) must match `docs/07-database-logical-model.md`.
- Dev seed data via `@Profile("dev")` `CommandLineRunner` (BCrypt-hashed passwords).

## Files
`FileStorageService` stores under `${app.storage.dir}` (`/data/uploads` in Docker), stored name = UUID; `attachments` keeps original name, content type, size. Allowed: image/jpeg, image/png, application/pdf; max 10 MB. Download checks access to the parent request.

## Adding an endpoint (checklist)
1. DTO record + validation. 2. Service method with role/ownership checks. 3. Controller with `@PreAuthorize` + OpenAPI annotations. 4. Test: happy path + forbidden role + invalid input. 5. Update `docs/10-api-spec.md` and the functionality matrix.

## Gotchas
- Run Maven with JDK 21: `export JAVA_HOME=$(/usr/libexec/java_home -v 21)` (Homebrew mvn defaults to a newer JDK).
- Local PostgreSQL may occupy 5432 → Docker DB is mapped to host port **5433** (default datasource URL).
- `RequestDetail.allowedActions` is computed in `RepairWorkflowService.allowedActions` — update it whenever a transition rule changes.
- Revised estimates: `operationIds` selects which operations are priced; only operations of the APPROVED estimate must be DONE before READY.
- `scripts/smoke-test.sh` exercises the whole workflow — run it after workflow changes.

## Commands
```bash
cd backend-app && ./mvnw spring-boot:run   # needs postgres: docker compose up db
cd backend-app && ./mvnw test              # Testcontainers needs Docker running
```
