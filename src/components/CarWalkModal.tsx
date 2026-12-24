import { Loader2, Mic, Square, X } from 'lucide-react';
import { ALL_MODE_IDS, MODE_META, type ModeId } from '../types/plaus';

interface CarWalkModalProps {
  open: boolean;
  onClose: () => void;
  mode: ModeId;
  onSelectMode: (m: ModeId) => void;
  voiceState: 'idle' | 'connecting' | 'thinking' | 'listening' | 'speaking';
  onToggleTalk: () => void;
  lastLine: string;
}

export function CarWalkModal({
  open,
  onClose,
  mode,
  onSelectMode,
  voiceState,
  onToggleTalk,
  lastLine,
}: CarWalkModalProps) {
  if (!open) return null;
  const meta = MODE_META[mode];
  const active = voiceState !== 'idle';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Eyes-free drive and walk mode"
      className="fixed inset-0 z-50 bg-[#08080A] flex flex-col justify-between p-6 sm:p-10 plaus-sheet-safe"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#9E978B]">Hands-free drive & walk</p>
          <p className="font-display text-2xl text-[#F5F2EC]" style={{ color: meta.accentHex }}>
            {meta.label} · {meta.companionName}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Exit hands-free mode"
          className="min-w-[52px] min-h-[52px] rounded-2xl bg-white/[0.08] text-[#F5F2EC] flex items-center justify-center cursor-pointer"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Giant center eyes-free button */}
      <div className="flex flex-col items-center gap-6 text-center max-w-lg mx-auto">
        <button
          type="button"
          onClick={onToggleTalk}
          className="w-44 h-44 sm:w-52 sm:h-52 rounded-full flex flex-col items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 border-2"
          style={{
            backgroundColor: active ? '#D96B52' : meta.accentHex,
            borderColor: active ? '#F5C7BA' : 'rgba(255,255,255,0.2)',
            color: '#0C0C0E',
          }}
        >
          {active ? (
            <>
              {voiceState === 'connecting' || voiceState === 'thinking' ? (
                <Loader2 className="w-12 h-12 animate-spin" />
              ) : (
                <Square className="w-12 h-12 fill-current" />
              )}
              <span className="text-sm font-semibold">
                {voiceState === 'connecting'
                  ? 'Connecting…'
                  : voiceState === 'thinking'
                    ? 'Thinking…'
                    : voiceState === 'speaking'
                      ? 'Tap to stop'
                      : 'Listening…'}
              </span>
            </>
          ) : (
            <>
              <Mic className="w-12 h-12" />
              <span className="text-base font-semibold">Tap to talk</span>
            </>
          )}
        </button>

        <p className="font-display text-lg sm:text-xl text-[#E5DFD5] leading-snug line-clamp-3">
          {lastLine || meta.greeting}
        </p>
      </div>

      {/* Big one-thumb swipeable mode switcher (all 11 modes) */}
      <div className="flex items-center gap-2 overflow-x-auto plaus-hscroll pb-1 max-w-3xl w-full mx-auto">
        {ALL_MODE_IDS.map((m) => {
          const item = MODE_META[m];
          const selected = mode === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => onSelectMode(m)}
              className="min-h-[50px] px-4 rounded-2xl text-xs sm:text-sm font-medium cursor-pointer border transition-colors whitespace-nowrap shrink-0"
              style={{
                backgroundColor: selected ? item.accentHex : 'rgba(255,255,255,0.05)',
                borderColor: selected ? item.accentHex : 'rgba(255,255,255,0.1)',
                color: selected ? '#0C0C0E' : '#F5F2EC',
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
