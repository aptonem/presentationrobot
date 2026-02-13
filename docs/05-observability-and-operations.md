# Observability and Operations

## 0) Requirement Levels

- **MUST**: Uretimde sorun tespiti icin gerekli minimum
- **SHOULD**: Guclu tavsiye, ekip olgunluguna gore fazlanabilir
- **OPTIONAL**: Arac veya vendor tercihi

## 1) Observability Goals

- Incident detection suresi < 5 dakika
- Root cause analiz suresi < 30 dakika
- Her request icin traceability (`request_id`, `user_id`, `job_id`)

## 2) Pillars

- **Logs**: structured JSON logs
- **Metrics**: RED + USE metrikleri
- **Traces**: distributed tracing
- **Profiles** (v2): cpu/memory profiling

## 3) OpenTelemetry Standard

Tum servisler OTel SDK ile enstrumante edilmeli:

- HTTP spans
- DB spans
- Queue spans
- External LLM API spans

Context propagation zorunlu:

- `trace_id`
- `span_id`
- `request_id`

OTel mimarisi vendor-agnostic tasarlanir:

- Uygulama sadece telemetry event/span uretir (**MUST**)
- Exporter secimi ortama gore degisir (**OPTIONAL**)
  - local: console/noop
  - staging: otel-collector
  - prod: otel-collector -> istedigin backend (Grafana/Datadog/Elastic vb.)
- OTel backend gecici olarak kapali olsa bile uygulama calismaya devam eder (**MUST**)

## 4) Metrics Catalog

### API

- request count/rate
- error rate (4xx/5xx)
- p50/p95/p99 latency

### Worker

- jobs processed per minute
- success/failure ratio
- queue depth
- oldest job age
- retries and DLQ size

### LLM

- token usage (prompt/completion)
- model latency
- model error rates
- cost estimate per deck

## 5) Logging Convention

JSON fields:

- `timestamp`
- `level`
- `service`
- `env`
- `trace_id`
- `request_id`
- `message`
- `error_code` (varsa)

PII logging yasak: kullanici metni loglara ham olarak yazilmamali.

## 6) Alerting

Critical alerts:

- API 5xx > %5 (5 dk)
- worker failure spike
- queue oldest age > 3 dk
- DB connection saturation > %85
- export failure rate > %10

Bu thresholdlar **OPTIONAL baseline** degerlerdir; is yukune gore yeniden ayarlanir.

Alert channel:

- PagerDuty/Opsgenie (critical)
- Slack (warning/info)

## 7) SLO/SLI Model

SLI:

- Generation success ratio
- Time-to-first-deck
- Export success ratio

SLO (ilk versiyon):

- Generation success >= %99
- p95 generation completion <= 90 sn
- Export success >= %99.5

## 8) Runbooks

Her kritik alarm icin runbook dosyasi olmali:

- semptom
- olasi nedenler
- kontrol adimlari
- rollback/mitigation
