import { requireCustomerPage } from "@/lib/auth/guards";
import { AccountNav } from "@/features/account/account-nav";

/** Every /account page requires a customer session (checked again in each action). */
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireCustomerPage("/account");
  return (
    <div className="container-wide py-8 sm:py-12">
      <p className="eyebrow mb-2">My account</p>
      <h1 className="text-h1">Hello, {user.name.split(" ")[0]}</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[14rem_1fr] lg:gap-12">
        <AccountNav />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
