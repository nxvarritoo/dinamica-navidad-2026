import { useEffect, useRef } from 'react';
import { Sparkles, Trophy, X } from 'lucide-react';

interface BingoCelebrationOverlayProps {
  winnerTeamName: string | null;
  onClose: () => void;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  shape: 'rect' | 'circle' | 'star';
  opacity: number;
  wobblePhase: number;
  wobbleSpeed: number;
}

const CONFETTI_COLORS = [
  '#C59B38', // Christmas gold
  '#FCD34D', // Warm bright gold
  '#B91C1C', // Festive crimson
  '#EF4444', // Bright red
  '#10B981', // Emerald green
  '#FAF8F4', // Snow cream
];

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerRadius: number,
  innerRadius: number
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(
      cx + Math.cos(rot) * outerRadius,
      cy + Math.sin(rot) * outerRadius
    );
    rot += step;
    ctx.lineTo(
      cx + Math.cos(rot) * innerRadius,
      cy + Math.sin(rot) * innerRadius
    );
    rot += step;
  }
  ctx.lineTo(cx, cy - outerRadius);
  ctx.closePath();
  ctx.fill();
}

export function BingoCelebrationOverlay({
  winnerTeamName,
  onClose,
}: BingoCelebrationOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!winnerTeamName) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [winnerTeamName, onClose]);

  useEffect(() => {
    if (!winnerTeamName) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const particles: ConfettiParticle[] = [];
    const shapes: ConfettiParticle['shape'][] = ['rect', 'circle', 'star'];

    const spawnBurst = (
      originX: number,
      originY: number,
      count: number,
      angleMin: number,
      angleMax: number,
      speedMin: number,
      speedMax: number
    ) => {
      for (let i = 0; i < count; i++) {
        const angle = angleMin + Math.random() * (angleMax - angleMin);
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 6 + Math.random() * 8,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          shape: shapes[Math.floor(Math.random() * shapes.length)],
          opacity: 1,
          wobblePhase: Math.random() * Math.PI * 2,
          wobbleSpeed: 0.05 + Math.random() * 0.08,
        });
      }
    };

    // Initial multi-point celebratory bursts: left cannon, right cannon, top cascade
    spawnBurst(0, height * 0.72, 70, -Math.PI * 0.42, -Math.PI * 0.1, 10, 22);
    spawnBurst(width, height * 0.72, 70, -Math.PI * 0.9, -Math.PI * 0.58, 10, 22);
    spawnBurst(width * 0.5, -10, 65, Math.PI * 0.15, Math.PI * 0.85, 3, 10);

    // Secondary delayed bursts for rich ~4-5s celebration
    const timers: number[] = [];
    timers.push(
      window.setTimeout(() => {
        spawnBurst(width * 0.2, height * 0.85, 50, -Math.PI * 0.65, -Math.PI * 0.25, 11, 21);
        spawnBurst(width * 0.8, height * 0.85, 50, -Math.PI * 0.75, -Math.PI * 0.35, 11, 21);
      }, 650)
    );
    timers.push(
      window.setTimeout(() => {
        spawnBurst(width * 0.35, -10, 45, Math.PI * 0.2, Math.PI * 0.8, 3, 9);
        spawnBurst(width * 0.65, -10, 45, Math.PI * 0.2, Math.PI * 0.8, 3, 9);
      }, 1500)
    );
    timers.push(
      window.setTimeout(() => {
        spawnBurst(width * 0.5, height * 0.55, 55, -Math.PI, 0, 7, 17);
      }, 2400)
    );

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vy += 0.26; // gravity
        p.vx *= 0.988; // air resistance
        p.vy *= 0.992;
        p.wobblePhase += p.wobbleSpeed;
        p.x += p.vx + Math.sin(p.wobblePhase) * 0.9;
        p.y += p.vy;
        p.rotation += p.vRot;

        if (elapsed > 3800) {
          p.opacity = Math.max(0, p.opacity - 0.015);
        }

        if (p.y > height + 40 || p.opacity <= 0.01) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'rect') {
          const flutterScale = Math.cos(p.wobblePhase);
          ctx.scale(1, Math.max(0.25, Math.abs(flutterScale)));
          ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64);
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.38, 0, Math.PI * 2);
          ctx.fill();
        } else {
          drawStar(ctx, 0, 0, 4, p.size * 0.55, p.size * 0.22);
        }
        ctx.restore();
      }

      if (particles.length > 0 || elapsed < 3000) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener('resize', resize);
    };
  }, [winnerTeamName]);

  if (!winnerTeamName) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex min-h-screen w-screen flex-col items-center justify-center overflow-y-auto bg-gradient-to-b from-[#072219] via-[#0E3A2D] to-[#081F17] p-6 text-[#FAF8F4]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebration-bingo-title"
    >
      {/* Full-screen Animated Confetti Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 h-full w-full"
      />

      {/* Subtle Festive Starlight Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C59B38]/12 blur-3xl" />
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#B91C1C]/18 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#C59B38]/14 blur-3xl" />
      </div>

      {/* Top-right Quick Close */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar celebración"
        className="fixed right-5 top-5 z-30 flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
      >
        <X className="h-6 w-6" />
      </button>

      {/* Main Celebration Stage */}
      <div className="relative z-20 mx-auto flex w-full max-w-3xl flex-col items-center rounded-3xl border border-[#C59B38]/45 bg-[#09281F]/85 px-6 py-10 text-center shadow-2xl backdrop-blur-sm sm:px-12 sm:py-14">
        {/* Trophy + Festive Stars */}
        <div className="relative mb-5 flex items-center justify-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#E5C16C]/70 bg-[#C59B38]/20 shadow-lg sm:h-28 sm:w-28">
            <Trophy className="h-12 w-12 text-[#FCD34D] sm:h-14 sm:w-14" />
          </div>
          <Sparkles
            aria-hidden="true"
            className="absolute -right-5 -top-2 h-7 w-7 animate-pulse text-[#FCD34D]"
          />
          <Sparkles
            aria-hidden="true"
            className="absolute -bottom-1 -left-5 h-6 w-6 animate-pulse text-[#E5C16C]"
          />
        </div>

        <h1
          id="celebration-bingo-title"
          className="font-display text-6xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-7xl md:text-8xl"
        >
          ¡BINGO!
        </h1>

        <p className="font-display mt-4 text-3xl font-bold uppercase tracking-wide text-[#FCD34D] sm:text-5xl">
          {winnerTeamName}
        </p>

        <div
          aria-hidden="true"
          className="my-5 flex items-center gap-3 text-3xl sm:text-4xl"
        >
          <span>✨</span>
          <span>🎄</span>
          <span>✨</span>
        </div>

        <p className="font-display text-2xl font-bold text-white sm:text-3xl">
          ¡Enhorabuena!
        </p>
        <p className="mt-2 max-w-xl text-base font-medium text-[#D7E3DD] sm:text-xl">
          ¡Tenemos ganador de las ExOlimpiadas Navideñas!
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#B91C1C] px-8 py-3.5 text-base font-bold tracking-wide text-white shadow-lg transition-colors hover:bg-[#991B1B] whitespace-nowrap"
          >
            Cerrar celebración
          </button>
        </div>
      </div>
    </div>
  );
}
