import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * Sizing + customs against the dedicated test database (TEST_DATABASE_URL): chart lifecycle and approval, product
 * variant ↔ chart rules, cart size display, order snapshots that survive chart edits, per-size stock under concurrency,
 * customs classification lifecycle and order snapshot, database CHECK constraints, RLS, and the footwear migration.
 */
const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("sizing & customs integration", async () => {
  const { db } = await import("@/lib/db");
  const { sizeChartInputSchema } = await import("@/lib/validation/sizing");
  const { productInputSchema } = await import("@/lib/validation/admin");
  const { customsInputSchema } = await import("@/lib/validation/customs");
  const { checkoutSchema } = await import("@/lib/validation/commerce");
  const charts = await import("@/services/admin/size-charts");
  const { createProduct, updateProduct } = await import("@/services/admin/products");
  const customs = await import("@/services/admin/customs");
  const { loadCart } = await import("@/services/cart");
  const { placeOrder } = await import("@/services/checkout");
  const { getProductBySlug } = await import("@/services/catalog/queries");
  const legacy = await import("@/lib/sizing/legacy");

  const tag = randomUUID().slice(0, 8);
  const commerce = { deliveryFeeMinor: 0, freeDeliveryThresholdMinor: null, deliveryFeeIsSample: false, codEnabled: true, bankTransferEnabled: true, quoteEnabled: true, bankTransferInstructions: "" };
  const ids = { division: "", category: "", admin: "", chart: "", product: "", legacyProduct: "" };
  const rows: Record<string, string> = {};
  const createdCharts: string[] = [];

  const chartInput = (over: Record<string, unknown> = {}) =>
    sizeChartInputSchema.parse({
      name: `IT men's shirts ${tag}`,
      category: "CLOTHING",
      audience: "MEN",
      systems: ["INT", "UK", "US"],
      primarySystem: "INT",
      measurementKeys: ["chest"],
      source: "Integration test fixture",
      unit: "cm",
      rows: [
        { labels: { INT: "S", UK: "36", US: "36" }, measurements: { chest: "91-96" } },
        { labels: { INT: "M", UK: "38–40", US: "38–40" }, measurements: { chest: "97-102" } },
        { labels: { INT: "L", UK: "42", US: "42" }, measurements: { chest: "103-108" } },
      ],
      ...over,
    });
  const checkout = (email = "size@example.com") =>
    checkoutSchema.parse({ idempotencyKey: randomUUID(), customerName: "Size Buyer", email, phone: "03001234567", address: { line1: "1 Test Road", city: "Lahore", province: "Punjab" }, deliveryMethod: "STANDARD", paymentMethod: "COD" });
  async function cartWith(variantId: string, quantity: number, sizeSystem: "INT" | "UK" | "US" | "JP" | null = null) {
    const cart = await db.cart.create({ data: { tokenHash: randomUUID().replace(/-/g, "") } });
    await db.cartItem.create({ data: { cartId: cart.id, variantId, quantity, sizeSystem } });
    return cart.id;
  }
  const variantFor = async (size: string) => db.productVariant.findFirstOrThrow({ where: { productId: ids.product, sizeChartRowId: rows[size] } });

  beforeAll(async () => {
    ids.division = (await db.businessDivision.create({ data: { slug: `it-sz-div-${tag}`, name: "IT Sizing", shortName: "ITS", tagline: "t", description: "d", accentColor: "#1f4fe0" } })).id;
    ids.category = (await db.category.create({ data: { slug: `it-sz-cat-${tag}`, name: "IT Sizing Category" } })).id;
    ids.admin = (await db.user.create({ data: { email: `it-sz-${tag}@example.com`, name: "IT Admin", passwordHash: "x", role: "ADMIN" } })).id;
  });

  afterAll(async () => {
    const productIds = [ids.product, ids.legacyProduct].filter(Boolean);
    const orders = await db.order.findMany({ where: { items: { some: { productId: { in: productIds } } } }, select: { id: true } });
    await db.order.deleteMany({ where: { id: { in: orders.map((o) => o.id) } } });
    await db.cart.deleteMany({ where: { items: { some: { variant: { productId: { in: productIds } } } } } });
    await db.product.deleteMany({ where: { id: { in: productIds } } });
    await db.sizeChart.deleteMany({ where: { id: { in: createdCharts } } });
    // The legacy chart has a fixed id; remove it only if nothing else uses it.
    const legacyChart = await db.sizeChart.findUnique({ where: { id: "szc_legacy_mens_footwear" }, select: { _count: { select: { products: true } } } });
    if (legacyChart && legacyChart._count.products === 0 && !(await db.productVariant.count({ where: { sizeChartRow: { chartId: "szc_legacy_mens_footwear" } } }))) {
      await db.sizeChart.delete({ where: { id: "szc_legacy_mens_footwear" } });
    }
    await db.auditLog.deleteMany({ where: { actorId: ids.admin } });
    await db.category.deleteMany({ where: { id: ids.category } });
    await db.businessDivision.deleteMany({ where: { id: ids.division } });
    await db.user.deleteMany({ where: { id: ids.admin } });
    await db.$disconnect();
  });

  it("creates charts as drafts, approves them, and returns an edited approved chart to draft", async () => {
    ids.chart = await charts.createSizeChart(chartInput(), ids.admin);
    createdCharts.push(ids.chart);
    const created = await charts.getSizeChart(ids.chart);
    expect(created?.status).toBe("DRAFT");
    expect(created?.rows[1]?.measurements.chest).toEqual({ minMm: 970, maxMm: 1020 });
    for (const r of created!.rows) rows[r.labels.INT!] = r.id;

    await charts.approveSizeChart(ids.chart, ids.admin);
    expect((await db.sizeChart.findUniqueOrThrow({ where: { id: ids.chart } })).status).toBe("APPROVED");

    // Saving identical content keeps the approval.
    const same = chartInput({ rows: created!.rows.map((r) => ({ id: r.id, labels: r.labels, measurements: { chest: `${r.measurements.chest!.minMm / 10}-${r.measurements.chest!.maxMm / 10}` } })) });
    expect((await charts.updateSizeChart(ids.chart, same, ids.admin)).status).toBe("APPROVED");

    // Any visible change → draft until re-approved.
    const changed = chartInput({ source: "Integration test fixture v2", rows: same.rows.map((r) => ({ id: r.id, labels: r.labels, measurements: { chest: `${r.measurements.chest!.minMm / 10}-${r.measurements.chest!.maxMm / 10}` } })) });
    expect((await charts.updateSizeChart(ids.chart, changed, ids.admin)).status).toBe("DRAFT");
    await charts.approveSizeChart(ids.chart, ids.admin);
  });

  it("refuses approval without a source", async () => {
    const id = await charts.createSizeChart(chartInput({ name: `IT no source ${tag}`, source: "" }), ids.admin);
    createdCharts.push(id);
    await expect(charts.approveSizeChart(id, ids.admin)).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("creates a sized product whose variants are rows of its chart, each with its own SKU, stock and price", async () => {
    const variant = (size: string, price: string, stock: number) => ({ sku: `IT-${tag}-${size}`.toUpperCase(), label: `INT ${size}`, options: [{ key: "colour", value: "Navy" }], price, compareAt: "", trackInventory: true, lowStockThreshold: 1, initialStock: stock, isActive: true, sizeChartRowId: rows[size] });
    const input = productInputSchema.parse({
      name: "IT Sized Shirt", slug: `it-sized-shirt-${tag}`, shortDescription: "s", description: "", status: "ACTIVE", categoryId: ids.category, divisionId: ids.division,
      sizeChartId: ids.chart, sizeSystems: ["INT", "UK", "US"],
      variants: [variant("S", "1000", 3), variant("M", "1000", 1), variant("L", "1200", 0)],
    });
    ids.product = await createProduct(input, ids.admin);
    const vs = await db.productVariant.findMany({ where: { productId: ids.product }, orderBy: { sortOrder: "asc" } });
    expect(vs.map((v) => [v.sizeChartRowId, v.stockQuantity, v.priceMinor])).toEqual([
      [rows.S, 3, 100000],
      [rows.M, 1, 100000],
      [rows.L, 0, 120000],
    ]);

    // A size from another chart, a duplicate size, or a "size" attribute is refused.
    const other = await charts.createSizeChart(chartInput({ name: `IT other ${tag}` }), ids.admin);
    createdCharts.push(other);
    const otherRow = (await charts.getSizeChart(other))!.rows[0]!.id;
    const bad = (variants: unknown[]) => productInputSchema.parse({ ...input, slug: `it-bad-${tag}-${randomUUID().slice(0, 4)}`, variants });
    await expect(createProduct(bad([{ ...variant("S", "1", 0), sku: `X1-${tag}`, sizeChartRowId: otherRow }]), ids.admin)).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(createProduct(bad([{ ...variant("S", "1", 0), sku: `X2-${tag}` }, { ...variant("S", "1", 0), sku: `X3-${tag}` }]), ids.admin)).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(createProduct(bad([{ ...variant("S", "1", 0), sku: `X4-${tag}`, options: [{ key: "Size", value: "S" }] }]), ids.admin)).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("edits variants without touching stock and protects chart rows that variants use", async () => {
    const vs = await db.productVariant.findMany({ where: { productId: ids.product }, orderBy: { sortOrder: "asc" } });
    const input = productInputSchema.parse({
      name: "IT Sized Shirt", slug: `it-sized-shirt-${tag}`, shortDescription: "s", description: "", status: "ACTIVE", categoryId: ids.category, divisionId: ids.division,
      sizeChartId: ids.chart, sizeSystems: [],
      variants: vs.map((v) => ({ id: v.id, sku: v.sku, label: v.label, options: [{ key: "colour", value: "Navy" }], price: v.sku.endsWith("-L") ? "1250" : "1000", compareAt: "", trackInventory: true, lowStockThreshold: 1, initialStock: 99, isActive: true, sizeChartRowId: v.sizeChartRowId })),
    });
    await updateProduct(ids.product, input, ids.admin);
    const after = await db.productVariant.findMany({ where: { productId: ids.product }, orderBy: { sortOrder: "asc" } });
    expect(after.map((v) => v.stockQuantity)).toEqual([3, 1, 0]);
    expect(after[2]!.priceMinor).toBe(125000);

    const chart = (await charts.getSizeChart(ids.chart))!;
    const withoutS = chartInput({ rows: chart.rows.filter((r) => r.id !== rows.S).map((r) => ({ id: r.id, labels: r.labels, measurements: {} })) });
    await expect(charts.updateSizeChart(ids.chart, withoutS, ids.admin)).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(charts.deleteSizeChart(ids.chart, ids.admin)).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(charts.setSizeChartArchived(ids.chart, true, ids.admin)).rejects.toMatchObject({ code: "CONFLICT" });
    // A product offering UK sizes blocks removing UK from the chart.
    await db.product.update({ where: { id: ids.product }, data: { sizeSystems: ["INT", "UK"] } });
    await expect(charts.updateSizeChart(ids.chart, chartInput({ systems: ["INT", "US"], rows: chart.rows.map((r) => ({ id: r.id, labels: { INT: r.labels.INT, US: r.labels.US }, measurements: {} })) }), ids.admin)).rejects.toMatchObject({ code: "CONFLICT" });
    await db.product.update({ where: { id: ids.product }, data: { sizeSystems: [] } });
  });

  it("serves the storefront only purchasable data, and conversions only from an approved chart", async () => {
    const view = await getProductBySlug(`it-sized-shirt-${tag}`);
    expect(view?.sizing?.approved).toBe(true);
    expect(view?.sizing?.systems).toEqual(["INT", "UK", "US"]);
    expect(view?.sizing?.rows.map((r) => r.labels.UK)).toEqual(["36", "38–40", "42"]);
    const l = view!.variants.find((v) => v.sizeRowId === rows.L)!;
    expect(l.available).toBe(false); // out of stock

    await db.sizeChart.update({ where: { id: ids.chart }, data: { status: "DRAFT", approvedAt: null } });
    const draft = await getProductBySlug(`it-sized-shirt-${tag}`);
    expect(draft?.sizing?.systems).toEqual(["INT"]);
    expect(draft?.sizing?.rows[0]?.labels).toEqual({ INT: "S" });
    expect(draft?.sizing?.measurementKeys).toEqual([]);
    await charts.approveSizeChart(ids.chart, ids.admin);
  });

  it("shows the cart line in the shopper's system and falls back when that system is not offered", async () => {
    const m = await variantFor("M");
    const uk = await loadCart(await cartWith(m.id, 1, "UK"));
    expect(uk.lines[0]!.size).toMatchObject({ selected: "UK 38–40", equivalents: "INT M · US 38–40" });
    expect(uk.lines[0]!.variants.map((v) => v.label)).toEqual(["UK 36", "UK 38–40", "UK 42"]);
    const jp = await loadCart(await cartWith(m.id, 1, "JP"));
    expect(jp.lines[0]!.size?.selected).toBe("INT M");
  });

  it("snapshots the purchased size on the order, reduces stock on that size only, and ignores later chart edits", async () => {
    const s = await variantFor("S");
    const m = await variantFor("M");
    const placed = await placeOrder({ cartId: await cartWith(s.id, 2, "UK"), userId: null, data: checkout(), commerce });
    const item = await db.orderItem.findFirstOrThrow({ where: { orderId: placed.orderId } });
    expect(item).toMatchObject({ variantId: s.id, sizeSystem: "UK", sizeLabel: "36", sku: s.sku, unitPriceMinor: 100000, quantity: 2 });
    expect(item.sizeSnapshot).toMatchObject({ v: 1, chartId: ids.chart, rowId: rows.S, labels: { INT: "S", UK: "36", US: "36" }, measurementsMm: { chest: [910, 960] }, selectedSystem: "UK" });
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: s.id } })).stockQuantity).toBe(1);
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: m.id } })).stockQuantity).toBe(1);

    await db.sizeChartLabel.update({ where: { rowId_system: { rowId: rows.S!, system: "UK" } }, data: { label: "34" } });
    const again = await db.orderItem.findFirstOrThrow({ where: { id: item.id } });
    expect(again.sizeLabel).toBe("36");
    expect((again.sizeSnapshot as { labels: { UK: string } }).labels.UK).toBe("36");
    await db.sizeChartLabel.update({ where: { rowId_system: { rowId: rows.S!, system: "UK" } }, data: { label: "36" } });
  });

  it("never oversells a size: two simultaneous checkouts for the last M → exactly one succeeds", async () => {
    const m = await variantFor("M");
    expect(m.stockQuantity).toBe(1);
    const results = await Promise.allSettled([
      placeOrder({ cartId: await cartWith(m.id, 1, "INT"), userId: null, data: checkout("a@example.com"), commerce }),
      placeOrder({ cartId: await cartWith(m.id, 1, "US"), userId: null, data: checkout("b@example.com"), commerce }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: m.id } })).stockQuantity).toBe(0);
    // The out-of-stock size cannot be checked out.
    await expect(placeOrder({ cartId: await cartWith(m.id, 1), userId: null, data: checkout("c@example.com"), commerce })).rejects.toMatchObject({ code: "OUT_OF_STOCK" });
  });

  it("runs the customs lifecycle: pending → verified, edits reopen review, approval needs complete data", async () => {
    const data = (over: Record<string, unknown> = {}) => customsInputSchema.parse({ hsCode: "6205.20", customsDescription: "Men's cotton shirts, woven", originCountry: "PK", materialComposition: "100% cotton", tariffCodes: [{ countryCode: "GB", code: "6205200000" }], ...over });

    expect((await customs.saveCustoms(ids.product, data({ source: null }), ids.admin)).status).toBe("PENDING_REVIEW");
    await expect(customs.approveCustoms(ids.product, ids.admin)).rejects.toMatchObject({ code: "VALIDATION" });

    await customs.saveCustoms(ids.product, data({ source: "Integration fixture" }), ids.admin);
    await customs.approveCustoms(ids.product, ids.admin);
    const verified = await db.productCustomsClassification.findUniqueOrThrow({ where: { productId: ids.product }, include: { tariffCodes: true } });
    expect(verified).toMatchObject({ status: "VERIFIED", hsCode: "620520", verifiedById: ids.admin });
    expect(verified.tariffCodes[0]).toMatchObject({ countryCode: "GB", code: "6205200000", status: "VERIFIED" });

    // Unchanged save keeps the verification; a changed tariff line reopens review.
    expect((await customs.saveCustoms(ids.product, data({ source: "Integration fixture" }), ids.admin)).status).toBe("VERIFIED");
    expect((await customs.saveCustoms(ids.product, data({ source: "Integration fixture", tariffCodes: [{ countryCode: "GB", code: "6205200000" }, { countryCode: "PK", code: "62052000" }] }), ids.admin)).status).toBe("PENDING_REVIEW");
    await customs.approveCustoms(ids.product, ids.admin);

    // Order lines copy the classification at purchase.
    const s = await variantFor("S");
    const placed = await placeOrder({ cartId: await cartWith(s.id, 1), userId: null, data: checkout(), commerce });
    const item = await db.orderItem.findFirstOrThrow({ where: { orderId: placed.orderId } });
    expect(item).toMatchObject({ hsCode: "620520", originCountry: "PK", customsDescription: "Men's cotton shirts, woven", materialComposition: "100% cotton", customsStatus: "VERIFIED" });

    // Reclassifying later does not rewrite that order line.
    await customs.saveCustoms(ids.product, data({ hsCode: "6205.90", source: "x", tariffCodes: [] }), ids.admin);
    expect((await db.orderItem.findUniqueOrThrow({ where: { id: item.id } })).hsCode).toBe("620520");

    await customs.markCustomsNotApplicable(ids.product, ids.admin);
    expect((await db.productCustomsClassification.findUniqueOrThrow({ where: { productId: ids.product } })).status).toBe("NOT_APPLICABLE");
  });

  it("enforces formats in the database too (defence in depth)", async () => {
    await expect(db.productCustomsClassification.update({ where: { productId: ids.product }, data: { hsCode: "6205" } })).rejects.toThrow();
    await expect(db.productCustomsClassification.update({ where: { productId: ids.product }, data: { originCountry: "Pakistan" } })).rejects.toThrow();
    await expect(db.sizeChartMeasurement.create({ data: { rowId: rows.S!, key: "waist", minMm: 900, maxMm: 800 } })).rejects.toThrow();
    await expect(db.sizeChart.update({ where: { id: ids.chart }, data: { primarySystem: "JP" } })).rejects.toThrow();
    await expect(db.sizeChartRow.delete({ where: { id: rows.S! } })).rejects.toThrow(); // FK RESTRICT: a variant is this size
  });

  it("keeps row level security on for every application table, including the new ones", async () => {
    const tables = await db.$queryRaw<{ relname: string; rls: boolean }[]>`
      SELECT c.relname, c.relrowsecurity AS rls FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname <> '_prisma_migrations'`;
    for (const t of ["SizeChart", "SizeChartRow", "SizeChartLabel", "SizeChartMeasurement", "ProductCustomsClassification", "CountryTariffCode"]) {
      expect(tables.map((x) => x.relname)).toContain(t);
    }
    expect(tables.filter((t) => !t.rls).map((t) => t.relname)).toEqual([]);
    // Where Supabase's API roles exist (production), they hold no privileges on any table.
    const grants = await db.$queryRaw<{ n: bigint }[]>`
      SELECT count(*) AS n FROM information_schema.role_table_grants WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated')`;
    expect(Number(grants[0]!.n)).toBe(0);
  });

  it("converts legacy EU footwear exactly as the old formula did (data migration)", async () => {
    const product = await db.product.create({
      data: { slug: `it-legacy-shoe-${tag}`, name: "IT Legacy Shoe", shortDescription: "s", description: "d", status: "ACTIVE", categoryId: ids.category, divisionId: ids.division, variantLabel: "Size (EU)" },
    });
    ids.legacyProduct = product.id;
    const sizes = ["38", "39", "40", "41", "42", "43", "44", "45", "46"];
    for (const [i, s] of sizes.entries()) {
      await db.productVariant.create({ data: { productId: product.id, sku: `IT-LEG-${tag}-${s}`.toUpperCase(), label: `EU ${s}`, options: { size: s }, priceMinor: 100, stockQuantity: 1, sortOrder: i } });
    }
    const sql = readFileSync(path.join(process.cwd(), "prisma/migrations/20261214100800_footwear_size_chart/migration.sql"), "utf8");
    await db.$executeRawUnsafe(sql);
    await db.$executeRawUnsafe(sql); // idempotent

    const p = await db.product.findUniqueOrThrow({ where: { id: product.id }, include: { variants: { include: { sizeChartRow: { include: { labels: true, measurements: true } } } } } });
    expect(p).toMatchObject({ sizeChartId: "szc_legacy_mens_footwear", variantLabel: "Size", sizeSystems: ["EU", "UK", "US"] });
    for (const v of p.variants) {
      const eu = Number(v.label.replace("EU ", ""));
      const labels = Object.fromEntries(v.sizeChartRow!.labels.map((l) => [l.system, l.label]));
      expect(labels).toEqual({ EU: String(eu), UK: String(legacy.euToUk(eu)), US: String(legacy.euToUsMen(eu)) });
      expect(v.sizeChartRow!.measurements[0]).toMatchObject({ key: "lastLength", minMm: Math.round((eu * 20) / 3) });
      expect(v.options).toEqual({});
    }
    const chart = await db.sizeChart.findUniqueOrThrow({ where: { id: "szc_legacy_mens_footwear" } });
    expect(chart).toMatchObject({ category: "FOOTWEAR", audience: "MEN", status: "APPROVED", isSampleData: true, primarySystem: "EU" });
  });
});
