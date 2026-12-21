import { useState } from 'react';
import { Check, Heart, Mic, Wind, X } from 'lucide-react';
import { BreathingPacer } from './BreathingPacer';

interface CalmResetModalProps {
  open: boolean;
  onClose: () => void;
  onSendCheckInPulse: (circleId: 'family-hearth' | 'inner-friends') => void;
  onTalkSoftly: () => void;
}

const GROUNDING_STEPS = [
  { count: 5, label: 'Five things you can see around you right now' },
  { count: 4, label: 'Four textures you can physically touch' },
  { count: 3, label: 'Three quiet sounds in the room or outside' },
  { count: 2, label: 'Two scents you notice or like' },
  { count: 1, label: 'One steady breath you’re taking right now' },
];

export function CalmResetModal({
  open,
  onClose,
  onSendCheckInPulse,
  onTalkSoftly,
}: CalmResetModalProps) {
  const [tab, setTab] = useState<'ground' | 'breathe'>('ground');
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [pulsed, setPulsed] = useState<string | null>(null);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-md flex items-center justify-center p-4 pt-safe pb-safe"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88dvh] rounded-3xl bg-[#121217] border border-white/10 overflow-hidden flex flex-col animate-plaus-in shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 0%, rgba(121,184,155,0.14), transparent 55%)',
        }}
      >
        <div className="px-6 py-5 border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#79B89B]/18 text-[#79B89B] flex items-center justify-center">
              <Wind className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl text-[#F5F2EC]">Steady Moment</h2>
              <p className="text-xs text-[#9E978B]">You’re safe. Take this one minute at a time.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close steady moment"
            className="min-w-[40px] min-h-[40px] rounded-full bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-[#B4ADA1] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto plaus-scroll p-6 space-y-5">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06]">
            <button
              type="button"
              onClick={() => setTab('ground')}
              className={`flex-1 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                tab === 'ground' ? 'bg-[#79B89B] text-[#0C0C0E]' : 'text-[#9E978B] hover:text-[#F5F2EC]'
              }`}
            >
              5-4-3-2-1 Grounding
            </button>
            <button
              type="button"
              onClick={() => setTab('breathe')}
              className={`flex-1 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                tab === 'breathe' ? 'bg-[#79B89B] text-[#0C0C0E]' : 'text-[#9E978B] hover:text-[#F5F2EC]'
              }`}
            >
              Guided Breath
            </button>
          </div>

          {tab === 'ground' ? (
            <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
              {GROUNDING_STEPS.map((step) => {
                const done = Boolean(checked[step.count]);
                return (
                  <button
                    key={step.count}
                    type="button"
                    onClick={() =>
                      setChecked((prev) => ({ ...prev, [step.count]: !prev[step.count] }))
                    }
                    className="w-full py-3.5 flex items-center gap-3.5 text-left cursor-pointer hover:bg-white/[0.02] transition-colors"
                  >
                    <span
                      className={`w-8 h-8 rounded-full font-mono text-sm flex items-center justify-center shrink-0 transition-all ${
                        done
                          ? 'bg-[#79B89B] text-[#0C0C0E]'
                          : 'bg-white/[0.06] border border-white/10 text-[#F5F2EC]'
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : step.count}
                    </span>
                    <span
                      className={`text-sm leading-snug ${
                        done ? 'line-through text-[#7C766C]' : 'text-[#F5F2EC]'
                      }`}
                    >
                      {step.label}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <BreathingPacer accentHex="#79B89B" compact />
          )}

          <div className="pt-2 space-y-2.5">
            <p className="text-xs text-[#9E978B]">Reach someone who cares — with one tap</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onSendCheckInPulse('family-hearth');
                  setPulsed('family');
                }}
                className="px-3 py-2.5 min-h-[42px] rounded-xl bg-white/[0.05] border border-white/10 hover:bg-white/[0.1] text-xs text-[#F5F2EC] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5 text-[#E8A054]" />
                {pulsed === 'family' ? 'Sent to Family' : 'Ping Family'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSendCheckInPulse('inner-friends');
                  setPulsed('friends');
                }}
                className="px-3 py-2.5 min-h-[42px] rounded-xl bg-white/[0.05] border border-white/10 hover:bg-white/[0.1] text-xs text-[#F5F2EC] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5 text-[#79B89B]" />
                {pulsed === 'friends' ? 'Sent to Friends' : 'Ping Friends'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onTalkSoftly();
              }}
              className="w-full py-3 min-h-[44px] rounded-full bg-[#79B89B] text-[#0C0C0E] text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              Talk softly with Jules right now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
