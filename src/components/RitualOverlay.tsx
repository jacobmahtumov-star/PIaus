import { useEffect, useState } from 'react';
import {
  Check,
  CloudSun,
  Loader2,
  Moon,
  RefreshCw,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { BreathingPacer } from './BreathingPacer';
import type {
  EmotionState,
  LanguageCode,
  MemoryFact,
  PriorityTask,
  Reminder,
  RitualBriefing,
} from '../types/plaus';

interface RitualOverlayProps {
  kind: 'morning' | 'evening' | null;
  onClose: () => void;
  nickname: string;
  city: string;
  language: LanguageCode;
  emotion: EmotionState;
  reminders: Reminder[];
  priorities: PriorityTask[];
  memories: MemoryFact[];
  onSpeakText: (text: string, mode: 'friend' | 'news') => Promise<void>;
  onStartAmbientMusic: (vibe: 'sunday-coffee' | 'rainy-window', sleepMins: number | null) => void;
  onSaveGratitude: (text: string) => void;
  onAddTomorrowPriority: (text: string) => void;
}

export function RitualOverlay({
  kind,
  onClose,
  nickname,
  city,
  language,
  emotion,
  reminders,
  priorities,
  memories,
  onSpeakText,
  onStartAmbientMusic,
  onSaveGratitude,
  onAddTomorrowPriority,
}: RitualOverlayProps) {
  const [loading, setLoading] = useState(false);
  const [briefing, setBriefing] = useState<RitualBriefing | null>(null);
  const [error, setError] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [reflectionInput, setReflectionInput] = useState('');
  const [tomorrowInput, setTomorrowInput] = useState('');
  const [savedReflection, setSavedReflection] = useState(false);
  const [savedTomorrow, setSavedTomorrow] = useState(false);

  async function generateBrief(target: 'morning' | 'evening') {
    setLoading(true);
    setError('');
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch('/api/ritual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          kind: target,
          nickname,
          city,
          language,
          emotion,
          reminders: reminders.filter((r) => r.enabled).map((r) => ({ title: r.title, time: r.time })),
          priorities: priorities.slice(0, 6).map((p) => ({ text: p.text, done: p.done })),
          memories: memories.slice(0, 10).map((m) => ({ text: m.text, followUpDate: m.followUpDate })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Plaus.Production could not load your ritual.');
      setBriefing(data as RitualBriefing);
    } catch {
      setError('Plaus.Production took too long to connect — tap refresh to try again.');
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!kind) {
      setBriefing(null);
      setReflectionInput('');
      setTomorrowInput('');
      setSavedReflection(false);
      setSavedTomorrow(false);
      return;
    }
    generateBrief(kind);
    if (kind === 'evening') {
      onStartAmbientMusic('rainy-window', 20);
    } else {
      onStartAmbientMusic('sunday-coffee', null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  if (!kind) return null;

  const isMorning = kind === 'morning';
  const accent = isMorning ? '#E8A054' : '#8AB4D8';

  async function handleListen() {
    if (!briefing?.spokenScript) return;
    setSpeaking(true);
    try {
      await onSpeakText(briefing.spokenScript, isMorning ? 'news' : 'friend');
    } finally {
      setSpeaking(false);
    }
  }

  function handleSaveReflection(e: React.FormEvent) {
    e.preventDefault();
    if (!reflectionInput.trim()) return;
    onSaveGratitude(reflectionInput.trim());
    setReflectionInput('');
    setSavedReflection(true);
  }

  function handleSaveTomorrow(e: React.FormEvent) {
    e.preventDefault();
    if (!tomorrowInput.trim()) return;
    onAddTomorrowPriority(tomorrowInput.trim());
    setTomorrowInput('');
    setSavedTomorrow(true);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-6 pt-safe pb-safe"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90dvh] rounded-3xl bg-[#111116] border border-white/10 overflow-hidden flex flex-col animate-plaus-in shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundImage: isMorning
            ? 'radial-gradient(circle at 18% 0%, rgba(232,160,84,0.16), transparent 55%)'
            : 'radial-gradient(circle at 82% 0%, rgba(138,180,216,0.15), transparent 55%)',
        }}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ backgroundColor: `${accent}22`, color: accent }}
            >
              {isMorning ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl text-[#F5F2EC]">
                {isMorning ? 'Morning Ritual' : 'Evening Wind-Down'}
              </h2>
              <p className="text-xs text-[#9E978B]">
                {isMorning
                  ? 'Calm start · live weather, verified news & today’s rhythm'
                  : 'Soft landing · gentle breath, music fade & closing reflection'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => generateBrief(kind)}
              disabled={loading}
              aria-label="Refresh ritual"
              className="min-w-[40px] min-h-[40px] rounded-full bg-white/[0.05] hover:bg-white/[0.1] active:scale-[0.95] flex items-center justify-center text-[#B4ADA1] cursor-pointer transition-all"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close ritual"
              className="min-w-[40px] min-h-[40px] rounded-full bg-white/[0.05] hover:bg-white/[0.1] active:scale-[0.95] flex items-center justify-center text-[#B4ADA1] cursor-pointer transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto plaus-scroll p-6 space-y-6">
          {loading && !briefing && (
            <div className="py-12 flex flex-col items-center gap-3 text-center">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: accent }} />
              <p className="text-sm text-[#B4ADA1]">
                {isMorning ? 'Gathering your morning brief…' : 'Preparing your quiet wind-down…'}
              </p>
            </div>
          )}

          {error && <p className="text-xs text-[#D96B52]">{error}</p>}

          {briefing && (
            <>
              <div className="space-y-3">
                <p className="font-display text-2xl text-[#F5F2EC] leading-snug">
                  {briefing.greeting}
                </p>
                <p className="text-sm text-[#B4ADA1] leading-relaxed">{briefing.encouragement}</p>

                <button
                  type="button"
                  onClick={handleListen}
                  disabled={speaking}
                  className="px-5 py-2.5 min-h-[42px] rounded-full text-xs font-medium text-[#0C0C0E] hover:opacity-90 active:scale-[0.97] transition-all flex items-center gap-2 cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  {speaking ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                  {speaking ? 'Speaking aloud…' : isMorning ? 'Read my morning aloud' : 'Guide me to rest'}
                </button>
              </div>

              {isMorning && briefing.weatherSummary && (
                <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-3">
                  <CloudSun className="w-5 h-5 shrink-0" style={{ color: accent }} />
                  <p className="text-sm text-[#F5F2EC]">{briefing.weatherSummary}</p>
                </div>
              )}

              {isMorning && briefing.topHeadlines && briefing.topHeadlines.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-[#9E978B]">Top verified world headlines</p>
                  <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
                    {briefing.topHeadlines.map((h, i) => (
                      <div key={i} className="py-3 flex items-baseline justify-between gap-3">
                        <p className="text-sm text-[#F5F2EC] leading-snug">{h.headline}</p>
                        <span className="text-[11px] text-[#9E978B] shrink-0">{h.sourceName}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {isMorning && reminders.filter((r) => r.enabled).length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#9E978B]">Today’s spoken reminders</p>
                  <div className="flex flex-wrap gap-2">
                    {reminders
                      .filter((r) => r.enabled)
                      .slice(0, 5)
                      .map((r) => (
                        <span
                          key={r.id}
                          className="px-3 py-1.5 rounded-full text-xs bg-white/[0.05] border border-white/[0.08] text-[#F5F2EC]"
                        >
                          <span className="font-mono text-[#E8A054] mr-1.5">{r.time}</span>
                          {r.title}
                        </span>
                      ))}
                  </div>
                </div>
              )}

              {!isMorning && (
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                  <p className="text-xs font-medium text-[#9E978B] mb-1">
                    Soft rain music is fading out in 20 min · Breathe slowly
                  </p>
                  <BreathingPacer accentHex={accent} compact />
                </div>
              )}

              {/* One-line reflection capture */}
              <div className="space-y-2">
                <p className="text-xs text-[#9E978B]">{briefing.reflectionPrompt}</p>
                <form onSubmit={handleSaveReflection} className="flex gap-2">
                  <input
                    type="text"
                    value={reflectionInput}
                    onChange={(e) => {
                      setReflectionInput(e.target.value);
                      setSavedReflection(false);
                    }}
                    placeholder={
                      isMorning ? 'One intention for today…' : 'One thing you’re letting go of…'
                    }
                    className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-white/30"
                  />
                  <button
                    type="submit"
                    className="px-4 min-h-[42px] rounded-xl text-xs font-medium bg-white/10 hover:bg-white/18 text-[#F5F2EC] active:scale-[0.97] transition-all cursor-pointer flex items-center gap-1"
                  >
                    {savedReflection ? <Check className="w-3.5 h-3.5 text-[#E8A054]" /> : 'Save'}
                  </button>
                </form>
              </div>

              {!isMorning && (
                <div className="space-y-2">
                  <p className="text-xs text-[#9E978B]">Park tomorrow’s #1 priority so your mind can rest</p>
                  <form onSubmit={handleSaveTomorrow} className="flex gap-2">
                    <input
                      type="text"
                      value={tomorrowInput}
                      onChange={(e) => {
                        setTomorrowInput(e.target.value);
                        setSavedTomorrow(false);
                      }}
                      placeholder="Tomorrow’s first move…"
                      className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-white/30"
                    />
                    <button
                      type="submit"
                      className="px-4 min-h-[42px] rounded-xl text-xs font-medium bg-white/10 hover:bg-white/18 text-[#F5F2EC] active:scale-[0.97] transition-all cursor-pointer flex items-center gap-1"
                    >
                      {savedTomorrow ? <Check className="w-3.5 h-3.5 text-[#8AB4D8]" /> : 'Queue'}
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
