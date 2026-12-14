import { requireCustomerPage } from "@/lib/auth/guards";
import { PageBanner } from "@/components/layout/page-banner";
import { AccountNav } from "@/features/account/account-nav";

/** Every /account page requires a customer session (checked again in each action). */
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireCustomerPage("/account");
  return (
    <>
      <PageBanner title={`Hello, ${user.name.split(" ")[0]}`} crumbs={[{ href: "/", label: "Home" }, { href: "/account", label: "My account" }]} />
      <div className="container-wide py-10 sm:py-14">
        <div className="grid gap-8 lg:grid-cols-[14rem_1fr] lg:gap-12">
          <AccountNav />
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </>
  );
}
