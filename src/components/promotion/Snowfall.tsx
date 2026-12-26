"use client";

import { useEffect, useRef } from "react";

const SPRITE = 48;

/** One six-armed snowflake: blue so it shows on white, with a white edge so it shows on photos and dark panels. */
function drawFlake(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = SPRITE;
  const g = c.getContext("2d");
  if (!g) return c;
  g.translate(SPRITE / 2, SPRITE / 2);
  g.lineCap = "round";
  for (const [colour, width] of [["#ffffff", 7], ["#8a97ff", 3.5]] as const) {
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const at = (r: number, turn = 0) => [Math.cos(a + turn) * r, Math.sin(a + turn) * r] as const;
      g.moveTo(0, 0);
      g.lineTo(...at(19));
      g.moveTo(...at(17, 0.38));
      g.lineTo(...at(11));
      g.lineTo(...at(17, -0.38));
    }
    g.stroke();
  }
  return c;
}

/** Decorative only: never blocks taps, stops in background tabs, and is off for people who ask for less motion. */
export function Snowfall({ faint = false }: { faint?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sprite = drawFlake();
    let w = 0;
    let h = 0;
    let frame = 0;
    let last = 0;

    const flake = (y: number) => ({ x: Math.random() * w, y, size: 9 + Math.random() * 13, speed: 28 + Math.random() * 42, sway: Math.random() * 6.3, spin: (Math.random() - 0.5) * 0.8 });
    let flakes: ReturnType<typeof flake>[] = [];

    const resize = () => {
      const oldWidth = w;
      w = window.innerWidth;
      h = window.innerHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * scale;
      canvas.height = h * scale;
      g.setTransform(scale, 0, 0, scale, 0, 0);
      // Phones resize when the address bar hides, so only start again if the width changed
      if (w !== oldWidth) flakes = Array.from({ length: Math.min(60, Math.round(w / 16)) }, () => flake(Math.random() * h));
    };

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      g.clearRect(0, 0, w, h);
      flakes.forEach((f, i) => {
        f.y += f.speed * dt;
        f.sway += dt;
        if (f.y > h + f.size) f = flakes[i] = flake(-f.size);
        g.save();
        g.translate(f.x + Math.sin(f.sway) * 14, f.y);
        g.rotate(f.sway * f.spin);
        g.drawImage(sprite, -f.size / 2, -f.size / 2, f.size, f.size);
        g.restore();
      });
      frame = requestAnimationFrame(draw);
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      g.clearRect(0, 0, w, h);
      if (reduced.matches || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };

    resize();
    sync();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none fixed inset-0 z-[45] size-full ${faint ? "opacity-35" : "opacity-80"}`} />;
}
