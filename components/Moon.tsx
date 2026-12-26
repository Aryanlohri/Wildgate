'use client';

import { useEffect, useRef, useState } from 'react';

type Star = { left: string; top: string; size: number; opacity: number };

const STARS: Star[] = [
  { left: '7%', top: '9%', size: 2, opacity: 0.7 },
  { left: '16%', top: '31%', size: 1.5, opacity: 0.45 },
  { left: '24%', top: '6%', size: 1, opacity: 0.5 },
  { left: '31%', top: '22%', size: 2, opacity: 0.35 },
  { left: '41%', top: '3%', size: 1.5, opacity: 0.6 },
  { left: '58%', top: '5%', size: 1, opacity: 0.45 },
  { left: '69%', top: '18%', size: 2, opacity: 0.6 },
  { left: '77%', top: '4%', size: 1.5, opacity: 0.4 },
  { left: '86%', top: '27%', size: 1, opacity: 0.55 },
  { left: '93%', top: '11%', size: 2, opacity: 0.5 },
];

type Vec3 = [number, number, number];
type Crater = { dir: Vec3; radius: number; depth: number };

function normalize(x: number, y: number, z: number): Vec3 {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash3(ix: number, iy: number, iz: number) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2147483647);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise3(x: number, y: number, z: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  const nx00 = n000 + (n100 - n000) * ux;
  const nx10 = n010 + (n110 - n010) * ux;
  const nx01 = n001 + (n101 - n001) * ux;
  const nx11 = n011 + (n111 - n011) * ux;
  const nxy0 = nx00 + (nx10 - nx00) * uy;
  const nxy1 = nx01 + (nx11 - nx01) * uy;
  return nxy0 + (nxy1 - nxy0) * uz;
}

function fbm3(x: number, y: number, z: number) {
  return (
    noise3(x, y, z) * 0.55 +
    noise3(x * 2.13 + 7.3, y * 2.13 - 3.1, z * 2.13 + 5.7) * 0.3 +
    noise3(x * 4.41 - 2.9, y * 4.41 + 9.2, z * 4.41 - 4.4) * 0.15
  );
}

function buildCraters(): Crater[] {
  const rand = mulberry32(20261225);
  const craters: Crater[] = [
    { dir: normalize(-0.56, -0.05, 0.83), radius: 0.21, depth: 1.0 },
    { dir: normalize(-0.44, 0.14, 0.89), radius: 0.115, depth: 1.0 },
    { dir: normalize(-0.26, 0.22, 0.94), radius: 0.105, depth: 1.0 },
    { dir: normalize(-0.18, 0.06, 0.98), radius: 0.118, depth: 1.0 },
    { dir: normalize(-0.07, -0.09, 0.99), radius: 0.095, depth: 1.0 },
    { dir: normalize(-0.11, 0.27, 0.96), radius: 0.072, depth: 0.95 },
    { dir: normalize(0.05, 0.13, 0.99), radius: 0.082, depth: 0.96 },
    { dir: normalize(0.14, 0.29, 0.95), radius: 0.08, depth: 0.95 },
    { dir: normalize(0.24, 0.34, 0.91), radius: 0.088, depth: 0.92 },
    { dir: normalize(0.19, 0.02, 0.98), radius: 0.096, depth: 0.96 },
    { dir: normalize(-0.34, -0.17, 0.92), radius: 0.086, depth: 0.96 },
    { dir: normalize(-0.03, -0.22, 0.97), radius: 0.084, depth: 0.94 },
    { dir: normalize(0.09, -0.14, 0.99), radius: 0.068, depth: 0.92 },
    { dir: normalize(-0.42, 0.34, 0.84), radius: 0.072, depth: 0.92 },
    { dir: normalize(-0.22, 0.42, 0.88), radius: 0.062, depth: 0.9 },
    { dir: normalize(-0.01, 0.44, 0.9), radius: 0.058, depth: 0.88 },
    { dir: normalize(0.32, 0.18, 0.93), radius: 0.066, depth: 0.9 },
    { dir: normalize(0.26, -0.14, 0.95), radius: 0.07, depth: 0.9 },
    { dir: normalize(-0.62, 0.24, 0.75), radius: 0.095, depth: 0.95 },
    { dir: normalize(-0.28, 0.02, 0.96), radius: 0.07, depth: 0.94 },
  ];

  for (let i = 0; i < 42; i++) {
    const z = rand() * 2 - 1;
    const phi = rand() * Math.PI * 2;
    const rxy = Math.sqrt(Math.max(0, 1 - z * z));
    const dir: Vec3 = [Math.cos(phi) * rxy, z, Math.sin(phi) * rxy];
    if (dir[2] > 0.65 && Math.abs(dir[0]) < 0.62) continue;
    const radius = 0.055 + Math.pow(rand(), 1.7) * 0.14;
    craters.push({ dir, radius, depth: 0.82 + rand() * 0.18 });
  }
  return craters;
}

