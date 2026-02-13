# System Architecture

## 1) High-Level Architecture

Ana bilesenler:

1. **Web App (Next.js)**  
   Kullanici arayuzu, auth, editor, proje yonetimi
2. **API Layer (BFF + Domain APIs)**  
   Sunum olusturma istekleri, template yonetimi, proje CRUD
3. **AI Orchestration Service**  
   Prompt pipeline, schema validation, retry/fallback
4. **Worker Service**  
   Agir isler: sunum render, export, async generation
5. **Storage**
   - PostgreSQL: metadata + state
   - Object Storage (S3 uyumlu): export dosyalari ve assets
6. **Queue/Stream**
   - Redis + BullMQ (MVP)
7. **Observability Stack**
   - OpenTelemetry + Prometheus + Loki + Tempo/Grafana

## 2) Suggested Tech Stack

- **Frontend**: Next.js (App Router), TypeScript, Tailwind
- **Backend**: NestJS veya Fastify (TypeScript)
- **Validation**: Zod + JSON Schema
- **DB**: PostgreSQL + Prisma
- **Queue**: Redis + BullMQ
- **Export**: PptxGenJS + headless chromium (PDF)
- **Auth**: Auth.js veya Clerk (MVP hiz icin)

## 3) Core Flows

### 3.1 Deck Generation Flow

1. Kullanici brief gonderir.
2. API requesti validate eder, `deck_generation_job` olusturur.
3. Worker jobu alir:
   - outline generation
   - slide-level content generation
   - schema validation
   - template mapping
4. Sonuc DB + object storage'a yazilir.
5. UI polling veya websocket ile status alir.

### 3.2 Export Flow

1. Kullanici "Export PPTX/PDF" ister.
2. Export job queue'ya dusurulur.
3. Worker dosyayi olusturur.
4. Signed URL ile indirme acilir.

## 4) Service Boundaries

- `presentation-api`: deck/project/template endpointleri
- `generation-worker`: LLM orchestration + rendering
- `export-worker`: format-specific export
- `asset-service` (v2): image/icon/brand asset pipeline

MVP'de `generation-worker` ve `export-worker` tek process olarak baslayabilir.

## 5) API Design Principles

- REST + versioned routes (`/api/v1/...`)
- Idempotency key destekli job create endpointleri
- Async operationlar icin `202 Accepted + job_id`
- Error model:
  - `code`
  - `message`
  - `request_id`

## 6) Security Baseline

- Secret manager zorunlu (dotenv sadece local)
- At-rest encryption (DB + object storage)
- In-transit TLS
- Rate limiting + abuse protection
- Prompt injection defense:
  - strict schema output
  - instruction hierarchy
  - output sanitization
