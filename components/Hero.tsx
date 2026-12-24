"use client";

import Image from "next/image";
import { useState } from "react";
import CursorReveal from "./CursorReveal";

const NAV = [
  { label: "Home", href: "#home" },
  { label: "Work", href: "#work" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

/** Feathered, multi-stop shadow. Every stop eases to 0 alpha, so there is no visible edge. */
const SHADOW_LEFT = `
  radial-gradient(ellipse 64% 88% at 4% 52%,
    rgba(6,4,18,0.80) 0%,
    rgba(6,4,18,0.66) 22%,
    rgba(6,4,18,0.46) 40%,
    rgba(6,4,18,0.26) 56%,
    rgba(6,4,18,0.11) 70%,
    rgba(6,4,18,0.03) 82%,
    rgba(6,4,18,0) 92%)
`;
const SHADOW_TOP_LEFT = `
  radial-gradient(ellipse 38% 26% at 0% 0%,
    rgba(6,4,18,0.50) 0%,
    rgba(6,4,18,0.22) 50%,
    rgba(6,4,18,0) 100%)
`;
const SHADOW_BOTTOM_LEFT = `
  radial-gradient(ellipse 40% 30% at 0% 100%,
    rgba(6,4,18,0.55) 0%,
    rgba(6,4,18,0.24) 50%,
    rgba(6,4,18,0) 100%)
`;
const SHADOW_MOBILE = `
  linear-gradient(to top,
    rgba(6,4,18,0.88) 0%,
    rgba(6,4,18,0.74) 22%,
    rgba(6,4,18,0.46) 44%,
    rgba(6,4,18,0.16) 62%,
    rgba(6,4,18,0) 78%)
`;

export default function Hero() {
  const [open, setOpen] = useState(false);

  return (
    <section
      id="home"
      className="relative h-screen min-h-160 w-full overflow-hidden bg-[#06040f] text-white supports-[height:100dvh]:h-dvh"
    >
      {/* Background — untouched source image */}
      <Image
        src="/backgrounds/hero-bg.png"
        alt="A figure with a television for a head, crowned with flowers, stands on a reflective shoreline beneath a violet cloudscape and starry sky."
        fill
        priority
        quality={95}
        sizes="100vw"
        className="object-cover object-[50%_42%]"
      />

      {/* Cursor-following character reveal (above background, below all UI) */}
      <CursorReveal />

      {/* Atmospheric shadow (feathered, no hard edges) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 hidden md:block"
        style={{
          background: `${SHADOW_LEFT}, ${SHADOW_TOP_LEFT}, ${SHADOW_BOTTOM_LEFT}`,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 md:hidden"
        style={{ background: SHADOW_MOBILE }}
      />

      {/* Soft seam into the next section */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-11 h-32"
        style={{
          background:
            "linear-gradient(to bottom, rgba(6,4,15,0) 0%, rgba(6,4,15,0.35) 45%, rgba(6,4,15,0.8) 80%, #06040f 100%)",
        }}
      />

      {/* Header */}
      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-6 pt-7 sm:px-10 sm:pt-9 lg:px-16 lg:pt-10">
        <a
          href="#home"
          className="text-[13px] tracking-[0.34em] text-white focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-lavender sm:text-sm"
          aria-label="Udham Singh home"
        >
          <span className="font-semibold">UDHAM</span>
          <span className="font-light text-white/80">SINGH</span>
        </a>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-10 md:flex lg:gap-14"
        >
          {NAV.map((item, i) => (
            <a
              key={item.label}
              href={item.href}
              aria-current={i === 0 ? "page" : undefined}
              className={`group relative py-1 text-[13px] font-light tracking-wide transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lavender ${
                i === 0 ? "text-white" : "text-white/70"
              }`}
            >
              {item.label}
              <span
                className={`absolute -bottom-0.5 left-0 h-px bg-lavender transition-all duration-300 ${
                  i === 0 ? "w-full" : "w-0 group-hover:w-full"
                }`}
              />
            </a>
          ))}
        </nav>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          className="relative z-40 -mr-2 grid h-10 w-10 place-items-center md:hidden focus-visible:outline focus-visible:outline-lavender"
        >
          <span className="relative block h-3 w-6">
            <span
              className={`absolute left-0 h-px w-6 bg-white transition-all duration-300 ${
                open ? "top-1.5 rotate-45" : "top-0"
              }`}
            />
            <span
              className={`absolute left-0 h-px w-6 bg-white transition-all duration-300 ${
                open ? "top-1.5 -rotate-45" : "top-3"
              }`}
            />
          </span>
        </button>
      </header>

      {/* Mobile nav panel */}
      <div
        id="mobile-nav"
        className={`absolute inset-0 z-30 flex flex-col justify-center gap-7 bg-[#06040f]/85 px-6 backdrop-blur-md transition-opacity duration-300 md:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!open}
      >
        {NAV.map((item) => (
          <a
            key={item.label}
            href={item.href}
            onClick={() => setOpen(false)}
            tabIndex={open ? 0 : -1}
            className="text-3xl font-extralight tracking-tight text-white/90 hover:text-lavender"
          >
            {item.label}
          </a>
        ))}
      </div>

      {/* Main content */}
      <div className="absolute inset-0 z-20 flex items-end px-6 pb-28 sm:px-10 md:items-center md:pb-0 lg:px-16">
        <div className="w-full max-w-170 motion-safe:animate-rise-in">
          <p className="flex items-center gap-4 text-[10.5px] font-normal tracking-[0.3em] text-white/70 sm:text-[11px]">
            <span aria-hidden className="h-px w-8 bg-lavender/80 sm:w-10" />
            SOFTWARE DEVELOPER / COMPUTER SCIENCE STUDENT
          </p>

          <h1 className="mt-6 text-[clamp(2.5rem,5vw,5.1rem)] font-light leading-[1.05] tracking-[-0.03em] text-white sm:mt-8">
            Turning Ideas
            <br />
            Into{" "}
            <span className="font-normal text-lavender">Useful Products</span>
          </h1>

          <p className="mt-6 max-w-105 text-[14px] font-light leading-[1.75] text-white/70 sm:mt-8 sm:text-[15px]">
            I build web apps, smart camera tools, and small hardware projects,
            one working step at a time.
          </p>

          <a
            href="#work"
            className="group mt-9 inline-flex items-center gap-5 focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-lavender sm:mt-12"
          >
            <span className="grid h-14 w-14 place-items-center rounded-full border border-white/35 bg-white/4 backdrop-blur-[2px] transition-all duration-500 group-hover:border-lavender group-hover:bg-white/10 sm:h-15 sm:w-15">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-transform duration-500 group-hover:-rotate-45"
                aria-hidden
              >
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </span>
            <span className="text-[14px] font-light tracking-wide text-white/90 transition-colors group-hover:text-white">
              View My Work
            </span>
          </a>
        </div>
      </div>

      {/* Right vertical indicator */}
      <div
        aria-hidden
        className="absolute right-6 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-5 md:flex lg:right-12"
      >
        <span className="h-14 w-px bg-linear-to-b from-transparent to-white/40" />
        <span className="text-[10px] font-light tracking-[0.34em] text-white/65 [text-orientation:mixed] [writing-mode:vertical-rl]">
          WEB / AI / CAMERA / HARDWARE
        </span>
        <span className="h-14 w-px bg-linear-to-t from-transparent to-white/40" />
      </div>

      {/* Scroll cue */}
      <a
        href="#process"
        className="absolute bottom-7 left-6 z-20 flex items-center gap-4 text-[10px] font-light tracking-[0.3em] text-white/65 transition-colors hover:text-white focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-lavender sm:bottom-9 sm:left-10 lg:bottom-10 lg:left-16"
      >
        <span className="relative block h-9 w-5.5 rounded-full border border-white/40">
          <span className="absolute left-1/2 top-2 h-1.5 w-px -translate-x-1/2 bg-white motion-safe:animate-scroll-dot" />
        </span>
        SCROLL TO EXPLORE
      </a>
    </section>
  );
}
