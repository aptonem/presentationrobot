# Infrastructure and Deployment (VM, Cloud, K8s)

## 0) Requirement Levels

Bu dokumanda kullanilan etiketler:

- **MUST**: Urunun guvenli ve tasinabilir calismasi icin zorunlu
- **SHOULD**: Guclu tavsiye, ortama gore degisebilir
- **OPTIONAL**: Ornek veya tercih, zorunlu degil

Not: Bu dokumandaki CPU/RAM degerleri ve servis isimleri referans baseline'dir. Istedigin altyapiya gore degistirebilirsin.

## 1) Deployment Targets

Sistem 3 modelde calisabilmeli:

- **VM-based** (self-managed, minimum bagimlilik)
- **Cloud managed** (AWS/GCP/Azure managed servisler)
- **Kubernetes** (portability + autoscaling)

## 2) Runtime Components

- `web`: Next.js app
- `api`: backend service
- `worker`: generation/export workers
- `redis`: queue backend (**MUST**)
- `postgres`: primary datastore (**MUST**)
- `object-storage`: S3 compatible (**SHOULD**, localde alternatif olabilir)
- `otel-collector`: telemetry collector (**SHOULD**, ilk asamada noop exporter olabilir)

## 3) VM Deployment Blueprint

- Docker Compose veya systemd + container runtime (**MUST**)
- Nginx reverse proxy + TLS termination (**MUST**)
- Postgres ve Redis ayni VM'de baslayabilir (MVP) (**OPTIONAL**)
- Production VM:
  - App VM'leri ayrik
  - Managed/ayri DB ve Redis tercih edilir

### VM Minimum Sizing (MVP)

Bu degerler **OPTIONAL reference sizing** degerleridir:

- App VM: 4 vCPU / 8 GB RAM
- Worker VM: 4 vCPU / 16 GB RAM
- DB VM: 4 vCPU / 16 GB RAM + SSD

## 4) Cloud Deployment Blueprint

Ornek AWS (tamamiyla **OPTIONAL**, esdeger servislerle degistirilebilir):

- ECS/Fargate veya EKS
- RDS PostgreSQL
- ElastiCache Redis
- S3
- CloudFront + WAF
- ALB/NLB
- CloudWatch + managed Grafana

Ayni mimari GCP (Cloud Run/GKE, Cloud SQL, Memorystore, GCS) ve Azure (AKS, Azure DB, Redis Cache, Blob Storage) ile eslenebilir.

## 5) Kubernetes Deployment Blueprint

Namespace yapisi:

- `presentationrobot-dev`
- `presentationrobot-staging`
- `presentationrobot-prod`

Temel objeler:

- Deployment: `web`, `api`, `worker` (**MUST**)
- HorizontalPodAutoscaler (**SHOULD**)
- Service + Ingress (**MUST**)
- ConfigMap + Secret (**MUST**)
- PodDisruptionBudget (**SHOULD**)
- NetworkPolicy (**SHOULD**)

Stateful bilesenler:

- Postgres/Redis production'da managed servis olmali (**SHOULD**, zorunlu degil)
- Zorunluysa StatefulSet + PVC + backup strategy (**MUST**)

## 6) CI/CD and GitOps

- CI:
  - test (**MUST**)
  - lint (**MUST**)
  - build (**MUST**)
  - security scan (**SHOULD**)
- CD:
  - image publish (**MUST**)
  - Helm chart release (**SHOULD**)
  - ArgoCD/Flux ile environment promotion (**OPTIONAL**)

## 7) Configuration Strategy

- 12-factor env vars (**MUST**)
- `values-dev.yaml`, `values-staging.yaml`, `values-prod.yaml` (**SHOULD**)
- Feature flags:
  - model provider secimi
  - beta template acma/kapama

## 8) Backup and DR

- Postgres PITR (**SHOULD**)
- Redis snapshot (kritik job state icin) (**SHOULD**)
- Object storage versioning (**SHOULD**)
- RTO: 1 saat, RPO: 15 dakika hedefi (**OPTIONAL reference target**)
