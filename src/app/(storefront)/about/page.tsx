import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/layout/prose-page";
import { getDivisions } from "@/services/catalog/queries";

export const metadata: Metadata = {
  title: "About the PakBestCon group",
  description: "PakBestCon is a group of Pakistani companies in surgical instruments, chemicals, sports equipment, footwear, leather and denim.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const divisions = await getDivisions();
  return (
    <ProsePage title="About the group" href="/about" intro="PakBestCon brings several specialist Pakistani businesses together under one name.">
      <p>
        The group spans surgical instruments from Sialkot, plant growth regulators and technical chemicals from Lahore, padel and boxing equipment, leather footwear and garments, and denim. Customers can
        source across these categories through one point of contact, while each company keeps its own expertise.
      </p>
      <h2>Our companies</h2>
      <ul>
        {divisions.map((d) => (
          <li key={d.id}>
            <Link href={`/divisions/${d.slug}`} className="font-semibold text-brand hover:underline">
              {d.name}
            </Link>{" "}
            — {d.tagline}
          </li>
        ))}
      </ul>
      <h2>How we work</h2>
      <p>
        Orders placed on this website are reviewed and confirmed by our team before dispatch. Products that need volume pricing or custom specifications are handled through quotations. Where product
        information on this site is still being finalised, it is clearly labelled as sample information.
      </p>
      <p>
        <Link href="/contact" className="font-semibold text-brand hover:underline">
          Contact us
        </Link>{" "}
        for anything you cannot find online.
      </p>
    </ProsePage>
  );
}