type SamplePoint = {
  x: number;
  y: number;
  z: number;
  albedo: number;
  sparkle: number;
};

function buildSphereSamples(totalPoints: number): SamplePoint[] {
  const pts: SamplePoint[] = [];
  const rand = mulberry32(77319);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < totalPoints; i++) {
    const y = 1 - (i / (totalPoints - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;

    const n = fbm3(x * 2.15 + 1.3, y * 2.15 - 0.7, z * 2.15 + 2.4);
    const maria = n < 0.44 ? 0.56 : 0.76 + (n - 0.44) * 0.42;
    const micro = 0.92 + fbm3(x * 6.5, y * 6.5, z * 6.5) * 0.14;
    const albedo = Math.min(1.04, Math.max(0.32, maria * micro));
    const sparkle = rand() > 0.9965 ? 1.0 : 0.0;

    pts.push({ x, y, z, albedo, sparkle });
  }
  return pts;
}

// Geometry is deterministic. Keep one immutable mesh per resolution across views.
const sphereSamples = new Map<number, readonly SamplePoint[]>();
const craters = buildCraters();

const LIGHT: Vec3 = normalize(-0.62, 0.36, 0.7);

type MoonThemeName = 'eclipse' | 'paper';

// Atmospheric color-temperature ramps: subtle ivory starlight (Horizon) & fine graphite ink (Paper)
const THEME_PALETTES: Record<
  MoonThemeName,
  {
    dots: string[];
    disc: string;
    rimInner: string;
    rimMid: string;
    rimEdge: string;
    arcStart: string;
    arcMid: string;
    orbitStroke: string;
    satCore: string;
  }
> = {
  eclipse: {
    // Whisper-warm champagne/bone starlight corona around a deep matte obsidian core
    dots: [
      'rgba(116, 102, 86, 0.21)',
      'rgba(146, 128, 108, 0.35)',
      'rgba(176, 156, 132, 0.49)',
      'rgba(202, 182, 156, 0.63)',
      'rgba(222, 204, 180, 0.76)',
      'rgba(238, 224, 204, 0.88)',
      'rgba(248, 238, 224, 0.94)',
      'rgba(255, 250, 242, 0.99)',
    ],
    disc: '#070606',
    rimInner: 'rgba(238, 206, 168, ',
    rimMid: 'rgba(182, 146, 108, ',
    rimEdge: 'rgba(246, 226, 198, ',
    arcStart: 'rgba(252, 240, 222, ',
    arcMid: 'rgba(228, 198, 162, ',
    orbitStroke: '242, 224, 198',
    satCore: '#fdf6ec',
  },
  paper: {
    // Fine graphite / ballpoint ink stipple on warm cotton rag gallery paper
    dots: [
      'rgba(130, 128, 122, 0.18)',
      'rgba(104, 102, 98, 0.32)',
      'rgba(82, 81, 79, 0.46)',
      'rgba(62, 62, 62, 0.6)',
      'rgba(44, 45, 48, 0.72)',
      'rgba(30, 31, 35, 0.82)',
      'rgba(20, 21, 25, 0.91)',
      'rgba(12, 13, 17, 0.97)',
    ],
    disc: '#f5f3ee',
    rimInner: 'rgba(20, 21, 25, ',
    rimMid: 'rgba(84, 82, 78, ',
    rimEdge: 'rgba(18, 20, 23, ',
    arcStart: 'rgba(18, 20, 23, ',
    arcMid: 'rgba(72, 70, 66, ',
    orbitStroke: '20, 21, 25',
    satCore: '#121417',
  },
};

export type MoonMarker = {
  /** Angle around the tilted orbital ring in radians (0 = right, PI = left). */
  angle: number;
  color?: string;
  /** Dot radius multiplier (default 1). */
  size?: number;
  /** Optional radial offset multiplier along the orbit ellipse. */
  ringOffset?: number;
  /** Optional hairline callout label shown when hovering the marker. */
  label?: string;
  glow?: boolean;
};

export type MoonProps = {
  /** 'hero' applies the concave bottom horizon mask & oversized canvas; 'full' renders the complete orb. */
  variant?: 'hero' | 'full';
  /** Render the 10 masked background stars around the moon. */
  showStars?: boolean;
  /** Subtle phosphor surge when a critical event triggers. */
  alert?: boolean;
  /** Smoothly shift the directional light source toward the cursor like a moving sun. */
  paused?:boolean;
  pointerLight?: boolean;
  /** Play a subtle 1.1s radial stipple assembly animation on mount. */
  introAssemble?: boolean;
  onReady?: () => void;
  /** Optional 0..1 progress arc painted along the orbital ring (timers, countdowns, races). */
  progress?: number;
  /** Optional second satellite progress 0..1 (for Speed Duel / Orbit War). */
  progressB?: number;
  /** Optional custom ring marker nodes (Night Watch hours, Blast Radius hotspots, Bus Factor wells, etc.). */
  markers?: MoonMarker[];
  /** Interactive drag-to-rotate. */
  interactive?: boolean;
  /** Fired if the visitor impatiently double-clicks or pokes the moon. */
  onPoke?: () => void;
  className?: string;
};

export function MoonStars() {
  return (
    <div className="wl-stars" aria-hidden="true">
      {STARS.map((s, idx) => (
        <span
          key={idx}
          className="wl-star"
          style={{
            left: s.left,
            top: s.top,
            width: `${s.size}px`,
            height: `${s.size}px`,
            opacity: s.opacity,
          }}
        />
      ))}
    </div>
  );
}

export function Moon({
  variant = 'hero',
  showStars = false,
  alert = false,
  paused=false,
  pointerLight = false,
  introAssemble = false,
  onReady,
  progress,
  progressB,
  markers,
  interactive = true,
  onPoke,
  className,
}: MoonProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const grabRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef(alert);
  const progressRef = useRef(progress);
  const progressBRef = useRef(progressB);
  const markersRef = useRef(markers);
  const invalidate=useRef<()=>void>(()=>{});
  const [dragging, setDragging] = useState(false);
  const [hoverTip, setHoverTip] = useState<{ label: string; x: number; y: number } | null>(null);

  useEffect(() => {
    alertRef.current = alert;
  }, [alert]);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    progressBRef.current = progressB;
  }, [progressB]);

  useEffect(() => {
    markersRef.current = markers;invalidate.current();
  }, [markers,progress,progressB,alert]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let notified = false;
    const totalSamples = variant === 'hero' ? 24000 : 6200;
    const samples = sphereSamples.get(totalSamples) ?? buildSphereSamples(totalSamples);
    sphereSamples.set(totalSamples, samples);
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const reduce=()=>paused||motion.matches||document.documentElement.dataset.motion==='reduce';
    let reducedMotion=reduce(),visible=false;
    function redraw(){
      reducedMotion=reduce();cancelAnimationFrame(rafId);
      if(visible)rafId=requestAnimationFrame(render);
    }

    invalidate.current=()=>{if(reducedMotion)redraw()};
    let yaw = -0.08;
    let pitch = 0.06;
    let velYaw = 0;
    let velPitch = 0;
    let orbitAngle = -0.35;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let rafId = 0;
    let lastTime = performance.now();
    const mountTime = performance.now();

    // Cursor-reactive directional light targets (defaults match fixed upper-left sun)
    let targetLx = LIGHT[0];
    let targetLy = LIGHT[1];
    let targetLz = LIGHT[2];
    let curLx = LIGHT[0];
    let curLy = LIGHT[1];
    let curLz = LIGHT[2];

    const buckets: number[][] = Array.from({ length: 8 }, () => []);
    const trailAngles = new Float32Array(22);
    // Cache projected marker screen coordinates (CSS px relative to canvas box) for hover callouts
    let markerHits: Array<{ x: number; y: number; r: number; label: string }> = [];

    const readTheme = (): MoonThemeName => {
      const attr = document.documentElement.getAttribute('data-theme');
      return attr === 'paper' ? 'paper' : 'eclipse';
    };
    let activeTheme: MoonThemeName = readTheme();
    const themeObserver = new MutationObserver(() => {
      activeTheme = readTheme();redraw();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme','data-motion'],
    });

    const rotCraterX = new Float32Array(craters.length);
    const rotCraterY = new Float32Array(craters.length);
    const rotCraterZ = new Float32Array(craters.length);
    const visibleCraterIdx: number[] = [];

    function resize() {
      if (!canvas) return;
      // The intro scales in from a tiny seed. Size the buffer before transforms
      // so the growing moon stays sharp until the last frame.
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(clientWidth * dpr);
      canvas.height = Math.round(clientHeight * dpr);
      redraw();
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    function drawOrbitMarkers(
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      tiltCos: number,
      tiltSin: number,
      front: boolean,
      dpr: number,
    ) {
      const list = markersRef.current;
      if (!ctx || !list || list.length === 0) return;
      ctx.save();
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        const norm = ((m.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const isFront = norm < Math.PI;
        if (isFront !== front) continue;
        const scale = m.ringOffset ?? 1;
        const lx = Math.cos(norm) * rx * scale;
        const ly = Math.sin(norm) * ry * scale;
        const px = cx + lx * tiltCos - ly * tiltSin;
        const py = cy + lx * tiltSin + ly * tiltCos;
        const r = (2.6 * (m.size ?? 1)) * dpr;
        if (m.label) {
          markerHits.push({ x: px / dpr, y: py / dpr, r: Math.max(12, r / dpr + 8), label: m.label });
        }
        const color = m.color ?? '#cfeaff';

        if (m.glow !== false) {
          ctx.beginPath();
          ctx.fillStyle = color;
          ctx.globalAlpha = front ? 0.25 : 0.14;
          ctx.arc(px, py, r * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.globalAlpha = front ? 0.96 : 0.52;
        ctx.fillStyle = color;
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawProgressArc(
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      tiltCos: number,
      tiltSin: number,
      prog: number,
      color: string,
      dpr: number,
      offsetScale = 1,
    ) {
      if (!ctx) return;
      const clamped = Math.max(0, Math.min(1, prog));
      if (clamped <= 0.002) return;
      const start = -Math.PI * 0.5;
      const end = start + clamped * Math.PI * 2;
      const steps = Math.max(12, Math.round(clamped * 120));

      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = start + ((end - start) * i) / steps;
        const lx = Math.cos(a) * rx * offsetScale;
        const ly = Math.sin(a) * ry * offsetScale;
        const px = cx + lx * tiltCos - ly * tiltSin;
        const py = cy + lx * tiltSin + ly * tiltCos;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.6, 2.2 * dpr);
      ctx.lineCap = 'round';
      ctx.stroke();

      // Head satellite dot
      const hx = cx + Math.cos(end) * rx * offsetScale * tiltCos - Math.sin(end) * ry * offsetScale * tiltSin;
      const hy = cy + Math.cos(end) * rx * offsetScale * tiltSin + Math.sin(end) * ry * offsetScale * tiltCos;
      ctx.beginPath();
      ctx.fillStyle = color;
      ctx.arc(hx, hy, 3.2 * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawOrbitArc(
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      tiltCos: number,
      tiltSin: number,
      front: boolean,
      boost: number,
      dpr: number,
    ) {
      if (!ctx) return;
      const steps = 140;
      const start = front ? 0 : Math.PI;
      const end = front ? Math.PI : Math.PI * 2;

      const pal = THEME_PALETTES[activeTheme];
      ctx.save();
      ctx.lineCap = 'round';

      if (front) {
        const grad = ctx.createLinearGradient(cx - rx, cy + ry * 0.25, cx + rx, cy - ry * 0.45);
        grad.addColorStop(0, `rgba(${pal.orbitStroke}, ${0.14 + boost * 0.1})`);
        grad.addColorStop(0.58, `rgba(${pal.orbitStroke}, ${0.28 + boost * 0.18})`);
        grad.addColorStop(0.84, `rgba(${pal.orbitStroke}, ${0.68 + boost * 0.22})`);
        grad.addColorStop(1, `rgba(${pal.orbitStroke}, ${0.4 + boost * 0.2})`);

        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = start + ((end - start) * i) / steps;
          const lx = Math.cos(t) * rx;
          const ly = Math.sin(t) * ry;
          const px = cx + lx * tiltCos - ly * tiltSin;
          const py = cy + lx * tiltSin + ly * tiltCos;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(1, 1.15 * dpr);
        ctx.stroke();
      } else {
        ctx.setLineDash([2.2 * dpr, 4.4 * dpr]);
        const grad = ctx.createLinearGradient(cx - rx, cy + ry * 0.2, cx + rx, cy - ry * 0.4);
        grad.addColorStop(0, `rgba(${pal.orbitStroke}, ${0.34 + boost * 0.16})`);
        grad.addColorStop(0.35, `rgba(${pal.orbitStroke}, ${0.16 + boost * 0.1})`);
        grad.addColorStop(0.75, `rgba(${pal.orbitStroke}, ${0.38 + boost * 0.18})`);
        grad.addColorStop(1, `rgba(${pal.orbitStroke}, ${0.46 + boost * 0.18})`);

        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = start + ((end - start) * i) / steps;
          const lx = Math.cos(t) * rx;
          const ly = Math.sin(t) * ry;
          const px = cx + lx * tiltCos - ly * tiltSin;
          const py = cy + lx * tiltSin + ly * tiltCos;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(0.85, 0.95 * dpr);
        ctx.stroke();
      }

      if (progressRef.current === undefined) {
        const satNorm = ((orbitAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const satInFront = satNorm < Math.PI;
        if (satInFront === front) {
          for (let k = trailAngles.length - 1; k >= 0; k--) {
            const a = satNorm - k * 0.032;
            const lx = Math.cos(a) * rx;
            const ly = Math.sin(a) * ry;
            const px = cx + lx * tiltCos - ly * tiltSin;
            const py = cy + lx * tiltSin + ly * tiltCos;
            const fade = (1 - k / trailAngles.length) * (front ? 0.55 : 0.3);
            ctx.beginPath();
            ctx.fillStyle = `rgba(${pal.orbitStroke}, ${fade})`;
            ctx.arc(px, py, Math.max(0.6, (1.5 - k * 0.04) * dpr), 0, Math.PI * 2);
            ctx.fill();
          }
          const sx = cx + Math.cos(satNorm) * rx * tiltCos - Math.sin(satNorm) * ry * tiltSin;
          const sy = cy + Math.cos(satNorm) * rx * tiltSin + Math.sin(satNorm) * ry * tiltCos;
          ctx.beginPath();
          ctx.fillStyle = front ? pal.satCore : `rgba(${pal.orbitStroke}, 0.72)`;
          ctx.arc(sx, sy, (2.1 + boost * 0.8) * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    function render(now: number) {
      if (!canvas || !ctx) return;
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const boost = alertRef.current ? 1 : 0;

      if (!isDragging) {
        if (!reducedMotion) {
          yaw += dt * (0.085 + boost * 0.16);
          orbitAngle += dt * (0.28 + boost * 0.52);
        }
        yaw += velYaw * dt;
        pitch = Math.max(-0.55, Math.min(0.55, pitch + velPitch * dt));
        const damp = Math.pow(0.08, dt);
        velYaw *= damp;
        velPitch *= damp;
      }

      const w = canvas.width;
      const h = canvas.height;
      if (w === 0 || h === 0) {
        rafId = requestAnimationFrame(render);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const R =
        variant === 'hero'
          ? Math.min(w * 0.242, h * 0.345)
          : Math.min(w, h) * 0.31;

      const rx = R * 1.56;
      const ry = R * 0.45;
      const phase=variant==='hero'&&!reducedMotion?Math.min(1,scrollY/Math.max(400,innerHeight*.75)):0;
      const tilt = -0.32+phase*.38;
      const tiltCos = Math.cos(tilt);
      const tiltSin = Math.sin(tilt);

      ctx.clearRect(0, 0, w, h);
      markerHits = [];

      // 1. Back orbital ring arc + markers
      drawOrbitArc(cx, cy, rx, ry, tiltCos, tiltSin, false, boost, dpr);
      drawOrbitMarkers(cx, cy, rx, ry, tiltCos, tiltSin, false, dpr);

      const pal = THEME_PALETTES[activeTheme];
      // 2. Opaque theme-matched backing disc
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.996, 0, Math.PI * 2);
      ctx.fillStyle = pal.disc;
      ctx.fill();

      const rimGrad = ctx.createRadialGradient(
        cx - R * 0.28,
        cy - R * 0.16,
        R * 0.45,
        cx,
        cy,
        R,
      );
      rimGrad.addColorStop(0, `${pal.rimInner}${0.06 + boost * 0.08})`);
      rimGrad.addColorStop(0.84, `${pal.rimMid}${0.05 + boost * 0.08})`);
      rimGrad.addColorStop(0.97, `${pal.rimEdge}${activeTheme === 'paper' ? 0.14 : 0.22 + boost * 0.18})`);
      rimGrad.addColorStop(1, `${pal.rimEdge}0.02)`);
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = rimGrad;
      ctx.fill();

      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosX = Math.cos(pitch);
      const sinX = Math.sin(pitch);

      visibleCraterIdx.length = 0;
      for (let i = 0; i < craters.length; i++) {
        const c = craters[i];
        const x1 = c.dir[0] * cosY + c.dir[2] * sinY;
        const z1 = -c.dir[0] * sinY + c.dir[2] * cosY;
        const y2 = c.dir[1] * cosX - z1 * sinX;
        const z2 = c.dir[1] * sinX + z1 * cosX;
        rotCraterX[i] = x1;
        rotCraterY[i] = y2;
        rotCraterZ[i] = z2;
        if (z2 > -c.radius * 1.4) {
          visibleCraterIdx.push(i);
        }
      }

      for (let b = 0; b < 8; b++) {
        buckets[b].length = 0;
      }

      const maxDotR = Math.max(0.6, R / (variant === 'hero' ? 168 : 96));
      // Smoothly interpolate sun direction toward cursor target when pointerLight is enabled
      const lightLerp = 1 - Math.pow(0.06, dt);
      curLx += (targetLx - curLx) * lightLerp;
      curLy += (targetLy - curLy) * lightLerp;
      curLz += (targetLz - curLz) * lightLerp;
      const lLen = Math.hypot(curLx, curLy, curLz) || 1;
      const lx = curLx / lLen;
      const ly = curLy / lLen;
      const lz = curLz / lLen-phase*1.25;

      // Smooth 1.15s radial stipple assembly on mount (skipped for reduced motion)
      const introProgress =
        introAssemble && !reducedMotion
          ? Math.min(1, (now - mountTime) / 1150)
          : 1;
      const introEased = 1 - Math.pow(1 - introProgress, 3);

      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        const x1 = s.x * cosY + s.z * sinY;
        const z1 = -s.x * sinY + s.z * cosY;
        const y2 = s.y * cosX - z1 * sinX;
        const z2 = s.y * sinX + z1 * cosX;

        if (z2 <= 0) continue;

        const ndl = x1 * lx + y2 * ly + z2 * lz;
        const wrap = Math.max(0, (ndl + 0.24) / 1.24);
        let lum = Math.pow(wrap, 1.48) * s.albedo * 0.92;

        const rim = Math.pow(1 - z2, 2.7);
        const rimLight = Math.max(0, ndl + 0.45);
        lum += rim * rimLight * (0.34 + boost * 0.16);

        let craterDark = 0;
        let craterBright = 0;
        for (let k = 0; k < visibleCraterIdx.length; k++) {
          const ci = visibleCraterIdx[k];
          const c = craters[ci];
          const dx = x1 - rotCraterX[ci];
          const dy = y2 - rotCraterY[ci];
          const dz = z2 - rotCraterZ[ci];
          const dist = Math.hypot(dx, dy, dz);
          const r = c.radius;
          if (dist < r * 1.18) {
            const u = dist / r;
            const invD = dist > 0.0001 ? 1 / dist : 0;
            const tx = dx * invD;
            const ty = dy * invD;
            const tz = dz * invD;
            const align = tx * lx + ty * ly + tz * lz;

            if (u < 1.0) {
              if (align > -0.1) {
                const wall = Math.pow(Math.max(0, (align + 0.1) / 1.1), 1.15);
                const band = Math.pow(u, 0.72);
                craterDark = Math.max(craterDark, (0.28 + 0.72 * wall * band) * c.depth);
              }
              if (align < -0.15) {
                const wall = Math.pow(Math.max(0, (-align - 0.15) / 0.85), 1.1);
                const lip = Math.pow(u, 1.85);
                craterBright = Math.max(craterBright, wall * lip * 0.95 * c.depth);
              }
              if (u < 0.72) {
                craterDark = Math.max(craterDark, 0.28 * c.depth * (1 - u * 0.35));
              }
            } else {
              const rimFall = Math.max(0, 1 - (u - 1.0) / 0.18);
              if (align > 0.08) {
                craterBright = Math.max(craterBright, rimFall * align * 0.55 * c.depth);
              }
            }
          }
        }

        const lightVis = Math.max(0.18, Math.min(1, ndl + 0.42));
        lum = lum * (1 - Math.min(0.95, craterDark)) + craterBright * lightVis * 0.62;

        if (s.sparkle > 0 && lum < 0.25) {
          lum = 0.58;
        }

        if (lum < 0.04) {
          if (i % 6 !== 0) continue;
          lum = 0.06;
        }

        // Intro assembly sweeps outward from the upper-left lit limb
        if (introEased < 1) {
          const sweep = (1 - (x1 * lx + y2 * ly) * 0.5) * 0.65;
          if (introEased < sweep) continue;
        }

        const clamped = Math.min(1, lum + boost * 0.12) * (0.35 + 0.65 * introEased);
        const px = cx + x1 * R;
        const py = cy - y2 * R;
        const dotR = maxDotR * (0.3 + Math.pow(clamped, 0.78) * 0.74);

        const bucket = Math.min(pal.dots.length - 1, Math.floor(clamped * pal.dots.length));
        buckets[bucket].push(px, py, dotR);
      }

      for (let b = 0; b < pal.dots.length; b++) {
        const arr = buckets[b];
        if (arr.length === 0) continue;
        ctx.beginPath();
        for (let i = 0; i < arr.length; i += 3) {
          const px = arr[i];
          const py = arr[i + 1];
          const pr = arr[i + 2];
          ctx.moveTo(px + pr, py);
          ctx.arc(px, py, pr, 0, Math.PI * 2);
        }
        ctx.fillStyle = pal.dots[b];
        ctx.fill();
      }

      // 4. Crisp luminous limb arc
      ctx.save();
      const arcGrad = ctx.createLinearGradient(cx - R, cy + R * 0.3, cx + R * 0.5, cy - R);
      arcGrad.addColorStop(0, `${pal.arcStart}${0.74 + boost * 0.2})`);
      arcGrad.addColorStop(0.55, `${pal.arcMid}${0.5 + boost * 0.2})`);
      arcGrad.addColorStop(1, `${pal.arcMid}0.04)`);
      ctx.beginPath();
      ctx.arc(cx, cy, R, Math.PI * 0.72, Math.PI * 1.62);
      ctx.strokeStyle = arcGrad;
      ctx.lineWidth = Math.max(1.1, 1.35 * dpr);
      ctx.stroke();
      ctx.restore();

      // 5. Front orbital ring arc + optional progress arcs + front markers
      drawOrbitArc(cx, cy, rx, ry, tiltCos, tiltSin, true, boost, dpr);
      if (progressRef.current !== undefined) {
        drawProgressArc(cx, cy, rx, ry, tiltCos, tiltSin, progressRef.current, '#cfeaff', dpr, 1);
      }
      if (progressBRef.current !== undefined) {
        drawProgressArc(cx, cy, rx, ry, tiltCos, tiltSin, progressBRef.current, '#ffd27d', dpr, 1.09);
      }
      drawOrbitMarkers(cx, cy, rx, ry, tiltCos, tiltSin, true, dpr);

      if (!notified && introProgress === 1) {
        notified = true;
        onReady?.();
      }

      if (!reducedMotion || Math.abs(velYaw) > 0.002 || Math.abs(velPitch) > 0.002 || isDragging) {
        rafId = requestAnimationFrame(render);
      }
    }

    const grabEl = grabRef.current;
    const onPointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      isDragging = true;
      setDragging(true);
      lastX = e.clientX;
      lastY = e.clientY;
      velYaw = 0;
      velPitch = 0;
      grabEl?.setPointerCapture(e.pointerId);
      if (reducedMotion) rafId = requestAnimationFrame(render);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      yaw += dx * 0.0075;
      pitch = Math.max(-0.55, Math.min(0.55, pitch + dy * 0.0055));
      velYaw = dx * 0.14;
      velPitch = dy * 0.09;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      setDragging(false);
      try {
        grabEl?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released
      }
    };

    const onAmbientLight = (e: PointerEvent) => {
      if (!pointerLight || isDragging || reducedMotion) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      const raw = normalize(LIGHT[0] + nx * 0.34, LIGHT[1] - ny * 0.24, LIGHT[2]);
      targetLx = raw[0];
      targetLy = raw[1];
      targetLz = raw[2];
    };

    const onMarkerHover = (e: PointerEvent) => {
      if (isDragging || markerHits.length === 0) {
        setHoverTip(null);
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      if (mx < 0 || my < 0 || mx > rect.width || my > rect.height) {
        setHoverTip((prev) => (prev ? null : prev));
        return;
      }
      let best: { x: number; y: number; r: number; label: string } | null = null;
      let bestDist = Infinity;
      for (const h of markerHits) {
        const d = Math.hypot(mx - h.x, my - h.y);
        if (d <= h.r && d < bestDist) {
          best = h;
          bestDist = d;
        }
      }
      if (best) {
        setHoverTip({ label: best.label, x: best.x, y: best.y });
      } else {
        setHoverTip((prev) => (prev ? null : prev));
      }
    };

    if (pointerLight) {
      window.addEventListener('pointermove', onAmbientLight, { passive: true });
    }
    window.addEventListener('pointermove', onMarkerHover, { passive: true });

    if (grabEl && interactive) {
      grabEl.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
    }

    const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;redraw()});
    observer.observe(canvas);
    motion.addEventListener('change',redraw);
    return () => {
      invalidate.current=()=>{};observer.disconnect();motion.removeEventListener('change',redraw);
      cancelAnimationFrame(rafId);
      ro.disconnect();
      themeObserver.disconnect();
      if (pointerLight) {
        window.removeEventListener('pointermove', onAmbientLight);
      }
      window.removeEventListener('pointermove', onMarkerHover);
      if (grabEl && interactive) {
        grabEl.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
      }
    };
  }, [variant, interactive, pointerLight, introAssemble, paused, onReady]);

  const rootClass = [
    'wl-moon',
    variant === 'hero' ? 'wl-moon--masked' : 'wl-moon--full',
    alert ? 'wl-moon--alert' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {showStars && <MoonStars />}
      <div className={rootClass} aria-hidden="true">
        <canvas ref={canvasRef} className="wl-moon__canvas" />
        {interactive && (
          <div
            ref={grabRef}
            className={`wl-moon__grab${dragging ? ' is-grabbing' : ''}`}
            title="Drag to rotate · Double-click at your own risk"
            onDoubleClick={() => onPoke?.()}
          />
        )}
        {hoverTip && (
          <div
            className="wl-moon-tip"
            style={{
              left: `${hoverTip.x}px`,
              top: `${hoverTip.y}px`,
            }}
            role="tooltip"
          >
            <span className="wl-moon-tip__dot" />
            <span>{hoverTip.label}</span>
          </div>
        )}
      </div>
    </>
  );
}
