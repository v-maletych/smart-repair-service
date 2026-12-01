---
name: coursework-docs
description: Coursework documentation rules for docs/ — KT1/KT2/KT3 checklists, templates for use case specs, test cases and traceability, Ukrainian language. Use when writing or updating any document in docs/.
---

# Coursework documentation — `docs/`

Language: **Ukrainian**. Diagrams: Mermaid in Markdown (render in GitHub / IDEA), exportable to PNG for the пояснювальна записка.
Docs must describe the **actually implemented** system — update them together with code.

## Files
| File | Content |
|---|---|
| 01-task-and-analogs.md | тема, постановка задачі, аналіз аналогів |
| 02-roles.md | ролі та їх відмінності (операції, права, сценарії, дані) |
| 03-functional-requirements.md | FR-xx по ролях |
| 04-non-functional-requirements.md | NFR-xx, перевірювані (число + спосіб перевірки) |
| 05-use-cases.md | Use Case Diagram + специфікації UC-xx |
| 06-architecture.md | Architecture Diagram + роль компонентів |
| 07-database-logical-model.md | логічна модель: таблиці, атрибути, PK/FK, кардинальності, обмеження, індекси |
| 08-functionality-matrix.md | Функція / Роль / Web / Mobile / API / БД / Етап |
| 09-tech-stack.md | технологічний стек з обґрунтуванням |
| 10-api-spec.md | URL, method, params, body, response, codes, auth, authorization |
| 11-core-advanced-bonus.md | CORE / ADVANCED / BONUS |
| 12-traceability.md | FR → UC → API → DB → Web/Mobile → TC |
| 13-test-cases.md | таблиця тест-кейсів |
| prototypes/ | прототипи ключових екранів |

## Templates
Use case spec:
```
### UC-05. Погодження кошторису
| Поле | Значення |
|---|---|
| Actor | Клієнт |
| Preconditions | ... |
| Trigger | ... |
| Main Flow | 1. ... |
| Alternative/Exception Flow | 3a. ... |
| Postconditions | ... |
```
Test case row: `| № | Сценарій | Вхідні умови | Очікуваний результат | Фактичний результат | Статус |`
IDs: FR-01.., NFR-01.., UC-01.., TC-01.. — stable, never renumber after KT1.

## Checkpoints
- **KT1** (week 6): тема, постановка, аналоги, ролі, FR, NFR, Use Case Diagram + специфікації, Architecture, логічна модель БД, матриця, стек, прототипи, CORE/ADVANCED.
- **KT2** (week 10): фізична БД, Backend, API, auth, authorization, ролі, серверна валідація, бізнес-логіка, працездатний Web, реальне збереження, Git.
- **KT3** (week 14): Mobile, спільна auth, той самий Backend, двостороння Web/Mobile взаємодія, ADVANCED, результати тестування.
After KT1 the matrix is the agreed minimum — never remove approved functionality.
