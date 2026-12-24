"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

const RADIUS = 260; // px
const EASE = 0.14; // lerp factor per frame (1 = no easing)

/** Soft feathered spotlight: solid core, then eases to fully transparent at RADIUS. */
const MASK = `radial-gradient(circle ${RADIUS}px at var(--rx, -9999px) var(--ry, -9999px),
  rgba(0,0,0,1) 0%,
  rgba(0,0,0,1) 38%,
  rgba(0,0,0,0.82) 52%,
  rgba(0,0,0,0.5) 68%,
  rgba(0,0,0,0.18) 84%,
  rgba(0,0,0,0) 100%)`;

/** Faint lavender halo that follows the same point, for the glowing edge. */
const GLOW = `radial-gradient(circle ${RADIUS + 40}px at var(--rx, -9999px) var(--ry, -9999px),
  rgba(185,168,255,0) 0%,
  rgba(185,168,255,0) 58%,
  rgba(185,168,255,0.10) 76%,
  rgba(185,168,255,0.04) 90%,
  rgba(185,168,255,0) 100%)`;

/**
 * Renders the reveal image over the hero, visible only inside a circle
 * that eases toward the cursor. Listens on its parent element (the hero),
 * while the layer itself has pointer-events: none.
 */
export default function CursorReveal() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const hero = layer?.parentElement;

    if (!layer || !hero) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const ease = reduceMotion ? 1 : EASE;

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let raf = 0;
    let active = false;

    const paint = () => {
      layer.style.setProperty("--rx", `${current.x}px`);
      layer.style.setProperty("--ry", `${current.y}px`);
    };

    const tick = () => {
      current.x += (target.x - current.x) * ease;
      current.y += (target.y - current.y) * ease;

      if (
        Math.abs(target.x - current.x) < 0.1 &&
        Math.abs(target.y - current.y) < 0.1
      ) {
        current.x = target.x;
        current.y = target.y;
        paint();
        raf = 0;
        return;
      }

      paint();
      raf = requestAnimationFrame(tick);
    };

    const updateTarget = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect();

      target.x = e.clientX - r.left;
      target.y = e.clientY - r.top;
    };

    const show = () => {
      active = true;
      layer.style.opacity = "1";
      layer.style.visibility = "visible";
    };

    const hide = () => {
      active = false;
      layer.style.opacity = "0";

      // Fully hidden once the fade finishes.
      window.setTimeout(() => {
        if (!active) layer.style.visibility = "hidden";
      }, 260);
    };

    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;

      updateTarget(e);
      // Start at the cursor so the spotlight doesn't sweep in from the last position.
      current.x = target.x;
      current.y = target.y;

      paint();
      show();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;

      updateTarget(e);

      if (!active) {
        current.x = target.x;
        current.y = target.y;
        paint();
        show();
      }

      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onLeave = () => {
      hide();
    };

    hero.addEventListener("pointerenter", onEnter);
    hero.addEventListener("pointermove", onMove);
    hero.addEventListener("pointerleave", onLeave);

    return () => {
      hero.removeEventListener("pointerenter", onEnter);
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);

      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-5 transition-opacity duration-300 ease-out"
      style={{ opacity: 0, visibility: "hidden" }}
    >
      {/* Reveal image, same fit and focal point as the base so both align exactly. */}
      <div
        className="absolute inset-0"
        style={{ WebkitMaskImage: MASK, maskImage: MASK }}
      >
        <Image
          src="/backgrounds/hero-reveal.png"
          alt=""
          fill
          quality={95}
          sizes="100vw"
          loading="eager"
          className="object-cover object-[50%_42%]"
        />
      </div>

      {/* Glowing edge */}
      <div className="absolute inset-0" style={{ background: GLOW }} />
    </div>
  );
}
