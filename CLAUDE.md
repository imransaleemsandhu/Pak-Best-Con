# CLAUDE.md — PakBestCon.com engineering rules

Project: corporate multi-division e-commerce platform for PakBestCon (Next.js 16, TypeScript strict, Tailwind 4,
Prisma 7 / PostgreSQL). Architecture docs: `docs/architecture/`. Visual identity: `docs/visual/`.
Production: Vercel project `imransaleemsandhu/pak-best-con` (https://pak-best-con.vercel.app, functions in `hnd1`),
Supabase Postgres (Tokyo), Vercel Blob, Resend, Cloudflare Turnstile — see `docs/DEPLOYMENT.md`.

Work at principal-engineer level across architecture, security, design and testing: think independently, find the
missing requirement, challenge weak decisions, implement the better solution and verify it. No weak shortcuts.

## Working method
1. **Architect before implementing.** Update the relevant doc in `docs/architecture/` before structural changes.
2. **Inspect before changing.** Read the current files, Git state and running processes first.
3. **Task log:** `docs/work/TASKS.md` — latest entry first, never delete history.
4. **Checkpoint:** `docs/PROGRESS.md` — update after each milestone or failure (at least every ~15 minutes of
   substantial work) and always record the exact next action.
5. **Resume from facts:** on a new session, read `docs/PROGRESS.md`, `git log`, `git status` — not memory.
6. **Credentials stay outside Git.** `.env*` is ignored except `.env.example` (names + placeholders only).
7. **Record failed approaches** and what was learned in the task log.
8. **When an integration is blocked**, finish all independent work and document the blocker precisely.
9. **Verify before claiming completion.** Never mark untested functionality as complete. Report honestly.
10. **Fix defects when discovered.** Do not repeat already verified work without a reason.
11. **Continuous verification** after every major phase: run the relevant tests, read server/browser logs, verify
    database effects, responsive layouts and security, and fix regressions before continuing.
12. **Functional completeness:** no dead buttons, fake functionality, hardcoded production metrics or success messages
    the server did not confirm. If a metric cannot be computed from real data, omit it or label it unavailable.

## Resources & processes
- Check running Node/browser processes, listening ports and free memory before builds, servers or tests.
- Reuse a healthy dev server; never start duplicates; never kill processes you did not start.
- Run heavy jobs (build, e2e) one at a time; close browsers/test runners you started.
- The project database is a dedicated local cluster (see `docs/DEPLOYMENT.md#local-development`); do not touch
  other PostgreSQL instances on the machine. Start it DETACHED; it dies with the launching shell otherwise.
- Local `DATABASE_URL` always points at the local cluster, never at production. Production values live in
  `.env.vercel` (paste-into-Vercel file) and `SUPABASE_*` entries in `.env`.
- E2E: run against an isolated server (port 3200, `NEXT_DIST_DIR=.next-e2e`, `EMAIL_PROVIDER=outbox`,
  `E2E_RELAX_RATE_LIMITS=1`, Turnstile keys empty); Turnstile spec with `E2E_TURNSTILE=1` and Cloudflare test keys.
  Run `npm run test:e2e:cleanup` afterwards. Delete `.next-*` build dirs and revert `tsconfig.json` edits Next makes.
- Edit CRLF files with the Edit tool or a Node script that preserves line endings — `sed -i` in Git Bash rewrites them.

## Engineering principles
- SOLID, DRY, KISS, YAGNI; separation of concerns: UI → actions → services → Prisma. Components never import Prisma.
- Explicit types, shared Zod schemas in `src/lib/validation`, centralised authorization in
  `src/lib/auth/guards.ts` + `src/lib/permissions.ts`, consistent errors via `src/lib/errors.ts`.
- Minimise dependencies; justify each new one in the task log.
- Money in integer minor units only. Server recalculates every price. Never trust client totals or roles.
- Database integrity: migrations for every schema change, FK constraints, archive instead of deleting referenced rows.
- Security first: every admin page, server action and route calls a guard; test authorization and customer isolation.
- Measure performance (build output, Lighthouse/trace) before claiming improvements. Avoid N+1 queries, unbounded
  fetches (paginate on the server), oversized images and unnecessary client JavaScript.
- Use transactions when several writes must succeed together; add constraints and indexes with the schema change;
  never run destructive database operations without checking their impact (and environment) first.

## Security rules
- Never expose secrets (DB passwords, Supabase/Cloudflare tokens, Resend key, Turnstile secret, Blob token) in client
  bundles, `NEXT_PUBLIC_*`, HTML, API responses, error messages, logs or Git. Only the Turnstile *site* key is public.
- Never trust client-side authorization, prices, roles or CAPTCHA state; validate every sensitive operation on the server.
- Supabase: the app uses Prisma as table owner, never the Data API. Every `public` table keeps RLS enabled and the
  `anon`/`authenticated` roles have no privileges; `public` is not exposed through PostgREST. Every new table's
  migration must `ENABLE ROW LEVEL SECURITY`. Re-check after schema changes.
- Security-relevant rate limits use `rateLimitShared` (Postgres, works across serverless instances); in-memory
  `rateLimitLocal` only for low-risk endpoints.
- Public forms that create accounts, sessions, codes or messages verify a Turnstile token server-side
  (`src/lib/turnstile.ts`). Production refuses requests without a real secret — never disable it silently.
- Development conveniences (test accounts, `admin` username shortcuts, relaxed limits, outbox mail) must never be
  active in production; keep development and production configuration separate.

## UI quality gates (every UI change)
- Every interactive control follows the theme — selects, menus, popovers, dialogs, calendars, checkboxes, radios,
  sliders, file inputs, scrollbars, toasts, tables, pagination — in open and closed states.
- Keyboard: Tab order, visible focus, Escape, outside click; touch targets ≥ 44px.
- Find the root cause in the implementation; never attribute a defect to a visitor's device, browser, OS or settings
  without evidence. Every motion preference must leave content visible and usable.
- Never animate a transform on a clipping container whose children mount after it opens (e.g. the Radix
  NavigationMenu viewport): GPU compositing can show it blank. Animate the content; let the container only fade.
  Verify menus and overlays in a headed (GPU) browser from compositor frames — headless screenshots hide this class.
- Check 320, 360, 390, 430, 768, 1024, 1280, 1440, 1920, 2560 px: spacing, alignment, overflow, grids, images.
- One design system: tokens (type scale, colours, spacing, radius, shadows, motion, z-index) are central; never add
  ad-hoc font sizes, colours or shadows. Test small components functionally (open, close, select, keyboard, outside
  click, focus, positioning, overflow), not only by screenshot.
- Test critical flows in Chrome, Edge and Firefox (Safari/WebKit where available); semantic HTML, labels, contrast
  (WCAG 2.2 AA), visible focus, dialog focus management.
- Check images visually; a product only shows images of that product.
- `prefers-reduced-motion` gets gentler motion, not none (owner decision 2026-12-15: the OS setting is often off
  without the visitor choosing it, so animations must show on every device): fades instead of travel, smaller zoom.
- Re-test every affected customer and admin journey.

## Storefront design standards (see `docs/architecture/DESIGN_SYSTEM.md`)
- The visual reference is the owner-supplied "Luxe" theme in `pakbestcon-theme/` (git-ignored; storefront + `admin/`).
  Follow it faithfully; deviate only for accessibility, honest content or existing functionality, and record each
  deviation in DESIGN_SYSTEM.md. The admin follows the theme admin (ink sidebar, white active pill) with its own density.
- One typeface: Jost (self-hosted `@fontsource-variable/jost`, `--font-jost`). Headings 600 via
  `text-display`/`text-h1`–`text-h3`, `text-lead` for intros; eyebrows and buttons uppercase as in the theme.
  No ad-hoc font sizes outside the theme's values.
- Colours only from tokens: ink `#1A1A1A`, `tile` `#F6F6F4`, `line`, `coal` footer; theme orange `accent`
  `#D9480F` only for fills/large text and the text-safe `brand` `#C2410C` for small text (WCAG AA); `signal` on ink.
- Storefront photos and panels are square-cornered, controls 4px; shadows only on overlays and button hover lift;
  no gradients except a photo scrim.
- Product cards follow the theme .p-card anatomy (4:5 photo, one badge, wishlist + add bar on hover/focus, always
  reachable on touch; quick add only for one available priced variant). Missing photos use `ProductImageFallback`.
- Theme motion plays for every visitor. Under `prefers-reduced-motion` it is softened (opacity fades, no 36px rise,
  photo zoom 1.03 instead of 1.1, no lift). Moving content (marquees, hero autoplay) always has the site pause control
  (`html[data-motion="paused"]`, WCAG 2.2.2). Theme timings: reveal .9s, hero fade .8s / autoplay 6s, image zoom .8s.
- Theme sample content (invented figures, countdowns, newsletter, reviews, delivery promises) is never shipped:
  replace with settings/database facts or omit it.
- Editorial images come from `public/images/theme/` (prepared by `scripts/assets/prepare_theme_images.py`, registered
  in `src/config/theme-images.ts`); a product only shows photos of that product.
- Verify visually: screenshot changed pages at 1440 and 390 (plus the 10-width overflow sweep) and look at them.

## Content rules
- Never invent certifications, regulatory approvals, chemical properties/SDS, manufacturer identities, phone numbers,
  addresses or company registrations. Sample data is flagged (`isSampleData`) and labelled in the UI.
- The only authorised e-mail identity/contact on the website (contact address, admin account) is `pakbestcon@yahoo.com`.

## Catalogue: categories, brands & attributes (see `docs/architecture/DATABASE_DESIGN.md`)
- One system each: `Category` (tree via `parentId`), `Brand`, `BusinessDivision` (company). Every product has one
  category and one company, and optionally one brand. Never add parallel tables, hardcoded category lists or a second
  copy of a brand. Brand slugs are unique and `saveBrand` refuses a name that differs only in letter case.
- Root categories automatically feed the header Shop menu (up to 9), the mobile menu and the footer. Homepage circles and
  tabs show only categories with products and an image. A category or brand with no products shows "Products coming
  soon", never filler products.
- URLs: categories `/shop/<slug>`, brands `/brands/<slug>` (active brands only), products `/product/<slug>`. Listing filters
  are URL params (`?brand=`, `?division=`, `?q=`, `?min=`, `?max=`, `?stock=1`, `?sort=`, `?page=`) parsed by
  `parseCatalogParams` and applied in `buildProductWhere` (search also matches brand, category and company names).
- Product-type attributes are `ProductSpecification` label/value rows, not new columns. Admin label templates live in
  `src/config/product-attributes.ts`. They suggest labels only; values are typed by the owner and empty rows can't be saved.
- Owner decisions (2026-12-16): the category is named **Cosmetics** (slug `cosmetics`) on purpose and holds **Momin Esa**
  agricultural seeds (brand slug `momin-esa`, company Chemicals & Trading). Momin Esa is a separate brand from the denim
  brand **Momin Essa** (`momin-essa`). Do not rename, merge or "correct" either.
- Taxonomy rows that production needs ship as idempotent data migrations (insert only when the slug is free, never
  overwrite admin edits), mirrored in `prisma/seed-data.ts` for fresh databases.

## Sizing & customs rules (see `docs/architecture/SIZING_AND_CUSTOMS.md`)
- Every product shipped internationally needs a reviewed (VERIFIED) HS classification first; unverified order lines are
  flagged on the admin order page.
- Never invent HS codes or assign them from a product name; lookup suggestions (UK Trade Tariff) stay unverified until
  an administrator approves them with a recorded source. No duty/tax figures from invented rates.
- The 6-digit HS code is stored separately from national tariff codes (one row per country, `CountryTariffCode`);
  never assume a country's 8–10 digit code applies to another country.
- Size conversions come only from approved, category-specific size charts — no formulas or universal tables. Never
  apply footwear conversions to clothing, or men's charts to women's or children's products (enforced by validation).
- Store measurements in millimetres, separately from regional size labels; labels are display only.
- Each size is its own variant with independent SKU, price, stock and active flag; stock is reserved per variant.
- Order items keep a snapshot of the size (all labels, measurements, chart) and customs data purchased; chart or
  classification edits never change past orders. Never identify a variant by its displayed label.
- Every new table gets RLS enabled and no `anon`/`authenticated` privileges in its migration, covered by a test.
- Never run `npm run db:seed` against a database holding real admin edits: it upserts catalogue rows and overwrites
  them. Ship data changes as idempotent migrations.

## Git
- Identity: `Basit Abbas <syedbasitabbas7@gmail.com>` (verify `git config user.email` before committing).
- No AI/tool attribution or Co-Authored-By footers in commits, code, docs or site content.
- Branch `main`; never force-push without inspecting the remote first. Review the diff for secrets before each commit.
- **Ship without asking (owner decision 2026-12-16):** when new work is finished and verified (tests, build, checks
  above all pass), commit it, push to `main` and deploy — do not ask for permission first. Pushing `main` deploys
  production on Vercel, and the Production build applies pending migrations (`prisma migrate deploy`); apply new
  migrations to the local databases as well. Then verify production read-only (pages 200, migration applied, no
  errors) and record the commit and deployment in `docs/PROGRESS.md`. Work that is unverified or failing is not
  shipped — fix it first, or report the blocker.
