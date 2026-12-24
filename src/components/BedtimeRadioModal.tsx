import { useEffect, useState } from 'react';
import { BookmarkPlus, Check, Loader2, Moon, Play, Square, Volume2, X } from 'lucide-react';
import { musicEngine } from '../audio/ambientMusicEngine';
import type { ModeId } from '../types/plaus';

interface BedtimeRadioModalProps {
  open: boolean;
  defaultName?: string;
  onClose: () => void;
  onSpeakText: (text: string, mode?: ModeId) => Promise<void>;
  onStopSpeaking?: () => void;
  onSaveNote: (title: string, body: string, mode?: ModeId) => void;
}

const AUDIENCES: Array<{ id: 'adult' | 'child' | 'nature' | 'memoir'; label: string; hint: string }> = [
  { id: 'adult', label: 'Quiet Adult', hint: 'Soft atmospheric calm to release the day' },
  { id: 'child', label: 'For a Child', hint: 'Gentle cozy tale with a sleepy ending' },
  { id: 'nature', label: 'Night Nature', hint: 'Twilight shores, pines, rain & stars' },
  { id: 'memoir', label: 'Warm Home', hint: 'Soft kitchen light, tea & old songs' },
];

const THEMES = [
  'A slow night train gliding past lantern-lit hills in soft rain',
  'A quiet lighthouse watching gentle tides at dusk',
  'A cozy wooden cabin with glowing hearth and pine breeze',
  'A little fox finding the warmest blanket beneath sleepy stars',
];

const SLEEP_TIMERS = [10, 20, 30, 45];

