"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent as RPE,
  type ReactNode,
  type RefObject,
} from "react";

export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

export const STARS = [
  "radial-gradient(1px 1px at 24px 36px, rgba(255,255,255,.75), transparent)",
  "radial-gradient(1px 1px at 132px 92px, rgba(255,255,255,.55), transparent)",
  "radial-gradient(1.5px 1.5px at 210px 24px, rgba(215,200,255,.8), transparent)",
  "radial-gradient(1px 1px at 76px 188px, rgba(255,255,255,.5), transparent)",
  "radial-gradient(1px 1px at 248px 160px, rgba(255,210,235,.6), transparent)",
  "radial-gradient(1.5px 1.5px at 164px 236px, rgba(255,255,255,.7), transparent)",
].join(",");

/* ───────────── hooks ───────────── */

export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      mediaQuery.addEventListener("change", onChange);
      return () => mediaQuery.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

export function useInView(
  ref: RefObject<Element | null>,
  rootMargin = "0px",
  once = false,
) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;

    if (!el) return;

    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) setInView(false);
      },
      { rootMargin },
    );

    io.observe(el);

    return () => io.disconnect();
  }, [ref, rootMargin, once]);

  return inView;
}

/**
 * Drives a section's cinematic motion without re-rendering React:
 *  --p            scroll progress through the section (0–1)
 *  --px / --py    pointer position (-1…1)
 *  --cx / --cy    pointer position in px, relative to the section; --cin = 1 while inside
 *  --dy           per-element scroll parallax for any child with data-speed="0.08"
 */
export function useSectionMotion(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const sec = ref.current;

    if (!sec) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let near = false;
    let raf = 0;

    const update = () => {
      raf = 0;

      if (!near) return;

      const vh = window.innerHeight;
      const r = sec.getBoundingClientRect();

      sec.style.setProperty(
        "--p",
        String(clamp((vh - r.top) / (vh + r.height), 0, 1)),
      );

      if (reduce) return;

      const els = Array.from(sec.querySelectorAll<HTMLElement>("[data-speed]"));

      const reads = els.map((el) => {
        const b = el.getBoundingClientRect();
        const last = parseFloat(el.dataset.dy || "0");
        return {
          el,
          base: b.top + b.height / 2 - last,
          s: parseFloat(el.dataset.speed || "0"),
        };
      });

      reads.forEach(({ el, base, s }) => {
        const dy = (base - vh / 2) * -s;
        el.dataset.dy = dy.toFixed(1);
        el.style.setProperty("--dy", `${dy.toFixed(1)}px`);
      });
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        if (near) schedule();
      },
      { rootMargin: "300px" },
    );

    io.observe(sec);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduce) return;

      const r = sec.getBoundingClientRect();

      sec.style.setProperty("--cx", `${e.clientX - r.left}px`);
      sec.style.setProperty("--cy", `${e.clientY - r.top}px`);

      sec.style.setProperty(
        "--px",
        String((e.clientX / window.innerWidth - 0.5) * 2),
      );

      sec.style.setProperty(
        "--py",
        String((e.clientY / window.innerHeight - 0.5) * 2),
      );

      sec.style.setProperty("--cin", "1");
    };

    const onLeave = () => {
      sec.style.setProperty("--px", "0");
      sec.style.setProperty("--py", "0");
      sec.style.setProperty("--cin", "0");
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    sec.addEventListener("pointermove", onMove);
    sec.addEventListener("pointerleave", onLeave);

    return () => {
      io.disconnect();

      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);

      sec.removeEventListener("pointermove", onMove);
      sec.removeEventListener("pointerleave", onLeave);

      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref]);
}

/** Pointer-driven 3D tilt. Sets --rx --ry (deg), --mx --my (%), --ix --iy (-1…1). */
export function useTilt(max = 8) {
  const reduce = useRef(false);

  useEffect(() => {
    reduce.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
  }, []);

  const onPointerMove = (e: RPE<HTMLElement>) => {
    if (e.pointerType !== "mouse" || reduce.current) return;

    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;

    el.style.setProperty("--ry", `${(px - 0.5) * 2 * max}deg`);
    el.style.setProperty("--rx", `${-(py - 0.5) * 2 * max}deg`);
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
    el.style.setProperty("--ix", String((px - 0.5) * 2));
    el.style.setProperty("--iy", String((py - 0.5) * 2));
  };

  const onPointerLeave = (e: RPE<HTMLElement>) => {
    const el = e.currentTarget;
    ["--rx", "--ry"].forEach((k) => el.style.setProperty(k, "0deg"));
    ["--ix", "--iy"].forEach((k) => el.style.setProperty(k, "0"));
  };

  return { onPointerMove, onPointerLeave };
}

