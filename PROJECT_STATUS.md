# Project Status Tracker

Bu dosya, roadmap ve ilerleme takibini tek yerden yapmak icin tutulur.

## Current Snapshot

- **Current phase:** MVP backend+worker+web wiring
- **Last completed milestone:** PPTX export pipeline (api + worker + download endpoint)
- **Current priority:** PPTX kalitesi ve template tabanli export iyilestirmesi

## Completed

- [x] Product, architecture, infra, scalability, observability dokumanlari
- [x] Security baseline dokumani (`MUST/SHOULD/OPTIONAL`)
- [x] Monorepo setup (`apps/*`, `packages/*`, turbo, pnpm workspace)
- [x] API skeleton (Fastify)
- [x] Auth endpoints (`/auth/login`, `/auth/refresh`, `/auth/logout`, `/me`)
- [x] CORS allowlist + rate limit + basic security headers
- [x] Queue integration (BullMQ + Redis)
- [x] Worker skeleton
- [x] Worker-side generation pipeline (OpenAI, low-cost model defaults)
- [x] Job status endpoint (`GET /api/v1/generation/jobs/:jobId`)
- [x] Generation jobs persistence (`queued/running/completed/failed`) in PostgreSQL
- [x] PPTX export queue flow (`POST /api/v1/exports/pptx`)
- [x] Export status endpoint (`GET /api/v1/exports/:exportId`)
- [x] Export download endpoint (`GET /api/v1/exports/:exportId/download`)
- [x] Web UI (Next.js + Tailwind): login + dashboard + generation form
- [x] UI polling + generated result rendering
- [x] Docker compose full local stack (`web`, `api`, `worker`, `postgres`, `redis`, `minio`)
- [x] API tests (auth + generation queue + job status)
- [x] CI baseline (typecheck + test + build + vulnerability audit)
- [x] Ignore cleanup for local/generated artifacts

## In Progress
- [ ] Template ler uzerinden PPTX olusturmali veya LLM uzerinden konuya uygun resimler yada en ucuz sekilde nasil olucak ise bir yapi kurulmali ve PPTX olusturulmali. 
- [ ] PPTX ekran uzerinde manuel olarak edit edilebilsin
- [x] PPTX export worker akisi
- [x] Download endpoint + UI aksiyonu
- [ ] Favicon ekle

## Next Up (Ordered)

- [ ] Prisma setup + initial migrations (`users`, `projects`, `decks`, `slides`, `generation_jobs`, `exports`)
- [ ] Deck/project/slide domain tablolarini acma (`projects`, `decks`, `slides`)
- [ ] PPTX export worker flow
- [ ] Download endpoint + UI "Download PPTX" aksiyonu
- [ ] MinIO object storage upload (export artifacts)
- [ ] OpenTelemetry instrumentation (api + worker basic spans/metrics)
- [ ] Security hardening:
  - [ ] refresh token store'u memory'den DB'ye alma
  - [ ] audit logging baseline
  - [ ] stricter input/output error model

## Nice to Have (Post-MVP)

- [ ] Template marketplace structure
- [ ] Brand kit upload (logo/colors)
- [ ] Multi-provider LLM fallback
- [ ] Cost dashboard per deck/job
- [ ] User friendly error handling

## Operational Notes

- Gercek OpenAI usage icin:
  - `OPENAI_API_KEY` sadece local `.env` veya shell env ile verilmeli
  - sample dosyalarina gercek key yazilmamali
- `OPENAI_API_KEY` yoksa worker fallback deck uretir; akis test edilmek icin calismaya devam eder.
