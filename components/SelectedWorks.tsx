"use client";

import type { CSSProperties } from "react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import {
  Atmosphere,
  Eyebrow,
  Hairline,
  Modal,
  Reveal,
  useSectionMotion,
  useTilt,
} from "./shared";

/* ─────────────────────────────────────────────────────────────
  Edit this list to publish your own work.
    - `image` / `video` are optional. Without them the card shows a 
       crop of /hero-bg.png so the section stays on-palette.
    - `url` is optional; when set, the project dialog gets a visit link.
  ───────────────────────────────────────────────────────────── */
type ArtKind = "rings" | "grid" | "contours" | "orbit" | "dots";

type Project = {
  slug: string;
  title: string;
  category: string;
  year: string;
  blurb: string;
  role: string;
  tools: string[];
  art: ArtKind;
  crop: { size: string; pos: string };
  image?: string;
  gallery?: string[];
  video?: string;
  url?: string;
  sourceUrl?: string;
  /** grid placement (lg) */
  place: string;
  aspect: string;
  speed: number;
};

const PROJECTS: Project[] = [
  {
    slug: "algohint-ai",
    title: "AlgoHint AI",
    category: "AI-powered Web App",
    year: "2026",
    blurb:
      "A study tool that gives step-by-step hints while solving data structure and algorithm problems. It can use AI on the device or in the cloud and saves drafts for later.",
    role: "Solo developer",
    tools: ["React", "Vite", "Firebase AI", "Gemini", "Firestore"],
    image: "/projects/algohint.jpg",
    art: "rings",
    crop: { size: "190%", pos: "52% 88%" },
    url: "https://algohint.vercel.app/",
    sourceUrl: "https://github.com/udham2511/algohint-hybrid-ai",
    place: "lg:col-span-7",
    aspect: "aspect-[4/3] lg:aspect-[16/11]",
    speed: 0.04,
  },
  {
    slug: "webimu-6250",
    title: "WebIMU 6250",
    category: "IoT & Sensor Dashboard",
    year: "2026",
    blurb:
      "A small device and website that show live movement data from an MPU6050 sensor. It cleans sensor readings and displays the 3D position in the browser.",
    role: "Solo developer",
    tools: ["C++", "ESP8266", "PlatformIO", "WebSockets", "Three.js"],
    image: "/projects/webimu-1.jpg",
    gallery: ["/projects/webimu-1.jpg", "/projects/webimu-2.jpg"],
    art: "orbit",
    crop: { size: "230%", pos: "50% 40%" },
    sourceUrl: "https://github.com/udham2511/WebIMU-6250",
    place: "lg:col-span-4 lg:col-start-9 lg:mt-36",
    aspect: "aspect-[4/5]",
    speed: -0.05,
  },
  {
    slug: "vr-aruco",
    title: "VR ArUco",
    category: "Computer Vision & AR",
    year: "2025",
    blurb:
      "A desktop app that places 3D models on printed ArUco markers. Users can move and resize the models and change lighting in real time.",
    role: "Solo developer",
    tools: ["Python", "OpenCV", "PyOpenGL", "NumPy", "pygame"],
    image: "/projects/vr-aruco.gif",
    art: "dots",
    crop: { size: "210%", pos: "66% 18%" },
    sourceUrl: "https://github.com/udham2511/vr_aruco",
    place: "lg:col-span-5 lg:col-start-2",
    aspect: "aspect-[4/5]",
    speed: 0.06,
  },
  {
    slug: "air-brush-app",
    title: "Air Brush App",
    category: "Interactive Browser App",
    year: "2026",
    blurb:
      "A webcam-based drawing app. Move your hand to choose tools and draw, then change colors and size and save your artwork as a PNG.",
    role: "Solo developer",
    tools: ["JavaScript", "HTML", "CSS", "Webcam API"],
    image: "/projects/air-brush.png",
    art: "contours",
    crop: { size: "210%", pos: "14% 14%" },
    url: "https://udham2511.github.io/air-brush-app/",
    sourceUrl: "https://github.com/udham2511/air-brush-app",
    place: "lg:col-span-5 lg:col-start-8 lg:mt-28",
    aspect: "aspect-[4/5] sm:aspect-[5/6]",
    speed: -0.04,
  },
  {
    slug: "hand-gesture-classification",
    title: "Hand Gesture Classification",
    category: "Machine Learning & Computer Vision",
    year: "2026",
    blurb:
      "A webcam app that recognizes eight hand gestures and four kinds of movement from both hands. It also includes tools to collect training data.",
    role: "Solo developer",
    tools: ["Python", "MediaPipe", "TensorFlow Lite", "OpenCV"],
    image: "/projects/hand-gestures.gif",
    gallery: ["/projects/hand-gestures.gif", "/projects/hand-motion.gif"],
    art: "grid",
    crop: { size: "200%", pos: "92% 66%" },
    sourceUrl: "https://github.com/udham2511/hand-gesture-classification",
    place: "lg:col-span-10 lg:col-start-2",
    aspect: "aspect-[4/3] sm:aspect-[16/8]",
    speed: 0.03,
  },
];

