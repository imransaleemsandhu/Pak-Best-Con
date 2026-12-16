import type { Metadata, Viewport } from "next";
import { Toaster } from "@/components/ui/toast";
import { SITE } from "@/config/site";
import { MOTION_INIT_SCRIPT } from "@/config/motion";
import { geistMono, jost } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3100"),
  title: { default: `${SITE.name} — Chemicals, Padel, Footwear, Surgical & Trading`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  // The social card and icons are the file conventions in this folder (opengraph-image.png, icon.svg, ...).
  openGraph: { type: "website", siteName: SITE.name, locale: SITE.locale },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#1a1a1a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jost.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        {/* Applies the visitor's "pause moving content" choice before first paint (src/config/motion.ts). */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_INIT_SCRIPT }} />
      </head>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
