"use client";

import { SITE } from "@/lib/site";
import Image from "next/image";
import type {
  CSSProperties,
  FormEvent,
  PointerEvent as RPE,
  ReactNode,
} from "react";
import { Suspense, useCallback, useId, useRef, useState } from "react";
import {
  Atmosphere,
  CanvasStage,
  Eyebrow,
  Hairline,
  Logo,
  Modal,
  Reveal,
  useInView,
  usePrefersReducedMotion,
  useSectionMotion,
  type Frame,
} from "./shared";

/* ───────────── drifting, glowing particles ───────────── */
type Mote = {
  x: number;
  y: number;
  r: number;
  vy: number;
  ph: number;
  pink: boolean;
  a: number;
};

function Particles() {
  const motes = useRef<Mote[]>([]);
  const init = useCallback((w: number, h: number) => {
    const n = Math.round(Math.min(90, Math.max(28, (w * h) / 22000)));
    motes.current = Array.from({ length: n }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2.2 + 0.7,
      vy: -(Math.random() * 0.22 + 0.05),
      ph: Math.random() * Math.PI * 2,
      pink: Math.random() < 0.3,
      a: Math.random() * 0.5 + 0.35,
    }));
  }, []);

  const draw = useCallback((f: Frame) => {
    const { ctx, w, h, t, dt, px, py, inside } = f;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    const k = dt / 16.67;
    for (let i = 0; i < motes.current.length; i++) {
      const m = { ...motes.current[i] };
      m.y += m.vy * k;
      m.x += Math.sin(t * 0.0004 + m.ph) * 0.18 * k;
      if (inside) {
        const dx = m.x - px;
        const dy = m.y - py;
        const d = Math.hypot(dx, dy);
        if (d < 150 && d > 1) {
          const push = (1 - d / 150) * 1.6 * k;
          m.x += (dx / d) * push;
          m.y += (dy / d) * push;
        }
      }
      if (m.y < -20) {
        m.y = h + 20;
        m.x = Math.random() * w;
      }
      motes.current[i] = m;
      const rgb = m.pink ? "255,159,208" : "185,168,255";
      const tw = 0.65 + 0.35 * Math.sin(t * 0.0012 + m.ph * 3);
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 7);
      g.addColorStop(0, `rgba(${rgb},${m.a * tw})`);
      g.addColorStop(0.25, `rgba(${rgb},${m.a * tw * 0.35})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }, []);

  return (
    <CanvasStage
      draw={draw}
      init={init}
      trackSection
      label="Softly glowing particles drifting upward"
    />
  );
}

/* ───────────── headline, revealed line by line ───────────── */
function Line({
  children,
  i,
  show,
}: {
  children: ReactNode;
  i: number;
  show: boolean;
}) {
  return (
    <span className="block overflow-hidden pb-[0.08em]">
      <span
        className="block"
        style={{
          transform: show ? "none" : "translate3d(0,108%,0)",
          opacity: show ? 1 : 0,
          transition: `transform 1.1s cubic-bezier(.22,1,.36,1) ${i * 130}ms, opacity 1.1s ease ${i * 130}ms`,
        }}
      >
        {children}
      </span>
    </span>
  );
}

/* ───────────── 3D / magnetic CTA ───────────── */
function LetsCreate({ onClick }: { onClick: () => void }) {
  const reduce = usePrefersReducedMotion();
  const move = (e: RPE<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse" || reduce) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--tx", `${x * 26}px`);
    el.style.setProperty("--ty", `${y * 16}px`);
    el.style.setProperty("--ry", `${x * 14}deg`);
    el.style.setProperty("--rx", `${-y * 14}deg`);
    el.style.setProperty("--mx", `${(x + 0.5) * 100}%`);
  };
  const leave = (e: RPE<HTMLButtonElement>) => {
    const el = e.currentTarget;
    ["--tx", "--ty"].forEach((k) => el.style.setProperty(k, "0px"));
    ["--rx", "--ry"].forEach((k) => el.style.setProperty(k, "0deg"));
  };
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerMove={move}
      onPointerLeave={leave}
      aria-haspopup="dialog"
      className="group relative inline-block rounded-full p-px text-left transition-transform duration-300 ease-out transform-3d transform-[perspective(900px)_translate3d(var(--tx,0px),var(--ty,0px),0)_rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] focus-visible:outline focus-visible:outline-offset-8 focus-visible:outline-lavender"
      style={{
        background:
          "linear-gradient(120deg, rgba(255,255,255,0.55), rgba(185,168,255,0.55) 45%, rgba(255,159,208,0.5))",
      }}
    >
      <span
        aria-hidden
        className="absolute -inset-4 rounded-full bg-[linear-gradient(120deg,rgba(185,168,255,0.55),rgba(255,140,200,0.4))] opacity-30 blur-2xl transition-opacity duration-500 group-hover:opacity-70"
      />
      <span className="relative flex items-center gap-8 rounded-full bg-[#07041a]/90 py-3 pl-9 pr-3 backdrop-blur-md transform-3d sm:gap-12 sm:pl-12">
        <span
          aria-hidden
          className="absolute inset-0 overflow-hidden rounded-full opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(240px circle at var(--mx,50%) 50%, rgba(185,168,255,0.28), transparent 70%)",
          }}
        />
        <span className="relative text-[clamp(1.35rem,2.4vw,2rem)] font-light tracking-[-0.02em] transform-[translateZ(22px)]">
          Let’s Create
        </span>
        <span className="relative grid h-14 w-14 place-items-center rounded-full bg-white text-[#06040f] transition-transform duration-500 group-hover:-rotate-45 group-hover:scale-105 sm:h-16 sm:w-16 transform-[translateZ(38px)]">
          <svg
            width="22"
            height="22"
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
        </span>
      </span>
    </button>
  );
}

/* ───────────── contact dialog (opens the visitor's mail app, no backend) ───────────── */
const field =
  "w-full border-0 border-b border-white/20 bg-transparent px-0 py-3 text-[15px] font-light text-white placeholder:text-white/35 transition-colors focus:border-lavender focus:outline-none focus:ring-0";

function ContactDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);

  const close = () => {
    setSent(false);
    setCopied(false);
    onClose();
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const name = String(d.get("name") || "");
    const from = String(d.get("email") || "");
    const idea = String(d.get("idea") || "");
    const subject = `New project idea from ${name}`;
    const body = `${idea}\n\n— ${name}\n${from}`;
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SITE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt("Copy this email address:", SITE.email);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      labelledBy={`${uid}t`}
      className="w-[min(680px,calc(100vw-1.5rem))]!"
    >
      <div className="relative p-7 sm:p-11">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-full border border-white/25 transition-colors hover:border-lavender hover:bg-white/10 focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-lavender"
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

        <p className="flex items-center gap-4 text-[10.5px] tracking-[0.3em] text-white/70">
          <span aria-hidden className="h-px w-8 bg-lavender/80" />
          START A PROJECT
        </p>
        <h3
          id={`${uid}t`}
          className="mt-6 text-[clamp(1.8rem,3.4vw,2.8rem)] font-light leading-[1.06] tracking-[-0.03em]"
        >
          Tell me about your{" "}
          <span className="font-normal text-lavender">idea</span>
        </h3>

        <form onSubmit={submit} className="mt-8 space-y-6">
          <div>
            <label
              htmlFor={`${uid}n`}
              className="text-[10px] tracking-[0.28em] text-white/50"
            >
              NAME
            </label>
            <input
              id={`${uid}n`}
              name="name"
              required
              autoComplete="name"
              placeholder="Your name"
              className={field}
            />
          </div>
          <div>
            <label
              htmlFor={`${uid}e`}
              className="text-[10px] tracking-[0.28em] text-white/50"
            >
              EMAIL
            </label>
            <input
              id={`${uid}e`}
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@studio.com"
              className={field}
            />
          </div>
          <div>
            <label
              htmlFor={`${uid}i`}
              className="text-[10px] tracking-[0.28em] text-white/50"
            >
              YOUR IDEA
            </label>
            <textarea
              id={`${uid}i`}
              name="idea"
              required
              rows={4}
              placeholder="What would you like to bring to life?"
              className={`${field} resize-none`}
            />
          </div>

          <div className="flex flex-col-reverse items-start gap-6 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={copy}
              className="text-[11px] tracking-[0.22em] text-white/65 underline decoration-white/25 underline-offset-8 transition-colors hover:text-white hover:decoration-lavender focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-lavender"
            >
              {copied ? "COPIED ✓" : `COPY ${SITE.email.toUpperCase()}`}
            </button>
            <button
              type="submit"
              className="group inline-flex items-center gap-4 rounded-full border border-white/30 bg-white/6 py-2 pl-7 pr-2 text-[12px] tracking-[0.22em] transition-all hover:border-lavender hover:bg-white/10 focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-lavender"
            >
              SEND IDEA
              <span
                aria-hidden
                className="grid h-10 w-10 place-items-center rounded-full bg-white text-[#06040f] transition-transform duration-500 group-hover:-rotate-45"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14" />
                  <path d="m13 6 6 6-6 6" />
                </svg>
              </span>
            </button>
          </div>
          <p
            role="status"
            aria-live="polite"
            className="min-h-5 text-[12px] font-light text-white/60"
          >
            {sent
              ? "Your mail app should open with the message ready. If it doesn’t, copy my email and write directly."
              : ""}
          </p>
        </form>
      </div>
    </Modal>
  );
}

/* ───────────── footer ───────────── */
const NAV: { label: string; href: string }[] = [
  { label: "Home", href: "#home" },
  { label: "Work", href: "#work" },
  { label: "Experiments", href: "#experiments" },
  { label: "About", href: "#about" },
];

function CopyrightYear() {
  return <>{new Date().getFullYear()}</>;
}

export default function Footer() {
  const sec = useRef<HTMLElement>(null!);
  const head = useRef<HTMLDivElement>(null);
  useSectionMotion(sec);
  const headIn = useInView(head, "0px 0px -15% 0px", true);
  const reduce = usePrefersReducedMotion();
  const [contact, setContact] = useState(false);
  const show = headIn || reduce;
  const linkCls =
    "text-[11px] tracking-[0.24em] text-white/65 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lavender";

  return (
    <footer
      ref={sec}
      id="contact"
      className="relative isolate overflow-hidden bg-[#030208] text-white"
      style={{ "--p": 0.5, "--px": 0, "--py": 0 } as CSSProperties}
    >
      <Hairline />

      {/* the hero's world, far darker and further away */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-[-8]">
        <div
          className="absolute inset-x-0 bottom-0 h-[85%]"
          style={{
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, #000 55%)",
            maskImage: "linear-gradient(to bottom, transparent 0%, #000 55%)",
            transform:
              "translate3d(0, calc((var(--p, .5) - 0.5) * -60px), 0) scale(1.08)",
          }}
        >
          <Image
            src="/hero-bg.png"
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-[50%_88%] opacity-[0.2]"
          />
        </div>
        <div className="absolute inset-0 bg-linear-to-b from-[#06040f] via-[#030208]/60 to-[#030208]/30" />
      </div>
      <Atmosphere tone="footer" grainOpacity={0.07} />
      <div className="absolute inset-0 z-[-4]">
        <Particles />
      </div>

      {/* statement */}
      <div className="relative z-10 mx-auto max-w-310 px-6 pb-24 pt-40 sm:px-10 lg:px-16 lg:pb-36 lg:pt-56">
        <Reveal>
          <Eyebrow>05 / CONTACT</Eyebrow>
        </Reveal>

        <div ref={head}>
          <h2 className="mt-8 text-[clamp(2.7rem,8.6vw,8.8rem)] font-light leading-[0.98] tracking-[-0.045em]">
            <Line i={0} show={show}>
              Have an idea
            </Line>
            <Line i={1} show={show}>
              worth <span className="font-normal text-lavender">bringing</span>
            </Line>
            <Line i={2} show={show}>
              to life?
            </Line>
          </h2>
        </div>

        <Reveal
          delay={450}
          className="mt-14 flex flex-col items-start gap-8 sm:mt-20 sm:flex-row sm:items-center sm:gap-12"
        >
          <LetsCreate onClick={() => setContact(true)} />
          <p className="max-w-75 text-[14px] font-light leading-[1.75] text-white/60">
            Or write directly to{" "}
            <a
              href={`mailto:${SITE.email}`}
              className="text-white/90 underline decoration-white/25 underline-offset-8 transition-colors hover:decoration-lavender focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-lavender"
            >
              {SITE.email}
            </a>
          </p>
        </Reveal>
      </div>

      {/* bottom bar */}
      <div className="relative z-10 mx-auto max-w-310 px-6 pb-10 sm:px-10 lg:px-16">
        <div className="flex flex-col gap-10 border-t border-white/10 pt-10 lg:flex-row lg:items-center lg:justify-between">
          <a
            href="#home"
            aria-label="Udham Singh, back to the top"
            className="text-[13px] focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-lavender sm:text-sm"
          >
            <Logo />
          </a>

          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-x-9 gap-y-4"
          >
            {NAV.map((n) => (
              <a key={n.label} href={n.href} className={linkCls}>
                {n.label.toUpperCase()}
              </a>
            ))}
            <button
              type="button"
              onClick={() => setContact(true)}
              aria-haspopup="dialog"
              className={linkCls}
            >
              CONTACT
            </button>
          </nav>

          <ul
            className="flex flex-wrap items-center gap-x-7 gap-y-3"
            aria-label="Social links"
          >
            {SITE.socials.map((s) => (
              <li key={s.label}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkCls}
                >
                  {s.label.toUpperCase()} <span aria-hidden>↗</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10 flex items-center justify-between gap-6 text-[10px] tracking-[0.24em] text-white/40">
          <p>
            © <Suspense fallback="2026">{<CopyrightYear />}</Suspense>{" "}
            {SITE.name}. ALL RIGHTS RESERVED.
          </p>
          <a
            href="#home"
            aria-label="Back to top"
            className="group flex items-center gap-3 text-white/55 transition-colors hover:text-white focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-lavender"
          >
            <span className="hidden sm:inline">BACK TO TOP</span>
            <span className="grid h-10 w-10 place-items-center rounded-full border border-white/20 transition-colors group-hover:border-lavender">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M12 19V5" />
                <path d="m6 11 6-6 6 6" />
              </svg>
            </span>
          </a>
        </div>
      </div>

      <ContactDialog open={contact} onClose={() => setContact(false)} />
    </footer>
  );
}
