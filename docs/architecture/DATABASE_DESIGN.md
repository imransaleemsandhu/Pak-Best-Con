# Database Design

PostgreSQL, Prisma schema at `prisma/schema.prisma` (source of truth). Money is stored as **integer minor units
(paisa)** in `Int` columns; no floating point anywhere. Timestamps are `timestamptz` (UTC). IDs are `cuid`.

## Entities

| Model | Purpose | Key constraints |
|---|---|---|
| `User` | Customers and staff | `email` unique (lower-cased), `role`, `status`, `failedLoginCount`, `lockedUntil` |
| `Session` | Opaque sessions | `tokenHash` unique, `kind` (CUSTOMER/ADMIN), `expiresAt` index, FK user cascade |
| `PasswordResetToken` | Reset flow | `tokenHash` unique, `usedAt`, `expiresAt` |
| `CustomerProfile` | Phone, WhatsApp, marketing opt-in | 1:1 user |
| `Address` | Saved addresses | FK user cascade, `isDefault` |
| `BusinessDivision` | 7 divisions | `slug` unique, `accentColor`, `sortOrder`, `isActive` |
| `Brand` | House/product brands | `slug` unique, optional division |
| `Category` | Tree (self relation `parentId`) | `slug` unique, `sortOrder`, `isActive`, SEO fields, optional image |
| `Product` | Catalogue item | `slug` unique, `status` (DRAFT/ACTIVE/ARCHIVED), `isFeatured`, `isSampleData`, FKs category/division/brand (restrict) |
| `ProductVariant` | Purchasable unit: SKU, price, stock | `sku` unique, `priceMinor?`, `compareAtMinor?`, `stockQuantity ≥ 0` (CHECK), `lowStockThreshold`, `trackInventory`, `options` JSON (e.g. `{size:"42"}`) |
| `ProductSpecification` | Label/value rows | FK product cascade, `sortOrder` |
| `MediaAsset` | Any stored file | `storageKey` unique, `driver`, mime, bytes, width, height |
| `ProductImage` | Ordered product gallery | (`productId`,`position`), FK media restrict |
| `InventoryMovement` | Stock ledger | FK variant, `delta`, `reason`, `reference`, `actorId?` |
| `Cart` / `CartItem` | Guest (cookie token hash) or user cart | `Cart.tokenHash` unique, `Cart.userId` unique; (`cartId`,`variantId`) unique |
| `Favourite` | User wishlist | (`userId`,`productId`) unique |
| `Order` | Immutable header + snapshot of customer/address | `orderNumber` unique, `idempotencyKey` unique, `accessTokenHash` (guest view), `status`, totals in minor units |
| `OrderItem` | Snapshot lines | `productName`, `sku`, `variantLabel`, `unitPriceMinor`, `quantity`, `lineTotalMinor`; `variantId` FK SET NULL |
| `OrderStatusHistory` | Status audit | FK order cascade, `fromStatus`, `toStatus`, `note`, `actorId?` |
| `Payment` | Payment records | `method` (COD/BANK_TRANSFER/QUOTE), `status` (PENDING/PAID/FAILED/REFUNDED), `amountMinor`, `reference` |
| `Enquiry` | Contact, product, quote, division, WhatsApp | `type`, `channel`, `status` (NEW/CONTACTED/QUOTED/CONVERTED/CLOSED), optional product/division FKs |
| `SiteSetting` | Key/JSON value content & config | `key` unique |
| `AuditLog` | Sensitive admin operations | actor, action, entity, entityId, JSON diff, ip |

Discount codes are **not implemented** (YAGNI; sale prices via `compareAtMinor` cover current needs).
Inventory lives on `ProductVariant` rather than a separate `Inventory` table: one row per sellable unit removes a
join and a consistency risk.

## Relationships (summary)

```
User 1─* Session, Address, Favourite, Order(optional), AuditLog
User 1─1 CustomerProfile, Cart
BusinessDivision 1─* Product, Brand, Enquiry
Category 1─* Category (children), Product
Product 1─* ProductVariant, ProductImage, ProductSpecification, Favourite
ProductVariant 1─* CartItem, OrderItem(SET NULL), InventoryMovement
Order 1─* OrderItem, OrderStatusHistory, Payment
```

## Indexes

Product(status, categoryId), Product(divisionId), Product(isFeatured), trigram GIN on `Product.name` and
`ProductVariant.sku` for search (raw SQL in migration, `pg_trgm`), Order(status, createdAt), Order(userId),
Enquiry(status, createdAt), Session(expiresAt), InventoryMovement(variantId, createdAt).

## Integrity rules

- `onDelete: Restrict` from Product → Category/Division to prevent orphaning; categories with products cannot be deleted.
- Order items never cascade from products; products with orders are archived instead of deleted.
- CHECK constraints: `stockQuantity >= 0`, `quantity > 0`, money columns `>= 0`.
- Order totals limited to PKR 20,000,000 per order (Int range safety); larger orders go through quotation.
