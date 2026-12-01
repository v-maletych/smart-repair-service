# 12. Трасування ключових вимог

`Requirement → Use Case → API → DB → Web/Mobile → Test Case`

| FR | UC | API | БД | Web / Mobile | TC |
|---|---|---|---|---|---|
| FR-05 Реєстрація | UC-02 | POST /api/auth/register | users | RegisterPage / (auth)/register | TC-01, TC-02 |
| FR-01 Вхід | UC-01 | POST /api/auth/login | users | LoginPage / (auth)/login | TC-03, TC-04, TC-05 |
| FR-07 Створення заявки | UC-05 | POST /api/requests | repair_requests, status_history | — / (tabs)/new | TC-08, TC-09 |
| FR-08 Фото | UC-06 | POST /api/requests/{id}/attachments | attachments | RequestDetailPage / (tabs)/new | TC-10, TC-11 |
| FR-17 Прийняття | UC-11 | POST /api/requests/{id}/accept | repair_requests, status_history, notifications | RequestQueuePage / — | TC-12, TC-13, TC-14 |
| FR-18 Діагностика | UC-12 | PUT /api/requests/{id}/diagnostic | diagnostics | DiagnosticForm / — | TC-15 |
| FR-20, FR-21 Кошторис | UC-13, UC-14 | POST /api/requests/{id}/estimates, POST /api/estimates/{id}/send | estimates, estimate_items | EstimateBuilder / — | TC-16, TC-17 |
| FR-11 Погодження | UC-08 | POST /api/estimates/{id}/approve | approvals, estimates, parts | — / request/[id] | TC-18, TC-19, TC-20 |
| FR-12 Відхилення | UC-08 | POST /api/estimates/{id}/reject | approvals | — / request/[id] | TC-21 |
| FR-23 Ремонт | UC-15 | POST /api/requests/{id}/start-repair | repair_requests | RequestDetailPage / — | TC-22, TC-23 |
| FR-24 Видача | UC-16 | POST /api/requests/{id}/complete | repair_requests, parts | RequestDetailPage / — | TC-24 |
| FR-13 Скасування | UC-09 | POST /api/requests/{id}/cancel | repair_requests | MyRequests / request/[id] | TC-25, TC-26 |
| FR-15 Сповіщення | UC-03 | GET /api/notifications/unread-count | notifications | NotificationsBell / (tabs)/notifications | TC-27 |
| FR-14 QR | UC-10 | GET /api/devices/qr/{token} | devices | DeviceQrLabel / (tabs)/scan | TC-28, TC-29 |
| FR-27 Аналітика | UC-18 | GET /api/analytics/failures | diagnostics, repair_requests, devices | AnalyticsPage / — | TC-30 |
| FR-31 Блокування | UC-20 | PATCH /api/admin/users/{id}/active | users | AdminUsersPage / — | TC-31 |
| FR-33 Автомат станів | UC-08, UC-15 | усі переходи | repair_requests | — | TC-22, TC-25, TC-32 |
