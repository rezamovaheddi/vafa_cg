"use client";
import { useEffect, useRef } from "react";

// Smooth periodic noise, sampled at several scales to curl a rising plume.
function noiseField() {
  const size = 256;
  const grid = Float32Array.from(
    { length: size * size },
    () => Math.random() - 0.5,
  );
  function at(x: number, y: number) {
    return grid[(x & 255) + ((y & 255) << 8)];
  }
  return (x: number, y: number) => {
    const left = Math.floor(x),
      top = Math.floor(y);
    const u = x - left,
      v = y - top;
    const sx = u * u * (3 - 2 * u),
      sy = v * v * (3 - 2 * v);
    const a = at(left, top) * (1 - sx) + at(left + 1, top) * sx;
    const b = at(left, top + 1) * (1 - sx) + at(left + 1, top + 1) * sx;
    return a * (1 - sy) + b * sy;
  };
}

export function Smoke() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { width, height } = canvas;
    const noise = noiseField();
    const frame = ctx.createImageData(width, height);
    const pixels = frame.data;
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = 255;
      pixels[i + 1] = 188;
      pixels[i + 2] = 113;
    }
    function paint(time: number) {
      // Warp the sampling coordinates instead of translating a smoke photograph.
      let i = 3;
      for (let row = 0; row < height; row++) {
        const y = row / height,
          rise = y * 3 + time * 0.24;
        const center = 0.46 + 0.11 * Math.sin(rise * 1.6) + 0.12 * y;
        const spread = 0.56 - 0.3 * y;
        for (let col = 0; col < width; col++) {
          const x = col / width;
          const drift = noise(x * 3 + time * 0.06, rise);
          const curl = noise(x * 4 - drift, rise * 1.7 + drift);
          const z = (x - center) / spread + drift * 0.85 + curl * 0.62;
          const fine = noise(z * 5, rise * 3 + curl * 2);
          const fold = z + fine * 0.22 + noise(z * 9 + curl, rise * 6) * 0.055;
          const edge = 1 / (1 + fold * fold * 560);
          const veil = 1 / (1 + z * z * 18);
          pixels[i] = (edge * 43 + veil * 48) * (1 + fine) * (1 - y * y);
          i += 4;
        }
      }
    }
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false,
      request = 0,
      previous = 0;
    const tick = (now: number) => {
      if (now - previous >= 1000 / 24) {
        previous = now;
        paint(now / 1000);
        ctx.putImageData(frame, 0, 0);
      }
      request = requestAnimationFrame(tick);
    };
    function update() {
      cancelAnimationFrame(request);
      if (visible && !motion.matches && !document.hidden)
        request = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(canvas);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      cancelAnimationFrame(request);
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      observer.disconnect();
    };
  }, []);
  return (
    <canvas
      ref={ref}
      className="hero-smoke"
      width={216}
      height={320}
      aria-hidden="true"
    />
  );
}
