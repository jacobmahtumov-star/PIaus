import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

type BreathPatternId = 'box' | 'relax' | 'sigh';

const PATTERNS: Array<{
  id: BreathPatternId;
  label: string;
  subtitle: string;
  steps: Array<{ phase: string; sec: number; scale: number }>;
}> = [
  {
    id: 'relax',
    label: '4-7-8 Calm',
    subtitle: 'Settles nerves before sleep',
    steps: [
      { phase: 'Inhale gently', sec: 4, scale: 1.28 },
      { phase: 'Hold softly', sec: 7, scale: 1.28 },
      { phase: 'Exhale slow', sec: 8, scale: 0.78 },
    ],
  },
  {
    id: 'box',
    label: 'Box 4-4-4-4',
    subtitle: 'Steadies focus & clarity',
    steps: [
      { phase: 'Inhale', sec: 4, scale: 1.25 },
      { phase: 'Hold', sec: 4, scale: 1.25 },
      { phase: 'Exhale', sec: 4, scale: 0.8 },
      { phase: 'Rest', sec: 4, scale: 0.8 },
    ],
  },
  {
    id: 'sigh',
    label: 'Deep Reset',
    subtitle: 'Two quick sips, long sigh',
    steps: [
      { phase: 'Inhale deep', sec: 3, scale: 1.2 },
      { phase: 'Top up sip', sec: 1, scale: 1.32 },
      { phase: 'Long exhale', sec: 6, scale: 0.78 },
    ],
  },
];

interface BreathingPacerProps {
  accentHex?: string;
  compact?: boolean;
}

export function BreathingPacer({ accentHex = '#E8A054', compact = false }: BreathingPacerProps) {
  const [patternId, setPatternId] = useState<BreathPatternId>('relax');
  const [running, setRunning] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [remaining, setRemaining] = useState(PATTERNS[0].steps[0].sec);
  const [cycles, setCycles] = useState(0);

  const pattern = PATTERNS.find((p) => p.id === patternId) || PATTERNS[0];
  const currentStep = pattern.steps[stepIdx] || pattern.steps[0];

  useEffect(() => {
    setRunning(false);
    setStepIdx(0);
    setRemaining(pattern.steps[0].sec);
    setCycles(0);
  }, [patternId, pattern.steps]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev > 1) return prev - 1;
        const nextIdx = (stepIdx + 1) % pattern.steps.length;
        setStepIdx(nextIdx);
        if (nextIdx === 0) setCycles((c) => c + 1);
        return pattern.steps[nextIdx].sec;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, stepIdx, pattern.steps]);

  const orbScale = running ? currentStep.scale : 0.94;
  const transitionMs = running ? currentStep.sec * 950 : 600;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1.5 flex-wrap">
        {PATTERNS.map((p) => {
          const active = patternId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPatternId(p.id)}
              className={`px-3 py-1.5 min-h-[34px] rounded-full text-xs font-medium cursor-pointer transition-all active:scale-[0.96] border ${
                active
                  ? 'bg-[#F5F2EC] border-[#F5F2EC] text-[#0C0C0E]'
                  : 'bg-white/[0.04] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className={`flex flex-col items-center justify-center ${compact ? 'py-5' : 'py-8'}`}>
        <div className="relative flex items-center justify-center w-40 h-40">
          <div
            className="w-28 h-28 rounded-full flex items-center justify-center transition-transform ease-in-out"
            style={{
              transform: `scale(${orbScale})`,
              transitionDuration: `${transitionMs}ms`,
              background: `radial-gradient(circle, ${accentHex}44 0%, ${accentHex}14 68%, transparent 100%)`,
              border: `1px solid ${accentHex}66`,
              boxShadow: running ? `0 0 40px -6px ${accentHex}55` : 'none',
            }}
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="font-mono tabular-nums text-2xl text-[#F5F2EC]">
              {running ? remaining : '·'}
            </span>
            <span className="text-xs text-[#B4ADA1] mt-0.5">
              {running ? currentStep.phase : pattern.subtitle}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 mt-4">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="px-5 py-2 min-h-[40px] rounded-full text-xs font-medium text-[#0C0C0E] hover:opacity-90 active:scale-[0.96] transition-all flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: accentHex }}
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {running ? 'Pause' : 'Start breathing'}
          </button>
          {(running || cycles > 0) && (
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setStepIdx(0);
                setRemaining(pattern.steps[0].sec);
                setCycles(0);
              }}
              aria-label="Reset breathing cycle"
              className="min-w-[40px] min-h-[40px] rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] active:scale-[0.95] flex items-center justify-center text-[#B4ADA1] cursor-pointer transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {cycles > 0 && (
          <p className="text-[11px] text-[#7C766C] mt-2">
            {cycles} calm cycle{cycles === 1 ? '' : 's'} completed
          </p>
        )}
      </div>
    </div>
  );
}
