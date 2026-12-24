"use client";
import { useEffect, useRef } from "react";

export default function CosmicCursor({ accent, secondary }: { accent: string; secondary: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const cursor = ref.current!;
    const root = cursor.closest<HTMLElement>(".portfolio-root")!;
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const ring = cursor.querySelector<HTMLElement>(".cursor-reticle")!;
    const sparks = [...cursor.querySelectorAll<HTMLElement>(".cursor-spark")];
    const arrow = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path d="M4 3L24 14 15 17 11 26Z" fill="#0a0b09" stroke="${secondary}" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 7L17 14 12 15Z" fill="${accent}"/><circle cx="25" cy="25" r="2" fill="${accent}"/></svg>`;
    const target = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="15" cy="15" r="8" fill="#090c0b" stroke="${accent}" stroke-width="1.5"/><circle cx="15" cy="15" r="2.5" fill="${secondary}"/><path d="M15 2V7M15 23V28M2 15H7M23 15H28" stroke="${secondary}" stroke-width="1.2"/></svg>`;
    root.style.setProperty(
      "--cosmic-cursor",
      `url("data:image/svg+xml,${encodeURIComponent(arrow)}") 4 3, auto`,
    );
    root.style.setProperty(
      "--cosmic-pointer",
      `url("data:image/svg+xml,${encodeURIComponent(target)}") 15 15, pointer`,
    );
    let frame = 0,
      x = 0,
      y = 0,
      targetX = 0,
      targetY = 0,
      initialized = false;
    const trail = sparks.map(() => ({ x: 0, y: 0 }));
    const draw = () => {
      const speed = reduced.matches ? 1 : 0.2;
      x += (targetX - x) * speed;
      y += (targetY - y) * speed;
      ring.style.transform = `translate3d(${x}px,${y}px,0)`;
      trail.forEach((point, index) => {
        const previous = index ? trail[index - 1] : { x: targetX, y: targetY };
        point.x += (previous.x - point.x) * 0.32;
        point.y += (previous.y - point.y) * 0.32;
        sparks[index].style.transform = `translate3d(${point.x}px,${point.y}px,0)`;
      });
      if (
        !reduced.matches &&
        (Math.abs(targetX - x) + Math.abs(targetY - y) > 0.12 ||
          trail.some((point) => Math.abs(targetX - point.x) + Math.abs(targetY - point.y) > 0.3))
      )
        frame = requestAnimationFrame(draw);
      else frame = 0;
    };
    const hide = () => {
      cursor.dataset.active = "false";
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const move = (event: PointerEvent) => {
      if (!fine.matches || event.pointerType === "touch") return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!initialized) {
        x = targetX;
        y = targetY;
        trail.forEach((point) => {
          point.x = x;
          point.y = y;
        });
        initialized = true;
      }
      cursor.dataset.active = "true";
      const element = event.target instanceof Element ? event.target : null;
      cursor.dataset.hover = String(
        Boolean(
          element?.closest(
            "a,button:not(:disabled),summary,input[type=checkbox],input[type=range]",
          ),
        ),
      );
      cursor.dataset.text = String(
        Boolean(element?.closest("input:not([type=checkbox]):not([type=range]),textarea")),
      );
      if (!frame) draw();
    };
    const down = () => {
      cursor.dataset.pressed = "true";
    };
    const up = () => {
      cursor.dataset.pressed = "false";
    };
    const visibility = () => {
      if (document.hidden) hide();
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    document.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    document.addEventListener("visibilitychange", visibility);
    fine.addEventListener("change", hide);
    return () => {
      hide();
      root.style.removeProperty("--cosmic-cursor");
      root.style.removeProperty("--cosmic-pointer");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
      document.removeEventListener("visibilitychange", visibility);
      fine.removeEventListener("change", hide);
    };
  }, [accent, secondary]);
  return (
    <div ref={ref} className="cosmic-cursor" aria-hidden="true">
      <div className="cursor-reticle">
        <span className="cursor-orbit" />
        <span className="cursor-brackets" />
      </div>
      {[0, 1, 2, 3, 4].map((index) => (
        <span
          className="cursor-spark"
          style={{ "--spark-index": index } as React.CSSProperties}
          key={index}
        />
      ))}
    </div>
  );
}
