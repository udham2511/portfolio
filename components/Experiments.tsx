"use client";

import type { CSSProperties, PointerEvent as RPE, ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Atmosphere,
  CanvasStage,
  Eyebrow,
  Hairline,
  Reveal,
  clamp,
  useInView,
  usePrefersReducedMotion,
  useSectionMotion,
  type Frame,
} from "./shared";

/* ═════════════ 01 · AI — Latent Field ═════════════ */
type Pt = { x: number; y: number; vx: number; vy: number; r: number; c: 0 | 1 };

function LatentField({ seed }: { seed: number }) {
  const pts = useRef<Pt[]>([]);
  const init = useCallback(
    (w: number, h: number) => {
      const n = Math.round(clamp((w * h) / 6500, 34, 96));
      const pinkShare = 0.2 + (seed % 3) * 0.18;
      pts.current = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.6 + 0.8,
        c: Math.random() < pinkShare ? 1 : 0,
      }));
    },
    [seed],
  );

  const draw = useCallback((f: Frame) => {
    const { ctx, w, h, dt, px, py, inside } = f;
    ctx.clearRect(0, 0, w, h);
    const k = dt / 16.67;
    const P = pts.current.map((p) => ({ ...p }));
    const LINK = 118;
    const PULL = 200;

    for (const p of P) {
      if (inside) {
        const dx = px - p.x;
        const dy = py - p.y;
        const d = Math.hypot(dx, dy);
        if (d < PULL && d > 1) {
          const a = (1 - d / PULL) * 0.02 * k;
          p.vx += (dx / d) * a * 6;
          p.vy += (dy / d) * a * 6;
        }
      }
      p.vx *= 0.992;
      p.vy *= 0.992;
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > 1.4) {
        p.vx = (p.vx / sp) * 1.4;
        p.vy = (p.vy / sp) * 1.4;
      }
      p.x += p.vx * k;
      p.y += p.vy * k;
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
      if (p.y < -10) p.y = h + 10;
      if (p.y > h + 10) p.y = -10;
    }

    pts.current = P;

    ctx.lineWidth = 0.8;
    for (let i = 0; i < P.length; i++) {
      for (let j = i + 1; j < P.length; j++) {
        const d = Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y);
        if (d < LINK) {
          const a = (1 - d / LINK) * 0.38;
          ctx.strokeStyle =
            P[i].c || P[j].c
              ? `rgba(255,159,208,${a})`
              : `rgba(185,168,255,${a})`;
          ctx.beginPath();
          ctx.moveTo(P[i].x, P[i].y);
          ctx.lineTo(P[j].x, P[j].y);
          ctx.stroke();
        }
      }
      if (inside) {
        const d = Math.hypot(P[i].x - px, P[i].y - py);
        if (d < 150) {
          ctx.strokeStyle = `rgba(255,255,255,${(1 - d / 150) * 0.55})`;
          ctx.beginPath();
          ctx.moveTo(P[i].x, P[i].y);
          ctx.lineTo(px, py);
          ctx.stroke();
        }
      }
    }

    for (const p of P) {
      const rgb = p.c ? "255,159,208" : "200,185,255";
      ctx.fillStyle = `rgba(${rgb},0.10)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${rgb},0.95)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (inside) {
      const g = ctx.createRadialGradient(px, py, 0, px, py, 150);
      g.addColorStop(0, "rgba(185,168,255,0.18)");
      g.addColorStop(1, "rgba(185,168,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, 150, 0, Math.PI * 2);
      ctx.fill();
    }
  }, []);

  return (
    <CanvasStage
      draw={draw}
      init={init}
      label="Particles drifting through a latent space, drawn together by the cursor"
    />
  );
}

const PROMPTS = [
  "AI hints for coding questions",
  "hand movements that become actions",
  "3D models on real markers",
  "sensor data moving in real time",
  "drawing in the browser",
];

function PromptTyper({ active }: { active: boolean }) {
  const [text, setText] = useState("");
  const reduce = usePrefersReducedMotion();

  useEffect(() => {
    if (reduce) return;
    if (!active) return;
    let i = 0;
    let n = 0;
    let dir = 1;
    let hold = 0;

    const id = window.setInterval(() => {
      if (hold > 0) {
        hold--;
        return;
      }
      n += dir;
      setText(PROMPTS[i].slice(0, n));
      if (n >= PROMPTS[i].length) {
        dir = -1;
        hold = 28;
      } else if (n <= 0) {
        dir = 1;
        i = (i + 1) % PROMPTS.length;
        hold = 6;
      }
    }, 55);
    return () => window.clearInterval(id);
  }, [active, reduce]);
  return (
    <span
      aria-hidden
      className="font-mono text-[11px] tracking-wide text-white/70"
    >
      <span className="text-lavender">&gt; </span>
      {reduce ? PROMPTS[0] : text}
      <span className="ml-0.5 inline-block h-3 w-px translate-y-0.5 bg-white motion-safe:animate-blink" />
    </span>
  );
}

/* ═════════════ 02 · 3D — Glass Crystal (pure CSS 3D) ═════════════ */
const faceStyle = (t: string, tint: string): CSSProperties => ({
  transform: t,
  border: "1px solid rgba(225,212,255,0.55)",
  background: `linear-gradient(135deg, rgba(185,168,255,0.22), ${tint})`,
  boxShadow: "inset 0 0 28px rgba(185,168,255,0.28)",
});

function Cube({
  size,
  tint,
  className,
  spinning,
}: {
  size: number;
  tint: string;
  className: string;
  spinning: boolean;
}) {
  const h = size / 2;
  const faces = [
    `rotateY(0deg) translateZ(${h}px)`,
    `rotateY(90deg) translateZ(${h}px)`,
    `rotateY(180deg) translateZ(${h}px)`,
    `rotateY(270deg) translateZ(${h}px)`,
    `rotateX(90deg) translateZ(${h}px)`,
    `rotateX(-90deg) translateZ(${h}px)`,
  ];
  return (
    <div
      className={`absolute left-1/2 top-1/2 transform-3d ${className}`}
      style={{
        width: size,
        height: size,
        marginLeft: -h,
        marginTop: -h,
        animationPlayState: spinning ? "running" : "paused",
      }}
    >
      {faces.map((t) => (
        <div key={t} className="absolute inset-0" style={faceStyle(t, tint)} />
      ))}
    </div>
  );
}

function Crystal({ spinning }: { spinning: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: RPE<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    e.currentTarget.style.setProperty("--ry", `${x * 40}deg`);
    e.currentTarget.style.setProperty("--rx", `${-y * 30}deg`);
  };
  const leave = (e: RPE<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--ry", "0deg");
    e.currentTarget.style.setProperty("--rx", "0deg");
  };
  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={leave}
      className="absolute inset-0 grid place-items-center perspective-[900px]"
    >
      <div
        aria-hidden
        className="absolute h-[70%] w-[70%] rounded-full"
        style={{
          background:
            "radial-gradient(closest-side, rgba(150,120,255,0.35), rgba(255,140,200,0.08) 60%, transparent)",
        }}
      />
      <div
        className="relative h-0 w-0 transition-transform duration-500 ease-out transform-3d transform-[rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))]"
        role="img"
        aria-label="A rotating glass crystal"
      >
        <Cube
          size={118}
          tint="rgba(255,140,200,0.10)"
          className="motion-safe:animate-spin3d"
          spinning={spinning}
        />
        <Cube
          size={56}
          tint="rgba(255,159,208,0.30)"
          className="motion-safe:animate-spin3d-rev"
          spinning={spinning}
        />
        {[
          { s: 250, r: "rotateX(72deg)", d: "26s" },
          { s: 300, r: "rotateY(72deg) rotateX(20deg)", d: "34s" },
        ].map((ring, i) => (
          <div
            key={i}
            className="absolute left-1/2 top-1/2 transform-3d"
            style={{
              width: ring.s,
              height: ring.s,
              marginLeft: -ring.s / 2,
              marginTop: -ring.s / 2,
              transform: ring.r,
            }}
          >
            <div
              className="relative h-full w-full rounded-full border border-white/25 motion-safe:animate-spin-slow"
              style={{
                animationDuration: ring.d,
                animationDirection: i ? "reverse" : "normal",
                animationPlayState: spinning ? "running" : "paused",
              }}
            >
              <span className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_14px_3px_rgba(185,168,255,0.9)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═════════════ 03 · MOTION — Rhythm Ribbons ═════════════ */
const RHYTHMS = [
  { name: "Calm", f: 0.011, s: 1.0, a: 24, gap: 9 },
  { name: "Pulse", f: 0.02, s: 2.2, a: 16, gap: 12 },
  { name: "Surge", f: 0.008, s: 0.7, a: 46, gap: 7 },
];

function Ribbons({ rhythm }: { rhythm: number }) {
  const target = useRef(RHYTHMS[0]);
  useEffect(() => {
    target.current = RHYTHMS[rhythm];
  }, [rhythm]);
  const cur = useRef({ ...RHYTHMS[0] });
  const infl = useRef(0);

  const draw = useCallback((f: Frame) => {
    const { ctx, w, h, t, px, py, inside, speed } = f;
    ctx.clearRect(0, 0, w, h);
    const c = cur.current;
    const tg = target.current;
    c.f += (tg.f - c.f) * 0.05;
    c.s += (tg.s - c.s) * 0.05;
    c.a += (tg.a - c.a) * 0.05;
    c.gap += (tg.gap - c.gap) * 0.05;
    infl.current += ((inside ? 1 : 0) - infl.current) * 0.08;

    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, "rgba(185,168,255,0)");
    grad.addColorStop(0.22, "rgba(185,168,255,0.95)");
    grad.addColorStop(0.58, "rgba(255,159,208,0.95)");
    grad.addColorStop(0.86, "rgba(255,255,255,0.9)");
    grad.addColorStop(1, "rgba(255,255,255,0)");

    const N = 7;
    ctx.save();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = grad;
    ctx.shadowColor = "rgba(185,168,255,0.85)";
    ctx.shadowBlur = 10;
    const boost = 1 + Math.min(1.4, speed / 30);
    for (let k = 0; k < N; k++) {
      const mid = (N - 1) / 2;
      ctx.globalAlpha = 0.28 + 0.72 * (1 - Math.abs(k - mid) / (mid + 1));
      ctx.beginPath();
      for (let x = 0; x <= w; x += 5) {
        const env = Math.sin(Math.PI * (x / w));
        const bump = infl.current * Math.exp(-(((x - px) / (w * 0.17)) ** 2));
        let y =
          h * 0.5 +
          (k - mid) * c.gap +
          Math.sin(x * c.f + t * 0.001 * c.s + k * 0.55) *
            c.a *
            env *
            (1 + bump * 1.6) *
            boost +
          Math.sin(x * c.f * 0.5 - t * 0.0007 * c.s + k) * c.a * 0.4 * env;
        y += (py - y) * bump * 0.22;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }, []);

  return (
    <CanvasStage
      draw={draw}
      label="Flowing light ribbons that swell where the cursor passes"
    />
  );
}

/* ═════════════ 04 · WEB — Layered Interface ═════════════ */
const LAYOUTS = [
  {
    name: "Stack",
    w: [
      { l: 5, t: 12, r: -4 },
      { l: 22, t: 31, r: 2 },
      { l: 38, t: 51, r: -2 },
    ],
  },
  {
    name: "Fan",
    w: [
      { l: 3, t: 20, r: -12 },
      { l: 20, t: 22, r: 0 },
      { l: 38, t: 24, r: 12 },
    ],
  },
  {
    name: "Flat",
    w: [
      { l: 20, t: 7, r: 0 },
      { l: 20, t: 34, r: 0 },
      { l: 20, t: 61, r: 0 },
    ],
  },
];

const DEPTH = [10, 24, 40];

function Chrome({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
      <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
      <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
      <span className="h-1.5 w-1.5 rounded-full bg-white/10" />
      <span className="ml-2 rounded-full bg-white/6 px-2.5 py-0.5 text-[8px] tracking-[0.18em] text-white/50">
        {title}
      </span>
    </div>
  );
}

function UiStack({ layout }: { layout: number }) {
  const move = (e: RPE<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;

    const r = e.currentTarget.getBoundingClientRect();

    e.currentTarget.style.setProperty(
      "--lx",
      String(((e.clientX - r.left) / r.width - 0.5) * 2),
    );

    e.currentTarget.style.setProperty(
      "--ly",
      String(((e.clientY - r.top) / r.height - 0.5) * 2),
    );
  };

  const leave = (e: RPE<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--lx", "0");
    e.currentTarget.style.setProperty("--ly", "0");
  };

  const L = LAYOUTS[layout].w;

  const win = (i: number): CSSProperties => ({
    left: `${L[i].l}%`,
    top: `${L[i].t}%`,
    transform: `translate3d(calc(var(--lx,0) * ${DEPTH[i]}px), calc(var(--ly,0) * ${DEPTH[i]}px), 0) rotate(${L[i].r}deg)`,
    transition:
      "left 700ms cubic-bezier(.22,1,.36,1), top 700ms cubic-bezier(.22,1,.36,1), transform 450ms ease-out",
    zIndex: i + 1,
  });

  const base =
    "absolute h-[38%] w-[58%] overflow-hidden rounded-xl border border-white/15 bg-[#0b0820]/80 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)] backdrop-blur-md";

  return (
    <div
      onPointerMove={move}
      onPointerLeave={leave}
      className="absolute inset-0"
      role="img"
      aria-label="Three floating interface windows that shift in depth"
    >
      <div
        aria-hidden
        className="absolute inset-x-[10%] top-[18%] h-[60%] rounded-full bg-[radial-gradient(closest-side,rgba(150,120,255,0.28),transparent)]"
      />

      <div className={base} style={win(0)}>
        <Chrome title="afterglow.site" />
        <div className="p-3">
          <div className="h-12 rounded-md bg-linear-to-br from-lavender/40 to-[#ff9fd0]/25" />
          <div className="mt-2.5 h-1.5 w-2/3 rounded-full bg-white/20" />
          <div className="mt-1.5 h-1.5 w-1/2 rounded-full bg-white/10" />
        </div>
      </div>

      <div className={base} style={win(1)}>
        <Chrome title="scene.ts" />

        <pre className="p-3 font-mono text-[9.5px] leading-[1.7] text-white/70">
          <span className="text-[#ff9fd0]">const</span> scene ={" "}
          <span className="text-lavender">create</span>(){"\n"}
          scene.<span className="text-lavender">add</span>(glow, tide){"\n"}
          <span className="text-white/35">{"// scroll drives light"}</span>
          {"\n"}
          motion.<span className="text-lavender">on</span>(
          <span className="text-[#ff9fd0]">&quot;scroll&quot;</span>, reveal)
          <span className="ml-0.5 inline-block h-2.5 w-px translate-y-0.5 bg-white motion-safe:animate-blink" />
        </pre>
      </div>

      <div className={base} style={win(2)}>
        <Chrome title="performance" />

        <div className="flex items-end justify-between gap-3 p-3">
          <div>
            <p className="text-[8px] tracking-[0.24em] text-white/45">FPS</p>
            <p className="text-2xl font-light leading-none tracking-tight">
              120
            </p>
            <p className="mt-1.5 inline-block rounded-full border border-lavender/40 px-2 py-0.5 text-[7px] tracking-[0.2em] text-lavender">
              LIVE
            </p>
          </div>
          <div className="flex h-12 items-end gap-1" aria-hidden>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((b) => (
              <span
                key={b}
                className="h-full w-1.5 origin-bottom rounded-full bg-linear-to-t from-lavender/30 to-white/80 motion-safe:animate-bar"
                style={{ animationDelay: `${b * -0.22}s` }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════════ tile shell ═════════════ */
function Tile({
  index,
  tag,
  title,
  caption,
  control,
  footer,
  className,
  speed,
  children,
  onInView,
}: {
  index: string;
  tag: string;
  title: string;
  caption: string;
  control: ReactNode;
  footer?: ReactNode;
  className: string;
  speed: number;
  children: ReactNode;
  onInView?: (v: boolean) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, "80px");

  useEffect(() => {
    onInView?.(seen);
  }, [seen, onInView]);

  return (
    <div
      data-speed={speed}
      className={`transform-[translate3d(0,var(--dy,0px),0)] ${className}`}
    >
      <Reveal y={50}>
        <article
          ref={ref}
          aria-label={`${tag} experiment: ${title}`}
          className="group relative h-100 overflow-hidden rounded-[28px] border border-white/10 backdrop-blur-[2px] transition-colors duration-500 hover:border-lavender/35 sm:h-112.5"
          style={{
            background:
              "linear-gradient(150deg, rgba(255,255,255,0.055), rgba(255,255,255,0.01) 55%, rgba(185,168,255,0.05))",
          }}
        >
          <div className="absolute inset-0">{children}</div>
          <div
            aria-hidden
            className="grain pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-overlay"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-linear-to-r from-transparent via-white/45 to-transparent"
          />

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-6">
            <span className="text-[10px] tracking-[0.3em] text-white/65">
              <span className="text-lavender">{index}</span> — {tag}
            </span>
          </div>

          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 pt-20"
            style={{
              background:
                "linear-gradient(to top, rgba(6,4,15,0.78), rgba(6,4,15,0))",
            }}
          >
            <div className="min-w-0">
              <h3 className="text-[1.35rem] font-light tracking-[-0.02em]">
                {title}
              </h3>
              <p className="mt-1.5 max-w-62.5 text-[12.5px] font-light leading-[1.6] text-white/65">
                {caption}
              </p>
              {footer && <p className="mt-3">{footer}</p>}
            </div>
            <div className="pointer-events-auto shrink-0">{control}</div>
          </div>
        </article>
      </Reveal>
    </div>
  );
}

function Control({
  onClick,
  children,
  label,
}: {
  onClick: () => void;
  children: ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex items-center gap-2.5 rounded-full border border-white/25 bg-[#06040f]/50 py-2 pl-4 pr-2 text-[10px] tracking-[0.22em] text-white/85 backdrop-blur-md transition-colors hover:border-lavender hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-lavender"
    >
      {children}
      <span
        aria-hidden
        className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#06040f]"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
          <path d="M3 21v-5h5" />
        </svg>
      </span>
    </button>
  );
}

/* ═════════════ floating scenery ═════════════ */
function Orb({
  className,
  speed,
  delay = 0,
}: {
  className: string;
  speed: number;
  delay?: number;
}) {
  return (
    <div
      data-speed={speed}
      aria-hidden
      className={`pointer-events-none absolute transform-[translate3d(0,var(--dy,0px),0)] ${className}`}
    >
      <div
        className="h-full w-full rounded-full border border-white/20 motion-safe:animate-floaty"
        style={{
          animationDelay: `${delay}s`,
          background:
            "radial-gradient(circle at 30% 28%, rgba(255,255,255,0.55), rgba(185,168,255,0.22) 32%, rgba(255,140,200,0.10) 60%, transparent 75%)",
          boxShadow:
            "inset -10px -14px 30px rgba(70,60,210,0.35), 0 0 60px -10px rgba(185,168,255,0.4)",
        }}
      />
    </div>
  );
}

function Ghost({
  children,
  className,
  speed,
}: {
  children: ReactNode;
  className: string;
  speed: number;
}) {
  return (
    <div
      data-speed={speed}
      aria-hidden
      className={`pointer-events-none absolute select-none transform-[translate3d(0,var(--dy,0px),0)] ${className}`}
    >
      <span className="block text-[clamp(5rem,15vw,13rem)] font-semibold leading-none tracking-tighter text-transparent [-webkit-text-stroke:1px_rgba(185,168,255,0.14)]">
        {children}
      </span>
    </div>
  );
}

/* ═════════════ section ═════════════ */
export default function Experiments() {
  const sec = useRef<HTMLElement>(null!);
  useSectionMotion(sec);

  const [seed, setSeed] = useState(0);
  const [spinning, setSpinning] = useState(true);
  const [rhythm, setRhythm] = useState(0);
  const [layout, setLayout] = useState(0);
  const [aiVisible, setAiVisible] = useState(false);

  return (
    <section
      ref={sec}
      id="experiments"
      aria-labelledby="lab-title"
      className="relative isolate overflow-x-clip bg-[#06040f] text-white"
      style={{ "--p": 0.5, "--px": 0, "--py": 0 } as CSSProperties}
    >
      <Hairline />
      <Atmosphere tone="lab" cursorLight />

      {/* scenery */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-[-5]">
        <Ghost speed={0.1} className="left-[-2%] top-[14%]">
          AI
        </Ghost>
        <Ghost speed={-0.08} className="right-[-1%] top-[34%]">
          CAMERA
        </Ghost>
        <Ghost speed={0.07} className="left-[4%] top-[60%]">
          HARDWARE
        </Ghost>
        <Ghost speed={-0.1} className="right-[2%] bottom-[6%]">
          WEB
        </Ghost>
        <Orb
          speed={-0.16}
          delay={0}
          className="left-[44%] top-[12%] h-24 w-24 sm:h-32 sm:w-32"
        />
        <Orb
          speed={0.14}
          delay={-3}
          className="right-[8%] top-[44%] h-14 w-14 sm:h-20 sm:w-20"
        />
        <Orb
          speed={-0.1}
          delay={-5}
          className="left-[8%] top-[48%] h-16 w-16 sm:h-24 sm:w-24"
        />
        <Orb
          speed={0.18}
          delay={-2}
          className="left-[52%] bottom-[10%] h-20 w-20 sm:h-28 sm:w-28"
        />
      </div>

      {/* header */}
      <div className="relative z-10 mx-auto max-w-310 px-6 pb-16 pt-28 sm:px-10 lg:px-16 lg:pb-24 lg:pt-44">
        <Reveal>
          <Eyebrow>04 / EXPERIMENTS</Eyebrow>
        </Reveal>
        <Reveal delay={80}>
          <h2
            id="lab-title"
            className="mt-6 text-[clamp(2.25rem,4.6vw,4.4rem)] font-light leading-[1.06] tracking-[-0.03em]"
          >
            Web <span className="text-lavender/60">/</span> AI{" "}
            <span className="text-lavender/60">/</span> Camera{" "}
            <span className="text-lavender/60">/</span>{" "}
            <span className="font-normal text-lavender">Hardware</span>
          </h2>
        </Reveal>
        <Reveal delay={160}>
          <p className="mt-6 max-w-115 text-[14px] font-light leading-[1.75] text-white/70 sm:text-[15px]">
            Small interactive projects that show how code, cameras, and hardware
            can work together.
          </p>
        </Reveal>
      </div>

      {/* floating, overlapping playground */}
      <div className="relative z-10 mx-auto max-w-310 px-6 pb-32 sm:px-10 lg:px-16 lg:pb-48">
        <div className="grid grid-cols-1 gap-y-10 lg:grid-cols-12 lg:gap-y-0">
          <Tile
            index="01"
            tag="AI"
            title="Latent Field"
            caption="Ideas drift through a latent space. Move to pull them together."
            speed={0.05}
            className="relative z-10 lg:col-span-6 lg:row-start-1"
            onInView={setAiVisible}
            footer={<PromptTyper active={aiVisible} />}
            control={
              <Control
                label="Reseed the latent field"
                onClick={() => setSeed((s) => s + 1)}
              >
                RESEED
              </Control>
            }
          >
            <LatentField seed={seed} />
          </Tile>

          <Tile
            index="02"
            tag="3D"
            title="Glass Crystal"
            caption="A faceted form suspended in light. Sweep across it to turn it."
            speed={-0.07}
            className="relative z-20 sm:ml-[10%] lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:ml-0 lg:mt-28"
            control={
              <button
                type="button"
                onClick={() => setSpinning((s) => !s)}
                aria-pressed={!spinning}
                aria-label={
                  spinning
                    ? "Pause the crystal's spin"
                    : "Resume the crystal's spin"
                }
                className="flex items-center gap-2.5 rounded-full border border-white/25 bg-[#06040f]/50 py-2 pl-4 pr-2 text-[10px] tracking-[0.22em] text-white/85 backdrop-blur-md transition-colors hover:border-lavender hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender"
              >
                {spinning ? "PAUSE" : "SPIN"}
                <span
                  aria-hidden
                  className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#06040f]"
                >
                  {spinning ? (
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <rect x="5" y="4" width="5" height="16" rx="1" />
                      <rect x="14" y="4" width="5" height="16" rx="1" />
                    </svg>
                  ) : (
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M7 4.5v15l12-7.5z" />
                    </svg>
                  )}
                </span>
              </button>
            }
          >
            <Crystal spinning={spinning} />
          </Tile>

          <Tile
            index="03"
            tag="MOTION"
            title="Rhythm Ribbons"
            caption="Threads of light that follow your cursor’s tempo."
            speed={0.06}
            className="relative z-30 sm:mr-[10%] lg:col-span-6 lg:col-start-2 lg:row-start-2 lg:-mt-14 lg:mr-0"
            control={
              <Control
                label={`Change rhythm. Current: ${RHYTHMS[rhythm].name}`}
                onClick={() => setRhythm((r) => (r + 1) % RHYTHMS.length)}
              >
                {RHYTHMS[rhythm].name.toUpperCase()}
              </Control>
            }
          >
            <Ribbons rhythm={rhythm} />
          </Tile>

          <Tile
            index="04"
            tag="WEB"
            title="Layered Interface"
            caption="Windows float in depth. Hover to shift the layers."
            speed={-0.05}
            className="relative z-20 sm:ml-[10%] lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:ml-0 lg:mt-16"
            control={
              <Control
                label={`Change layout. Current: ${LAYOUTS[layout].name}`}
                onClick={() => setLayout((l) => (l + 1) % LAYOUTS.length)}
              >
                {LAYOUTS[layout].name.toUpperCase()}
              </Control>
            }
          >
            <UiStack layout={layout} />
          </Tile>
        </div>
      </div>
    </section>
  );
}