/* ───────────── building blocks ───────────── */
export function Reveal({
  children,
  className = "",
  delay = 0,
  y = 28,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, "0px 0px -8% 0px", true);
  const reduce = usePrefersReducedMotion();
  const show = seen || reduce;
  const ease = "cubic-bezier(.22,1,.36,1)";

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: show ? 1 : 0,
        transform: show ? "none" : `translate3d(0,${y}px,0)`,
        transition: reduce
          ? undefined
          : `opacity 900ms ${ease} ${delay}ms, transform 900ms ${ease} ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-4 text-[10.5px] tracking-[0.3em] text-white/70 sm:text-[11px]">
      <span aria-hidden className="h-px w-8 bg-lavender/80 sm:w-10" />
      {children}
    </p>
  );
}

export function Hairline() {
  return (
    <div
      aria-hidden
      className="absolute inset-x-0 top-0 z-10 h-px bg-linear-to-r from-transparent via-white/15 to-transparent"
    />
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`tracking-[0.34em] ${className}`}>
      <span className="font-semibold">UDHAM</span>
      <span className="font-light text-white/80">SINGH</span>
    </span>
  );
}

type Blob = { cls: string; rgb: string; a: number };

const TONES: Record<"works" | "lab" | "footer", Blob[]> = {
  works: [
    {
      cls: "-right-[14%] top-[4%] h-[60vw] w-[60vw] max-h-[900px] max-w-[900px]",
      rgb: "140,110,255",
      a: 0.28,
    },
    {
      cls: "-left-[16%] top-[42%] h-[56vw] w-[56vw] max-h-[820px] max-w-[820px]",
      rgb: "255,128,190",
      a: 0.15,
    },
    {
      cls: "right-[4%] bottom-[-8%] h-[58vw] w-[58vw] max-h-[860px] max-w-[860px]",
      rgb: "70,60,210",
      a: 0.26,
    },
  ],
  lab: [
    {
      cls: "-left-[10%] top-[6%] h-[58vw] w-[58vw] max-h-[860px] max-w-[860px]",
      rgb: "255,128,190",
      a: 0.16,
    },
    {
      cls: "left-[28%] top-[38%] h-[64vw] w-[64vw] max-h-[960px] max-w-[960px]",
      rgb: "70,60,210",
      a: 0.3,
    },
    {
      cls: "-right-[12%] bottom-[2%] h-[54vw] w-[54vw] max-h-[800px] max-w-[800px]",
      rgb: "140,110,255",
      a: 0.26,
    },
  ],
  footer: [
    {
      cls: "left-[10%] bottom-[-24%] h-[70vw] w-[70vw] max-h-[1000px] max-w-[1000px]",
      rgb: "70,60,210",
      a: 0.34,
    },
    {
      cls: "-right-[10%] top-[10%] h-[50vw] w-[50vw] max-h-[720px] max-w-[720px]",
      rgb: "255,128,190",
      a: 0.12,
    },
    {
      cls: "left-[34%] top-[-12%] h-[44vw] w-[44vw] max-h-[640px] max-w-[640px]",
      rgb: "140,110,255",
      a: 0.16,
    },
  ],
};

/** Glows, stars, optional cursor light, vignette and grain. Needs useSectionMotion on its section. */
export function Atmosphere({
  tone,
  cursorLight = false,
  grainOpacity = 0.06,
}: {
  tone: "works" | "lab" | "footer";
  cursorLight?: boolean;
  grainOpacity?: number;
}) {
  const dark = tone === "footer";
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <div
        className="absolute inset-0"
        style={{
          transform: "translate3d(0, calc((var(--p, .5) - 0.5) * -170px), 0)",
        }}
      >
        <div
          className="absolute inset-0 transition-transform duration-700 ease-out"
          style={{
            transform:
              "translate3d(calc(var(--px, 0) * 26px), calc(var(--py, 0) * 18px), 0)",
          }}
        >
          {TONES[tone].map((b, i) => (
            <div
              key={i}
              className={`absolute motion-safe:animate-drift ${b.cls}`}
              style={{
                background: `radial-gradient(closest-side, rgba(${b.rgb},${b.a}), rgba(${b.rgb},0) 100%)`,
                animationDelay: `${i * -6}s`,
              }}
            />
          ))}
        </div>
      </div>

      <div
        className="absolute inset-x-0 inset-y-[-10%] opacity-70"
        style={{
          backgroundImage: STARS,
          backgroundSize: "280px 280px",
          transform: "translate3d(0, calc((var(--p, .5) - 0.5) * 70px), 0)",
        }}
      />

      {cursorLight && (
        <div
          className="absolute left-0 top-0 h-140 w-140 transition-[transform,opacity] duration-900 ease-out"
          style={{
            opacity: "var(--cin, 0)",
            transform:
              "translate3d(calc(var(--cx, 0px) - 280px), calc(var(--cy, 0px) - 280px), 0)",
            background:
              "radial-gradient(closest-side, rgba(185,168,255,0.20), rgba(255,140,200,0.07) 55%, transparent 100%)",
          }}
        />
      )}

      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at 50% 45%, rgba(${dark ? "3,2,8" : "6,4,15"},0) 35%, rgba(${
            dark ? "3,2,8" : "6,4,15"
          },${dark ? 0.85 : 0.7}) 100%)`,
        }}
      />
      <div
        className="grain absolute inset-0 mix-blend-overlay"
        style={{ opacity: grainOpacity }}
      />
    </div>
  );
}

