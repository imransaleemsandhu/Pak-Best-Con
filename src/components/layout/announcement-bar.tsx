"use client";

import Link from "next/link";
import { Pause, Play } from "lucide-react";
import { Fragment } from "react";
import { setMotionPaused, useMotionPaused } from "@/hooks/use-motion-pause";

export interface AnnouncementItem {
  text: string;
  /** Internal path only (validated by the caller). */
  href?: string;
}

/**
 * Theme top bar: an ink strip with a slow marquee of short facts separated by ✦. Items come from settings (the
 * announcement) and live data (payment methods, catalogue size, phone numbers) — never invented promises.
 * The marquee pauses on hover/focus, under reduced motion, and with the pause button (which also stops the hero).
 */
export function AnnouncementBar({ items }: { items: AnnouncementItem[] }) {
  const paused = useMotionPaused();
  if (items.length === 0) return null;
  // Repeat the list so one copy always fills even very wide screens, then duplicate it for the seamless loop.
  const run = Array.from(
    { length: Math.max(1, Math.ceil(6 / items.length)) },
    () => items,
  ).flat();
  // Only the first occurrence of each item is exposed to assistive technology and the tab order; the visual
  // repeats (filler and loop copy) are aria-hidden and unfocusable, so each fact is announced once.
  const copy = (loop: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={loop || undefined}>
      {run.map((item, i) => {
        const hidden = loop || i >= items.length;
        return (
          <Fragment key={i}>
            {item.href ? (
              <Link
                href={item.href}
                tabIndex={hidden ? -1 : undefined}
                aria-hidden={hidden || undefined}
                className="whitespace-nowrap px-9 hover:text-signal"
              >
                {item.text}
              </Link>
            ) : (
              <span
                aria-hidden={hidden || undefined}
                className="whitespace-nowrap px-9"
              >
                {item.text}
              </span>
            )}
            <span aria-hidden className="text-signal">
              ✦
            </span>
          </Fragment>
        );
      })}
    </div>
  );
  return (
    <div
      className="relative flex items-stretch bg-ink text-[0.8125rem] uppercase tracking-[0.0625rem] text-white"
      role="region"
      aria-label="Announcements"
    >
      <div className="marquee min-w-0 flex-1 overflow-hidden py-2.5">
        <div className="marquee-track">
          {copy(false)}
          {copy(true)}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setMotionPaused(!paused)}
        className="flex w-11 shrink-0 items-center justify-center border-l border-night-line bg-ink text-white/70 transition-colors hover:text-white"
        aria-label={paused ? "Play moving content" : "Pause moving content"}
        aria-pressed={paused}
        title={paused ? "Play moving content" : "Pause moving content"}
      >
        {paused ? (
          <Play className="size-3.5" aria-hidden />
        ) : (
          <Pause className="size-3.5" aria-hidden />
        )}
      </button>
    </div>
  );
}
