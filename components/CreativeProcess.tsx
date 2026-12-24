"use client";

import type {
  CSSProperties,
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

type Step = {
  n: string;
  title: string;
  subtitle: string;
  body: string;
  tags: string[];
};

const STEPS: Step[] = [
  {
    n: "01",
    title: "The Start",
    subtitle: "Early Interest",
    body: "My interest in making things started at DAV International School. I built a hydraulic lift model for the 2018 Gujarat Startup and Technology Summit.",
    tags: ["School", "Making", "Technology"],
  },
  {
    n: "02",
    title: "First Wins",
    subtitle: "2022-2023",
    body: "I won 1st prize in an inter-school coding challenge in Amritsar in 2022. Meeting an ISRO spokesperson in 2023 encouraged me to keep learning.",
    tags: ["Coding", "Learning", "Inspiration"],
  },
  {
    n: "03",
    title: "Keep Learning",
    subtitle: "How I Learn",
    body: "I search for answers, watch tutorials, and ask people when needed. Then I build in small steps, test, and improve.",
    tags: ["Tutorials", "Practice", "Improvement"],
  },
  {
    n: "04",
    title: "What I Build",
    subtitle: "My Interests",
    body: "I enjoy building web apps, smart camera tools, and small hardware projects, then sharing what I learn along the way.",
    tags: ["Web", "AI", "Hardware"],
  },
  {
    n: "05",
    title: "Where I Am",
    subtitle: "NIT Jalandhar",
    body: "I am studying Computer Science at NIT Jalandhar and looking for a good team where I can build useful products.",
    tags: ["Study", "Teamwork", "Building"],
  },
];

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** Tiny star tiles, drawn with gradients only (no extra assets). */
const STARS = [
  "radial-gradient(1px 1px at 24px 36px, rgba(255,255,255,.75), transparent)",
  "radial-gradient(1px 1px at 132px 92px, rgba(255,255,255,.55), transparent)",
  "radial-gradient(1.5px 1.5px at 210px 24px, rgba(215,200,255,.8), transparent)",
  "radial-gradient(1px 1px at 76px 188px, rgba(255,255,255,.5), transparent)",
  "radial-gradient(1px 1px at 248px 160px, rgba(255,210,235,.6), transparent)",
  "radial-gradient(1.5px 1.5px at 164px 236px, rgba(255,255,255,.7), transparent)",
].join(",");

/** y (monotonic) → path length, by binary search over pre-sampled points. */
function lenAtY(ys: number[], ls: number[], y: number) {
  const n = ys.length;

  if (!n) return 0;

  if (y <= ys[0]) return 0;

  if (y >= ys[n - 1]) return ls[n - 1];

  let lo = 0;
  let hi = n - 1;

  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;

    if (ys[m] <= y) lo = m;
    else hi = m;
  }
  const t = (y - ys[lo]) / (ys[hi] - ys[lo] || 1);

  return ls[lo] + (ls[hi] - ls[lo]) * t;
}

type Dims = { w: number; h: number; d: string; x: number; ys: number[] };