/* ───────────── modal (native <dialog>: focus trap, Esc, inert page) ───────────── */
export function Modal({
  open,
  onClose,
  labelledBy,
  label,
  className = "",
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy?: string;
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;

    if (!d) return;

    if (open && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = "hidden";
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  useEffect(
    () => () => {
      document.documentElement.style.overflow = "";
    },
    [],
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      onClose={() => {
        document.documentElement.style.overflow = "";
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`m-auto max-h-[calc(100dvh-1.5rem)] w-[min(1120px,calc(100vw-1.5rem))] overflow-auto overscroll-contain rounded-[28px] border border-white/15 bg-[#080515] p-0 text-white shadow-[0_40px_140px_-30px_rgba(120,90,255,0.45)] backdrop:bg-[#030208]/80 backdrop:backdrop-blur-md open:animate-modal-in ${className}`}
    >
      {open ? children : null}
    </dialog>
  );
}

/* ───────────── canvas stage (pauses off-screen, respects reduced motion) ───────────── */
export type Frame = {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  t: number;
  dt: number;
  px: number;
  py: number;
  inside: boolean;
  speed: number;
};

export function CanvasStage({
  draw,
  init,
  label,
  className = "",
  trackSection = false,
}: {
  draw: (f: Frame) => void;
  init?: (w: number, h: number) => void;
  label: string;
  className?: string;
  /** listen for the pointer on the whole section instead of the direct parent */
  trackSection?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const inView = useInView(wrap, "120px");
  const reduce = usePrefersReducedMotion();
  const drawRef = useRef(draw);

  useEffect(() => {
    drawRef.current = draw;
  }, [draw]);

  const size = useRef({ w: 0, h: 0, dpr: 1 });
  const ptr = useRef({ x: 0, y: 0, lx: 0, ly: 0, inside: false, speed: 0 });
  const [ready, setReady] = useState(0);

  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;

    if (!el || !cv) return;

    const fit = () => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      size.current = { w: r.width, h: r.height, dpr };
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));

      init?.(r.width, r.height);
      setReady((n) => n + 1);
    };

    fit();

    const ro = new ResizeObserver(fit);
    ro.observe(el);

    return () => ro.disconnect();
  }, [init]);

  useEffect(() => {
    const el = wrap.current;
    const host = trackSection
      ? el?.closest<HTMLElement>("section, footer")
      : el?.parentElement;

    if (!el || !host) return;

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;

      const r = el.getBoundingClientRect();
      const p = ptr.current;

      p.x = e.clientX - r.left;
      p.y = e.clientY - r.top;
      p.speed = Math.min(
        60,
        p.speed + Math.hypot(p.x - p.lx, p.y - p.ly) * 0.4,
      );
      p.lx = p.x;
      p.ly = p.y;
      p.inside = true;
    };

    const leave = () => {
      ptr.current.inside = false;
    };

    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);

    return () => {
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, [trackSection]);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx || !inView) return;
    let raf = 0;
    let last = performance.now();
    const render = (now: number) => {
      const { w, h, dpr } = size.current;
      const dt = Math.min(48, now - last);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const p = ptr.current;
      p.speed *= 0.92;
      drawRef.current({
        ctx,
        w,
        h,
        t: now,
        dt,
        px: p.x,
        py: p.y,
        inside: p.inside,
        speed: p.speed,
      });
      if (!reduce) raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce, ready]);

  return (
    <div ref={wrap} className={`absolute inset-0 ${className}`}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        className="h-full w-full"
      />
    </div>
  );
}

export type { CSSProperties };
