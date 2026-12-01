# 6. Архітектура

## 6.1. Architecture Diagram

```mermaid
flowchart LR
    subgraph Clients["Клієнти"]
        Web["🖥 Web Client<br/>React + Vite (nginx)<br/>майстер / адмін / клієнт"]
        Mobile["📱 Mobile Client<br/>React Native (Expo Go)<br/>клієнт"]
    end

    subgraph Server["Docker Compose"]
        Nginx["nginx<br/>статичні файли Web<br/>proxy /api"]
        subgraph Backend["Backend — Spring Boot (REST API /api)"]
            Sec["Security<br/>JWT filter, RBAC"]
            Ctrl["Controllers<br/>(REST, валідація DTO)"]
            Svc["Services<br/>бізнес-логіка,<br/>RepairWorkflowService"]
            Repo["Repositories<br/>Spring Data JPA"]
            Files["FileStorageService"]
            Notif["NotificationService"]
            Analytics["AnalyticsService"]
        end
        DB[("PostgreSQL 16<br/>єдина БД")]
        Vol[("Volume<br/>/data/uploads<br/>фото")]
    end

    subgraph Ext["Зовнішні сервіси / пристрій"]
        Cam["Камера / QR-сканер<br/>(expo-camera)"]
        LocalPush["Локальні сповіщення ОС<br/>(expo-notifications)"]
    end

    Web -- "HTTPS JSON + JWT" --> Nginx --> Sec
    Mobile -- "HTTP JSON / multipart + JWT" --> Sec
    Sec --> Ctrl --> Svc --> Repo -- "JDBC" --> DB
    Svc --> Files --> Vol
    Svc --> Notif --> Repo
    Svc --> Analytics --> Repo
    Mobile --- Cam
    Mobile --- LocalPush
```

**Принцип:** `Web/Mobile → API → Backend → Database`. Жоден клієнт не підключається до БД безпосередньо.

## 6.2. Роль компонентів
| Компонент | Роль |
|---|---|
| Web Client | SPA для майстра та адміністратора (частково клієнта): черга заявок, діагностика, кошториси, склад, аналітика, друк QR. Звертається лише до REST API. |
| Mobile Client | Самостійний застосунок клієнта з власною навігацією (вкладки): заявка з фото з камери, погодження кошторису, статус, сповіщення, сканування QR. |
| nginx | Віддає зібраний Web, проксіює `/api` на backend (один origin, без CORS у продакшені). |
| Security (JWT) | Автентифікація за токеном, визначення ролі, відхилення заблокованих користувачів. |
| Controllers | Прийом HTTP-запитів, валідація DTO, коди відповіді, OpenAPI-документація. |
| Services | Бізнес-логіка: перевірка прав власника, автомат станів, розрахунок кошторису, резервування запчастин, транзакції. |
| RepairWorkflowService | Єдина точка зміни статусу заявки: перевіряє роль, допустимість переходу, передумови; пише історію і сповіщення. |
| NotificationService | Створює записи сповіщень у БД; клієнти отримують їх опитуванням API (Mobile показує локальне push-сповіщення). |
| FileStorageService | Зберігає фото у volume, метадані — у таблиці `attachments`; контроль доступу при завантаженні. |
| AnalyticsService | Агрегатні SQL-запити для аналітики несправностей. |
| PostgreSQL | Єдине сховище всіх даних, обмеження цілісності, індекси. |

## 6.3. Наскрізні процеси (Web ↔ Mobile)
1. **Mobile → Web:** клієнт створює заявку з фото в Mobile → `POST /api/requests` + `POST /api/requests/{id}/attachments` → БД → майстер бачить заявку в черзі Web (автооновлення 15 с).
2. **Web → Mobile:** майстер відправляє кошторис у Web → `POST /api/estimates/{id}/send` → статус AWAITING_APPROVAL + сповіщення → Mobile отримує сповіщення, показує локальний push.
3. **Mobile → Web:** клієнт погоджує в Mobile → `POST /api/estimates/{id}/approve` → майстер бачить «Погоджено» у Web і починає ремонт.
4. **Web → Mobile:** майстер змінює статус READY/COMPLETED → клієнт бачить статус у Mobile.

## 6.4. Розгортання
Docker Compose: `db` (postgres:16), `backend` (Spring Boot, порт 8080), `web` (nginx, порт 3000). Mobile запускається `npx expo start` на комп'ютері розробника, телефон з Expo Go у тій самій Wi-Fi-мережі звертається до `http://<IP>:8080/api`.
