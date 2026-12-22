import { useEffect, useRef } from 'react';
import { Mic, Square } from 'lucide-react';

interface VoiceOrbProps {
  accentHex: string;
  state: 'idle' | 'connecting' | 'listening' | 'speaking' | 'thinking';
  getEnergy: () => number;
  label: string;
  sublabel: string;
  onClick: () => void;
  disabled?: boolean;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function VoiceOrb({
  accentHex,
  state,
  getEnergy,
  label,
  sublabel,
  onClick,
  disabled,
}: VoiceOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  const accentRef = useRef(accentHex);
  const energyFnRef = useRef(getEnergy);

  stateRef.current = state;
  accentRef.current = accentHex;
  energyFnRef.current = getEnergy;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 340;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    let rafId = 0;
    let phase = 0;
    let smoothEnergy = 0;

    const draw = () => {
      const currentState = stateRef.current;
      const [r, g, b] = hexToRgb(accentRef.current);
      const rawEnergy = energyFnRef.current();
      const targetEnergy =
        currentState === 'speaking'
          ? Math.max(0.28, rawEnergy)
          : currentState === 'listening'
            ? Math.max(0.14, rawEnergy)
            : currentState === 'thinking' || currentState === 'connecting'
              ? 0.2
              : Math.max(0.03, rawEnergy * 0.45);

      smoothEnergy += (targetEnergy - smoothEnergy) * 0.14;
      phase +=
        currentState === 'speaking'
          ? 0.055
          : currentState === 'listening'
            ? 0.032
            : currentState === 'thinking' || currentState === 'connecting'
              ? 0.048
              : 0.014;

      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;

      // Ambient warm halo
      const haloRadius = 112 + smoothEnergy * 48 + Math.sin(phase * 0.8) * 6;
      const halo = ctx.createRadialGradient(cx, cy, 34, cx, cy, haloRadius);
      halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.32 + smoothEnergy * 0.28})`);
      halo.addColorStop(0.52, `rgba(${r}, ${g}, ${b}, ${0.1 + smoothEnergy * 0.1})`);
      halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // Layered organic acoustic contour rings
      const layers = currentState === 'idle' ? 2 : 3;
      for (let l = 0; l < layers; l++) {
        const baseR = 88 + l * 16 + smoothEnergy * (18 + l * 8);
        const alpha = (currentState === 'idle' ? 0.18 : 0.34) - l * 0.08;
        ctx.beginPath();
        const steps = 96;
        for (let i = 0; i <= steps; i++) {
          const angle = (i / steps) * Math.PI * 2;
          const wave1 = Math.sin(angle * 3 + phase + l * 1.1) * (3 + smoothEnergy * 11);
          const wave2 = Math.cos(angle * 5 - phase * 1.3 + l * 0.7) * (2 + smoothEnergy * 7);
          const rad = baseR + wave1 + wave2;
          const x = cx + Math.cos(angle) * rad;
          const y = cy + Math.sin(angle) * rad;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${Math.max(0.06, alpha)})`;
        ctx.lineWidth = l === 0 ? 1.6 : 1.1;
        ctx.stroke();
      }

      // Sculpted inner translucent ring
      ctx.beginPath();
      ctx.arc(cx, cy, 78 + smoothEnergy * 5, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(245, 242, 236, ${currentState === 'idle' ? 0.14 : 0.28})`;
      ctx.lineWidth = 1;
      ctx.stroke();

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const isActive = state === 'listening' || state === 'speaking' || state === 'connecting';

  return (
    <div className="relative flex flex-col items-center justify-center select-none w-full">
      <div className="relative w-[min(280px,74vw)] h-[min(280px,74vw)] max-h-[36dvh] max-w-[36dvh] sm:max-h-[320px] sm:max-w-[320px] sm:w-[320px] sm:h-[320px] flex items-center justify-center">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={isActive ? 'Stop conversation' : label}
          className="group relative z-10 w-[132px] h-[132px] sm:w-[164px] sm:h-[164px] rounded-full flex flex-col items-center justify-center transition-transform duration-200 ease-out active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F2EC]/60 cursor-pointer disabled:opacity-60"
          style={{
            background: isActive
              ? `radial-gradient(circle at 32% 28%, ${accentHex}, #1A1A20 78%)`
              : `radial-gradient(circle at 32% 28%, rgba(245,242,236,0.18), #17171C 68%)`,
            boxShadow: isActive
              ? `0 20px 60px -14px ${accentHex}66, inset 0 1px 1px rgba(255,255,255,0.28)`
              : `0 24px 54px -18px rgba(0,0,0,0.75), inset 0 1px 1px rgba(255,255,255,0.16)`,
            border: `1px solid ${isActive ? `${accentHex}99` : 'rgba(245,242,236,0.14)'}`,
          }}
        >
          {isActive ? (
            <Square className="w-7 h-7 text-[#F5F2EC] fill-[#F5F2EC]/90 transition-transform duration-200 group-hover:scale-105" />
          ) : (
            <Mic
              className="w-8 h-8 transition-transform duration-200 group-hover:scale-105"
              style={{ color: '#F5F2EC' }}
            />
          )}
          <span className="mt-2.5 text-sm font-medium tracking-tight text-[#F5F2EC] whitespace-nowrap">
            {label}
          </span>
        </button>
      </div>
      <p className="mt-1 text-xs sm:text-sm text-[#B4ADA1] text-center max-w-xs leading-relaxed">
        {sublabel}
      </p>
    </div>
  );
}
