# System Architecture — PakBestCon.com

## 1. Business requirements (summary)

PakBestCon is a multi-business commercial group. The platform must:

1. Present the group and its seven divisions (IS Sandhu Surgical; PakBestCon Chemicals and General Trading; Rizeem
   Agricultural Chemicals; Maroosh Corporation; Momin Essa Denim Garments; PakBestCon Business Consultant; FS Leather
   Garments and Shoes Industry) as one ecosystem with individual identities.
2. Sell online (Pakistan, PKR) with three headline departments — **Chemicals (incl. agricultural)**, **Padel**,
   **Shoes** — plus surgical, sports, denim, leather and general trading.
3. Support B2B behaviour: quotations, price-on-request items, enquiries per division, WhatsApp click-to-chat.
4. Give the owner a real back office: products, images, categories, inventory, orders, customers, enquiries, content.

## 2. Technical decisions

| Concern | Decision | Rationale |
|---|---|---|
| Framework | Next.js 16 (App Router, React 19, Server Components, Server Actions), TypeScript strict | Single deployable; SSR for SEO; no separate API service needed (KISS) |
| Styling | Tailwind CSS 4 with CSS-variable design tokens (`src/app/globals.css`) | One token source for every component |
| UI primitives | Radix (`radix-ui`) wrapped in shadcn-style components in `src/components/ui` | Accessible, keyboard-complete Select/Dialog/Popover/Menu/Checkbox/Radio/Slider/Tooltip/Toast that we fully theme |
| Forms | React Hook Form + Zod (`@hookform/resolvers`) | Zod schemas in `src/lib/validation` are shared by client and server |
| Database | PostgreSQL + Prisma ORM 7 (`@prisma/adapter-pg`) | Relational integrity, migrations, typed queries |
| Auth | **Own session layer** (DB-backed opaque sessions, argon2id) instead of Auth.js | Credentials-only flow; Auth.js v5 is still beta and its credentials provider forces stateless JWTs, which prevents immediate revocation when an account is disabled or a password is reset. Our layer: hashed session tokens, httpOnly cookies, server-side role check on every request |
| Password hashing | argon2id via `@node-rs/argon2` | Memory-hard, OWASP recommended |
| Storage | `StorageDriver` interface: `local` (filesystem, served by `/uploads/[...key]`) and `s3` (any S3-compatible: AWS S3, Cloudflare R2) via `aws4fetch` | Swap by env var; credentials stay server-side |
| Image processing | `sharp` re-encodes uploads to WebP (strips metadata, defeats polyglots) | Security + performance |
| E-mail | `EmailProvider` interface: `console` (dev) and `resend` (HTTP API) | No SMTP dependency; prepared, needs API key |
| Payments | `PaymentMethod` registry: COD, bank transfer, quotation. Online gateway slot documented, **not implemented** | Never fake a payment |
| Testing | Vitest (unit + DB integration against `pakbestcon_test`), Playwright (installed Chrome channel) | |

## 3. Logical architecture

```
Browser ──► Next.js (Node runtime)
              ├─ app/(storefront)   Server Components → services → Prisma
              ├─ app/(auth), account  Server Actions (validated with Zod)
              ├─ app/admin           requireStaff(permission) in every page, action, route
              ├─ app/api/*           small JSON endpoints (search, cart, media upload, CSV export)
              └─ proxy.ts            security headers, cheap cookie presence redirects (NOT authorization)
            services/ (domain logic, pure functions where possible)
            lib/ (db, auth, permissions, validation, storage, whatsapp, money, rate-limit, email)
PostgreSQL ◄── Prisma
Object storage / local uploads ◄── StorageDriver
```

Layer rules: UI → feature actions → services → Prisma. Components never import Prisma. Authorization lives in
`src/lib/auth/guards.ts` + `src/lib/permissions.ts` and is called by every server entry point.

## 4. Authentication & authorization

- `User` with `role` (`CUSTOMER`, `STAFF`, `ADMIN`) and `status` (`ACTIVE`, `DISABLED`).
- Permissions map (`src/lib/permissions.ts`) — e.g. `products:write`, `orders:write`, `customers:read`,
  `settings:write`. ADMIN = all; STAFF = configurable subset; CUSTOMER = none.
