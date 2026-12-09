import type { Metadata } from "next";
import { AddressBook } from "@/features/account/account-forms";
import { requireCustomerPage } from "@/lib/auth/guards";
import { listAddresses } from "@/services/account";

export const metadata: Metadata = { title: "Addresses", robots: { index: false } };

export default async function AddressesPage() {
  const user = await requireCustomerPage("/account/addresses");
  const addresses = await listAddresses(user.id);
  return <AddressBook addresses={addresses} />;
}
