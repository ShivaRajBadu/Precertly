# Precertly 

AI prior authorization for independent practices (2 to 20 providers). Precertly matches the chart to the payer's criteria, drafts the letter of medical necessity, tracks the payer's decision deadline, and drafts appeals. **A clinician reviews and signs every submission.**

Built first for orthopedic, spine, pain and wound-care practices: the specialties most affected by procedure prior auth and by Medicare's WISeR model.

## How it works

1. **Create a case:** patient, payer, CPT and ICD-10 codes. The baseline or payer policy is matched by CPT code.
2. **Upload the chart:** PDFs or text. Scanned PDFs are transcribed by Claude. Page text is stored encrypted.
3. **Evidence check:** Claude assesses each criterion and quotes the chart. **Every quote is verified word for word against the cited page**; unverifiable quotes are discarded and the criterion drops to "unclear". Staff can override each result.
4. **Letter:** drafted only from verified evidence. Missing facts appear as `[[NEEDS INPUT: …]]`, and signing is blocked until they're filled.
5. **Sign:** clinicians with signing rights attest; the signed text is hashed and locked.
6. **Submit:** fax the packet, or record a portal submission. The 72-hour or 7-day decision deadline (CMS-0057-F) is tracked.
7. **Decision:** record approval or denial, then draft and sign an appeal that rebuts the stated denial reason.

## Stack

Next.js 16 (App Router, server actions) · TypeScript · **Neon Postgres** (`postgres` driver, plain SQL migrations) · Vercel AI SDK (Gemini `gemini-4-neon` now; switch to Claude with `AI_MODEL=anthropic/claude-opus-5-5`) · Tailwind 4 · S3 · Vitest. No billing: the pilot is free.

## Database (Neon)

The app is linked to Neon project `late-cake-02228614` (branch `production`) via `neon init`, which wrote these to `.env`:

- `DATABASE_URL`: pooled connection, used by the app (prepared statements are turned off automatically for the pooler)
- `DATABASE_URL_UNPOOLED`: direct connection, used by migrations and the seed script

```bash
npm run db:migrate        # apply db/migrations/*.sql to Neon (direct connection)
npm run db:seed           # payers + baseline criteria (demo accounts are only seeded on local databases)
neon checkout dev --create  # optional: a 7-day dev branch; swaps the env credentials to it
```

## Run locally

```bash
npm install
npm run dev                              # http://localhost:3000, using the Neon database in .env
```

Set `AI_MODEL` and its key (`GEMINI_API_KEY` or `ANTHROPIC_API_KEY`) in `.env`. Check the AI with `npm run ai:smoke` (synthetic data). New sign-ups are sent to two-factor setup first.

For a throwaway local database with a demo practice (`demo@precertly.test` / `demo-password-2026`, synthetic data), run `docker compose up -d db` and point `DATABASE_URL` at `postgres://precertly:precertly@localhost:5433/precertly` before `npm run db:setup`.

## Deploy (Vercel)

Live at **https://precertly.vercel.app** (Vercel project `precertly`, team `shivarajbadus-projects`).

```bash
vercel deploy --prod      # build and release
vercel env ls production  # DATABASE_URL(_UNPOOLED), PHI_ENCRYPTION_KEY, AI_MODEL, GEMINI_API_KEY, STORAGE_DRIVER=db, APP_URL, ...
npm run db:migrate        # run before deploying a release with new migrations
```

- **Migrations run on every Vercel build** (`vercel-build` script) before `next build`.
- **Preview deployments** (pull requests) use the Neon branch `preview` and their own encryption key, never production data.
- Uploaded documents are stored AES-256-GCM encrypted in Neon (`STORAGE_DRIVER=db`). The browser sends files in 3 MB chunks, so files up to 25 MB work despite Vercel's 4.5 MB request limit.
- AI steps (evidence check, letters, scan transcription) run in the background after the response; the case page refreshes itself until they finish.
- The fax outbox only records the submission; staff download the **submission packet PDF** (cover sheet, signed letter, chart pages) and fax or upload it.

## Tests

```bash
npm test                                   # unit + integration tests (local Docker DB via TEST_DATABASE_URL)
npm run build && npm run test:e2e          # browser test: signup, 2FA, 7 MB chunked upload, AI (mocked), sign, packet, re-login
npm run ai:smoke                           # one real AI call with a synthetic chart
```

CI (GitHub Actions) runs typecheck, lint, tests, build and the browser test on every push. The browser test uses `AI_MODEL=mock/test`, which the app only accepts on localhost.

## Checks

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

`npm test` runs the unit tests (including RFC 6238 vectors for two-factor codes), plus an end-to-end workflow test with Claude mocked. The workflow test runs only against `TEST_DATABASE_URL` (local Docker), never against Neon production. The workflow test covers tenant isolation, encryption at rest, rejection of hallucinated quotes, signing guards and the audit trail.

## Security model (HIPAA technical safeguards)

| Safeguard | Implementation |
|---|---|
| Encryption at rest | Patient name, DOB and member ID, chart pages, letters and citations are encrypted with AES-256-GCM (`src/lib/crypto.ts`), on top of encrypted RDS/S3 |
| Encryption in transit | HTTPS enforced (HSTS); Postgres TLS required in production |
| Access control | Practice-scoped queries on every read and write; roles: owner, manager, coordinator, clinician; signing rights are per user |
| Authentication | bcrypt (cost 12), 12-character minimum, TOTP two-factor (required by default, replay-protected), lockout after 5 failures, rate limits, 30-minute idle and 12-hour absolute session timeouts, hashed session tokens, manager-issued reset links |
| Audit controls | Append-only `audit_log` of PHI views, uploads, AI runs, signatures, submissions and logins, with no PHI in the log |
| Integrity | Signed letters are hashed and immutable; the AI never submits on its own |
| Minimum necessary | PHI is never logged or sent anywhere except Claude (under BAA) |

See **[docs/GO-LIVE.md](docs/GO-LIVE.md)** for the BAAs, infrastructure and legal steps required before real patient data. Market research, naming and the landing concept are indexed in **[docs/README.md](docs/README.md)**.

## Layout

```
src/lib/domain.ts      pure rules: criteria logic, quote verification, deadlines, workflow
src/lib/ai.ts          Claude calls: evidence extraction, letters, OCR
src/lib/cases.ts       case service (all queries practice-scoped)
src/lib/auth.ts        sessions, roles, lockout, rate limiting
src/app/actions/       server actions
src/app/app/           signed-in app (queue, case, policies, settings, audit)
public/landing.html    marketing site served at /
db/migrations/         SQL schema
scripts/               migrate and seed
```
