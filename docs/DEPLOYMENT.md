# Deployment

## Requirements
- Node.js 22+ and npm
- PostgreSQL 16+ (one database for the app, one separate database for integration tests)
- For production uploads: S3-compatible object storage (Cloudflare R2, AWS S3, …) — or a persistent disk with `STORAGE_DRIVER=local`

## Environment variables
Copy `.env.example` to `.env` and fill in values. **Never commit `.env`.**

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `TEST_DATABASE_URL` | tests only | Must differ from `DATABASE_URL`; integration tests refuse to run otherwise |
| `APP_URL` | yes | Public origin, e.g. `https://pakbestcon.com` (canonical URLs, sitemap, WhatsApp links) |
| `SESSION_SECRET` | yes | ≥ 32 random characters (`openssl rand -base64 48`) |
| `ADMIN_ALLOWED_EMAILS` | yes | Defaults to `syedbasitabbas7@gmail.com`; only these e-mails can be bootstrapped as admin |
| `ADMIN_BOOTSTRAP_PASSWORD` | once | Used by `npm run admin:bootstrap`, then remove it from the environment |
| `WHATSAPP_NUMBER` | no | International digits only (e.g. `923001234567`). Empty → WhatsApp buttons are disabled. Can also be set in Admin → Settings |
| `WHATSAPP_DEFAULT_MESSAGE` | no | Default greeting |
| `STORAGE_DRIVER` | no | `local` (default) or `s3` |
| `UPLOAD_DIR` | local | Persistent directory for uploads |
| `S3_*` | s3 | Endpoint, region, bucket, keys, public URL — all required when `STORAGE_DRIVER=s3` |
| `EMAIL_PROVIDER` | no | `console` (logs e-mails, e.g. reset links) or `resend` |
| `RESEND_API_KEY`, `EMAIL_FROM` | resend | Needed for real password-reset e-mails |
| `E2E_RELAX_RATE_LIMITS` | never in prod | Test helper; ignored when `NODE_ENV=production` |

## Local development
1. `npm ci`
2. Start a **dedicated** PostgreSQL cluster for this project (the reference machine uses one on port 5544 with
   databases `pakbestcon` and `pakbestcon_test`). Do not reuse other projects' databases.
3. `npm run db:deploy && npm run db:seed` (and `DATABASE_URL=$TEST_DATABASE_URL npx prisma migrate deploy` for tests)
4. `npm run admin:bootstrap` (reads `ADMIN_BOOTSTRAP_PASSWORD`; creates/updates the admin `syedbasitabbas7@gmail.com`)
5. `npm run dev` → http://localhost:3100 (admin at `/admin/login`)
6. Optional, local only: `npm run dev:test-accounts` sets easy logins — admin username `admin` / password `admin`
   (signs in as the authorised admin account; the `admin` username is refused when `NODE_ENV=production`) and customer
   `test@gmail.com` / `test12345`. The script refuses production and non-local databases. Never use these in production.

## Production
1. Set the environment variables above (`NODE_ENV=production`).
2. `npm ci && npm run build`
3. `npm run db:deploy` (applies migrations; never use `db:reset` in production)
4. Seed only on a fresh database: `npm run db:seed` (sample data is flagged `isSampleData` and labelled in the UI —
   replace it through the admin).
5. `npm run admin:bootstrap` once, then remove `ADMIN_BOOTSTRAP_PASSWORD`.
6. `npm start` behind HTTPS (reverse proxy or platform). Session cookies are `Secure` in production.

Works on any Node host (VPS + PM2/systemd, Docker, Render, Railway, Vercel with S3 storage — Vercel's filesystem is
not persistent, so `STORAGE_DRIVER=s3` is required there).

## Operational checklist
- [ ] Change the admin password after first login (Admin → Profile).
- [ ] Set the real WhatsApp business number (Admin → Settings) and test the link.
- [ ] Review/replace every sample product, price and description (`isSampleData`).
- [ ] Configure bank-transfer instructions or disable bank transfer (Admin → Settings → Commerce).
- [ ] Configure an e-mail provider so password-reset e-mails are delivered.
- [ ] Back up PostgreSQL daily and the upload bucket/directory.
- [ ] For more than one app instance, replace the in-memory rate limiter with a shared store (Redis).
- [ ] Run `npm run lint && npm run typecheck && npm test && npm run test:e2e` before each release.

## Tests
- `npm test` — Vitest unit + integration (integration needs `TEST_DATABASE_URL`).
- `npm run test:e2e` — Playwright (starts the dev server if none is running); `npm run test:e2e:cleanup` removes
  e2e orders/customers/products from the local database afterwards (refuses non-local databases).
