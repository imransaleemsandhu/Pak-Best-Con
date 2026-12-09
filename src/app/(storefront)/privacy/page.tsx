import type { Metadata } from "next";
import { ProsePage } from "@/components/layout/prose-page";
import { SampleNotice } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <ProsePage title="Privacy policy" href="/privacy">
      <SampleNotice>Draft policy — to be reviewed and approved by PakBestCon before launch.</SampleNotice>
      <h2>What we collect</h2>
      <p>When you create an account, place an order or send an enquiry we collect the details you enter: name, e-mail, phone/WhatsApp number, delivery address, order contents and messages.</p>
      <h2>How we use it</h2>
      <ul>
        <li>To process, confirm and deliver your orders and quotations.</li>
        <li>To reply to your enquiries.</li>
        <li>To keep your account secure (for example, sign-in records and password resets).</li>
        <li>To send product news only if you opt in; you can opt out at any time in your account.</li>
      </ul>
      <h2>Cookies</h2>
      <p>We use essential cookies only: a session cookie when you sign in, and a cart cookie so your cart is remembered. We do not use advertising cookies.</p>
      <h2>WhatsApp</h2>
      <p>If you choose to contact us on WhatsApp, the conversation takes place in WhatsApp and is subject to WhatsApp&apos;s own terms and privacy policy.</p>
      <h2>Your choices</h2>
      <p>You can view and update your profile and addresses in your account. To request a copy or deletion of your data, contact us using the details on the contact page.</p>
    </ProsePage>
  );
}
