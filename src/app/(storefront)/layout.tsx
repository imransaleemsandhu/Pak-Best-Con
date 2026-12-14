import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { CartProvider } from "@/features/cart/cart-context";
import { FavouritesProvider } from "@/features/favourites/favourites-context";
import { SiteProvider } from "@/features/site/site-context";
import { getCustomerSession } from "@/lib/auth/session";
import { getCategoryTree, getDivisions, getFavouriteProductIds } from "@/services/catalog/queries";
import { getCart } from "@/services/cart";
import { getSettings, getWhatsAppConfig } from "@/services/settings";

// Every storefront page shows live data (cart, stock, prices, settings), so render on request rather than at build time.
export const dynamic = "force-dynamic";

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const [settings, whatsapp, user, cart, tree, divisions] = await Promise.all([
    getSettings(),
    getWhatsAppConfig(),
    getCustomerSession(),
    getCart(),
    getCategoryTree(),
    getDivisions(),
  ]);
  const favouriteIds = user ? await getFavouriteProductIds(user.id) : [];
  const nav = {
    departments: tree.roots.map((c) => ({ slug: c.slug, name: c.name, description: c.description ?? "", imagePath: c.imagePath, children: c.children.map((x) => ({ slug: x.slug, name: x.name })) })),
    divisions: divisions.map((d) => ({ slug: d.slug, name: d.name, shortName: d.shortName, tagline: d.tagline, accentColor: d.accentColor })),
  };
  return (
    <SiteProvider
      value={{
        siteUrl: process.env.APP_URL ?? "http://localhost:3100",
        whatsappNumber: whatsapp.number,
        whatsappDefaultMessage: whatsapp.defaultMessage,
        contactEmail: settings.contact.email,
        contactPhones: settings.contact.phones,
        isSignedIn: Boolean(user),
      }}
    >
      <CartProvider initialCart={cart}>
        <FavouritesProvider initialIds={favouriteIds} signedIn={Boolean(user)}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
          Skip to content
        </a>
        {settings.announcement.enabled && settings.announcement.text && <AnnouncementBar {...settings.announcement} />}
        <Header nav={nav} user={user ? { name: user.name } : null} />
        <main id="main" data-storefront className="min-h-[60vh]">
          {children}
        </main>
        <Footer settings={settings} divisions={nav.divisions} departments={nav.departments} />
        </FavouritesProvider>
      </CartProvider>
    </SiteProvider>
  );
}