/* ───────────── generative overlay: keeps every preview distinct ───────────── */
/*
function Art({ kind }: { kind: ArtKind }) {
  const stroke = "rgba(215,200,255,0.5)";
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 block opacity-80 mix-blend-screen transition-opacity duration-500 group-hover:opacity-100"
    >
      {kind === "rings" && (
        <svg
          viewBox="0 0 400 400"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <g
            className="origin-center [transform-box:fill-box] motion-safe:animate-spin-slow"
            fill="none"
            stroke={stroke}
            strokeWidth=".6"
          >
            {[70, 110, 150, 190, 240].map((r, i) => (
              <circle
                key={r}
                cx="200"
                cy="200"
                r={r}
                strokeDasharray={i % 2 ? "2 7" : undefined}
              />
            ))}
            <ellipse cx="200" cy="200" rx="230" ry="70" />
          </g>
        </svg>
      )}
      {kind === "orbit" && (
        <svg
          viewBox="0 0 400 400"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          {[0, 1, 2].map((i) => (
            <g
              key={i}
              className="origin-center [transform-box:fill-box] motion-safe:animate-spin-slow"
              style={{
                animationDuration: `${18 + i * 9}s`,
                animationDirection: i % 2 ? "reverse" : "normal",
              }}
            >
              <ellipse
                cx="200"
                cy="200"
                rx={150 + i * 40}
                ry={60 + i * 24}
                fill="none"
                stroke={stroke}
                strokeWidth=".6"
                transform={`rotate(${i * 55} 200 200)`}
              />
              <circle
                cx={200 + 150 + i * 40}
                cy="200"
                r="3"
                fill="#fff"
                transform={`rotate(${i * 55} 200 200)`}
              />
            </g>
          ))}
        </svg>
      )}
      {kind === "contours" && (
        <svg
          viewBox="0 0 400 400"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <g
            className="motion-safe:animate-sway"
            fill="none"
            stroke={stroke}
            strokeWidth=".7"
          >
            {Array.from({ length: 9 }, (_, i) => {
              const y = 60 + i * 36;
              return (
                <path
                  key={i}
                  d={`M-60 ${y} Q 60 ${y - 36} 200 ${y} T 460 ${y}`}
                  opacity={0.35 + (i % 3) * 0.2}
                />
              );
            })}
          </g>
        </svg>
      )}
      {kind === "dots" && (
        <span
          className="absolute inset-0 block motion-safe:animate-pulse-soft"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(225,215,255,.9) 1px, transparent 1.6px)",
            backgroundSize: "26px 26px",
            WebkitMaskImage:
              "radial-gradient(circle at 60% 40%, #000 0%, transparent 62%)",
            maskImage:
              "radial-gradient(circle at 60% 40%, #000 0%, transparent 62%)",
          }}
        />
      )}
      {kind === "grid" && (
        <span className="absolute inset-x-[-20%] bottom-0 block h-[70%] [transform-origin:50%_100%] [transform:perspective(500px)_rotateX(62deg)]">
          <span
            className="block h-full w-full motion-safe:animate-grid-drift"
            style={{
              backgroundImage:
                "linear-gradient(rgba(215,200,255,.4) 1px, transparent 1px), linear-gradient(90deg, rgba(215,200,255,.4) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
              WebkitMaskImage:
                "linear-gradient(to top, #000 0%, transparent 92%)",
              maskImage: "linear-gradient(to top, #000 0%, transparent 92%)",
            }}
          />
        </span>
      )}
    </span>
  );
}
*/

