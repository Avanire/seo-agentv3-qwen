---
name: seo-agent-mvp
overview: "Переработать MVP: фронт принимает landing URL, регион (город) и ключевое слово; бэкенд Node+Fastify получает топ-10 в Яндексе (через Yandex Cloud Search API), находит коммерческих конкурентов, анализирует посадочные страницы (on-page+tech) и отдаёт рекомендации в виде чеклиста; выполнение в async job-режиме с UI прогрессом."
todos:
  - id: shared-contract
    content: "Определить shared DTO/типы: input `{targetUrl,regionCity,keyword}` и output чеклиста; добавить `src/shared/api/seoAgent.ts`."
    status: completed
  - id: server-job-routes
    content: Добавить Fastify endpoints `POST /api/seo-agent/jobs` и `GET /api/seo-agent/jobs/:jobId` + in-memory job store для MVP.
    status: completed
  - id: server-serp-adapter
    content: "Реализовать адаптер SERP для Yandex Cloud Search API: запрос top-10 по keyword+regionId (нужен regionId из каталога)."
    status: in_progress
  - id: server-crawl-and-extract
    content: "Добавить crawler+extractor для on-page+tech: `title/meta`, заголовки, JSON-LD, canonical/robots, статус/размер/базовые сигналы."
    status: pending
  - id: server-commercial-classify
    content: "Сделать шаг классификации коммерческих конкурентов (LLM): вход candidates + keyword, выход: список коммерческих доменов/URL."
    status: pending
  - id: server-llm-recommendations
    content: Собрать prompt и получить чеклист от GigaChat; распарсить в Zod-схему результата (`parseGigaChatChecklist`).
    status: pending
  - id: frontend-mvp-ui
    content: "Сделать FSD UI MVP: форма (URL+город+ключевое слово), виджет статуса job, виджет чеклиста."
    status: pending
  - id: tests-parser-ui
    content: "TDD: сначала тесты на парсер/валидаторы и UI-рендер чеклиста; затем минимальная реализация до зелёных тестов."
    status: pending
  - id: wiring-and-smoke
    content: Подключить новые эндпоинты к фронту через уже существующую proxy `/api`; сделать smoke-проверку ручным сценарием.
    status: pending
isProject: false
---

## 1) UX и контракт входа/выхода

Пользователь вводит:

- `targetUrl` — адрес нашей посадочной страницы
- `regionCity` — город/населённый пункт РФ (используем как ключ для маппинга)
- `keyword` — ключевое слово

Выход для MVP (чеклист):

- список пунктов `recommendations: Array<{ id, title, priority, rationale, change: string }>`, где `priority` (например `high|medium|low`)
- желательно дополнительно: `commercialCompetitors` (домены/URL) и краткие `competitorFindings`, но в минимальном варианте можно ограничиться чеклистом.

## 2) Поток данных (end-to-end)

```mermaid
flowchart LR
  UI[React UI: форма URL/регион/keyword] -->|POST /api/seo-agent/jobs| Server[Fastify API]
  Server -->|создать job| JobStore[Job store (in-memory для MVP)]
  JobStore --> Worker[Worker: pipeline анализа]

  Worker --> Serp[Adapter SERP: Yandex Cloud Search API]
  Worker --> Classify[LLM классификация: коммерческие конкуренты]
  Worker --> CrawlTarget[Crawl target landing]
  Worker --> CrawlCompetitors[Crawl competitor landings]
  Worker --> Prompt[LLM prompt builder]
  Prompt --> GigaChat[GigaChat API]
  GigaChat --> Result[Recommendations (checklist JSON)]
  Result --> JobStore
  JobStore -->|GET /api/seo-agent/jobs/:id| UI
```



## 3) Бэкенд (Node, Fastify, GigaChat)

Текущий бэкенд имеет только `POST /api/chat` в `[server/src/routes/chat.ts]`.
Нужно добавить новые маршруты и pipeline.

### 3.1 Endpoints

- `POST /api/seo-agent/jobs`
  - body: `{ targetUrl, regionCity, keyword }`
  - response: `{ jobId }`
