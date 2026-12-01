# 10. Специфікація API

Базовий URL: `/api`. Формат: JSON (UTF-8), файли — `multipart/form-data`.
Автентифікація: заголовок `Authorization: Bearer <JWT>` (крім `/api/auth/**`).
Повна інтерактивна специфікація: `http://localhost:8080/swagger-ui.html`.

## Формат помилки (усі endpoint)
```json
{ "timestamp": "2026-12-01T10:00:00Z", "status": 409, "error": "Conflict",
  "message": "Cannot start repair before client approval",
  "path": "/api/requests/5/start-repair", "fieldErrors": [] }
```
Усі endpoint переходів статусу повертають оновлений `RequestDetailDto` (включно з `allowedActions` — дії, доступні поточному користувачу; UI використовує їх лише для відображення кнопок).

Загальні коди: 400 валідація · 401 немає/невалідний токен · 403 роль не має права · 404 не знайдено або не належить користувачу · 409 недопустимий перехід / конфлікт версій · 405 метод не підтримується · 413 файл завеликий · 422 порушено бізнес-правило.

## Автентифікація та користувачі
| Method | URL | Auth / роль | Request | Response | Коди |
|---|---|---|---|---|---|
| POST | /auth/register | public | `{email, password, fullName, phone}` | `{token, user}` | 201, 400, 409 (email зайнятий) |
| POST | /auth/login | public | `{email, password}` | `{token, user}` | 200, 400, 401 (невірні дані / заблокований) |
| GET | /users/me | any | – | `UserDto` | 200, 401 |
| PUT | /users/me | any | `{fullName, phone}` | `UserDto` | 200, 400 |
| PUT | /users/me/password | any | `{currentPassword, newPassword}` | – | 204, 400, 401 |

## Пристрої
| Method | URL | Роль | Request | Response | Коди / правила |
|---|---|---|---|---|---|
| GET | /devices | CLIENT (свої), TECHNICIAN/ADMIN (`?clientId`) | – | `DeviceDto[]` | 200 |
| POST | /devices | CLIENT | `{deviceType, brand, model, serialNumber?}` | `DeviceDto` (з `qrToken`) | 201, 400 |
| GET | /devices/{id} | власник, TECHNICIAN, ADMIN | – | `DeviceDto` + історія заявок | 200, 404 |
| GET | /devices/qr/{token} | CLIENT-власник, TECHNICIAN | – | `DeviceDto` + історія | 200, 404 |

## Заявки
| Method | URL | Роль | Request | Response | Коди / правила |
|---|---|---|---|---|---|
| POST | /requests | CLIENT | `{deviceId, problemDescription(10..2000), contactPreference?}` | `RequestDto` (status SUBMITTED) | 201, 400, 404 (чужий пристрій) |
| GET | /requests | any | query: `status, search, deviceType, from, to, scope=queue|mine, sort=createdAt,desc, page, size≤100` | `Page<RequestSummaryDto>` | 200. CLIENT — лише свої; TECHNICIAN — черга SUBMITTED + свої; ADMIN — усі |
| GET | /requests/{id} | власник, виконавець, ADMIN, TECHNICIAN (якщо SUBMITTED) | – | `RequestDetailDto` (пристрій, фото, діагностика, операції, останній кошторис, рішення) | 200, 404 |
| GET | /requests/{id}/history | ті ж | – | `StatusHistoryDto[]` | 200, 404 |
| POST | /requests/{id}/accept | TECHNICIAN | – | `RequestDto` | 200, 403, 409 |
| POST | /requests/{id}/start-diagnostics | виконавець | – | `RequestDto` | 200, 403, 409 |
| POST | /requests/{id}/cancel | CLIENT-власник | `{reason?}` | `RequestDto` | 200, 404, 409 (після погодження) |
| POST | /requests/{id}/start-repair | виконавець | – | `RequestDto` | 200, 403, 409 (не APPROVED) |
| POST | /requests/{id}/ready | виконавець | – | `RequestDto` | 200, 409, 422 (не всі операції погодженого кошторису DONE) |
| POST | /requests/{id}/complete | виконавець | – | `RequestDto` | 200, 409 |
| POST | /requests/{id}/close-unrepaired | виконавець | `{comment}` | `RequestDto` | 200, 409 |