export default function CreativeProcess() {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const sectionRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const glowRef = useRef<SVGPathElement>(null);
  const orbRef = useRef<SVGGElement>(null);

  const [dims, setDims] = useState<Dims>({ w: 0, h: 0, d: "", x: 0, ys: [] });
  const [reached, setReached] = useState(-1); // last node the light has passed
  const [seen, setSeen] = useState(-1); // last card that has been revealed

  const dimsRef = useRef(dims);

  useEffect(() => {
    dimsRef.current = dims;
  }, [dims]);

  const samples = useRef<{
    ys: number[];
    ls: number[];
    total: number;
    nodeLens: number[];
  } | null>(null);

  const engine = useRef({
    target: 0,
    current: 0,
    raf: 0,
    reached: -1,
    seen: -1,
  });

  const reduce = useRef(false);

  /* ---------- geometry: measure the cards, build the winding path ---------- */
  const measure = useCallback(() => {
    const list = listRef.current;

    if (!list) return;

    const items = Array.from(list.children) as HTMLElement[];

    if (!items.length) return;

    const ys = items.map((li) => li.offsetTop + li.offsetHeight / 2);
    const w = list.clientWidth;
    const h = list.clientHeight;

    const desktop = window.matchMedia("(min-width: 1024px)").matches;

    const x = desktop ? w / 2 : 28;
    const rx = desktop ? 72 : 14;
    const pad = desktop ? 90 : 60;

    let d = `M ${x} ${Math.max(0, ys[0] - pad)} L ${x} ${ys[0]}`;

    for (let i = 0; i < ys.length - 1; i++) {
      const ry = (ys[i + 1] - ys[i]) / 2;
      d += ` A ${rx} ${ry} 0 0 ${i % 2 === 0 ? 1 : 0} ${x} ${ys[i + 1]}`;
    }

    d += ` L ${x} ${Math.min(h, ys[ys.length - 1] + pad)}`;

    const prev = dimsRef.current;

    if (prev.d === d && prev.w === w && prev.h === h) return;

    setDims({ w, h, d, x, ys });
  }, []);

  /* ---------- apply the scroll position to the glowing path ---------- */
  const apply = useCallback((y: number) => {
    const s = samples.current;
    const path = pathRef.current;

    if (!s || !path) return;

    const len = lenAtY(s.ys, s.ls, y);
    const off = String(s.total - len);

    path.style.strokeDashoffset = off;

    if (glowRef.current) glowRef.current.style.strokeDashoffset = off;

    const orb = orbRef.current;

    if (orb) {
      const p = path.getPointAtLength(len);

      orb.setAttribute("transform", `translate(${p.x} ${p.y})`);
      orb.style.opacity = len > 1 ? "1" : "0";
    }

    let r = -1;

    s.nodeLens.forEach((l, i) => {
      if (l <= len + 1.5) r = i;
    });

    const vh = window.innerHeight;

    let sn = -1;

    dimsRef.current.ys.forEach((ny, i) => {
      if (ny <= y + vh * 0.3) sn = i;
    });

    if (r !== engine.current.reached) {
      engine.current.reached = r;
      setReached(r);
    }

    if (sn !== engine.current.seen) {
      engine.current.seen = sn;
      setSeen(sn);
    }
  }, []);

  const frameRef = useRef<FrameRequestCallback>(() => {});

  const frame = useCallback(() => {
    const e = engine.current;
    const diff = e.target - e.current;

    if (reduce.current || Math.abs(diff) < 0.4) {
      e.current = e.target;
      apply(e.current);
      e.raf = 0;
      return;
    }

    e.current += diff * 0.14; // easing
    apply(e.current);

    e.raf = requestAnimationFrame(frameRef.current);
  }, [apply]);

  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  const onScroll = useCallback(
    (snap = false) => {
      const list = listRef.current;
      const sec = sectionRef.current;

      if (!list || !sec) return;

      const vh = window.innerHeight;
      engine.current.target = vh * 0.5 - list.getBoundingClientRect().top;

      if (snap) engine.current.current = engine.current.target;

      const sr = sec.getBoundingClientRect();
      sec.style.setProperty(
        "--p",
        String(clamp((vh - sr.top) / (vh + sr.height), 0, 1)),
      );

      if (!engine.current.raf)
        engine.current.raf = requestAnimationFrame(frame);
    },
    [frame],
  );

  /* ---------- lifecycle ---------- */
  useEffect(() => {
    const currentEngine = engine.current;

    reduce.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    measure();

    const list = listRef.current;
    const ro = new ResizeObserver(measure);

    if (list) ro.observe(list);

    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure).catch(() => {});

    const handle = () => onScroll();

    window.addEventListener("scroll", handle, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", handle);

      if (currentEngine.raf) cancelAnimationFrame(currentEngine.raf);
      currentEngine.raf = 0;
    };
  }, [measure, onScroll]);

  // Re-sample the path whenever its geometry changes.
  useEffect(() => {
    const path = pathRef.current;

    if (!path || !dims.d) return;

    const total = path.getTotalLength();
    const N = 320;
    const ys: number[] = [];
    const ls: number[] = [];

    for (let k = 0; k <= N; k++) {
      const l = (total * k) / N;

      ys.push(path.getPointAtLength(l).y);
      ls.push(l);
    }

    samples.current = {
      ys,
      ls,
      total,
      nodeLens: dims.ys.map((y) => lenAtY(ys, ls, y)),
    };

    [path, glowRef.current].forEach((el) => {
      if (el) {
        el.style.strokeDasharray = String(total);
        el.style.strokeDashoffset = String(total);
      }
    });

    onScroll(true);
  }, [dims, onScroll]);

  /* ---------- actions ---------- */
  const goTo = useCallback((i: number) => {
    const list = listRef.current;
    const sec = sectionRef.current;

    if (!list || !sec) return;

    const behavior: ScrollBehavior = reduce.current ? "auto" : "smooth";

    if (i < 0) {
      window.scrollTo({
        top: window.scrollY + sec.getBoundingClientRect().top,
        behavior,
      });
      return;
    }

    const y = dimsRef.current.ys[i];

    if (y == null) return;

    const top =
      window.scrollY +
      list.getBoundingClientRect().top +
      y -
      window.innerHeight * 0.5;

    window.scrollTo({ top: Math.max(0, top), behavior });
  }, []);

  const onListKey = (e: KeyboardEvent<HTMLOListElement>) => {
    const target = e.target as HTMLElement;
    const idxAttr = target.getAttribute("data-step");

    if (idxAttr == null) return;
    const i = Number(idxAttr);

    let next = i;

    if (e.key === "ArrowDown" || e.key === "ArrowRight")
      next = Math.min(STEPS.length - 1, i + 1);
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft")
      next = Math.max(0, i - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = STEPS.length - 1;
    else return;

    e.preventDefault();

    const btn = listRef.current?.querySelector<HTMLButtonElement>(
      `[data-step="${next}"]`,
    );

    btn?.focus({ preventScroll: true });
    goTo(next);
  };

  /* ---------- 3D tilt for cards ---------- */
  const tilt = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse" || reduce.current) return;

    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;

    el.style.setProperty("--ry", `${(px - 0.5) * 14}deg`);
    el.style.setProperty("--rx", `${-(py - 0.5) * 12}deg`);
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
  };

  const untilt = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
  };

  /* ---------- section-wide mouse parallax ---------- */
  const onSectionMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || reduce.current) return;
    const el = e.currentTarget;

    el.style.setProperty(
      "--px",
      String((e.clientX / window.innerWidth - 0.5) * 2),
    );

    el.style.setProperty(
      "--py",
      String((e.clientY / window.innerHeight - 0.5) * 2),
    );
  };

  const onSectionLeave = (e: ReactPointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty("--px", "0");
    e.currentTarget.style.setProperty("--py", "0");
  };

  const cur = clamp(reached, 0, STEPS.length - 1);
  const gId = `${uid}g`;
  const fId = `${uid}f`;

  return (
    <section
      ref={sectionRef}
      id="process"
      aria-labelledby="process-title"
      onPointerMove={onSectionMove}
      onPointerLeave={onSectionLeave}
      className="relative isolate overflow-x-clip bg-[#06040f] text-white"
      style={{ "--p": 0.5, "--px": 0, "--py": 0 } as CSSProperties}
    >
      {/* ───────── Atmosphere ───────── */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        {/* glows: scroll parallax (outer) + mouse parallax (inner) */}
        <div
          className="absolute inset-0"
          style={{
            transform: "translate3d(0, calc((var(--p) - 0.5) * -180px), 0)",
          }}
        >
          <div
            className="absolute inset-0 transition-transform duration-700 ease-out"
            style={{
              transform:
                "translate3d(calc(var(--px) * 26px), calc(var(--py) * 18px), 0)",
            }}
          >
            <div
              className="absolute left-[-12%] top-[2%] h-[62vw] w-[62vw] max-h-225 max-w-225"
              style={{
                background:
                  "radial-gradient(closest-side, rgba(140,110,255,0.30), rgba(140,110,255,0) 100%)",
              }}
            />
            <div
              className="absolute right-[-14%] top-[34%] h-[56vw] w-[56vw] max-h-205 max-w-205"
              style={{
                background:
                  "radial-gradient(closest-side, rgba(255,128,190,0.17), rgba(255,128,190,0) 100%)",
              }}
            />
            <div
              className="absolute left-[-8%] bottom-[-6%] h-[60vw] w-[60vw] max-h-215 max-w-215"
              style={{
                background:
                  "radial-gradient(closest-side, rgba(70,60,210,0.28), rgba(70,60,210,0) 100%)",
              }}
            />
          </div>
        </div>

        {/* stars: slower, opposite drift */}
        <div
          className="absolute inset-x-0 inset-y-[-10%] opacity-70"
          style={{
            backgroundImage: STARS,
            backgroundSize: "280px 280px",
            transform: "translate3d(0, calc((var(--p) - 0.5) * 70px), 0)",
          }}
        />

        {/* ghost word */}
        <div
          className="absolute inset-x-0 top-[6%] flex justify-center"
          style={{
            transform: "translate3d(0, calc((var(--p) - 0.5) * -260px), 0)",
          }}
        >
          <span className="select-none bg-linear-to-b from-white/8 to-transparent bg-clip-text text-[clamp(7rem,26vw,24rem)] font-semibold leading-none tracking-tighter text-transparent [-webkit-text-stroke:1px_rgba(185,168,255,0.13)]">
            Process
          </span>
        </div>

        {/* vignette + seam into the hero */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 45%, rgba(6,4,15,0) 35%, rgba(6,4,15,0.75) 100%)",
          }}
        />
        <div className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-[#06040f] to-transparent" />
      </div>

      {/* ───────── Header ───────── */}
      <div className="relative z-10 mx-auto max-w-275 px-6 pb-14 pt-28 sm:px-10 lg:px-0 lg:pb-20 lg:pt-40">
        <p className="flex items-center gap-4 text-[10.5px] tracking-[0.3em] text-white/70 sm:text-[11px]">
          <span aria-hidden className="h-px w-8 bg-lavender/80 sm:w-10" />
          MY JOURNEY
        </p>
        <h2
          id="process-title"
          className="mt-6 max-w-190 text-[clamp(2.25rem,4.6vw,4.4rem)] font-light leading-[1.06] tracking-[-0.03em]"
        >
          How my interest became{" "}
          <span className="font-normal text-lavender">my journey</span>
        </h2>
        <p className="mt-6 max-w-115 text-[14px] font-light leading-[1.75] text-white/70 sm:text-[15px]">
          From my first school project to studying Computer Science and building
          real products.
        </p>
        <p className="mt-8 flex items-center gap-3 text-[10px] tracking-[0.3em] text-white/45">
          <span aria-hidden className="h-px w-6 bg-white/30" />
          SCROLL OR SELECT A STEP
        </p>
      </div>

      {/* ───────── Journey ───────── */}
      <div className="relative z-10 mx-auto max-w-275 px-6 sm:px-10 lg:px-0">
        <div className="relative">
          {/* glowing path */}
          <svg
            aria-hidden
            className="pointer-events-none absolute inset-0 z-0 overflow-visible"
            width={dims.w}
            height={dims.h}
            viewBox={`0 0 ${dims.w || 1} ${dims.h || 1}`}
          >
            <defs>
              <linearGradient
                id={gId}
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="0"
                x2="0"
                y2={dims.h || 1}
              >
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="0.35" stopColor="#cdbdff" />
                <stop offset="0.72" stopColor="#ff9fd0" />
                <stop offset="1" stopColor="#b9a8ff" />
              </linearGradient>
              <filter
                id={fId}
                filterUnits="userSpaceOnUse"
                x="0"
                y="0"
                width={dims.w || 1}
                height={dims.h || 1}
              >
                <feGaussianBlur stdDeviation="7" />
              </filter>
            </defs>

            {/* faint dotted track */}
            <path
              d={dims.d}
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1.2"
              strokeDasharray="1 7"
              strokeLinecap="round"
            />
            {/* bloom */}
            <path
              ref={glowRef}
              d={dims.d}
              fill="none"
              stroke={`url(#${gId})`}
              strokeWidth="9"
              strokeLinecap="round"
              opacity="0.5"
              filter={`url(#${fId})`}
              style={{ strokeDasharray: 99999, strokeDashoffset: 99999 }}
            />
            {/* lit line */}
            <path
              ref={pathRef}
              d={dims.d}
              fill="none"
              stroke={`url(#${gId})`}
              strokeWidth="2.2"
              strokeLinecap="round"
              style={{ strokeDasharray: 99999, strokeDashoffset: 99999 }}
            />

            {/* nodes */}
            {dims.ys.map((y, i) => {
              const lit = reached >= i;
              const active = reached === i;
              return (
                <g
                  key={i}
                  transform={`translate(${dims.x} ${y})`}
                  style={{
                    filter: active
                      ? "drop-shadow(0 0 9px rgba(185,168,255,0.95))"
                      : undefined,
                    transition: "filter 500ms",
                  }}
                >
                  {active && (
                    <circle
                      r="11"
                      fill="none"
                      stroke="rgba(185,168,255,0.7)"
                      className="origin-center transform-fill motion-safe:animate-ping"
                    />
                  )}
                  <circle
                    r="11"
                    fill="#06040f"
                    stroke={
                      lit ? "rgba(185,168,255,0.75)" : "rgba(255,255,255,0.25)"
                    }
                    strokeWidth="1"
                    style={{ transition: "stroke 500ms" }}
                  />
                  <circle
                    r="4"
                    fill={lit ? "#ffffff" : "rgba(255,255,255,0.3)"}
                    style={{ transition: "fill 500ms" }}
                  />
                </g>
              );
            })}

            {/* travelling light */}
            <g ref={orbRef} style={{ opacity: 0 }}>
              <circle
                r="16"
                fill="rgba(185,168,255,0.35)"
                filter={`url(#${fId})`}
              />
              <circle r="3.5" fill="#fff" />
            </g>
          </svg>

          {/* steps */}
          <ol
            ref={listRef}
            aria-label="Creative process steps"
            onKeyDown={onListKey}
            className="relative z-10"
          >
            {STEPS.map((s, i) => {
              const isActive = reached === i;
              const shown = seen >= i;
              const descId = `${uid}d${i}`;
              const right = i % 2 === 0;
              return (
                <li
                  key={s.n}
                  className="relative flex min-h-75 items-center py-6 lg:grid lg:min-h-85 lg:grid-cols-2 lg:py-10"
                >
                  <div
                    className={`flex w-full pl-15 transition-all duration-700 ease-out lg:pl-0 ${
                      right
                        ? "lg:col-start-2 lg:justify-start lg:pl-26"
                        : "lg:col-start-1 lg:justify-end lg:pr-26"
                    } ${shown ? "translate-y-0 opacity-100" : "translate-y-5 opacity-45 motion-reduce:translate-y-0"}`}
                  >
                    <button
                      type="button"
                      data-step={i}
                      onClick={() => goTo(i)}
                      onPointerMove={tilt}
                      onPointerLeave={untilt}
                      aria-label={`Step ${i + 1}: ${s.title}, ${s.subtitle}`}
                      aria-describedby={descId}
                      aria-current={isActive ? "step" : undefined}
                      className="group relative block w-full max-w-110 rounded-[28px] text-left transition-transform duration-300 ease-out transform-3d transform-[perspective(1000px)_rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lavender"
                    >
                      {/* glass surface */}
                      <span
                        aria-hidden
                        className={`absolute inset-0 overflow-hidden rounded-[28px] border backdrop-blur-md transition-all duration-500 ${
                          isActive
                            ? "border-lavender/40 shadow-[0_0_90px_-24px_rgba(185,168,255,0.55)]"
                            : "border-white/10 group-hover:border-white/25"
                        }`}
                        style={{
                          background:
                            "linear-gradient(145deg, rgba(255,255,255,0.07), rgba(255,255,255,0.015) 60%, rgba(185,168,255,0.05))",
                        }}
                      >
                        <span
                          className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                          style={{
                            background:
                              "radial-gradient(280px circle at var(--mx,50%) var(--my,0%), rgba(185,168,255,0.20), rgba(255,140,200,0.06) 45%, transparent 70%)",
                          }}
                        />
                        <span
                          className={`absolute inset-x-8 top-0 h-px bg-linear-to-r from-transparent via-white/50 to-transparent transition-opacity duration-500 ${
                            isActive
                              ? "opacity-100"
                              : "opacity-0 group-hover:opacity-60"
                          }`}
                        />
                      </span>

                      {/* content, layered in depth */}
                      <span className="relative block p-6 transform-3d sm:p-7">
                        <span className="flex items-center gap-4 transform-[translateZ(36px)]">
                          <span
                            className={`grid h-12 w-12 shrink-0 place-items-center rounded-full border text-[12px] tracking-[0.12em] transition-colors duration-500 ${
                              isActive
                                ? "border-lavender bg-lavender/15 text-white"
                                : "border-white/25 text-white/80 group-hover:border-lavender/70"
                            }`}
                          >
                            {s.n}
                          </span>
                          <span className="text-[10px] tracking-[0.28em] text-white/60">
                            {s.subtitle.toUpperCase()}
                          </span>
                        </span>

                        <span className="mt-6 block text-[clamp(1.9rem,3vw,2.6rem)] font-light leading-none tracking-[-0.03em] transform-[translateZ(26px)]">
                          {s.title}
                        </span>

                        <span
                          id={descId}
                          className="mt-4 block text-[14px] font-light leading-[1.75] text-white/65 transform-[translateZ(14px)]"
                        >
                          {s.body}
                        </span>

                        <span className="mt-6 flex flex-wrap gap-2 transform-[translateZ(20px)]">
                          {s.tags.map((t) => (
                            <span
                              key={t}
                              className="rounded-full border border-white/15 px-3 py-1 text-[10px] tracking-[0.14em] text-white/65"
                            >
                              {t}
                            </span>
                          ))}
                        </span>
                      </span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* step navigator */}
        <div
          role="group"
          aria-label="Step navigation"
          className="sticky bottom-5 z-30 mx-auto mt-6 flex w-fit items-center gap-2 rounded-full border border-white/15 bg-[#0a0716]/70 p-1.5 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:gap-3"
        >
          <button
            type="button"
            onClick={() => goTo(reached - 1)}
            disabled={reached <= 0}
            aria-label="Previous step"
            className="grid h-10 w-10 place-items-center rounded-full border border-white/20 transition-colors hover:border-lavender hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-white/20 disabled:hover:bg-transparent"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="m18 15-6-6-6 6" />
            </svg>
          </button>
          <p
            aria-live="polite"
            aria-atomic="true"
            className="min-w-37.5 text-center text-[10.5px] tracking-[0.26em] text-white/80 sm:min-w-47.5"
          >
            <span className="text-lavender">0{cur + 1}</span> / 05 ·{" "}
            {STEPS[cur].title.toUpperCase()}
          </p>
          <button
            type="button"
            onClick={() => goTo(reached + 1)}
            disabled={reached >= STEPS.length - 1}
            aria-label="Next step"
            className="grid h-10 w-10 place-items-center rounded-full border border-white/20 transition-colors hover:border-lavender hover:bg-white/10 focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-lavender disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-white/20 disabled:hover:bg-transparent"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>

        {/* closing */}
        <div className="flex flex-col items-center gap-8 pb-28 pt-16 text-center lg:pt-24">
          <p className="max-w-105 text-[14px] font-light leading-[1.75] text-white/65 sm:text-[15px]">
            Every project follows the same path. Only the destination changes.
          </p>
          <button
            type="button"
            onClick={() => goTo(-1)}
            className="group inline-flex items-center gap-5 focus-visible:outline focus-visible:outline-offset-8 focus-visible:outline-lavender"
          >
            <span className="grid h-14 w-14 place-items-center rounded-full border border-white/35 bg-white/4 transition-all duration-500 group-hover:border-lavender group-hover:bg-white/10">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-transform duration-700 group-hover:rotate-[-360deg]"
                aria-hidden
              >
                <path d="M3 12a9 9 0 1 0 3-6.7" />
                <path d="M3 4v5h5" />
              </svg>
            </span>
            <span className="text-[14px] font-light tracking-wide text-white/90 group-hover:text-white">
              Replay the journey
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
