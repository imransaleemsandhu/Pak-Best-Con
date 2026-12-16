import type { NavDepartment } from "./nav-types";

/**
 * The one header item that marks the current page. Exactly one item is highlighted: a category page lights its
 * department's own nav link when there is one (e.g. "Chemicals", also for its sub-categories), otherwise "Shop".
 * Catalogue pages without a department link (all products, brands, products) belong to "Shop"; "/divisions/*" to
 * "Our companies"; other links match their own path.
 */
export function activeNavHref(pathname: string, departments: NavDepartment[], links: readonly string[]): string | null {
  const under = (base: string) => pathname === base || pathname.startsWith(`${base}/`);

  if (under("/shop")) {
    const slug = pathname.split("/")[2];
    if (slug) {
      const root = departments.find((d) => d.slug === slug || d.children.some((c) => c.slug === slug));
      const own = root ? `/shop/${root.slug}` : null;
      if (own && links.includes(own)) return own;
    }
    return "/shop";
  }
  if (under("/brands") || under("/product")) return "/shop";
  if (under("/divisions")) return "/divisions";
  return links.find((href) => !href.startsWith("/shop/") && under(href)) ?? null;
}
