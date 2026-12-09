# CLAUDE.md — PakBestCon.com engineering rules

Project: corporate multi-division e-commerce platform for PakBestCon (Next.js 16, TypeScript strict, Tailwind 4,
Prisma 7 / PostgreSQL). Architecture docs: `docs/architecture/`. Visual identity: `docs/visual/`.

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

## Resources & processes
- Check running Node/browser processes, listening ports and free memory before builds, servers or tests.
- Reuse a healthy dev server; never start duplicates; never kill processes you did not start.
- Run heavy jobs (build, e2e) one at a time; close browsers/test runners you started.
- The project database is a dedicated local cluster (see `docs/DEPLOYMENT.md#local-development`); do not touch
  other PostgreSQL instances on the machine.

## Engineering principles
- SOLID, DRY, KISS, YAGNI; separation of concerns: UI → actions → services → Prisma. Components never import Prisma.
- Explicit types, shared Zod schemas in `src/lib/validation`, centralised authorization in
  `src/lib/auth/guards.ts` + `src/lib/permissions.ts`, consistent errors via `src/lib/errors.ts`.
- Minimise dependencies; justify each new one in the task log.
- Money in integer minor units only. Server recalculates every price. Never trust client totals or roles.
- Database integrity: migrations for every schema change, FK constraints, archive instead of deleting referenced rows.
- Security first: every admin page, server action and route calls a guard; test authorization and customer isolation.
- Measure performance (build output, Lighthouse/trace) before claiming improvements.

## UI quality gates (every UI change)
- Every interactive control follows the theme — selects, menus, popovers, dialogs, calendars, checkboxes, radios,
  sliders, file inputs, scrollbars, toasts, tables, pagination — in open and closed states.
- Keyboard: Tab order, visible focus, Escape, outside click; touch targets ≥ 44px.
- Check 320, 360, 390, 430, 768, 1024, 1280, 1440, 1920, 2560 px: spacing, alignment, overflow, grids, images.
- Check images visually; a product only shows images of that product.
- Respect `prefers-reduced-motion`.
- Re-test every affected customer and admin journey.

## Content rules
- Never invent certifications, regulatory approvals, chemical properties/SDS, manufacturer identities, phone numbers,
  addresses or company registrations. Sample data is flagged (`isSampleData`) and labelled in the UI.
- The only authorised e-mail identity/contact on the website (contact address, admin account) is `pakbestcon@yahoo.com`.

## Git
- Identity: `Basit Abbas <syedbasitabbas7@gmail.com>` (verify `git config user.email` before committing).
- No AI/tool attribution or Co-Authored-By footers in commits, code, docs or site content.
- Branch `main`; never force-push without inspecting the remote first. Review the diff for secrets before each commit.
