"use client";

import { useEffect, useRef } from "react";

// Two cruisers and a saucer share one transparent atlas. Flight, projectiles,
// shields and engine light all use the same simulation clock.
export default function Fleet({ motion }: { motion: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const clock = useRef(0);
  useEffect(() => {
    const canvas = ref.current!;
    const context = canvas.getContext("2d");
    if (!context) return;
    const ctx = context;
    const atlas = new Image();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      previous = 0,
      ready = false;
    const glow = (x: number, y: number, r: number, color: string) => {
      const light = ctx.createRadialGradient(x, y, 0, x, y, r);
      light.addColorStop(0, "#fff");
      light.addColorStop(0.16, color);
      light.addColorStop(1, color + "00");
      ctx.fillStyle = light;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    function draw() {
      if (!ready) return;
      const t = clock.current,
        w = innerWidth,
        h = innerHeight;
      ctx.clearRect(0, 0, w, h);
      const size = Math.min(w * 0.26, 340);
      const blue = "#54f4ff",
        gold = "#ff873d";
      const left = {
        x: w * (0.105 + 0.036 * Math.sin(t * 0.28)),
        y: h * (0.42 + 0.096 * Math.sin(t * 0.22)),
      };
      const right = {
        x: w * (0.885 + 0.04 * Math.sin(t * 0.26)),
        y: h * (0.61 + 0.095 * Math.cos(t * 0.25)),
      };
      const angle = Math.atan2(right.y - left.y, right.x - left.x);
      const distance = Math.hypot(right.x - left.x, right.y - left.y);
      ctx.save();
      ctx.translate(left.x, left.y);
      ctx.rotate(angle);
      for (const side of [0, 1]) {
        const x = side ? distance : 0,
          dir = side ? -1 : 1;
        const hue = side ? gold : blue;
        ctx.drawImage(
          atlas,
          0,
          side ? 363 : 0,
          1448,
          side ? 339 : 358,
          x - size / 2,
          -size / 8,
          size,
          size / 4,
        );
        glow(x - dir * size * 0.455, 0, size * (0.07 + 0.01 * Math.sin(t * 8)), hue);
        // Fire staggered pairs. Endpoint follows the opposing hull as it banks.
        for (const delay of [0, 0.34]) {
          const phase = (t + side * 2.45 + delay) % 5.6;
          const range = distance - size * 0.84;
          const impact = x + dir * (size * 0.42 + range);
          const y = delay ? size * 0.021 : -size * 0.021;
          if (phase < 1.15) {
            const head = x + dir * (size * 0.42 + (range * phase) / 1.15);
            const trail = head - dir * Math.min(65, w * 0.08);
            const beam = ctx.createLinearGradient(trail, y, head, y);
            beam.addColorStop(0, hue + "00");
            beam.addColorStop(0.88, hue);
            beam.addColorStop(1, "white");
            ctx.fillStyle = beam;
            ctx.fillRect(trail, y, head - trail, 1.5);
            glow(head, y, 5, hue);
          } else if (phase < 1.66) {
            const burst = (phase - 1.15) / 0.51;
            ctx.save();
            ctx.globalAlpha = (1 - burst) * 0.8;
            glow(impact, y, size * (0.04 + burst * 0.13), hue);
            ctx.strokeStyle = hue;
            ctx.beginPath();
            ctx.arc(impact, y, 2 + burst * size * 0.12, 0, Math.PI * 2);
            ctx.stroke();
            for (let i = 0; i < 9; i++) {
              const a = i * 2.4,
                r = size * burst * (0.1 + i * 0.012);
              ctx.fillStyle = i % 2 ? hue : "white";
              ctx.fillRect(impact + Math.cos(a) * r, y + Math.sin(a) * r, 2, 2);
            }
            ctx.restore();
          }
        }
      }
      ctx.restore();
      const cycle = t * 0.21 + 0.72;
      const ufo = Math.min(154, w * 0.16) * (1 + 0.18 * Math.sin(cycle));
      ctx.save();
      ctx.translate(
        w * (0.5 - 0.44 * Math.cos(cycle)),
        h * (0.13 + 0.055 * Math.sin(cycle * 2)) + 4 * Math.sin(t * 2),
      );
      ctx.rotate(0.16 * Math.sin(cycle * 2 + 0.6));
      ctx.drawImage(atlas, 124, 706, 1200, 380, -ufo / 2, -ufo * 0.16, ufo, ufo * 0.32);
      glow(0, ufo * 0.14, ufo * 0.085, gold);
      ctx.restore();
    }
    const resize = () => {
      const scale = Math.min(1.5, devicePixelRatio);
      canvas.width = Math.round(innerWidth * scale);
      canvas.height = Math.round(innerHeight * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      draw();
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - previous < 33) return;
      clock.current += Math.min(0.09, (now - previous) * 0.001);
      previous = now;
      draw();
    };
    const refresh = () => {
      cancelAnimationFrame(frame);
      if (!ready || document.hidden) return;
      draw();
      previous = performance.now();
      if (motion && !reduced.matches) frame = requestAnimationFrame(tick);
    };
    atlas.onload = () => {
      ready = true;
      resize();
      refresh();
    };
    atlas.src = "/assets/fleet.webp";
    document.addEventListener("visibilitychange", refresh);
    reduced.addEventListener("change", refresh);
    window.addEventListener("resize", resize);
    return () => {
      atlas.onload = null;
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", refresh);
      reduced.removeEventListener("change", refresh);
      window.removeEventListener("resize", resize);
    };
  }, [motion]);
  return <canvas className="fleet" ref={ref} />;
}
