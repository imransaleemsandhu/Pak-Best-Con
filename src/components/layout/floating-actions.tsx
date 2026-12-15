"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import { WhatsAppIcon } from "@/features/whatsapp/whatsapp-button";
import { useSite } from "@/features/site/site-context";
import { whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

/**
 * Theme floating controls: WhatsApp chat (bottom left) and back to top (bottom right, after one screen of scrolling).
 * The WhatsApp button only exists when a WhatsApp number is configured — never a dead link or an invented number.
 */
export function FloatingActions() {
  const site = useSite();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const message = site.whatsappDefaultMessage || "Hello PakBestCon, I have a question about your products.";
  const track = () => {
    try {
      const body = JSON.stringify({ type: "GENERAL", message });
      navigator.sendBeacon?.("/api/whatsapp/track", new Blob([body], { type: "application/json" }));
    } catch {
      // Best-effort tracking only.
    }
  };

  return (
    <>
      {site.whatsappNumber && (
        <a
          href={whatsappUrl(site.whatsappNumber, message)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={track}
          aria-label="Chat with us on WhatsApp (opens in a new tab)"
          className="fixed bottom-[max(1.375rem,env(safe-area-inset-bottom))] left-[1.375rem] z-[60] flex size-[3.375rem] items-center justify-center rounded-full bg-whatsapp text-white shadow-glow transition-transform duration-300 hover:scale-105 hover:text-white motion-reduce:transition-none no-print"
        >
          <WhatsAppIcon className="size-7" />
        </a>
      )}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
        aria-label="Back to top"
        tabIndex={showTop ? 0 : -1}
        aria-hidden={!showTop}
        className={cn(
          "fixed bottom-[max(1.375rem,env(safe-area-inset-bottom))] right-[1.375rem] z-[60] flex size-[3.125rem] items-center justify-center rounded-full bg-ink text-white transition-[opacity,transform,background-color] duration-300 hover:bg-brand no-print",
          showTop ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-5 opacity-0",
        )}
      >
        <ArrowUp className="size-5" strokeWidth={2} aria-hidden />
      </button>
    </>
  );
}
