/** Motion tokens mirrored from globals.css for use in TypeScript. */
export const MOTION = {
  durationFast: 250,
  durationBase: 350,
  durationSlow: 450,
  ease: "cubic-bezier(0.2, 0.7, 0.2, 1)",
  /** Theme hero slider: one slide every 6 s. */
  heroIntervalMs: 6000,
  revealThreshold: 0.12,
} as const;

/** Media query helpers shared by hooks. */
export const MEDIA = {
  reducedMotion: "(prefers-reduced-motion: reduce)",
  finePointerHover: "(hover: hover) and (pointer: fine)",
} as const;

/** localStorage key of the visitor's "pause moving content" choice (src/hooks/use-motion-pause.ts). */
export const MOTION_STORAGE_KEY = "pbc:motion";

/** Inline, pre-paint script for the root layout: applies a stored pause before CSS marquees start. */
export const MOTION_INIT_SCRIPT = `try{if(localStorage.getItem("${MOTION_STORAGE_KEY}")==="paused")document.documentElement.dataset.motion="paused"}catch(e){}`;
