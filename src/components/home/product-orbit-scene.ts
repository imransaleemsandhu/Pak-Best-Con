import {
  CanvasTexture,
  BackSide,
  FrontSide,
  Fog,
  Group,
  LoadingManager,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  SRGBColorSpace,
  Scene,
  TextureLoader,
  WebGLRenderer,
  type Texture,
} from "three";

export interface OrbitImage {
  src: string;
  alt: string;
}

interface MountOptions {
  /** Element whose scroll position drives the rotation (the tall pinned section). */
  track: HTMLElement;
  /** Static frame only: no drift, no scroll- or pointer-driven motion. */
  reducedMotion: boolean;
  onReady: () => void;
}

const MIST = 0xf7fafc;
const CARD_W = 1.55;
const CARD_H = 1.94;

/** Rounded-rectangle alpha mask shared by every card (white = opaque). */
function roundedMask(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 155;
  c.height = 194;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#fff";
  g.beginPath();
  g.roundRect(0, 0, c.width, c.height, 14);
  g.fill();
  return new CanvasTexture(c);
}

/** Soft elliptical contact shadow under the ring. */
function shadowTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(23,50,100,0.22)");
  r.addColorStop(1, "rgba(23,50,100,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

/** Next.js-optimised, small texture URL for a local catalogue image. */
function textureUrl(src: string): string {
  return src.startsWith("/") ? `/_next/image?url=${encodeURIComponent(src)}&w=384&q=75` : src;
}

/**
 * Mounts a WebGL ring of product photographs into `host`. Images use unlit materials so product colours are shown
 * exactly as photographed; depth comes from perspective, fog and the contact shadow. Returns a cleanup function that
 * stops rendering and releases every GPU resource.
 */
export function mountOrbit(host: HTMLElement, images: OrbitImage[], { track, reducedMotion, onReady }: MountOptions): () => void {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.style.display = "block";
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  scene.fog = new Fog(MIST, 8.5, 15.5);
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);

  const ring = new Group();
  ring.rotation.x = 0.07;
  scene.add(ring);

  const count = images.length;
  const radius = Math.max(3.4, (count * (CARD_W + 0.42)) / (2 * Math.PI));
  const geometry = new PlaneGeometry(CARD_W, CARD_H);
  const mask = roundedMask();
  const manager = new LoadingManager();
  const loader = new TextureLoader(manager);
  const textures: Texture[] = [];
  const backMaterial = new MeshBasicMaterial({ color: 0xdce8f5, alphaMap: mask, transparent: true, side: BackSide });
  const materials: MeshBasicMaterial[] = [];

  images.forEach((img, i) => {
    const map = loader.load(textureUrl(img.src));
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    textures.push(map);
    const material = new MeshBasicMaterial({ map, alphaMap: mask, transparent: true, side: FrontSide });
    materials.push(material);
    const card = new Mesh(geometry, material);
    // Plain card back, so photographs are never seen mirrored from behind.
    card.add(new Mesh(geometry, backMaterial));
    const a = (i / count) * Math.PI * 2;
    card.position.set(Math.sin(a) * radius, i % 2 === 0 ? 0.16 : -0.16, Math.cos(a) * radius);
    card.rotation.y = a;
    ring.add(card);
  });

  const shadowGeo = new PlaneGeometry(radius * 2.6, radius * 1.1);
  const shadowTex = shadowTexture();
  const shadowMat = new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  const shadow = new Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -CARD_H * 0.75;
  scene.add(shadow);

  // ── Sizing ──
  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = `${w}px`;
    renderer.domElement.style.height = `${h}px`;
    camera.aspect = w / h;
    const wide = w / h >= 1.1;
    // Wide screens: the ring sits right of the copy. Portrait: centred below the copy.
    const distance = radius * (wide ? 3.5 : 4.6) + 2;
    ring.position.set(wide ? radius * 0.62 : 0, wide ? -0.1 : -radius * 0.38, 0);
    shadow.position.x = ring.position.x;
    shadow.position.y = ring.position.y - CARD_H * 0.75;
    camera.position.set(0, 0.9, distance);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    scene.fog = new Fog(MIST, distance - radius * 0.35, distance + radius * 1.15);
    if (reducedMotion) renderer.render(scene, camera);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  // ── Inputs: scroll progress through the pinned track, pointer tilt (fine pointers only) ──
  let progress = 0;
  let pointerX = 0;
  let pointerY = 0;
  const readProgress = () => {
    const r = track.getBoundingClientRect();
    const span = Math.max(1, r.height - window.innerHeight);
    progress = Math.min(1, Math.max(0, -r.top / span));
  };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = host.getBoundingClientRect();
    pointerX = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointerY = ((e.clientY - r.top) / r.height) * 2 - 1;
  };
  if (!reducedMotion) {
    window.addEventListener("scroll", readProgress, { passive: true });
    host.addEventListener("pointermove", onPointer);
    readProgress();
  }

  // ── Render loop: only while on screen and the tab is visible ──
  let visible = true;
  let frame = 0;
  let last = performance.now();
  let drift = 0;
  let rotY = 0;
  let tiltX = 0.07;
  const tick = (now: number) => {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    drift += dt * 0.06;
    const targetY = drift + progress * Math.PI * 1.25 + pointerX * 0.18;
    const targetX = 0.07 + pointerY * 0.05;
    rotY += (targetY - rotY) * Math.min(1, dt * 4);
    tiltX += (targetX - tiltX) * Math.min(1, dt * 4);
    ring.rotation.y = rotY;
    ring.rotation.x = tiltX;
    renderer.render(scene, camera);
    schedule();
  };
  const schedule = () => {
    if (!reducedMotion && visible && !document.hidden && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  const io = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    schedule();
  });
  io.observe(host);
  const onVisibility = () => schedule();
  document.addEventListener("visibilitychange", onVisibility);

  manager.onLoad = () => {
    renderer.render(scene, camera);
    onReady();
    schedule();
  };
  // A texture that fails to load must not block the reveal.
  manager.onError = () => undefined;

  return () => {
    cancelAnimationFrame(frame);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("scroll", readProgress);
    host.removeEventListener("pointermove", onPointer);
    geometry.dispose();
    shadowGeo.dispose();
    mask.dispose();
    shadowTex.dispose();
    shadowMat.dispose();
    textures.forEach((t) => t.dispose());
    materials.forEach((m) => m.dispose());
    backMaterial.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}
