# Security Model

| Threat | Control | Location |
|---|---|---|
| Password theft | argon2id (m=19 MiB, t=2, p=1); never logged or returned | `src/lib/auth/password.ts` |
| Session theft / fixation | 256-bit random tokens, only SHA-256 stored, new token per login, httpOnly + SameSite=Lax + Secure (prod), server expiry, revoke on logout / password reset / account disable | `src/lib/auth/session.ts` |
| Privilege escalation | Role read from DB per request; `requireStaff(permission)` in every admin page, action and route; role never accepted from client input; customers cannot edit role/status | `src/lib/auth/guards.ts`, `src/lib/permissions.ts` |
| IDOR on orders | Customer queries always filter by `userId`; guest order view needs order number **and** a 256-bit access token | `services/orders` |
| Brute force | Rate limiter (IP + e-mail), progressive lock after 8 failures for 15 min, generic error messages | `src/lib/rate-limit.ts`, login actions |
| CSRF | Server Actions verify Origin vs Host (Next built-in); JSON route handlers that mutate check `Origin`; SameSite cookies | `src/lib/http.ts` |
| XSS | React escaping; no `dangerouslySetInnerHTML` except JSON-LD serialized with `<` escaped; CSP header | `src/lib/seo.ts`, `next.config.ts` |
| SQL injection | Prisma parameterized queries only; raw SQL uses tagged templates | — |
| Price tampering | Server recomputes all prices/totals from DB; client sends only variant ids + quantities | `services/checkout` |
| Overselling | Conditional atomic decrement inside transaction | `services/checkout` |
| Duplicate orders | Unique idempotency key per checkout attempt + disabled submit button; a replayed key only returns the order to the same user/e-mail, anyone else gets `CONFLICT` | `services/checkout` |
| Open redirects | Login `next` and admin announcement links accept only same-site paths (`/^\/(?![/\\])/`), rejecting `//host` and `/\host` | login page, `announcement-bar.tsx`, `saveSettingAction` |
| Secrets in dev logs | Next 16 logs Server Function arguments in dev (this included passwords) — disabled with `logging.serverFunctions: false` | `next.config.ts` |
| Malicious uploads | Staff-only, 5 MB limit, magic-byte check (JPEG/PNG/WebP/AVIF), decode + re-encode with sharp to WebP, random storage key (user filename never used as a path), max 4000 px | `src/lib/storage` |
| Secrets exposure | Env validated with Zod at startup (`src/lib/env.ts`); server-only modules use `import "server-only"`; `.env*` ignored except `.env.example` | — |
| Error leakage | Generic messages to clients; details logged server-side | `src/lib/errors.ts` |
| Audit | `AuditLog` rows for product/category/price/stock/order/customer/settings changes | `services/audit.ts` |
| Clickjacking & misc headers | `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, CSP | `next.config.ts` |

Development logins: `/admin/login` accepts the username `admin` as an alias for the first `ADMIN_ALLOWED_EMAILS`
address **only when `NODE_ENV !== "production"`** (no extra admin account exists). Weak local passwords are set by
`npm run dev:test-accounts`, which refuses production and non-local databases. Production keeps e-mail sign-in and the
12-character minimum from `admin:bootstrap`.

Test-only switch: `E2E_RELAX_RATE_LIMITS=1` multiplies limits by 100 **only when `NODE_ENV !== "production"`**; it has no
effect in production builds.

Known limitations: in-memory rate limiter is per process (swap for Redis in multi-instance deployments); no e-mail
verification until an e-mail provider is configured; no 2FA for admins (recommended next step).
