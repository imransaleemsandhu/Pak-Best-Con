# Route Map

## Storefront (public)
| Route | Purpose |
|---|---|
| `/` | Corporate homepage |
| `/about` | Group profile |
| `/divisions` | All seven divisions |
| `/divisions/[slug]` | Division page (identity, categories, featured products, enquiry, related divisions) |
| `/shop` | All products — search `?q=`, `?sort=`, `?category=`, `?division=`, `?min=`, `?max=`, `?stock=in`, `?page=` |
| `/shop/[category]` | Category listing (`chemicals`, `padel`, `shoes`, and every other category slug) |
| `/product/[slug]` | Product detail |
| `/cart` | Full cart |
| `/checkout` | Checkout (guest or signed-in) |
| `/order/[orderNumber]?token=` | Order confirmation / guest order view (token-protected) |
| `/contact` | Contact & quotation form |
| `/privacy`, `/terms` | Draft policies (flagged for business review) |
| `/sitemap.xml`, `/robots.txt` | SEO |

## Customer auth & account
`/login`, `/register`, `/forgot-password`, `/reset-password?token=`, `/account`, `/account/orders`,
`/account/orders/[orderNumber]`, `/account/addresses`, `/account/favourites`, `/account/profile`.
(`/verify-email` omitted: no e-mail provider configured yet — documented.)

## Admin (server-side role checks on every page/action/route)
`/admin/login`, `/admin`, `/admin/products`, `/admin/products/new`, `/admin/products/[id]`, `/admin/categories`,
`/admin/brands`, `/admin/orders`, `/admin/orders/[id]`, `/admin/customers`, `/admin/customers/[id]`,
`/admin/inventory`, `/admin/enquiries`, `/admin/media`, `/admin/content`, `/admin/divisions` (company pages), `/admin/settings`,
`/admin/profile`. Detail pages: `/admin/products/new`, `/admin/products/[id]`, `/admin/orders/[id]`, `/admin/customers/[id]`.

## API route handlers
| Route | Method | Auth |
|---|---|---|
| `/api/search?q=` | GET | public, rate-limited |
| `/api/cart` | GET | cart cookie |
| `/api/whatsapp/track` | POST | public, rate-limited, origin-checked |
| `/api/admin/orders/export` | GET (CSV) | staff `orders:read` |
| `/uploads/[...key]` | GET | public (local driver only) |

Image uploads use guarded Server Actions (`uploadProductImagesAction`, `replaceProductImageAction`,
`uploadStandaloneImageAction`; permission `media:write`), one file per request (≤ 5 MB, signature-checked, re-encoded).

Mutations otherwise use Server Actions (built-in origin check) with Zod validation and explicit guards.
