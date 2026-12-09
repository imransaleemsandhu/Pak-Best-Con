"use client";

import { useState } from "react";
import { Select } from "@/components/ui/select";
import { useSite } from "@/features/site/site-context";
import { orderEnquiryMessage } from "@/lib/whatsapp";
import { WhatsAppButton } from "./whatsapp-button";

const TOPICS = [
  { value: "status", label: "Order status" },
  { value: "confirmation", label: "Order confirmation" },
  { value: "delivery", label: "Delivery question" },
] as const;

/** Order-level WhatsApp contact. The link is not shared in the message (it contains a private token). */
export function OrderWhatsApp({ orderNumber }: { orderNumber: string }) {
  const site = useSite();
  const [topic, setTopic] = useState<(typeof TOPICS)[number]["value"]>("status");
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <Select value={topic} onValueChange={(v) => setTopic(v as typeof topic)} options={TOPICS} className="sm:w-48" aria-label="Enquiry topic" />
      <WhatsAppButton message={orderEnquiryMessage(orderNumber, topic, `${site.siteUrl}/account/orders`)} enquiryType="ORDER" orderNumber={orderNumber} label="Message us" showDisclaimer className="sm:max-w-xs" />
    </div>
  );
}
