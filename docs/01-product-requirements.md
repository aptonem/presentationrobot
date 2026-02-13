# Product Requirements (PRD)

## 1) Problem

Kullanicilarin hizli ve kaliteli sunum hazirlamasi zor, zaman alici ve tekrarli bir surec. Bu urun, kisa bir briefingden otomatik olarak profesyonel sunum olusturur.

## 2) Product Vision

"Sunum yazmak yerine fikre odaklan" deneyimi.

Iki ana mod:

- **Template Mode**: Hazir template secilir, AI icerigi yerlestirir.
- **Auto Mode**: Kullanici brief verir, AI hem yapiyi hem icerigi olusturur.

## 3) Target Users

- Urun yoneticileri
- Startup kuruculari
- Satis ve pazarlama ekipleri
- Egitim/akademi kullanicilari

## 4) MVP Scope

- Kullanici brief formu:
  - konu
  - hedef kitle
  - ton (profesyonel, teknik, ikna edici vb.)
  - dil
  - sure/slayt sayisi
- Template secimi (en az 3 template)
- AI ile slide outline + slide icerigi uretimi
- Editor:
  - slide bazli metin duzenleme
  - slide ekleme/silme
- Export:
  - PPTX (zorunlu)
  - PDF (zorunlu)
- Proje kaydetme + tekrar acma

## 5) Non-Functional Requirements

- Ortalama sunum uretim suresi: 20-60 saniye (10-15 slide)
- API p95 latency:
  - sync endpointler: < 500ms
  - job submit endpointleri: < 300ms
- %99.9 uptime hedefi (prod)
- Multi-environment deploy:
  - local
  - vm
  - cloud-managed
  - kubernetes

## 6) Out of Scope (MVP)

- Gercek zamanli birlikte duzenleme (collab)
- AI ile otomatik goruntu uretilmesi (v2)
- Kurumsal SSO/SAML (v2)

## 7) Success Metrics

- Time-to-first-deck < 2 dakika
- Uretilen sunumlarda kullanici duzenleme ihtiyaci:
  - median < %35 icerik degisikligi
- Haftalik aktif kullanici retention (4 hafta):
  - > %25

## 8) Acceptance Criteria

- Kullanici brief girip tek akista indirilebilir PPTX alabilmeli
- Uretilen her slide valid JSON schema ile gecmeli
- 10k karakterlik briefte sistem hatasiz completion vermeli
