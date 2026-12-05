# Go-live checklist

The code handles the HIPAA technical safeguards it can: encrypted PHI fields, audit log, sessions that time out, role-based access, and clinician sign-off. Everything below needs a person, a contract or an account. **Do not upload real patient data until every item in section 1 is done.**

## 1. Before the first real patient record

| # | Item | Owner | Notes |
|---|------|-------|-------|
| 1 | Register `precertly.com` (also `.ai`, `.health`) and check the trademark (USPTO TESS, classes 9, 42, 44) | Founder | All three domains were unregistered on 2026-12-04 |
| 2 | Form the company (Delaware C-corp is typical if raising money) | Founder | |
| 3 | **Neon: HIPAA.** Upgrade the Neon org to a plan that offers HIPAA, sign Neon's BAA, and enable HIPAA on project `late-cake-02228614` | Founder | Check Neon's current HIPAA docs for plan requirements. Until then, only synthetic data |
| 3b | **Vercel**: app is live on the Hobby plan, which is for non-commercial use. Move to Pro (or Enterprise for a BAA) before charging or storing real PHI | Founder | Vercel offers a BAA only on Enterprise; otherwise host the app on AWS under its BAA |
| 3c | **AI provider BAA**: the app uses Gemini via the Vercel AI SDK (`AI_MODEL`). Use a paid Google Cloud / Vertex account with a BAA, or switch to `anthropic/...` with Anthropic's BAA | Founder | Free-tier Gemini keys may use data for product improvement |
| 4 | Anthropic API organization with a **signed BAA** and **zero data retention** enabled | Founder | Contact Anthropic sales. Set `ANTHROPIC_API_KEY` from that org only |
| 5 | HIPAA fax provider with a BAA (e.g. a vendor offering an outbound fax API) | Founder | Set `FAX_DRIVER=http` and adapt `sendHttp()` in `src/lib/fax.ts` to its API |
| 6 | Healthcare lawyer drafts the BAA, Terms and Privacy Policy | Counsel | Replace the summaries in `src/app/legal/[doc]/page.tsx` |
| 7 | Written HIPAA policies: risk analysis, access control, incident response, breach notification, workforce training, sanctions | Founder | Compliance tooling (e.g. Vanta or Drata) provides templates |
| 8 | Designate a Privacy Officer and a Security Officer (can be the same founder at first) | Founder | |
| 9 | Cyber and errors-and-omissions insurance | Founder | |
| 10 | Clinical advisor reviews the baseline criteria in `scripts/seed.mts` and replaces them with each payer's published policy (`is_sample = false`, `source_url` set) | Clinical advisor | The app labels baseline criteria as "verify" until then |

## 2. Production infrastructure

- **Database:** Neon project `late-cake-02228614`, branch `production` (already migrated and seeded with reference data on 2026-12-05). Turn on Neon's IP allow-list and protected branches, set point-in-time restore to the maximum your plan allows, and create a separate app role that has only `INSERT, SELECT` on `audit_log`.
- **Documents:** S3 bucket with SSE-KMS, versioning, Block Public Access, access logging. Set `STORAGE_DRIVER=s3`, `S3_BUCKET`, `S3_REGION`.
- **Secrets:** `PHI_ENCRYPTION_KEY` and API keys go in Secrets Manager. **Back up `PHI_ENCRYPTION_KEY` separately**: without it, every stored chart is unreadable.
- **App:** build with `docker build -t precertly .` and run on ECS Fargate behind an ALB with TLS 1.2+ (ACM certificate for `app.precertly.com`). Run `node scripts/...` migrations as a one-off task: `npx tsx scripts/migrate.mts`.
- **Logging:** CloudWatch with 6-year retention for audit exports. The app never logs PHI; keep it that way in code review.
- **Monitoring:** health check at `/api/health`, alarms on 5xx rate, and on failed `analysis_runs`.
- **Email:** add a transactional email provider (under a BAA if emails might ever contain PHI; the current invite flow sends none).

## 3. Security work still to do

- [x] Two-factor authentication (TOTP), required for every member by default.
- [ ] Transactional email (self-service password reset, notifications). Until then managers issue reset links.
- [ ] Penetration test before general availability.
- [ ] SOC 2 Type I, then Type II within about 12 months.
- [ ] Encryption key rotation runbook (ciphertexts are versioned `v1.` to support it).
- [ ] Data retention and deletion job (per BAA terms when a practice leaves).
- [ ] Payer integrations: FHIR Prior Authorization API (CMS-0057-F, required of impacted payers from 2027-01-01) and Availity's sanctioned APIs. Never automate payer portals in breach of their terms.
