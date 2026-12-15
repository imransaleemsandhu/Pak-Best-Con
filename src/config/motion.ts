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

/**
 * Inline, pre-paint script for the root layout (runs before React hydrates, independent of the JS bundle):
 * 1. applies a stored pause before CSS marquees start;
 * 2. theme scroll reveal: every `[data-reveal]` element (also ones added later by tabs, pagination or client
 *    navigation, via a MutationObserver) fades up when it enters the viewport — including content visible on load,
 *    as in the theme. Hiding is gated on `html[data-reveal-on]`, which only this script sets, so content stays
 *    visible without JavaScript or IntersectionObserver. Under prefers-reduced-motion it still runs, as an
 *    opacity-only fade (CSS), because the owner wants the animations shown to every visitor.
 *    States: (none) hidden → "in" (transitioning) → "done" (transition removed so hover effects keep their timing).
 *    In a horizontally scrolling row (mobile swipe lists) the whole row reveals together, so no card can be skipped.
 */
export const MOTION_INIT_SCRIPT = `(function(){var d=document.documentElement;try{if(localStorage.getItem("${MOTION_STORAGE_KEY}")==="paused")d.dataset.motion="paused"}catch(e){}
if(!("IntersectionObserver" in window)||!window.MutationObserver)return;
d.setAttribute("data-reveal-on","");
function done(el){el.setAttribute("data-reveal-state","done")}
function show(el){if(el.hasAttribute("data-reveal-state"))return;io.unobserve(el);el.setAttribute("data-reveal-state","in");var t=setTimeout(function(){done(el)},1700);el.addEventListener("transitionend",function h(ev){if(ev.target===el&&ev.propertyName==="opacity"){clearTimeout(t);el.removeEventListener("transitionend",h);done(el)}})}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;var el=e.target;show(el);var row=el.parentElement;if(row&&row.scrollWidth>row.clientWidth+1){for(var i=0;i<row.children.length;i++)if(row.children[i].hasAttribute("data-reveal"))show(row.children[i])}})},{threshold:0.12,rootMargin:"0px 0px -40px 0px"});
function arm(el){if(el.hasAttribute("data-reveal-state")||el.__rv)return;el.__rv=1;if(!el.hasAttribute("data-reveal-d")&&el.parentElement){var p=el.parentElement,c=el;if(p.children.length===1&&p.parentElement){c=p;p=p.parentElement}el.setAttribute("data-reveal-d",String(Math.min(Array.prototype.indexOf.call(p.children,c),6)))}io.observe(el)}
function scan(n){if(n.nodeType!==1)return;if(n.hasAttribute("data-reveal"))arm(n);var l=n.querySelectorAll("[data-reveal]");for(var i=0;i<l.length;i++)arm(l[i])}
new MutationObserver(function(ms){ms.forEach(function(m){for(var i=0;i<m.addedNodes.length;i++)scan(m.addedNodes[i])})}).observe(d,{childList:true,subtree:true});
if(document.body)scan(document.body);})()`;