- `GET /api/seo-agent/jobs/:jobId`
  - response: `{ status: 'pending'|'running'|'done'|'error', result? }`

### 3.2 Pipeline шаги (серверные функции)

- `resolveRegion(regionCity)`: город -> `regionId` по справочнику (так как выбран `catalog`)
- `fetchTop10(keyword, regionId)`: получить топ-10 выдачи через Yandex Cloud Search API
- `extractCandidateUrls(serpResults)`: собрать URL/домены из SERP
- `selectCommercialCompetitors(candidates, keyword)`: LLM семантическая классификация коммерческих (выбран semantic)
- `crawlLanding(url)`: извлечь HTML и сделать on-page+tech extraction (MVP-уровень)
  - on-page: title/meta description, H1-H3, текст/объём, наличие JSON-LD, CTA признаки
  - tech: canonical/robots meta, статус-код/редирект, базовая структура (кол-во заголовков/плотность), размер контента, базовые ошибки
- `buildRecommendationsPrompt(...)`: собрать компактный context для GigaChat
- `parseGigaChatChecklist(text)`: строго распарсить JSON/схему в структурированный checklist

### 3.3 Интеграция с GigaChat

- Используем уже существующий клиент в `[server/src/gigachat/createClient.ts]`
- Создаём новый модуль `server/src/gigachat/analyzeSeoAgent.ts`:
  - формирует `messages: [{role:'system'},{role:'user'}...]`
  - запрашивает `client.chat(...)`
  - получает `content`
  - валидирует/парсит в Zod-схему результата

## 4) Фронтенд (React, FSD)

Заменить текущий демонстрационный экран `HomePage` на MVP страницу агента.

### 4.1 FSD слои

- `src/pages/seo-agent/ui/SeoAgentPage.tsx`
  - общий layout (форма + прогресс + результат)
- `src/features/create-seo-job`
  - `ui/SubmitForm`, `lib`/`api` вызовов `/api/seo-agent/jobs`
- `src/widgets/job-status`
  - отображение состояния job и переход в режим “результаты готовы”
- `src/widgets/recommendations-list`
  - рендер чеклиста

(При этом импорты сверху вниз не должны тянуть верхние слои; использовать `@/` алиас.)

### 4.2 UI сценарий

- submit -> POST /jobs -> jobId
- polling (например каждые 2-3 секунды) -> GET /jobs/:id
- при `done` -> вывести чеклист

## 5) TDD (Vitest, RTL)

### 5.1 Серверные unit-тесты (минимум)

- `resolveRegion` по справочнику
- `extractTop10Candidates` и фильтры
- `parseGigaChatChecklist` (валидный JSON -> success, мусор -> error)

### 5.2 UI тесты

- форма валидирует поля (пусто/не URL)
- при submit делает POST, затем показывает “Выполняется…” и затем рендерит чеклист

Используем stub `fetch`/`vi.fn()` для стабильности тестов (без внешних зависимостей), пока job/сервер не готов полностью.

## 6) Зависимости (добавить при реализации)

- `cheerio` (HTML extraction)
- возможно `p-limit` (лимит параллельного crawling)

## 7) Важные файлы, которые будут затронуты при реализации

- Фронт:
  - `src/pages/home/ui/HomePage.tsx` (замена демо на MVP)
  - новые: `src/pages/seo-agent/*`, `src/features/*`, `src/widgets/*`
  - новые: `src/shared/api/seoAgent.ts`
- Бэкенд:
  - новые: `server/src/routes/seoAgentJobs.ts`
  - новые: `server/src/seo/serpProvider.ts`, `server/src/seo/crawler.ts`, `server/src/seo/analyzer.ts`
  - новые: `server/src/gigachat/analyzeSeoAgent.ts`

## 8) Критические решения, которые фиксируем в начале реализации

- SERP провайдер: Yandex Cloud Search API (встроить адаптер)
- Region mapping: каталог `city -> regionId`
- Выполнение: async job + polling
- Классификация конкурентов: LLM semantic
- Output: checklist