export function BedtimeRadioModal({
  open,
  defaultName = '',
  onClose,
  onSpeakText,
  onStopSpeaking,
  onSaveNote,
}: BedtimeRadioModalProps) {
  const [audience, setAudience] = useState<'adult' | 'child' | 'nature' | 'memoir'>('adult');
  const [listenerName, setListenerName] = useState(defaultName);
  const [theme, setTheme] = useState(THEMES[0]);
  const [timerMins, setTimerMins] = useState<number>(20);
  const [autoAmbience, setAutoAmbience] = useState(true);
  const [loading, setLoading] = useState(false);
  const [reading, setReading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [story, setStory] = useState<{ title: string; body: string } | null>(null);
  const [countdownSec, setCountdownSec] = useState<number | null>(null);

  useEffect(() => {
    if (open && defaultName && !listenerName) {
      setListenerName(defaultName);
    }
  }, [open, defaultName, listenerName]);

  useEffect(() => {
    if (countdownSec === null) return;
    if (countdownSec <= 0) {
      musicEngine.stopLayers();
      onStopSpeaking?.();
      setReading(false);
      setCountdownSec(null);
      return;
    }
    const id = window.setTimeout(() => setCountdownSec((s) => (s === null ? null : s - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [countdownSec, onStopSpeaking]);

  if (!open) return null;

  async function startBedtimeRadio(e?: React.FormEvent) {
    e?.preventDefault();
    setLoading(true);
    setError('');
    setSaved(false);
    try {
      if (autoAmbience) {
        musicEngine.setLayerMix({ rain: 0.62, hearth: 0.42, vinyl: 0.05, breeze: 0.2 });
      }
      musicEngine.setSleepTimer(timerMins);
      setCountdownSec(timerMins * 60);

      const res = await fetch('/api/bedtime/story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audience,
          name: listenerName.trim() || undefined,
          theme: theme.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not tune the radio right now.');
      const next = { title: data.title || 'A Quiet Evening', body: data.story || '' };
      setStory(next);
      setReading(true);
      try {
        await onSpeakText(`${next.title}. ${next.body}`, audience === 'child' ? 'roots' : 'haven');
      } finally {
        setReading(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Radio briefly paused — try again.');
    } finally {
      setLoading(false);
    }
  }

  function stopSession() {
    onStopSpeaking?.();
    musicEngine.stopLayers();
    setReading(false);
    setCountdownSec(null);
  }

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bedtime Story Radio"
    >
      <div className="w-full max-w-xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#0D0D13] border border-[#9D8FD8]/25 shadow-2xl overflow-hidden plaus-sheet-safe">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.07] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#9D8FD8]/18 border border-[#9D8FD8]/35 flex items-center justify-center text-[#CFC4F7] shrink-0">
              <Moon className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-medium text-[#F5F2EC] truncate">Bedtime Story Radio</h2>
              <p className="text-[11px] text-[#9E978B] truncate">
                {countdownSec !== null
                  ? `Sleep fade in ${formatTimer(countdownSec)}`
                  : 'Unhurried stories paired with soft rain & hearth'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
            }}
            aria-label="Close bedtime radio"
            className="w-9 h-9 rounded-full bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-[#B4ADA1] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {AUDIENCES.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setAudience(a.id)}
                title={a.hint}
                className={`px-2.5 py-2 min-h-[38px] rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  audience === a.id
                    ? 'bg-[#9D8FD8] border-[#9D8FD8] text-[#0C0C0E]'
                    : 'bg-white/[0.03] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>

          <form onSubmit={startBedtimeRadio} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={listenerName}
                onChange={(e) => setListenerName(e.target.value)}
                placeholder="Listener name (optional)"
                className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC] placeholder:text-[#7C766C]"
              />
              <div className="flex items-center justify-between gap-1 px-2 rounded-xl bg-white/[0.03] border border-white/[0.08]">
                <span className="text-[11px] text-[#9E978B] pl-1">Timer</span>
                <div className="flex items-center gap-1">
                  {SLEEP_TIMERS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTimerMins(m)}
                      className={`px-2 py-1 rounded-lg text-[11px] cursor-pointer ${
                        timerMins === m ? 'bg-[#9D8FD8]/25 text-[#F5F2EC]' : 'text-[#7C766C]'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <textarea
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              rows={2}
              placeholder="Choose a peaceful setting or mood…"
              className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC] placeholder:text-[#7C766C] resize-none"
            />

            <div className="flex items-center gap-1.5 overflow-x-auto plaus-hscroll pb-0.5">
              {THEMES.map((t, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setTheme(t)}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.07] text-[10px] text-[#9E978B] hover:text-[#F5F2EC] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.slice(0, 28)}…
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
              <label className="flex items-center gap-2 text-xs text-[#B4ADA1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoAmbience}
                  onChange={(e) => setAutoAmbience(e.target.checked)}
                  className="accent-[#9D8FD8]"
                />
                Pair with soft rain & hearth
              </label>

              <div className="flex items-center gap-2">
                {(reading || countdownSec !== null) && (
                  <button
                    type="button"
                    onClick={stopSession}
                    className="px-3 py-2 min-h-[40px] rounded-xl bg-white/[0.07] text-xs text-[#F5F2EC] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" /> Stop
                  </button>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 min-h-[40px] rounded-xl bg-[#9D8FD8] text-[#0C0C0E] text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  {story ? 'New story' : 'Begin broadcast'}
                </button>
              </div>
            </div>
          </form>

          {error && <p className="text-xs text-[#D96B52]">{error}</p>}

          {story && (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#14141C] border border-[#9D8FD8]/20 space-y-3">
              <h3 className="text-base font-serif text-[#F5F2EC]">{story.title}</h3>
              <p className="text-sm text-[#D6D0C4] leading-7 whitespace-pre-line">{story.body}</p>
              <div className="flex items-center gap-2 pt-2 border-t border-white/[0.07]">
                <button
                  type="button"
                  onClick={async () => {
                    setReading(true);
                    try {
                      await onSpeakText(`${story.title}. ${story.body}`, audience === 'child' ? 'roots' : 'haven');
                    } finally {
                      setReading(false);
                    }
                  }}
                  className="px-3 py-2 min-h-[36px] rounded-xl bg-[#9D8FD8]/20 border border-[#9D8FD8]/35 text-xs text-[#E4DDFB] flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Read again
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSaveNote(`Bedtime: ${story.title}`, story.body, 'haven');
                    setSaved(true);
                  }}
                  className="px-3 py-2 min-h-[36px] rounded-xl bg-white/[0.05] border border-white/10 text-xs text-[#D6D0C4] flex items-center gap-1.5 cursor-pointer"
                >
                  {saved ? <Check className="w-3.5 h-3.5 text-[#79B89B]" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                  {saved ? 'Saved' : 'Save story'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
