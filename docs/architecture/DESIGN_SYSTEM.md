# Design System

Direction: **bright, premium, futuristic corporate commerce** — white and soft-neutral canvases, cobalt blue as the
primary, deep navy for type, measured accents per division, large real product imagery, editorial layouts.
No blanket gradients, no heavy glassmorphism, no dashboard-template look.

All tokens are CSS variables in `src/app/globals.css` (`@theme` for Tailwind 4). Components use tokens only.
Brand rationale and logo rules: `docs/visual/BRAND_IDENTITY.md`.

## Colour
| Token | Value | Use |
|---|---|---|
| `--color-ink` | `#0A1633` | Headings, primary text |
| `--color-ink-soft` | `#3A4766` | Body text |
| `--color-muted` | `#6B7691` | Secondary text |
| `--color-canvas` | `#FFFFFF` | Page |
| `--color-mist` | `#F4F7FC` | Section alternation |
| `--color-cloud` | `#E8EEF8` | Subtle fills |
| `--color-line` | `#DCE3EF` | Borders |
| `--color-brand` | `#1F4FE0` | Primary actions, links |
| `--color-brand-strong` | `#1238B0` | Hover/pressed |
| `--color-brand-soft` | `#E7EEFF` | Tinted surfaces |
| `--color-signal` | `#F2A900` | Heritage amber accent (from original logo) — highlights only |
| `--color-success` | `#0F8A5F` · `--color-warning` `#B86E00` · `--color-danger` `#C8283B` | States |
| `--color-whatsapp` | `#1FAF5A` | WhatsApp actions only |

Division accents: Surgical `#0E7C86`, Chemicals & Trading `#1F4FE0`, Rizeem Agri `#2E8B3E`, Maroosh `#5B4BDB`,
Momin Essa Denim `#2F5D8C`, Business Consultant `#B7791F`, FS Leather `#9A4A22`.

Contrast: ink on canvas 16:1; brand on white 6.1:1 (AA for text); white on brand 6.1:1.

## Typography
- Display: **Sora** (600/700) — geometric, technical, futuristic without gimmick.
- Text/UI: **Inter** (400/500/600), tabular numerals for prices and tables.
- Scale (fluid `clamp`): display 2.5→4.25rem, h1 2→3rem, h2 1.6→2.25rem, h3 1.25→1.5rem, body 1rem/1.65, small .875rem, micro .75rem uppercase tracking .08em for eyebrows.

## Spacing, layout, radii, shadows
- 4px base scale (Tailwind default). Section padding `py-16 md:py-24`.
- Containers: `--container-page` 1280px (max 1440 on ≥1920 via `container-wide`), text measure 68ch, gutters 16/24/32px.
- Radii: `--radius-sm` 8px (inputs, chips), `--radius-md` 12px (buttons), `--radius-lg` 18px (cards), `--radius-xl` 28px (feature panels), full for pills.
- Shadows: `--shadow-xs` hairline, `--shadow-card` `0 1px 2px rgb(10 22 51/.04), 0 8px 24px -12px rgb(10 22 51/.12)`, `--shadow-pop` for menus/dialogs.
- Breakpoints: Tailwind defaults (sm 640, md 768, lg 1024, xl 1280, 2xl 1536) + `3xl` 1920. Verified widths: 320–2560.

## Controls
Buttons: sizes sm 36px / md 44px / lg 52px; variants primary, secondary (outline), ghost, whatsapp, danger.
Inputs: 44px height, 8px radius, 1px line border, brand focus ring (`--ring` 3px brand/30%).
All native controls are replaced or themed: Radix Select, Checkbox, RadioGroup, Slider, Dialog, AlertDialog,
DropdownMenu, Popover, Tooltip, Toast, Tabs; native date inputs themed via `color-scheme` + accent; number steppers
use a custom QuantityInput; file upload uses a styled dropzone; scrollbars themed (thin, cloud/brand thumb).
Focus: always visible `outline` ring; Escape closes overlays; outside-click closes popovers/menus; touch targets ≥44px.

## Motion
Durations: 120ms (hover), 200ms (overlays), 320ms (drawers). Easing `cubic-bezier(.2,.8,.2,1)`.
`prefers-reduced-motion: reduce` disables transforms/animations globally.

## Z-index
base 0 · sticky header 40 · drawer/overlay 50 · dialog 60 · popover/menu 70 · toast 80 · tooltip 90.

## Imagery
Real product photos in consistent frames: product cards 1:1 on `mist` background with `object-contain`; gallery 1:1;
category tiles 4:5; banners 16:6 desktop / 4:5 mobile. Images without supplied photography use generated brand
panels (vector), never borrowed stock.
