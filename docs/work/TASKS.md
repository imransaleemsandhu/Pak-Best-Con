# Task Log (latest first)

## 2026-12-09 — Owner requests: test logins + better imagery
- [x] Admin username `admin` (dev-only alias → authorised admin e-mail) + `npm run dev:test-accounts` (admin/admin,
  test@gmail.com/test12345, local DB only). E2E: username login + unknown-username refusal pass; customer test login
  verified, and it is refused at `/admin`.
- [ ] New product/hero/division photography: blocked — image generation needs the Higgsfield AI connector to be
  authenticated by the owner (`/mcp`). Audit of current problems: inconsistent product framing, phone-quality photos,
  cartoon PGR illustrations (GA3 10% and 90% share one image), Urdu poster used as the Rizeem card image.

## 2026-12-09 — Phases 8–10: QA, documentation, deployment readiness (done)
- [x] Mobile e2e (`tests/e2e/mobile.spec.ts`, Pixel 7): overflow on 8 pages, drawer navigation, touch cart — 3/3.
  Failed approach: tapping a department link directly — departments are accordions, so the test expands one first.
- [x] Vitest: `vitest.config.mts` (`server-only` aliased to a stub, integration tests forced onto `TEST_DATABASE_URL`).
  23 unit + 8 integration tests pass. Found: the DB check constraint `Cart_owner_present` correctly rejects ownerless carts.
- [x] Security fix: an idempotency key replayed by a different user/e-mail returned the original order's number and
  re-issued its access token → now `CONFLICT` unless same user and e-mail (covered by an integration test).
- [x] Build fix: dynamic `path.resolve` in local storage made Turbopack trace the whole project → `turbopackIgnore`.
- [x] Responsive QA 320–2560 (11 widths), prod smoke test, measured performance (see PROGRESS).
- [x] docs/visual/* (no image-generation tool was available — stated in IMAGE_GENERATION_PLAN), DEPLOYMENT.md, README.
- Not tested: Safari, iOS Safari, Firefox, real Android devices (only Chrome desktop + Chrome Pixel 7 emulation).

## 2026-12-09 — Phase 7: Admin (done, tested)
- [x] Admin services (`src/services/admin/*`), validation (`src/lib/validation/admin.ts`), guarded server actions
  (`src/features/admin/*-actions.ts`), admin shell + all admin routes listed in ROUTE_MAP.
- [x] `/uploads/[...key]` route for locally stored images; `/api/admin/orders/export` CSV (formula-injection safe, audited).
- [x] 13 admin E2E journeys passing (auth isolation, product create/edit/publish, image upload/reorder/remove + file
  validation, stock adjustment + negative guard, category create/delete, order status + cancel + CSV, content update, delete→archive, sign-out).
- Security fix: Next.js 16 logs Server Function arguments in dev (it printed login passwords to the terminal log) →
  `logging.serverFunctions: false` in `next.config.ts`; local dev log redacted. **Recommend changing the admin password**
  before production since it appeared in a local log during development.
- Security fix: announcement links and the login `next` redirect accepted protocol-relative URLs (`//host`) → now only
  same-site paths (`/^\/(?![/\])/`).
- Security: image paths for categories/companies restricted to `/images/…`, `/uploads/…` or https URLs.
- UX/privacy fix: the order status note is shown to customers in their order history; its admin label said "internal" →
  relabelled "Note to customer"; private remarks use the separate Internal notes field.
- Lint (React Compiler rules): replaced setState-in-effect with render-time adjustment / derived state (search dialog, cart
  resync, quantity input, drawers), refs-in-render with state (slug auto-fill), `watch` with `useWatch`. 0 lint problems.
- Failed approaches recorded: (1) URL regex `/products/[a-z0-9]+$/` also matched `/products/new` → captured URL before
  navigation; (2) typing before hydration concatenated values in uncontrolled inputs → tests wait for `networkidle`;
  (3) `sed -i` on a log file being written by a running process detaches the writer → restart the dev server instead.
- Added `npm run test:e2e:cleanup` (local-only guard) to remove E2E-marked rows. Note: deleting test orders does not
  restore stock they consumed in seed products (reseed for pristine data).

## 2026-12-09 — Phase 4/5: Storefront & commerce UI (in progress)
- [x] UI primitive library + toast system + motion hooks (CSS-first; reduced-motion respected; tilt only on fine pointers).
- [x] Header/mega menu/mobile nav/search dialog/cart drawer/footer; homepage; catalogue listing with URL filters; product detail.
- Defect fixed: hero grid had a 7th-row overflow tile and translateZ depth pushed tiles outside on touch → depth only on fine pointers.
- Defect fixed: product gallery overlapped the description (flex + aspect-ratio with flex-basis 0) → CSS grid.
- Defect fixed: `params.ts` (client) imported SORTS from a server-only module → moved to `src/config/catalog.ts`.
- Defect fixed: nav "Our Companies" wrapped at 1024 px → nowrap + compact search below xl.
- Content: hero stats are data-driven (division/product counts) instead of an unverified "350+" figure; capability copy softened
  to avoid unverified shipping/export commitments.
- Rule enforced: no Prisma imports in app/components/features UI files (moved into services).

## 2026-12-09 — Phase 2: Architecture (in progress)
- [x] SYSTEM_ARCHITECTURE, DATABASE_DESIGN, ROUTE_MAP, DESIGN_SYSTEM, SECURITY_MODEL, ASSET_INVENTORY written.
- [x] CLAUDE.md created.
- Decision: own DB-session auth instead of Auth.js v5 (beta; credentials provider is JWT-only → no instant revocation).
- Decision: inventory on ProductVariant; money as Int minor units; discount codes out of scope (YAGNI).
- Decision: second brief (visual identity) — no image-generation tool is available in this session. Logo system is
  produced as hand-built SVG with outlined text (opentype.js); banners as vector compositions; product photos are
  enhanced/reframed from the real originals. Photoreal generation remains a documented gap.

## 2026-12-09 — Phase 1: Audit (done)
- Working dir contained only `Related Material/` (24 files). Remote `baasit-abbas/Pak-Chemicals` exists and is empty.
- Every image, all 44 PDF pages and video frames inspected visually → `docs/architecture/ASSET_INVENTORY.md`.
- `scripts/assets/prepare_images.py` produces 70+ web assets in `public/images/` (originals untouched).
- Environment: Node 22.16, npm 11, Git 2.49 + GCM, Chrome installed, Docker daemon not running,
  PostgreSQL 18 service present (credentials unknown → not used). Created a dedicated cluster:
  `%LOCALAPPDATA%\pakbestcon\pgdata`, port 5544, user `pakbestcon`, DBs `pakbestcon` + `pakbestcon_test`.
- Ports 3000/3001 are used by unrelated processes → project dev server uses port 3100.
- Constraint: ~1.8 GB free RAM; OneDrive syncs the project folder → run heavy jobs one at a time.
- Failed approach: Read tool cannot render PDFs (no poppler) → used PyMuPDF to extract page images.