function Media({
  p,
  playing,
  className = "",
}: {
  p: Project;
  playing: boolean;
  className?: string;
}) {
  const vid = useRef<HTMLVideoElement>(null);
  const [gallery, setGallery] = useState({ slug: p.slug, index: 0 });
  const galleryIndex = gallery.slug === p.slug ? gallery.index : 0;

  useEffect(() => {
    if (!playing || !p.gallery || p.gallery.length < 2) return;

    const timer = window.setInterval(() => {
      setGallery((current) => ({
        slug: p.slug,
        index:
          ((current.slug === p.slug ? current.index : 0) + 1) %
          p.gallery!.length,
      }));
    }, 3500);

    return () => window.clearInterval(timer);
  }, [playing, p.gallery, p.slug]);

  useEffect(() => {
    const v = vid.current;

    if (!v) return;

    if (playing) v.play().catch(() => {});
    else v.pause();
  }, [playing]);

  const currentImage = p.gallery?.[galleryIndex] ?? p.image ?? "/hero-bg.png";

  return (
    <span className={`absolute inset-0 overflow-hidden ${className}`}>
      {p.video ? (
        <video
          ref={vid}
          src={p.video}
          muted
          loop
          playsInline
          preload="metadata"
          className="h-full w-full object-cover"
        />
      ) : (
        <Image
          src={currentImage}
          alt=""
          fill
          sizes="(max-width: 768px) 100vw, 60vw"
          className="object-cover"
        />
      )}
    </span>
  );
}

/* ───────────── card ───────────── */
function ProjectCard({
  p,
  index,
  onOpen,
}: {
  p: Project;
  index: number;
  onOpen: () => void;
}) {
  const tilt = useTilt(7);
  const [hover, setHover] = useState(false);

  return (
    <button
      type="button"
      onClick={onOpen}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={(e) => {
        setHover(false);
        tilt.onPointerLeave(e);
      }}
      onPointerMove={tilt.onPointerMove}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      aria-haspopup="dialog"
      aria-label={`${p.title}, ${p.category}, ${p.year}. View project`}
      className={`group relative block w-full ${p.aspect} rounded-[28px] text-left transition-transform duration-300 ease-out transform-3d transform-[perspective(1100px)_rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-lavender`}
    >
      {/* glow */}
      <span
        aria-hidden
        className="absolute -inset-3 rounded-[36px] bg-[radial-gradient(closest-side,rgba(185,168,255,0.32),transparent)] opacity-0 blur-2xl transition-opacity duration-700 group-hover:opacity-100 group-focus-visible:opacity-100"
      />

      {/* media plane */}
      <span
        aria-hidden
        className="absolute inset-0 overflow-hidden rounded-[28px] border border-white/10 transition-colors duration-500 group-hover:border-lavender/40"
      >
        <span className="absolute inset-[-8%] block transition-transform duration-500 ease-out transform-[translate3d(calc(var(--ix,0)*-18px),calc(var(--iy,0)*-18px),0)_scale(1.04)] group-hover:transform-[translate3d(calc(var(--ix,0)*-18px),calc(var(--iy,0)*-18px),0)_scale(1.12)]">
          <Media p={p} playing={hover} />
          {/* <Art kind={p.art} /> */}
        </span>
        {/* legibility + depth */}
        <span
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(6,4,15,0.92) 0%, rgba(6,4,15,0.55) 32%, rgba(6,4,15,0.08) 62%, rgba(6,4,15,0.3) 100%)",
          }}
        />
        <span
          className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(360px circle at var(--mx,50%) var(--my,40%), rgba(185,168,255,0.22), rgba(255,140,200,0.07) 45%, transparent 70%)",
          }}
        />
        <span className="grain absolute inset-0 opacity-[0.07] mix-blend-overlay" />
        <span className="absolute inset-x-10 top-0 h-px bg-linear-to-r from-transparent via-white/45 to-transparent" />
      </span>

      {/* content, layered in depth */}
      <span className="relative flex h-full flex-col justify-between p-6 transform-3d sm:p-8">
        <span className="flex items-start justify-between gap-4 transform-[translateZ(34px)]">
          <span className="flex items-center gap-4">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-white/30 bg-[#06040f]/30 text-[11px] tracking-[0.12em] backdrop-blur-sm transition-colors duration-500 group-hover:border-lavender">
              0{index + 1}
            </span>
            <span className="text-[10px] tracking-[0.28em] text-white/75">
              {p.category.toUpperCase()}
            </span>
          </span>
          <span className="text-[11px] tracking-[0.28em] text-white/60">
            {p.year}
          </span>
        </span>

        <span className="flex items-end justify-between gap-6 transform-[translateZ(46px)]">
          <span className="block text-[clamp(1.85rem,3.4vw,3.3rem)] font-light leading-[1.02] tracking-[-0.03em]">
            {p.title}
          </span>
          <span className="flex shrink-0 items-center gap-3 rounded-full border border-white/25 bg-white/[0.07] py-1.5 pl-5 pr-1.5 text-[10px] tracking-[0.24em] text-white/85 backdrop-blur-md transition-all duration-500 group-hover:border-lavender group-hover:bg-white/15 group-hover:text-white">
            <span className="hidden sm:inline">VIEW PROJECT</span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-[#06040f] transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-rotate-45">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </span>
          </span>
        </span>
      </span>
    </button>
  );
}

