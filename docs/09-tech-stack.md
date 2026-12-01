# 9. Технологічний стек

| Шар | Технологія | Обґрунтування |
|---|---|---|
| Backend | Java 21, Spring Boot 3.x | Зрілий фреймворк, вбудовані Security, валідація, JPA, швидкий старт |
| Безпека | Spring Security + JWT (jjwt), BCrypt | Stateless-автентифікація, спільна для Web і Mobile; RBAC через `@PreAuthorize` |
| Доступ до даних | Spring Data JPA (Hibernate), Flyway | Репозиторії, транзакції, оптимістичне блокування; версіонування схеми БД |
| Валідація | Jakarta Bean Validation | Декларативна серверна валідація DTO |
| Документація API | springdoc-openapi (Swagger UI) | Автоматична специфікація OpenAPI 3, тестування з браузера |
| БД | PostgreSQL 16 | Реляційна модель, CHECK/UNIQUE/FK, транзакції, агрегатні запити для аналітики |
| Файли | Локальна файлова система (Docker volume) | Просто для навчального проєкту; абстракція `FileStorageService` дозволяє замінити на S3/MinIO |
| Web | React 18 + TypeScript + Vite | Компонентний UI, типізація, швидка збірка |
| Web-бібліотеки | React Router, TanStack Query, axios, MUI, react-hook-form + zod, Recharts, qrcode.react | Маршрутизація, кешування та автооновлення серверних даних, готові UI-компоненти, форми, графіки аналітики, генерація QR |
| Mobile | React Native + Expo (TypeScript), expo-router | Один стек з Web (React, TS), запуск на телефоні через **Expo Go** без збірки нативного застосунку |
| Mobile-бібліотеки | expo-camera, expo-image-picker, expo-secure-store, expo-notifications, TanStack Query | Камера та QR-сканер, фото, безпечне збереження токена, локальні сповіщення |
| Тестування | JUnit 5, MockMvc, Testcontainers (PostgreSQL), Postman | Unit та інтеграційні тести на реальній БД, ручні API-тести |
| Інфраструктура | Docker, Docker Compose, nginx | Запуск усієї системи однією командою |
| VCS | Git (GitHub) | Історія розробки |

**Тестування Mobile на телефоні:** застосунок **Expo Go** (App Store / Google Play). Версія Expo SDK проєкту повинна відповідати версії Expo Go на телефоні; віддалені push-сповіщення в Expo Go не підтримуються, тому використовуються локальні сповіщення з опитуванням API.
