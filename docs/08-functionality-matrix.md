# 8. Матриця функціональності

| Функція | Роль | Web | Mobile | API | Основні дані БД | Етап |
|---|---|---|---|---|---|---|
| Реєстрація | Client | ✓ | ✓ | ✓ | users | КТ2 |
| Вхід / вихід, JWT | All | ✓ | ✓ | ✓ | users | КТ2 |
| Профіль | All | ✓ | ✓ | ✓ | users | КТ2/3 |
| Додавання пристрою | Client | ✓ | ✓ | ✓ | devices | КТ2/3 |
| Створення заявки | Client | ✓ | ✓ | ✓ | repair_requests, status_history | КТ2/3 |
| Фото до заявки (камера) | Client | ✓ (перегляд, завантаження) | ✓ (камера) | ✓ | attachments | КТ3 |
| Мої заявки, статус, історія | Client | ✓ | ✓ | ✓ | repair_requests, status_history | КТ2/3 |
| Скасування заявки | Client | ✓ | ✓ | ✓ | repair_requests | КТ2/3 |
| Погодження / відхилення кошторису | Client | ✓ | ✓ | ✓ | approvals, estimates, parts | КТ2/3 |
| Сповіщення (список, лічильник) | All | ✓ | ✓ (+ локальний push) | ✓ | notifications | КТ3 |
| Сканування QR пристрою | Client | – | ✓ | ✓ | devices | КТ3 |
| Черга заявок: пошук, фільтр, сортування | Technician | ✓ | – | ✓ | repair_requests | КТ2 |
| Прийняття заявки | Technician | ✓ | – | ✓ | repair_requests, status_history | КТ2 |
| Діагностика (+ фото) | Technician | ✓ | – | ✓ | diagnostics, attachments | КТ2 |
| Операції ремонту | Technician | ✓ | – | ✓ | repair_operations | КТ2 |
| Формування кошторису | Technician | ✓ | – | ✓ | estimates, estimate_items | КТ2 |
| Відправка на погодження | Technician | ✓ | – | ✓ | estimates, repair_requests, notifications | КТ2 |
| Ремонт / готовність / видача | Technician | ✓ | – | ✓ | repair_requests, repair_operations, parts | КТ2 |
| Склад запчастин | Technician, Admin | ✓ | – | ✓ | parts | КТ2 |
| Друк QR-етикетки | Technician | ✓ | – | ✓ | devices | КТ3 |
| Дашборд статусів | Technician | ✓ | – | ✓ | repair_requests | КТ2 |
| Аналітика несправностей | Technician, Admin | ✓ | – | ✓ | diagnostics, repair_requests, devices, approvals | КТ3 |
| Керування користувачами (майстри, блокування) | Admin | ✓ | – | ✓ | users | КТ2 |
| Перегляд усіх заявок (read-only) | Admin | ✓ | – | ✓ | repair_requests | КТ2 |

**Розподіл Web/Mobile:** Mobile — інструмент клієнта (камера, QR, швидке погодження, сповіщення); Web — робоче місце майстра й адміністратора (складні форми, таблиці, аналітика). Клієнтські функції доступні і у Web для зручності.
