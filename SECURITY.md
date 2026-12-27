# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in **Vynqor** (such as tenant isolation bypasses, authentication/2FA flaws, SQL injection, or XSS), please **do not open a public GitHub issue**.

Instead, report it privately via **GitHub Security Advisories** (`Security` -> `Advisories` -> `Report a vulnerability`) or contact the repository maintainers directly with:
- Affected component/endpoint
- Reproduction steps or proof of concept
- Potential impact

We aim to acknowledge reports within **48 hours** and release fixes promptly.

---

## Production Deployment Hardening Checklist

This repository ships with pre-seeded development defaults for rapid evaluation. **Before deploying to any shared or production environment**:

1. **Rotate Seeded Passwords**: Change default credentials for `platform.admin`, `elena.rostova`, `alex.chen`, and `priya.verma`.
2. **Set `Auth:SigningKey` (`Auth__SigningKey`)**: Never run in production with the local development fallback signing key in `HmacAuthTokenService`. Supply a cryptographically random >= 32-character secret via environment variables or key vault.
3. **Set Strong Database & Storage Credentials**: Override `MSSQL_SA_PASSWORD` and replace `UseDevelopmentStorage=true` (`BlobStorage__ConnectionString`) with Managed Identity / Azure Storage credentials.
4. **Rotate Webhook Signing Secrets**: Replace or disable demo `WebhookSubscriptions` seeded during startup.
5. **Enforce HTTPS**: Terminate TLS in front of Kestrel/Nginx (`RequireHttpsMetadata`, strict `CORS`, and reverse proxy headers).
