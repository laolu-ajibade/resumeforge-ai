"use client";

import { useEffect, useRef } from "react";

type FireParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  isSpark: boolean;
  swayPhase: number;
};

const DEFAULT_CANVAS_SIZE = 180;
const FLAME_COLORS = [
  "#FEF08A", // hot yellow-white core
  "#FACC15", // bright yellow
  "#F97316", // vivid orange
  "#EA580B", // deep orange
  "#DC2626", // ember red
] as const;

function pickFlameColor(progress: number): string {
  if (progress < 0.18) return FLAME_COLORS[0];
  if (progress < 0.38) return FLAME_COLORS[1];
  if (progress < 0.62) return FLAME_COLORS[2];
  if (progress < 0.84) return FLAME_COLORS[3];
  return FLAME_COLORS[4];
}

function createParticle(size: number, isSpark: boolean): FireParticle {
  const scale = size / DEFAULT_CANVAS_SIZE;
  const centerX = size / 2;
  const baseY = size * 0.72;
  const spread = (isSpark ? 26 : 20) * scale;
  return {
    x: centerX + (Math.random() - 0.5) * spread * 2,
    y: baseY + (Math.random() - 0.5) * 10 * scale,
    vx: (Math.random() - 0.5) * (isSpark ? 1.4 : 0.65) * scale,
    vy: (isSpark ? -(2.1 + Math.random() * 2.0) : -(1.3 + Math.random() * 1.5)) * scale,
    radius: (isSpark ? 1.4 + Math.random() * 1.6 : 7 + Math.random() * 11) * scale,
    life: 0,
    maxLife: isSpark ? 28 + Math.random() * 28 : 26 + Math.random() * 22,
    isSpark,
    swayPhase: Math.random() * Math.PI * 2,
  };
}

/**
 * Reusable 60fps canvas burning fire animation scaled to any square pixel size.
 */
export function BurningFireCanvas({
  size = DEFAULT_CANVAS_SIZE,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const scale = size / DEFAULT_CANVAS_SIZE;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const particles: FireParticle[] = [];
    for (let i = 0; i < 42; i++) {
      const p = createParticle(size, i % 6 === 0);
      p.life = Math.random() * p.maxLife * 0.8;
      p.y += p.vy * p.life;
      particles.push(p);
    }

    const drawFrame = (timeMs: number) => {
      ctx.clearRect(0, 0, size, size);

      if (!reducedMotion) {
        for (let i = 0; i < 3; i++) {
          particles.push(createParticle(size, false));
        }
        if (Math.random() < 0.45) {
          particles.push(createParticle(size, true));
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (!reducedMotion) {
          p.life += 1;
          const sway =
            Math.sin(timeMs * 0.01 + p.swayPhase + p.life * 0.15) * 0.35 * scale;
          p.x += p.vx + sway;
          p.y += p.vy;
          p.vx *= 0.985;
        }

        const progress = p.life / p.maxLife;
        if (progress >= 1) {
          particles.splice(i, 1);
          continue;
        }

        const alpha = p.isSpark
          ? Math.max(0, 1 - progress)
          : Math.max(0, (1 - progress) * 0.85);
        const currentRadius = p.isSpark
          ? Math.max(0.6, p.radius * (1 - progress * 0.4))
          : Math.max(1.0, p.radius * (1 - progress * 0.72));

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pickFlameColor(progress);
        ctx.beginPath();
        if (p.isSpark) {
          ctx.arc(p.x, p.y, currentRadius, 0, Math.PI * 2);
        } else {
          ctx.ellipse(
            p.x,
            p.y,
            currentRadius * 0.78,
            currentRadius * 1.25,
            0,
            0,
            Math.PI * 2,
          );
        }
        ctx.fill();
        ctx.restore();
      }
    };

    if (reducedMotion) {
      drawFrame(0);
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      drawFrame(now);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`pointer-events-none shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}

/**
 * Centered full-screen burning fire overlay shown while the Tough Love Roast is running.
 */
export function RoastFireOverlay({ isOpen }: { isOpen: boolean }) {
  if (!isOpen) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Roasting your resume"
      className="fixed inset-0 z-50 flex items-center justify-center bg-white/45 backdrop-blur-[5px] pointer-events-none p-4"
    >
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="relative w-[180px] h-[180px] flex items-center justify-center">
          <BurningFireCanvas size={DEFAULT_CANVAS_SIZE} />
        </div>
        <h3 className="text-base font-bold text-[#18181B] font-display tracking-tight -mt-2 [text-shadow:0_1px_10px_rgba(255,255,255,0.95)]">
          Roasting your resume
        </h3>
      </div>
    </div>
  );
}
