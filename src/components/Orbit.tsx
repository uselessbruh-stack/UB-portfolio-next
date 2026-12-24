"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { ArrowRight, Orbit, Telescope, X } from "lucide-react";

const worlds = [
  ["Solaire", "#ff842f", "#ffdd81", "#561205"],
  ["Marea", "#0ee9ba", "#ceffde", "#004452"],
  ["Cinder", "#ff4939", "#ffc674", "#600906"],
  ["Keel", "#2aa7ff", "#cffafa", "#012656"],
  ["Sorrel", "#9ee742", "#ffffab", "#025439"],
];

// Deterministic coordinates keep the server and browser star maps identical.
const stars = Array.from({ length: 82 }, (_, i) => ({
  x: (i * 113 + i * i * 7) % 379,
  y: (i * 131 + i * i * 3) % 227,
}));

export function OrbitIllustration({ start }: { start: number }) {
  const [index, setIndex] = useState(start % worlds.length);
  const [name, tone, light, shade] = worlds[index];
  return (
    <button
      type="button"
      className="orbit-illustration"
      style={{ "--world": tone } as CSSProperties}
      aria-label={"Change planet, currently " + name}
      onClick={() => setIndex((index + 1) % worlds.length)}
    >
      <svg viewBox="0 0 380 230" aria-hidden="true">
        <defs>
          <radialGradient id="halo">
            <stop stopColor={tone} stopOpacity=".55" />
            <stop offset="1" stopColor={shade} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="terrain" cx=".23" cy=".18" r=".85">
            <stop stopColor={light} />
            <stop offset=".48" stopColor={tone} />
            <stop offset="1" stopColor={shade} />
          </radialGradient>
          <radialGradient id="shadow" cx=".82" cy=".73" r=".96">
            <stop stopColor="#010202" />
            <stop offset=".49" stopColor="#030606" stopOpacity=".96" />
            <stop offset=".85" stopColor={shade} stopOpacity=".12" />
            <stop offset=".98" stopColor={light} stopOpacity=".66" />
          </radialGradient>
          <filter id="marble" x="0" y="0" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency=".028 .093"
              numOctaves="5"
              seed={index + 4}
              result="rock"
            />
            <feColorMatrix in="rock" type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncR type="linear" slope="3.8" intercept="-1.4" />
              <feFuncG type="linear" slope="3.8" intercept="-1.4" />
              <feFuncB type="linear" slope="3.8" intercept="-1.4" />
            </feComponentTransfer>
            <feBlend in2="SourceGraphic" mode="overlay" />
          </filter>
          <clipPath id="sphere">
            <circle cx="190" cy="110" r="75" />
          </clipPath>
        </defs>
        <ellipse cx="180" cy="105" rx="185" ry="113" fill="url(#halo)" />
        {stars.map(({ x, y }, i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={i % 7 === 0 ? 1.2 : 0.65}
            fill="white"
            opacity={0.3 + (i % 6) * 0.11}
          />
        ))}
        <g transform="rotate(-23 190 110)" stroke={light} fill="none">
          <ellipse cx="190" cy="110" rx="181" ry="48" opacity=".32" strokeDasharray="2 5" />
          <ellipse cx="190" cy="110" rx="161" ry="36" opacity=".38" />
          <ellipse cx="190" cy="110" rx="139" ry="29" strokeWidth="6" opacity=".15" />
          <circle cx="32" cy="104" r="4" fill={light} />
        </g>
        <g key={name} className="orbit-sphere" clipPath="url(#sphere)">
          <rect
            x="112"
            y="32"
            width="156"
            height="156"
            fill="url(#terrain)"
            filter="url(#marble)"
          />
          <circle cx="190" cy="110" r="75" fill="url(#shadow)" />
        </g>
        <g transform="rotate(-23 190 110)" fill="none" stroke={light}>
          <path d="M29 110a161 36 0 0 0 322 0" opacity=".69" />
          <path d="M51 110a139 29 0 0 0 278 0" strokeWidth="6" opacity=".21" />
          <path d="M51 110a139 29 0 0 0 278 0" strokeDasharray="1 3" opacity=".74" />
          <circle cx="314" cy="133" r="5" fill={tone} />
        </g>
        <g className="orbit-moon">
          <circle cx="291" cy="137" r="13" fill="url(#terrain)" />
          <circle cx="291" cy="137" r="13" fill="url(#shadow)" />
        </g>
      </svg>
      <span aria-live="polite">
        <Orbit size={13} />
        {name}
        <ArrowRight size={13} />
      </span>
    </button>
  );
}

export function SkyViewer({ motion }: { motion: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const viewer = dialog.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    viewer.showModal();
    return () => {
      document.body.style.overflow = overflow;
      viewer.close();
    };
  }, [open]);
  function shoot(event: MouseEvent<HTMLButtonElement>) {
    const surface = event.currentTarget;
    const x = event.detail ? event.clientX : innerWidth / 2;
    const y = event.detail ? event.clientY : innerHeight / 2;
    const still = !motion || matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (let i = 0; i < (still ? 1 : 4); i++) {
      const star = document.createElement("i");
      star.style.left = x + i * 15 + "px";
      star.style.top = y - i * 20 + "px";
      surface.append(star);
      const flight = star.animate(
        still
          ? [{ opacity: 1 }, { opacity: 0 }]
          : [
              { translate: "-28vw -14vw", opacity: 0 },
              { translate: "0 0", opacity: 1, offset: 0.4 },
              { translate: "44vw 22vw", opacity: 0 },
            ],
        { duration: still ? 500 : 920, delay: i * 70 },
      );
      flight.onfinish = () => star.remove();
    }
  }
  return (
    <>
      <button className="view-sky" onClick={() => setOpen(true)}>
        <Telescope size={16} />
        Explore sky
      </button>
      <dialog
        ref={dialog}
        aria-label="Explore the sky"
        className="sky-viewer"
        onCancel={() => setOpen(false)}
      >
        <button className="launch-star" aria-label="Launch shooting stars" onClick={shoot} />
        <button className="exit-sky" onClick={() => setOpen(false)}>
          <X size={16} />
          Return to portfolio
        </button>
        <span>Tap anywhere to launch a shooting star</span>
      </dialog>
    </>
  );
}
