# 7. Логічна модель бази даних (PostgreSQL)

## 7.1. Діаграма

```mermaid
erDiagram
    users ||--o{ devices : "owns (client_id)"
    users ||--o{ repair_requests : "creates (client_id)"
    users |o--o{ repair_requests : "assigned (technician_id)"
    devices ||--o{ repair_requests : "has"
    repair_requests ||--o| diagnostics : "has"
    repair_requests ||--o{ repair_operations : "includes"
    repair_requests ||--o{ estimates : "has versions"
    estimates ||--|{ estimate_items : "consists of"
    repair_operations |o--o{ estimate_items : "priced in"
    parts |o--o{ estimate_items : "used in"
    estimates ||--o| approvals : "decided by"
    users ||--o{ approvals : "decides (client_id)"
    repair_requests ||--o{ attachments : "has photos"
    diagnostics |o--o{ attachments : "has photos"
    users ||--o{ attachments : "uploads"
    repair_requests ||--o{ status_history : "logs"
    users ||--o{ status_history : "changed_by"
    users ||--o{ notifications : "receives"
    repair_requests |o--o{ notifications : "about"

    users {
        bigint id PK
        varchar email UK "NOT NULL"
        varchar password_hash "NOT NULL"
        varchar full_name "NOT NULL"
        varchar phone
        varchar role "CHECK IN (CLIENT,TECHNICIAN,ADMIN)"
        boolean active "DEFAULT true"
        timestamptz created_at
    }
    devices {
        bigint id PK
        bigint client_id FK "NOT NULL"
        varchar device_type "CHECK IN (PHONE,TABLET,LAPTOP,PC,CONSOLE,OTHER)"
        varchar brand "NOT NULL"
        varchar model "NOT NULL"
        varchar serial_number
        uuid qr_token UK "NOT NULL"
        timestamptz created_at
    }
    repair_requests {
        bigint id PK
        varchar number UK "SR-2026-000123"
        bigint client_id FK "NOT NULL"
        bigint device_id FK "NOT NULL"
        bigint technician_id FK "NULL"
        varchar status "CHECK, NOT NULL"
        text problem_description "NOT NULL"
        varchar contact_preference
        timestamptz created_at
        timestamptz updated_at
        timestamptz completed_at
        bigint version "optimistic lock"
    }
    diagnostics {
        bigint id PK
        bigint request_id FK,UK "NOT NULL"
        bigint technician_id FK "NOT NULL"
        varchar fault_category "CHECK"
        text findings "NOT NULL"
        text recommendations
        timestamptz created_at
        timestamptz updated_at
    }
    repair_operations {
        bigint id PK
        bigint request_id FK "NOT NULL"
        varchar name "NOT NULL"
        numeric labor_cost "CHECK >= 0"
        int duration_minutes "CHECK > 0"
        varchar status "CHECK IN (PLANNED,DONE)"
        timestamptz done_at
    }
    parts {
        bigint id PK
        varchar sku UK "NOT NULL"
        varchar name "NOT NULL"
        varchar compatible_with
        numeric unit_price "CHECK >= 0"
        int stock_quantity "CHECK >= 0"
        int reserved_quantity "CHECK >= 0 AND <= stock"
        boolean active
        bigint version
    }
    estimates {
        bigint id PK
        bigint request_id FK "NOT NULL"
        int version_no "UNIQUE(request_id, version_no)"
        varchar status "CHECK IN (DRAFT,SENT,APPROVED,REJECTED,SUPERSEDED)"
        numeric labor_total "CHECK >= 0"
        numeric parts_total "CHECK >= 0"
        numeric total_amount "CHECK >= 0"
        int estimated_days "CHECK > 0"
        bigint created_by FK
        timestamptz created_at
        timestamptz sent_at
        bigint version
    }
    estimate_items {
        bigint id PK
        bigint estimate_id FK "NOT NULL"
        varchar item_type "CHECK IN (LABOR,PART)"
        bigint operation_id FK "NULL"
        bigint part_id FK "NULL"
        varchar description "NOT NULL"
        int quantity "CHECK > 0"
        numeric unit_price "CHECK >= 0"
        numeric line_total "CHECK >= 0"
    }
    approvals {
        bigint id PK
        bigint estimate_id FK,UK "NOT NULL"
        bigint client_id FK "NOT NULL"
        varchar decision "CHECK IN (APPROVED,REJECTED)"
        text comment "NOT NULL if REJECTED"
        numeric approved_amount
        timestamptz decided_at
    }
    attachments {
        bigint id PK
        bigint request_id FK "NOT NULL"
        bigint diagnostic_id FK "NULL"
        bigint uploaded_by FK "NOT NULL"
        varchar original_name
        varchar stored_name UK
        varchar content_type "CHECK IN (image/jpeg,image/png,application/pdf)"
        bigint size_bytes "CHECK 0..10485760"
        timestamptz created_at
    }
    status_history {
        bigint id PK
        bigint request_id FK "NOT NULL"
        varchar from_status
        varchar to_status "NOT NULL"
        bigint changed_by FK "NOT NULL"
        text comment
        timestamptz changed_at
    }
    notifications {
        bigint id PK
        bigint user_id FK "NOT NULL"
        bigint request_id FK "NULL"
        varchar type "CHECK"
        varchar title "NOT NULL"
        text message
        boolean is_read "DEFAULT false"
        timestamptz created_at
    }
```

