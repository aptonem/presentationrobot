# Data Model (PostgreSQL)

## 1) Core Entities

- `users`
- `projects`
- `decks`
- `slides`
- `templates`
- `generation_jobs`
- `exports`

## 2) Table Sketch

## `users`

- `id` (uuid, pk)
- `email` (unique)
- `name`
- `plan` (free/pro/business)
- `created_at`

## `projects`

- `id` (uuid, pk)
- `user_id` (fk -> users)
- `title`
- `description`
- `status` (active/archived)
- `created_at`
- `updated_at`

## `decks`

- `id` (uuid, pk)
- `project_id` (fk -> projects)
- `version` (int)
- `language`
- `tone`
- `target_audience`
- `duration_minutes`
- `source_brief` (text)
- `outline_json` (jsonb)
- `created_at`
- `updated_at`

## `slides`

- `id` (uuid, pk)
- `deck_id` (fk -> decks)
- `position` (int)
- `slide_type` (title/content/quote/chart/closing)
- `title`
- `bullets_json` (jsonb)
- `speaker_notes` (text)
- `visual_hint`
- `layout_key`
- `created_at`
- `updated_at`

## `templates`

- `id` (uuid, pk)
- `name`
- `category`
- `theme_tokens_json` (jsonb)
- `layout_map_json` (jsonb)
- `is_active` (bool)
- `created_at`

## `generation_jobs`

- `id` (uuid, pk)
- `project_id` (fk -> projects)
- `deck_id` (fk -> decks, nullable)
- `status` (queued/running/succeeded/failed)
- `provider`
- `model`
- `input_tokens`
- `output_tokens`
- `error_code` (nullable)
- `error_message` (nullable)
- `started_at` (nullable)
- `finished_at` (nullable)
- `created_at`

## `exports`

- `id` (uuid, pk)
- `deck_id` (fk -> decks)
- `format` (pptx/pdf)
- `status` (queued/running/succeeded/failed)
- `object_key` (nullable)
- `signed_url_expires_at` (nullable)
- `created_at`
- `finished_at` (nullable)

## 3) Index Recommendations

- `projects(user_id, updated_at desc)`
- `decks(project_id, version desc)`
- `slides(deck_id, position asc)` unique
- `generation_jobs(status, created_at asc)`
- `exports(deck_id, created_at desc)`

## 4) Migration Strategy

- Prisma migrations veya Flyway
- Zero-downtime migration kurallari:
  - once nullable kolon ekle
  - backfill
  - kod deploy
  - constraint sikilastir
