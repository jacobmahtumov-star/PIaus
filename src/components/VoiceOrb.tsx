import { useEffect, useRef } from 'react';
import { Mic, Square } from 'lucide-react';
import type { CompanionOrbProfile } from '../utils/livingPresence';

interface VoiceOrbProps {
  accentHex: string;
  toneTint?: string;
  tonePulseKey?: number;
  orbProfile?: CompanionOrbProfile;
  reduceMotion?: boolean;
  state: 'idle' | 'connecting' | 'listening' | 'speaking' | 'thinking';
  getEnergy: () => number;
  label: string;
  sublabel: string;
  onClick: () => void;
  disabled?: boolean;
}

interface Ember {
  angle: number;
  dist: number;
  speed: number;
  drift: number;
  size: number;
  alpha: number;
  life: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [232, 160, 84];
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return [232, 160, 84];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

// Organic two-phase human breath: slightly quicker gentle inhale, longer soft exhale
function humanBreath(t: number): number {
  const cycle = t % (Math.PI * 2);
  const norm = cycle / (Math.PI * 2);
  if (norm < 0.38) {
    const p = norm / 0.38;
    return Math.sin(p * Math.PI * 0.5);
  }
  const p = (norm - 0.38) / 0.62;
  return Math.cos(p * Math.PI * 0.5);
}

const DEFAULT_PROFILE: CompanionOrbProfile = {
  ringStyle: 'soft',
  breathRate: 0.95,
  emberCount: 8,
  secondaryHex: '#F3C77E',
};

export function VoiceOrb({
  accentHex,
  toneTint,
  tonePulseKey = 0,
  orbProfile = DEFAULT_PROFILE,
  reduceMotion = false,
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
  const toneTintRef = useRef(toneTint || accentHex);
  const profileRef = useRef(orbProfile);
  const reduceMotionRef = useRef(reduceMotion);
  const energyFnRef = useRef(getEnergy);
  const rippleRef = useRef(0);

  stateRef.current = state;
  accentRef.current = accentHex;
  toneTintRef.current = toneTint || accentHex;
  profileRef.current = orbProfile;
  reduceMotionRef.current = reduceMotion;
  energyFnRef.current = getEnergy;

  // Trigger a gentle one-shot emotional pulse ripple when a new human tone lands
  useEffect(() => {
    if (tonePulseKey > 0) {
      rippleRef.current = 1;
    }
  }, [tonePulseKey]);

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

    // Seed gentle cinema dust-mote embers
    const embers: Ember[] = Array.from({ length: 12 }, (_, i) => ({
      angle: (i / 12) * Math.PI * 2 + Math.random() * 0.4,
      dist: 76 + Math.random() * 58,
      speed: 0.002 + Math.random() * 0.0035,
      drift: 0.08 + Math.random() * 0.14,
      size: 1.1 + Math.random() * 1.4,
      alpha: 0.18 + Math.random() * 0.28,
      life: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let phase = 0;
    let breathClock = 0;
    let smoothEnergy = 0;
    let [curR, curG, curB] = hexToRgb(accentRef.current);
    let [secR, secG, secB] = hexToRgb(profileRef.current.secondaryHex);

    const drawStatic = () => {
      const [r, g, b] = hexToRgb(toneTintRef.current || accentRef.current);
      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      const halo = ctx.createRadialGradient(cx, cy, 38, cx, cy, 128);
      halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.28)`);
      halo.addColorStop(0.58, `rgba(${r}, ${g}, ${b}, 0.08)`);
      halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, 128, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.26)`;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 78, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(245, 242, 236, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    const draw = () => {
      if (reduceMotionRef.current) {
        drawStatic();
        rafId = window.requestAnimationFrame(draw);
        return;
      }

      const currentState = stateRef.current;
      const profile = profileRef.current;
      const [tR, tG, tB] = hexToRgb(toneTintRef.current || accentRef.current);
      const [sR, sG, sB] = hexToRgb(profile.secondaryHex);

      // Velvet smooth color transition between moods & personalities
      curR += (tR - curR) * 0.04;
      curG += (tG - curG) * 0.04;
      curB += (tB - curB) * 0.04;
      secR += (sR - secR) * 0.04;
      secG += (sG - secG) * 0.04;
      secB += (sB - secB) * 0.04;

      const r = Math.round(curR);
      const g = Math.round(curG);
      const b = Math.round(curB);
      const sr = Math.round(secR);
      const sg = Math.round(secG);
      const sb = Math.round(secB);

      const rawEnergy = energyFnRef.current();
      const targetEnergy =
        currentState === 'speaking'
          ? Math.max(0.28, rawEnergy)
          : currentState === 'listening'
            ? Math.max(0.14, rawEnergy)
            : currentState === 'thinking' || currentState === 'connecting'
              ? 0.18
              : Math.max(0.02, rawEnergy * 0.4);

      smoothEnergy += (targetEnergy - smoothEnergy) * 0.13;
      const breathSpeed = 0.02 * profile.breathRate;
      breathClock += currentState === 'speaking' ? breathSpeed * 1.45 : breathSpeed;
      const breath = humanBreath(breathClock);

      phase +=
        currentState === 'speaking'
          ? 0.052 * profile.breathRate
          : currentState === 'listening'
            ? 0.03 * profile.breathRate
            : currentState === 'thinking' || currentState === 'connecting'
              ? 0.042
              : 0.013 * profile.breathRate;

      // Decay gentle emotional pulse ripple
      if (rippleRef.current > 0.004) {
        rippleRef.current *= 0.962;
      } else {
        rippleRef.current = 0;
      }

      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;

      // Warm organic breathing halo
      const haloRadius =
        112 + breath * 10 + smoothEnergy * 46 + (1 - rippleRef.current) * 0;
      const halo = ctx.createRadialGradient(cx, cy, 32, cx, cy, haloRadius);
      halo.addColorStop(
        0,
        `rgba(${r}, ${g}, ${b}, ${0.28 + breath * 0.07 + smoothEnergy * 0.25})`
      );
      halo.addColorStop(
        0.5,
        `rgba(${sr}, ${sg}, ${sb}, ${0.09 + smoothEnergy * 0.08})`
      );
      halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // One-shot warm reaction ripple bloom when new emotional tone is sensed
      if (rippleRef.current > 0.02) {
        const progress = 1 - rippleRef.current;
        const ripR = 82 + progress * 76;
        ctx.beginPath();
        ctx.arc(cx, cy, ripR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${rippleRef.current * 0.5})`;
        ctx.lineWidth = 1.8 * rippleRef.current + 0.4;
        ctx.stroke();
      }

      // Thinking inward-gathering cadence (like pausing to think of the right words)
      const thinkGather = currentState === 'thinking' ? -4 * Math.sin(phase * 1.4) : 0;

      // Personality-distinct contour rings
      const layers =
        profile.ringStyle === 'weaving'
          ? 3
          : currentState === 'idle'
            ? 2
            : 3;

      for (let l = 0; l < layers; l++) {
        const baseR =
          86 +
          breath * (profile.ringStyle === 'anchor' ? 9 : 4.5) +
          l * (profile.ringStyle === 'crisp' ? 14 : 16) +
          smoothEnergy * (16 + l * 8) +
          thinkGather;
        const alpha = (currentState === 'idle' ? 0.19 : 0.34) - l * 0.075;
        ctx.beginPath();
        const steps = 96;
        const harmonicA =
          profile.ringStyle === 'crisp'
            ? 2
            : profile.ringStyle === 'bouncy'
              ? 4
              : profile.ringStyle === 'weaving'
                ? 3 + l
                : 3;
        const harmonicB =
          profile.ringStyle === 'soft' || profile.ringStyle === 'anchor'
            ? 2
            : profile.ringStyle === 'crisp'
              ? 4
              : 5;
        const ampScale =
          profile.ringStyle === 'anchor'
            ? 0.45
            : profile.ringStyle === 'crisp'
              ? 0.65
              : profile.ringStyle === 'soft'
                ? 0.85
                : profile.ringStyle === 'bouncy'
                  ? 1.2
                  : 1;
        const dir = profile.ringStyle === 'weaving' && l % 2 === 1 ? -1 : 1;

        for (let i = 0; i <= steps; i++) {
          const angle = (i / steps) * Math.PI * 2;
          const wave1 =
            Math.sin(angle * harmonicA + phase * dir + l * 1.15) *
            (2.2 + smoothEnergy * 10.5) *
            ampScale;
          const wave2 =
            Math.cos(angle * harmonicB - phase * 1.25 * dir + l * 0.7) *
            (1.6 + smoothEnergy * 6.5) *
            ampScale;
          const rad = baseR + wave1 + wave2;
          const x = cx + Math.cos(angle) * rad;
          const y = cy + Math.sin(angle) * rad;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle =
          l === 1 && profile.ringStyle === 'weaving'
            ? `rgba(${sr}, ${sg}, ${sb}, ${Math.max(0.08, alpha)})`
            : `rgba(${r}, ${g}, ${b}, ${Math.max(0.06, alpha)})`;
        ctx.lineWidth = l === 0 ? 1.65 : 1.1;
        ctx.stroke();
      }

      // Soft drifting warm dust-mote embers around the presence
      const activeEmbers = Math.min(embers.length, profile.emberCount);
      for (let i = 0; i < activeEmbers; i++) {
        const em = embers[i];
        em.angle += em.speed * (currentState === 'speaking' ? 1.8 : 1);
        em.life += 0.015 * profile.breathRate;
        const twinkle = 0.45 + 0.55 * Math.sin(em.life);
        const rad = em.dist + Math.sin(em.life * 0.7) * 8 + smoothEnergy * 14 + breath * 4;
        const ex = cx + Math.cos(em.angle) * rad;
        const ey = cy + Math.sin(em.angle) * rad - Math.sin(em.life * 0.5) * 4;
        ctx.beginPath();
        ctx.arc(ex, ey, em.size + smoothEnergy * 0.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, ${em.alpha * twinkle * (currentState === 'idle' ? 0.8 : 1.15)})`;
        ctx.fill();
      }

      // Sculpted inner translucent ring breathing quietly with the center orb
      ctx.beginPath();
      ctx.arc(cx, cy, 78 + breath * 2.2 + smoothEnergy * 5, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(245, 242, 236, ${currentState === 'idle' ? 0.14 + breath * 0.05 : 0.28})`;
      ctx.lineWidth = 1;
      ctx.stroke();

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const isActive = state === 'listening' || state === 'speaking' || state === 'connecting';
  const liveTint = toneTint || accentHex;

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
          className="group relative z-10 w-[132px] h-[132px] sm:w-[164px] sm:h-[164px] rounded-full flex flex-col items-center justify-center transition-all duration-700 ease-out active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F2EC]/60 cursor-pointer disabled:opacity-60"
          style={{
            background: isActive
              ? `radial-gradient(circle at 32% 28%, ${liveTint}, #1A1A20 78%)`
              : `radial-gradient(circle at 32% 28%, ${liveTint}38, #17171C 72%)`,
            boxShadow: isActive
              ? `0 20px 60px -14px ${liveTint}66, inset 0 1px 1px rgba(255,255,255,0.28)`
              : `0 24px 54px -18px rgba(0,0,0,0.75), 0 0 40px -18px ${liveTint}44, inset 0 1px 1px rgba(255,255,255,0.16)`,
            border: `1px solid ${isActive ? `${liveTint}99` : `${liveTint}38`}`,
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
      <p className="mt-1 text-xs sm:text-sm text-[#C8C1B5] text-center max-w-sm leading-relaxed font-display italic transition-opacity duration-500">
        {sublabel}
      </p>
    </div>
  );
}
