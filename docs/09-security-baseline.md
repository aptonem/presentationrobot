# Security Baseline

## 1) Security Scope

Bu dokuman MVP ve production gecisinde uygulanacak minimum guvenlik standartlarini tanimlar.

## 2) Requirement Levels

- **MUST**: Uretime cikis icin zorunlu
- **SHOULD**: Guclu tavsiye
- **OPTIONAL**: Ortama veya policy'ye bagli

## 3) Auth and Token Management

- Access token kisa omurlu olmali (ornek: 15 dk) (**MUST**)
- Refresh token rotation uygulanmali (**MUST**)
- Refresh token DB'de hashlenmis saklanmali (**MUST**)
- Logout/revoke endpointi olmali (**MUST**)
- Cihaz bazli session takip modeli olmali (**SHOULD**)

## 4) CORS and API Edge Security

- CORS allowlist bazli olmali, wildcard kullanilmamali (**MUST**)
- Environment bazli farkli origin listeleri olmali (**MUST**)
- Rate limiting aktif olmali (**MUST**)
- Security headers (`helmet` benzeri) aktif olmali (**MUST**)
- IP reputation/WAF entegrasyonu (**SHOULD**)

## 5) Input/Output Validation

- Tum endpointlerde schema validation olmali (**MUST**)
- Unknown field rejection aktif olmali (**MUST**)
- Standard error response modeli kullanilmali (**SHOULD**)
- LLM output schema validation zorunlu olmali (**MUST**)

## 6) Secrets and Key Management

- Secretlar kod deposunda tutulmamali (**MUST**)
- Local disinda secret manager kullanilmali (**MUST**)
- API key rotate proseduru tanimli olmali (**SHOULD**)
- Minimum yetki (least privilege) IAM policy uygulanmali (**MUST**)

## 7) Data Protection

- TLS in-transit zorunlu olmali (**MUST**)
- At-rest encryption aktif olmali (**MUST**)
- PII minimization uygulanmali (**MUST**)
- Hassas log redaction uygulanmali (**MUST**)
- Data retention policy yazili olmali (**SHOULD**)

## 8) LLM-Specific Security

- Prompt injection'e karsi instruction hierarchy korunmali (**MUST**)
- User input sanitize edilmeli (**MUST**)
- Output filtering ve forbidden-content kontrolu olmali (**SHOULD**)
- Model fallback stratejisi tanimli olmali (**OPTIONAL**)

## 9) Operational Security

- Audit log tutulmali (auth, role, export, delete islemleri) (**SHOULD**)
- Dependency vuln scan CI'da calismali (**SHOULD**)
- Incident response runbook olusturulmali (**SHOULD**)
- En az yilda 1 tabletop security drill yapilmali (**OPTIONAL**)
