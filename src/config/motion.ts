/** Motion tokens mirrored from globals.css for use in TypeScript. */
export const MOTION = {
  durationFast: 120,
  durationBase: 200,
  durationSlow: 320,
  ease: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  /** Max tilt (degrees) for pointer-driven 3D cards. Kept small on purpose. */
  tiltMaxDeg: 5,
  revealThreshold: 0.12,
} as const;

/** Media query helpers shared by hooks. */
export const MEDIA = {
  reducedMotion: "(prefers-reduced-motion: reduce)",
  finePointerHover: "(hover: hover) and (pointer: fine)",
} as const;