## 7.2. Таблиці та обґрунтування
| Таблиця | Призначення | Обов'язкова за завданням |
|---|---|---|
| users | облікові записи всіх ролей | User ✓ |
| devices | пристрої клієнта + QR-токен | Device ✓ |
| repair_requests | заявка на ремонт, поточний статус, виконавець | RepairRequest ✓ |
| diagnostics | результат діагностики (1:1 із заявкою) | Diagnostic ✓ |
| repair_operations | роботи ремонту, їх виконання | RepairOperation ✓ |
| parts | склад запчастин, залишок і резерв | Part ✓ |
| estimates | версії кошторису заявки | Estimate ✓ |
| approvals | незмінне рішення клієнта по кошторису (1:1 з кошторисом) | Approval ✓ |
| estimate_items | рядки кошторису (робота або запчастина); прибирає M:N між estimates і parts/operations, фіксує ціну на момент кошторису | нормалізація |
| attachments | фото/файли заявки та діагностики | ADVANCED file/photo |
| status_history | журнал переходів станів (аудит, timeline) | бізнес-процес |
| notifications | сповіщення користувачів | ADVANCED notifications |

## 7.3. Кардинальності
- users (CLIENT) 1 — N devices; users (CLIENT) 1 — N repair_requests; users (TECHNICIAN) 0..1 — N repair_requests.
- devices 1 — N repair_requests (історія ремонтів пристрою).
- repair_requests 1 — 0..1 diagnostics (UNIQUE request_id).
- repair_requests 1 — N repair_operations; 1 — N estimates; 1 — N attachments; 1 — N status_history.
- estimates 1 — 1..N estimate_items; estimates 1 — 0..1 approvals (UNIQUE estimate_id).
- parts 1 — N estimate_items; repair_operations 1 — N estimate_items.

## 7.4. Обмеження цілісності
- **PK** — `bigint generated always as identity` для всіх таблиць.
- **FK** — `ON DELETE RESTRICT` (фізичне видалення бізнес-даних заборонено); `attachments.diagnostic_id`, `notifications.request_id` — `ON DELETE SET NULL`; `estimate_items.estimate_id` — `ON DELETE CASCADE` (рядки чернетки кошторису видаляються разом із чернеткою при її заміні; погоджені/відправлені кошториси не видаляються).
- **UNIQUE:** `users.email` (lower), `devices.qr_token`, `repair_requests.number`, `diagnostics.request_id`, `parts.sku`, `estimates(request_id, version_no)`, `approvals.estimate_id`, `attachments.stored_name`.
- **CHECK:**
  - `users.role IN ('CLIENT','TECHNICIAN','ADMIN')`
  - `repair_requests.status IN ('SUBMITTED','ACCEPTED','DIAGNOSING','AWAITING_APPROVAL','APPROVED','REJECTED','IN_REPAIR','READY','COMPLETED','CANCELLED','CLOSED_UNREPAIRED')`
  - `repair_requests`: `status IN ('SUBMITTED','CANCELLED') OR technician_id IS NOT NULL`
  - `parts.stock_quantity >= 0`, `parts.reserved_quantity BETWEEN 0 AND stock_quantity`
  - ціни, суми `>= 0`; `estimate_items.quantity > 0`
  - `estimate_items`: `(item_type='PART' AND part_id IS NOT NULL) OR (item_type='LABOR' AND part_id IS NULL)`
  - `approvals`: `decision='APPROVED' OR comment IS NOT NULL`
  - `attachments.size_bytes BETWEEN 1 AND 10485760`
- **NOT NULL** — на всіх обов'язкових атрибутах (див. діаграму).

## 7.5. Індекси (обґрунтовані)
| Індекс | Навіщо |
|---|---|
| `repair_requests(client_id, status)` | «Мої заявки» клієнта з фільтром за статусом (Mobile) |
| `repair_requests(technician_id, status)` | заявки майстра |
| `repair_requests(status, created_at)` | черга нових заявок, сортування за датою |
| `devices(client_id)` | пристрої клієнта |
| `status_history(request_id, changed_at)` | timeline заявки |
| `notifications(user_id, is_read, created_at)` | лічильник непрочитаних (опитування кожні 15 с) |
| `diagnostics(fault_category)` | аналітика несправностей |
| `estimates(request_id, version_no DESC)` | останній кошторис |
| FK-стовпці дочірніх таблиць | JOIN-и та перевірка RESTRICT |

## 7.6. Нормалізація
Схема у 3НФ: кожен неключовий атрибут залежить лише від ключа своєї таблиці. Ціни запчастин копіюються в `estimate_items.unit_price` свідомо — це історичний факт (ціна на момент кошторису), а не надлишковість. Суми в `estimates` (labor_total, parts_total, total_amount) — денормалізація для незмінності погодженого документа, перераховуються сервісом при зміні позицій до відправки.
