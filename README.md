# Presentation Robot

AI destekli sunum uretim platformu. Bu repo, Gamma benzeri "metinden sunum olusturma" deneyimini, daha gelistirici dostu ve kurumsal ortamlara uygun bir mimariyle hayata gecirmek icin baslangic dokumantasyonunu icerir.

## Hedef

- Kullanicidan konu + hedef + ton + sure bilgisi alip sunum cikarmak
- Template tabanli ve tam otomatik AI modlarini desteklemek
- VM, cloud ve Kubernetes ortamlari icin deploy edilebilir olmak
- Scalability ve observability standartlarini ilk gunden dogru kurmak

## Dokumanlar

- `PROJECT_STATUS.md`: Anlik ilerleme, tamamlananlar ve siradaki adimlar
- `docs/01-product-requirements.md`: Urun kapsamı, MVP ve kabul kriterleri
- `docs/02-system-architecture.md`: Servis mimarisi ve teknik kararlar
- `docs/03-infrastructure-and-deployment.md`: VM/Cloud/K8s deployment modelleri
- `docs/04-scalability-and-performance.md`: Yatay buyume ve performans stratejileri
- `docs/05-observability-and-operations.md`: Logging, metrics, tracing, alerting
- `docs/06-data-model.md`: Veritabani tasarimi ve tablolar
- `docs/07-ai-prompts-and-generation-pipeline.md`: Prompt zinciri ve JSON output sozlesmesi
- `docs/08-implementation-roadmap.md`: Fazlara bolunmus uygulama plani
- `docs/09-security-baseline.md`: Security, CORS, token management ve guvenlik checklisti

## Baslangic Prensipleri

- Type-safe API ve schema-first tasarim
- Event-driven ve async job tabanli agir islem yonetimi
- Twelve-Factor App uyumu
- OpenTelemetry ile vendor-agnostic observability
- CI/CD + IaC + GitOps yaklasimi

## Monorepo Yapisi

- `apps/web`: Next.js UI (login + presentation job form)
- `apps/api`: Fastify API (auth, CORS, token management, generation job submit)
- `apps/worker`: BullMQ worker (generation queue consumer)
- `packages/shared`: Paylasilan schema ve queue sabitleri

## Local Calistirma

### Docker Compose (Oncelikli Akis)

Tek komutla web + api + worker + local dependencies:

- `docker compose up -d`

Ardindan:

- UI: `http://localhost:3000`
- API health: `http://localhost:3001/healthz`

Opsiyonel (gercek GPT uretimi icin):

- `export OPENAI_API_KEY=sk-...`
- sonra `docker compose up -d`
- Varsayilan ucuz modeller:
  - outline: `gpt-4.1-nano`
  - content: `gpt-4.1-mini`

Loglar:

- `docker compose logs -f web api worker`

Durdurma:

- `docker compose down`

Not:

- Ilk acilista `corepack`/`pnpm` indirme mesaji normaldir.
- `OPENAI_API_KEY` yoksa worker fallback deck ureterek akisi calistirmaya devam eder.

### Manuel Gelistirme Akisi (Opsiyonel)

1. `pnpm install`
2. `docker compose up -d postgres redis minio`
3. Ayri terminallerde:
   - `pnpm --filter @presentationrobot/web dev`
   - `pnpm --filter @presentationrobot/api dev`
   - `pnpm --filter @presentationrobot/worker dev`

## Test ve Guvenlik Kontrolleri

- Tum testler:
  - `pnpm test`
- Sadece API testleri:
  - `pnpm --filter @presentationrobot/api test`
- Tip kontrolu:
  - `pnpm typecheck`
- Dependency vulnerability audit (high+):
  - `pnpm security:audit`

## Ilk Endpointler

- `GET /healthz`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `GET /api/v1/me`
- `POST /api/v1/generation/jobs`
- `GET /api/v1/generation/jobs/:jobId`
- `POST /api/v1/exports/pptx`
- `GET /api/v1/exports/:exportId`
- `GET /api/v1/exports/:exportId/download`