/* ───────────── section ───────────── */
export default function SelectedWorks() {
  const sec = useRef<HTMLElement>(null!);
  useSectionMotion(sec);

  const [open, setOpen] = useState<number | null>(null);
  const titleId = useId().replace(/[^a-zA-Z0-9]/g, "") + "t";
  const close = useCallback(() => setOpen(null), []);
  const p = open != null ? PROJECTS[open] : null;

  const step = (d: number) =>
    setOpen((i) =>
      i == null ? i : (i + d + PROJECTS.length) % PROJECTS.length,
    );

  return (
    <section
      ref={sec}
      id="work"
      aria-labelledby="work-title"
      className="relative isolate overflow-x-clip bg-[#06040f] text-white"
      style={{ "--p": 0.5, "--px": 0, "--py": 0 } as CSSProperties}
    >
      <Hairline />
      <Atmosphere tone="works" />

      {/* header */}
      <div className="relative z-10 mx-auto max-w-310 px-6 pb-16 pt-28 sm:px-10 lg:px-16 lg:pb-24 lg:pt-44">
        <Reveal>
          <Eyebrow>03 / SELECTED WORKS</Eyebrow>
        </Reveal>
        <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <Reveal delay={80}>
            <h2
              id="work-title"
              className="max-w-205 text-[clamp(2.25rem,4.6vw,4.4rem)] font-light leading-[1.06] tracking-[-0.03em]"
            >
              Projects I&apos;ve{" "}
              <span className="font-normal text-lavender">Built</span>
            </h2>
          </Reveal>
          <Reveal delay={160}>
            <p className="max-w-85 text-[14px] font-light leading-[1.75] text-white/70 sm:text-[15px]">
              A selection of web, AI, camera, and hardware projects.
              <span className="mt-4 block text-[10px] tracking-[0.3em] text-white/45">
                0{PROJECTS.length} PROJECTS · 2025 — 2026
              </span>
            </p>
          </Reveal>
        </div>
      </div>

      {/* editorial layout */}
      <div className="relative z-10 mx-auto max-w-310 px-6 pb-32 sm:px-10 lg:px-16 lg:pb-48">
        <ul className="grid grid-cols-1 gap-y-14 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-24">
          {PROJECTS.map((pr, i) => (
            <li
              key={pr.slug}
              data-speed={pr.speed}
              className={`transform-[translate3d(0,var(--dy,0px),0)] ${pr.place} ${i % 2 ? "sm:ml-[8%] lg:ml-0" : "sm:mr-[8%] lg:mr-0"}`}
            >
              <Reveal delay={i % 2 ? 90 : 0} y={44}>
                <ProjectCard p={pr} index={i} onOpen={() => setOpen(i)} />
              </Reveal>
            </li>
          ))}
        </ul>
      </div>

      {/* detail dialog */}
      <Modal
        open={open != null}
        onClose={close}
        labelledBy={p ? titleId : undefined}
        label="Project details"
      >
        {p && open != null && (
          <div className="grid lg:grid-cols-[1.2fr_1fr]">
            <div className="relative aspect-4/3 overflow-hidden lg:aspect-auto lg:min-h-140">
              <button
                type="button"
                onClick={close}
                aria-label="Close project"
                className="absolute right-4 top-4 z-20 grid h-11 w-11 place-items-center rounded-full border border-white/30 bg-[#06040f]/50 backdrop-blur-md transition-colors hover:border-lavender hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  aria-hidden
                >
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
              <Media p={p} playing />
              {/* <Art kind={p.art} /> */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(to top, rgba(8,5,21,0.75), transparent 50%, rgba(8,5,21,0.25))",
                }}
              />
              <div className="grain absolute inset-0 opacity-[0.07] mix-blend-overlay" />
            </div>

            <div className="flex flex-col justify-between gap-10 p-7 sm:p-10">
              <div>
                <p className="flex items-center gap-4 text-[10.5px] tracking-[0.3em] text-white/70">
                  <span aria-hidden className="h-px w-8 bg-lavender/80" />
                  {p.category.toUpperCase()} · {p.year}
                </p>
                <h3
                  id={titleId}
                  className="mt-6 text-[clamp(2rem,3.6vw,3.2rem)] font-light leading-[1.04] tracking-[-0.03em]"
                >
                  {p.title}
                </h3>
                <p className="mt-6 text-[14px] font-light leading-[1.8] text-white/70 sm:text-[15px]">
                  {p.blurb}
                </p>

                <dl className="mt-8 space-y-5 border-t border-white/10 pt-6 text-[13px]">
                  <div className="flex gap-6">
                    <dt className="w-16 shrink-0 text-[10px] tracking-[0.28em] text-white/45">
                      ROLE
                    </dt>
                    <dd className="font-light text-white/85">{p.role}</dd>
                  </div>
                  <div className="flex gap-6">
                    <dt className="w-16 shrink-0 text-[10px] tracking-[0.28em] text-white/45">
                      TOOLS
                    </dt>
                    <dd className="flex flex-wrap gap-2">
                      {p.tools.map((t) => (
                        <span
                          key={t}
                          className="rounded-full border border-white/15 px-3 py-1 text-[10px] tracking-[0.14em] text-white/70"
                        >
                          {t}
                        </span>
                      ))}
                    </dd>
                  </div>
                </dl>

                {(p.url || p.sourceUrl) && (
                  <div className="mt-8 flex flex-wrap gap-6">
                    {p.url && (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-3 text-[12px] tracking-[0.24em] text-white/90 hover:text-lavender focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lavender"
                      >
                        VISIT PROJECT ↗
                      </a>
                    )}
                    {p.sourceUrl && (
                      <a
                        href={p.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-3 text-[12px] tracking-[0.24em] text-white/90 hover:text-lavender focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lavender"
                      >
                        VIEW CODE ↗
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-6">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous project"
                  className="grid h-11 w-11 place-items-center rounded-full border border-white/25 transition-colors hover:border-lavender hover:bg-white/10 focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-lavender"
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
                    <path d="M19 12H5" />
                    <path d="m11 6-6 6 6 6" />
                  </svg>
                </button>
                <p
                  aria-live="polite"
                  className="text-[10.5px] tracking-[0.28em] text-white/70"
                >
                  <span className="text-lavender">0{open + 1}</span> / 0
                  {PROJECTS.length}
                </p>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next project"
                  className="grid h-11 w-11 place-items-center rounded-full border border-white/25 transition-colors hover:border-lavender hover:bg-white/10 focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-lavender"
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
                    <path d="M5 12h14" />
                    <path d="m13 6 6 6-6 6" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