- Sessions: 32-byte random token → cookie; DB stores SHA-256(token). Customer cookie `pbc_session` (30 days, sliding),
  admin cookie `pbc_admin` (8 hours, separate login at `/admin/login`). `httpOnly`, `sameSite=lax`, `secure` in production.
- Login abuse: per-IP + per-email rate limit, account lock for 15 min after 8 consecutive failures, generic errors.
- Password reset: single-use token (hashed, 30 min). All sessions revoked after reset.
- Admin bootstrap: `npm run admin:bootstrap` — only addresses in `ADMIN_ALLOWED_EMAILS` (default
  `syedbasitabbas7@gmail.com`), password from `ADMIN_BOOTSTRAP_PASSWORD` env or an interactive prompt. No password in Git.

## 5. Product & inventory workflow

- Every product has ≥1 `ProductVariant`. Price, SKU and stock live on the variant (single-variant products are edited
  inline). `priceMinor = null` → "price on request" (quote only).
- Stock decrement at order placement is an atomic conditional update
  (`UPDATE … SET stock = stock - q WHERE id = ? AND stock >= q`) inside the order transaction → no overselling.
- Every change creates an `InventoryMovement` (ORDER, CANCEL_RESTOCK, ADJUSTMENT, INITIAL).
- Products referenced by orders cannot be hard-deleted; they are **archived** (`status = ARCHIVED`). Order items keep
  snapshots (name, SKU, variant label, unit price).

## 6. Order lifecycle

`PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED`; `CANCELLED` from PENDING/CONFIRMED/PROCESSING (restocks);
`REFUNDED` from DELIVERED/CANCELLED when a payment was recorded. Transitions are validated by a state machine in
`services/orders/status.ts`; each transition writes `OrderStatusHistory` and `AuditLog`.

Checkout: client submits cart id + address + method + an idempotency key. Server re-reads cart, re-prices from DB,
validates stock, computes delivery fee from settings, creates order + payment record in one transaction.
Duplicate submissions with the same key return the original order.

Revenue = sum of `Payment.amountMinor` with status `PAID`. Pending orders never count as revenue.

## 7. Admin workflows

Dashboard (live queries), Products (CRUD, variants, specs, images upload/reorder/replace/delete, publish/feature,
archive), Categories (tree, reorder, activate, SEO), Brands, Orders (search/filter, status, notes, tracking, payments,
CSV export), Customers (search, orders, enable/disable), Inventory (adjust with reason, movements, low stock),
Enquiries (status pipeline NEW → CONTACTED → QUOTED → CONVERTED → CLOSED), Media library, Content & Settings
(announcement, hero, contact, WhatsApp, delivery fees, payment options), Profile (change password).

## 8. WhatsApp integration

`src/lib/whatsapp.ts` builds `https://wa.me/<digits>?text=<encoded>` messages for product, cart, order and general
enquiries. Number comes from the admin setting or `WHATSAPP_NUMBER`; if neither is set, the UI shows an enquiry form
instead of a dead button. Clicks are recorded as `Enquiry(channel = WHATSAPP)` for follow-up. The UI states clearly
that sending a WhatsApp message does not place or confirm an order. No WhatsApp Business API is used.

## 9. Deployment architecture

- Any Node 22 host (Vercel, Railway, Render, VPS). `npm run build && npm start`.
- Managed PostgreSQL (Neon, Supabase, RDS…). `prisma migrate deploy` on release.
- Uploads: `STORAGE_DRIVER=s3` with S3/R2 bucket in production (local disk is not durable on serverless).
- Rate limiter is in-memory per instance (documented); swap to Redis/Upstash for multi-instance deployments.
- See `docs/DEPLOYMENT.md`.

## 10. Testing & completion criteria

See `docs/work/TASKS.md` and the brief's completion list. A feature is "done" only when exercised by a test or a
recorded manual check; prepared-but-unconfigured integrations (S3, Resend, WhatsApp number, online payment) are
reported separately.
