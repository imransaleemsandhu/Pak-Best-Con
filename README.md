# PakBestCon.com

Corporate multi-division e-commerce platform for the PakBestCon group: IS Sandhu Surgical, PakBestCon Chemicals and
General Trading, Rizeem Agricultural Chemicals, Maroosh Corporation, Momin Essa Denim Garments, PakBestCon Business
Consultant, and FS Leather Garments and Shoes Industry.

**Stack:** Next.js 16 (App Router, Server Actions) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Radix UI ·
Prisma 7 + PostgreSQL · Zod · React Hook Form · argon2 · sharp · Vitest · Playwright.

## Features
- Storefront: homepage, seven company pages, shop with search/filters/sorting/pagination, departments (chemicals,
  padel, shoes, …), product pages with gallery, variants, specifications, favourites and sharing.
- Cart (guest and signed-in, merged at login), checkout with cash on delivery, bank transfer or quotation request —
  prices and stock are always recalculated on the server; no online payment gateway is connected.
- Customer accounts: register, sign in, password reset, profile, addresses, order history, favourites.
- WhatsApp click-to-chat for products, cart, orders and general enquiries (disabled until a number is configured).
- Admin: dashboard (paid revenue only), products & variants, images, categories, brands, companies, inventory with
  movement history, orders (status workflow, notes, tracking, CSV export), customers, enquiries, media, site content,
  settings, audit log. Server-side role/permission checks on every page and action.

## Getting started (local)

```bash
npm ci
cp .env.example .env   # fill in values (never commit .env)
npm run db:deploy && npm run db:seed
npm run admin:bootstrap
npm run dev            # http://localhost:3100, admin at /admin/login
```

Local-only test logins: `npm run dev:test-accounts` (admin `admin` / `admin`, customer `test@gmail.com` / `test12345`;
refuses production and non-local databases).

## Deploying (e.g. Vercel)
The build needs no database, but the running site does. Set these environment variables in the hosting project:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Hosted PostgreSQL connection string (e.g. Neon, Supabase, Vercel Postgres) |
| `SESSION_SECRET` | ≥ 32 random characters |
| `APP_URL` | Public URL, e.g. `https://pakbestcon.com` |
| `ADMIN_ALLOWED_EMAILS` | `syedbasitabbas7@gmail.com` |
| `STORAGE_DRIVER` + `S3_*` | `s3` and the bucket settings — required on Vercel (its disk is not persistent) |
| `WHATSAPP_NUMBER` | Optional, digits only (e.g. `923001234567`) |
| `EMAIL_PROVIDER`, `RESEND_API_KEY`, `EMAIL_FROM` | Optional, for password-reset e-mails |

Then, once, from a machine with `DATABASE_URL` pointing at the production database:
`npm run db:deploy && npm run db:seed && npm run admin:bootstrap` (strong password, ≥ 12 characters).

Sample products, prices and descriptions are flagged as sample data and must be reviewed by the business before launch.