## Фото / файли
| Method | URL | Роль | Request | Response | Коди |
|---|---|---|---|---|---|
| POST | /requests/{id}/attachments | власник, виконавець | multipart `file`, `diagnosticId?` | `AttachmentDto` | 201, 400 (тип визначається за вмістом файлу, не за розширенням), 403, 404, 413 (>10 МБ), 422 (>5 файлів клієнта / заявка закрита) |
| GET | /attachments/{id} | має доступ до заявки | – | binary | 200, 404 |

## Діагностика та операції
| Method | URL | Роль | Request | Response | Коди |
|---|---|---|---|---|---|
| PUT | /requests/{id}/diagnostic | виконавець | `{faultCategory, findings, recommendations?}` | `DiagnosticDto` | 200, 400, 403, 409 (не DIAGNOSING) |
| POST | /requests/{id}/operations | виконавець | `{name, laborCost≥0, durationMinutes>0}` | `OperationDto` | 201, 400, 409 |
| DELETE | /requests/{id}/operations/{opId} | виконавець | – | – | 204, 409 (вже в погодженому кошторисі) |
| POST | /requests/{id}/operations/{opId}/done | виконавець | – | `OperationDto` | 200, 409 (не IN_REPAIR), 422 (операція не входить у погоджений кошторис) |

## Кошториси та погодження
| Method | URL | Роль | Request | Response | Коди / правила |
|---|---|---|---|---|---|
| POST | /requests/{id}/estimates | виконавець | `{estimatedDays (1..90), operationIds?: number[] (null = усі операції), parts: [{partId, quantity}]}` | `EstimateDto` (DRAFT; ціни та суми розраховує сервер; існуюча чернетка замінюється) | 201, 400, 404 (чужа операція), 409, 422 (порожній кошторис / деактивована запчастина) |
| GET | /requests/{id}/estimates | власник, виконавець, ADMIN | – | `EstimateDto[]` (усі версії) | 200 |
| POST | /estimates/{id}/send | виконавець | – | `EstimateDto` (SENT); заявка → AWAITING_APPROVAL | 200, 409, 422 (немає діагностики/позицій) |
| POST | /estimates/{id}/approve | CLIENT-власник | – | `ApprovalDto`; заявка → APPROVED, резерв запчастин | 200, 404, 409 (не остання версія / повторно), 422 (нестача запчастин) |
| POST | /estimates/{id}/reject | CLIENT-власник | `{comment (required)}` | `ApprovalDto`; заявка → REJECTED | 200, 400, 404, 409 |

## Запчастини
| Method | URL | Роль | Request | Response | Коди |
|---|---|---|---|---|---|
| GET | /parts | TECHNICIAN, ADMIN | `search, active, page` | `Page<PartDto>` | 200 |
| POST | /parts | TECHNICIAN, ADMIN | `{sku, name, compatibleWith?, unitPrice, stockQuantity}` | `PartDto` | 201, 400, 409 (sku) |
| PUT | /parts/{id} | TECHNICIAN, ADMIN | те ж + `version` | `PartDto` | 200, 400, 409 |
| DELETE | /parts/{id} | ADMIN | – | – (деактивація) | 204, 409 (є резерв) |
| POST | /parts/{id}/activate | ADMIN | – | `PartDto` | 200, 404 |

## Сповіщення
| Method | URL | Роль | Response | Коди |
|---|---|---|---|---|
| GET | /notifications?unreadOnly&page | any (свої) | `Page<NotificationDto>` | 200 |
| GET | /notifications/unread-count | any | `{count}` | 200 |
| POST | /notifications/{id}/read | власник | – | 204, 404 |
| POST | /notifications/read-all | any | – | 204 |

## Аналітика
| Method | URL | Роль | Response |
|---|---|---|---|
| GET | /analytics/dashboard | TECHNICIAN, ADMIN | кількість заявок за статусами, очікують погодження, завершено за 30 днів |
| GET | /analytics/failures?from&to&deviceType | TECHNICIAN, ADMIN | `{byCategory[], byBrand[], byDeviceType[], avgRepairHours, approvalRate, avgEstimateAmount, topParts[]}` |

## Адміністрування
| Method | URL | Роль | Request | Коди |
|---|---|---|---|---|
| GET | /admin/users?role&search&page | ADMIN | – | 200 |
| POST | /admin/technicians | ADMIN | `{email, password, fullName, phone}` | 201, 400, 409 |
| PATCH | /admin/users/{id}/active | ADMIN | `{active}` | 200, 404, 409 (власний обліковий запис) |
