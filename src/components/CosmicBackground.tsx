"use client";
import { useEffect, useRef } from "react";
import Fleet from "./Fleet";
import { spaceFragment, spaceVertex } from "./space-shaders";

type Props = { motion: boolean; accent: string; secondary: string; intensity: number };
const rgb = (hex: string) =>
  [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);

export default function CosmicBackground({ motion, accent, secondary, intensity }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const clock = useRef(18.5);
  const motionRef = useRef(motion);
  const controls = useRef<{ refresh: () => void } | null>(null);
  useEffect(() => {
    motionRef.current = motion;
    controls.current?.refresh();
  }, [motion]);
  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    let frame = 0,
      lastFrame = 0,
      previous = 0,
      scroll = 0,
      lost = false;
    let release = () => {};
    let render: (() => void) | null = null;
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - lastFrame < 33) return;
      clock.current += Math.min((now - previous) / 1000, 0.08);
      lastFrame = now;
      previous = now;
      pointer.x += (pointer.targetX - pointer.x) * 0.06;
      pointer.y += (pointer.targetY - pointer.y) * 0.06;
      render?.();
    };
    const refresh = () => {
      stop();
      if (lost || !render) return;
      render();
      if (motionRef.current && !media.matches && !document.hidden) {
        previous = performance.now();
        lastFrame = previous;
        frame = requestAnimationFrame(tick);
      }
    };
    const resize = () => {
      const scale = Math.min(devicePixelRatio, innerWidth < 700 ? 1 : 1.15, 1680 / innerWidth);
      canvas.width = Math.max(1, Math.round(innerWidth * scale));
      canvas.height = Math.max(1, Math.round(innerHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      render?.();
    };
    const onScroll = () => {
      if (!motionRef.current || media.matches) return;
      scroll =
        (window.scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) * 3;
    };
    const move = (event: PointerEvent) => {
      pointer.targetX = event.clientX / innerWidth - 0.5;
      pointer.targetY = 0.5 - event.clientY / innerHeight;
    };
    const initialize = () => {
      release();
      render = null;
      canvas.dataset.ready = "false";
      const compile = (type: number, source: string) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };
      const vs = compile(gl.VERTEX_SHADER, spaceVertex),
        fs = compile(gl.FRAGMENT_SHADER, spaceFragment);
      if (!vs || !fs) {
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
        return;
      }
      const program = gl.createProgram();
      if (!program) {
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        return;
      }
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        return;
      }
      gl.useProgram(program);
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW,
      );
      const position = gl.getAttribLocation(program, "a_position");
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      const uniforms = Object.fromEntries(
        ["resolution", "pointer", "time", "scroll", "intensity", "accent", "secondary"].map(
          (name) => [name, gl.getUniformLocation(program, `u_${name}`)],
        ),
      );
      gl.uniform3fv(uniforms.accent, rgb(accent));
      gl.uniform3fv(uniforms.secondary, rgb(secondary));
      gl.uniform1f(uniforms.intensity, intensity);
      render = () => {
        gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
        gl.uniform2f(uniforms.pointer, pointer.x, pointer.y);
        gl.uniform1f(uniforms.time, clock.current);
        gl.uniform1f(uniforms.scroll, scroll);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        canvas.dataset.ready = "true";
      };
      release = () => {
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      };
      resize();
      refresh();
    };
    const onLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      stop();
      canvas.dataset.ready = "false";
    };
    const onRestored = () => {
      lost = false;
      initialize();
    };
    controls.current = { refresh };
    onScroll();
    initialize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    media.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    return () => {
      stop();
      controls.current = null;
      release();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", onScroll);
      media.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
    };
  }, [accent, secondary, intensity]);
  return (
    <div className="cosmos event-horizon" aria-hidden="true">
      <div className="cosmos-fallback" />
      <canvas ref={ref} className="cosmos-canvas" />
      <Fleet motion={motion} />
      <div className="cosmos-shade" />
    </div>
  );
}
