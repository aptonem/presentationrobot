# Scalability and Performance

## 1) Scaling Strategy

Farkli katmanlar farkli sekilde olceklenir:

- **Web/API**: stateless -> horizontal scaling
- **Worker**: queue depth bazli autoscaling
- **DB**: read replica + query optimization
- **Storage/CDN**: object storage + edge cache

## 2) Hot Paths

En kritik performans yollari:

1. Deck generation pipeline
2. Export rendering pipeline
3. Project list/load endpointleri

## 3) Queue-Based Isolation

- Generation ve export ayri queue'larda calismali
- Priority queue:
  - free tier low
  - paid tier high
- Retry policy:
  - exponential backoff
  - max attempts 3
- Dead-letter queue zorunlu

## 4) Caching Plan

- Redis cache:
  - template metadata
  - frequently used assets
- HTTP cache:
  - static template previews
- DB query cache:
  - read-heavy endpointlerde selective

## 5) Database Performance

- Index policy:
  - `user_id + created_at`
  - `project_id + updated_at`
  - `job_status + created_at`
- Partitioning:
  - buyuk audit/job tablolarinda aylik partition
- Connection pooling:
  - PgBouncer

## 6) Autoscaling Signals

- API pods:
  - CPU > %60
  - p95 latency > threshold
- Worker pods:
  - queue depth
  - oldest job age

## 7) Load Test Targets (MVP -> v1)

- 100 concurrent generation request (MVP load baseline)
- 1,000 concurrent active users (v1 hedef)
- 10,000 daily deck generation

## 8) Performance Guardrails

- Prompt token limiti + summarization fallback
- Slide basina karakter limiti (layout overflow kontrolu)
- Export timeout + partial failure handling
