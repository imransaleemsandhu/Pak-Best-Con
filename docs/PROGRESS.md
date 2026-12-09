# Progress Checkpoint

**Last updated:** 2026-12-09 — All phases implemented and tested; production build clean. Committing and pushing next.

## State
- Audit + architecture docs done. Web assets in `public/images/` (script: `scripts/assets/prepare_images.py`).
- Logo system built (`npm run brand:build`, concept A "Monogram Bridge") → `public/images/brand/`, favicons in `src/app/`.
- Local Postgres cluster on port 5544 (start: `"C:/Program Files/PostgreSQL/18/bin/pg_ctl.exe" -D "%LOCALAPPDATA%/pakbestcon/pgdata" -l "%LOCALAPPDATA%/pakbestcon/pg.log" start`).
- Migrations `init` + `product_aggregates` applied to both DBs; seed ran.
- Services written: catalog queries, cart, checkout, orders (+status machine), enquiries, auth, settings, audit, favourites.
- UI primitives: button, input, field, select, dialog/sheet/confirm, menu/popover/tooltip, checkbox/radio/switch/slider/tabs/accordion,
  toast, badge/price/pagination/empty state, quantity input. Motion hooks (`useReveal`, `useTilt`, `useDebouncedValue`).
- Storefront shell: header (mega menus), mobile drawer, search dialog + `/api/search`, cart drawer, footer, WhatsApp button
  (falls back to enquiry form when no number is configured).
- Pages verified rendering (200, no console errors, no horizontal overflow) at 1440/1024/390: `/`, `/shop`, `/shop/[category]`,
  `/product/[slug]`. QA screenshot script: `node scripts/qa/shot.mjs <outDir> <width> <paths...>` (set `MSYS_NO_PATHCONV=1` in Git Bash).
- Storefront complete: divisions, about/contact/legal drafts, cart, checkout, order page, auth (login/register/forgot/reset),
  account (profile, addresses, orders, favourites, security), sitemap/robots/not-found, OG image.
- Admin complete (`/admin/*`): dashboard (real figures, paid-only revenue, 30-day chart), orders (filters, CSV export,
  status transitions, payment recording, quote total, tracking/notes), products (CRUD, variants, specs, images upload/
  reorder/replace/remove/alt), inventory (atomic adjustments + movement history), categories (tree, reorder, delete-if-safe),
  brands, customers (detail, disable/enable), enquiries, media library, content, settings (WhatsApp, checkout), companies,
  profile (password, audit log). Every page + action calls its own guard. Responsive tables → cards below md.
- Tests: `npx playwright test --project=chrome-desktop` → **17/17 passing** (admin 13, shopping 4). Clean test data after
  runs with `npm run test:e2e:cleanup` (local DB only). `npx tsc --noEmit` clean; `npx eslint .` → 0 problems.
- Dev server: `npm run dev` on port 3100 (restarted by this session; background task).
- Login rate limit (10 attempts / 15 min per IP and per e-mail, in-memory) — repeated test runs can hit it; restarting the
  dev server clears it.
- `.env` contains a `WHATSAPP_NUMBER` value not set by this session → treated as owner configuration (click-to-chat enabled).

- QA (2026-12-09): Playwright desktop 17/17 + account 4/4 + mobile (Pixel 7) 3/3; Vitest 31/31 (23 unit + 8 integration
  against `pakbestcon_test`: server pricing, concurrent last-unit checkout, idempotency + replay refusal, cancel restock,
  paid-only revenue, customer isolation, stock guards, archive-not-delete). Storefront pages at 11 widths (320–2560):
  200, no overflow, no console errors. `npm run build` → 0 warnings. Prod smoke test: routes/404/403/security headers OK.
- Performance (prod build, measured): CLS 0 everywhere; desktop LCP 0.28–0.72 s; mobile (4× CPU, ~1.6 Mbps) LCP
  1.4–2.1 s, homepage 3.0 s (above the 2.5 s target — improvement candidate). JS ≈ 290 KB transferred per page.
- Docs: docs/visual/* (6 files), docs/DEPLOYMENT.md, README.md, SECURITY_MODEL updated.

## Next action
0. Images: once the owner authenticates Higgsfield AI (`/mcp`), generate studio product shots per real product,
   hero + division banners, replace references, re-run visual QA at all widths.
1. Secret review of the tree → commit as Basit Abbas (no attribution footers) → push origin main → verify remote.
2. Later improvements: homepage mobile LCP, Safari/Firefox/iOS testing (not available on this machine), studio
   product photography, real WhatsApp number confirmation, e-mail provider, Redis rate limiting for multi-instance.
