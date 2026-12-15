"use client";

import { useSyncExternalStore } from "react";
import { MOTION_STORAGE_KEY as KEY } from "@/config/motion";

/**
 * Visitor-controlled "pause motion" switch (WCAG 2.2.2 Pause, Stop, Hide). The theme has content that moves on its own
 * for more than five seconds — the announcement marquee, the word marquee and the auto-advancing hero — so one control
 * in the top bar pauses all of it. The choice is stored in localStorage and applied as html[data-motion="paused"]
 * before first paint by MOTION_INIT_SCRIPT (src/config/motion.ts, root layout), so CSS-driven marquees never start moving.
 */
const listeners = new Set<() => void>();

function read(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.motion === "paused";
}

export function setMotionPaused(paused: boolean) {
  document.documentElement.dataset.motion = paused ? "paused" : "running";
  try {
    localStorage.setItem(KEY, paused ? "paused" : "running");
  } catch {
    // Storage can be unavailable (private mode, quota); the switch still works for this page view.
  }
  listeners.forEach((l) => l());
}

export function useMotionPaused(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => false,
  );
}

