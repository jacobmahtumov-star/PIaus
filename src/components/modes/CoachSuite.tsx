import { useEffect, useState } from 'react';
import {
  Check,
  Dumbbell,
  Flame,
  GraduationCap,
  Loader2,
  MapPin,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Utensils,
  Volume2,
} from 'lucide-react';
import {
  COACH_STYLES,
  type CoachStyleId,
  type HabitItem,
  type RunSessionRecord,
  type SavedPlaceItem,
} from '../../types/plaus';
import { CoachMapView } from './CoachMapView';

interface CoachSuiteProps {
  coachStyle: CoachStyleId;
  onSelectStyle: (style: CoachStyleId) => void;
  habits: HabitItem[];
  onAddHabit: (label: string) => void;
  onToggleHabit: (id: string) => void;
  onDeleteHabit: (id: string) => void;
  runs: RunSessionRecord[];
  onSaveRun: (run: RunSessionRecord) => void;
  onSavePlace: (place: SavedPlaceItem) => void;
  onAskCompanion: (prompt: string) => void;
  onSpeakCue: (text: string) => void;
  onPlayFocusMusic: () => void;
  onSessionComplete: () => void;
  onNotify: (msg: string) => void;
  onShareToCircle?: (circleId: string, text: string, kind?: 'text' | 'pulse' | 'voice-spark') => void;
}

const TIMER_PRESETS = [
  { label: '15m', secs: 15 * 60 },
  { label: '25m', secs: 25 * 60 },
  { label: '45m', secs: 45 * 60 },
  { label: '5m', secs: 5 * 60 },
];

const QUICK_PLAYBOOKS = [
  {
    id: 'workout',
    label: '15m workout',
    icon: Dumbbell,
    prompt: 'Design a realistic 15-minute bodyweight workout I can do right now with zero equipment, including warm-up and reps.',
  },
  {
    id: 'meal',
    label: 'Fridge meal',
    icon: Utensils,
    prompt: 'Give me 2 delicious, healthy 20-minute dinner ideas using everyday staples (eggs, rice, veggies, chicken, or pasta).',
  },
  {
    id: 'tutor',
    label: 'Teach me fast',
    icon: GraduationCap,
    prompt: 'Act as a brilliant patient tutor. Ask me what topic I want to master today and break it down simply.',
  },
  {
    id: 'sleep',
    label: 'Sleep reset',
    icon: Moon,
    prompt: 'Walk me through a calming 5-minute evening reset so my racing thoughts settle and I fall asleep easily.',
  },
];

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function CoachSuite({
  coachStyle,
  onSelectStyle,
  habits,
  onAddHabit,
  onToggleHabit,
  onDeleteHabit,
  runs,
  onSaveRun,
  onSavePlace,
  onAskCompanion,
  onSpeakCue,
  onPlayFocusMusic,
  onSessionComplete,
  onNotify,
  onShareToCircle,
}: CoachSuiteProps) {
  const [section, setSection] = useState<'plan' | 'map'>('plan');
  const [presetSecs, setPresetSecs] = useState(25 * 60);
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [habitInput, setHabitInput] = useState('');
  const [toolInput, setToolInput] = useState('');
  const [toolOutput, setToolOutput] = useState('');
  const [toolLoading, setToolLoading] = useState(false);
  const [copiedPlan, setCopiedPlan] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((cur) => {
        if (cur <= 1) {
          setRunning(false);
          onSessionComplete();
          return presetSecs;
        }
        return cur - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, presetSecs, onSessionComplete]);

  async function runCoachTool(kind: string, input: string) {
    if (!input.trim()) return;
    setToolLoading(true);
    setToolOutput('');
    try {
      const res = await fetch('/api/coach/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, input: input.trim(), coachStyle }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to prepare your plan.');
      setToolOutput(data.text || '');
    } catch (err) {
      setToolOutput(
        err instanceof Error ? err.message : 'Plaus.Production could not build that plan right now.'
      );
    } finally {
      setToolLoading(false);
    }
  }

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const pct = presetSecs > 0 ? ((presetSecs - remaining) / presetSecs) * 100 : 0;
  const today = todayKey();
  const activeStyle = COACH_STYLES.find((s) => s.id === coachStyle) || COACH_STYLES[0];

  return (
    <div className="space-y-4">
      {/* 10 Coach Personalities */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#F5F2EC]">Coach style</span>
          <span className="text-[#79B89B] truncate">{activeStyle.vibe}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {COACH_STYLES.map((s) => {
            const active = coachStyle === s.id;
            return (
              <button
                key={s.id}
                type="button"
                title={s.promptHint}
                onClick={() => onSelectStyle(s.id)}
                className={`py-2 px-1.5 min-h-[36px] rounded-xl text-[11px] font-medium cursor-pointer transition-all active:scale-[0.96] border truncate ${
                  active
                    ? 'bg-[#79B89B] text-[#0C0C0E] border-[#79B89B]'
                    : 'bg-white/[0.03] border-white/[0.07] text-[#B4ADA1] hover:text-[#F5F2EC] hover:bg-white/[0.07]'
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-[#9E978B]">{activeStyle.promptHint}</p>
      </div>

      {/* Section Switcher: Habits & Timer vs Live Map & Run */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06]">
        <button
          type="button"
          onClick={() => setSection('plan')}
          className={`flex-1 py-2 min-h-[36px] rounded-lg text-xs font-medium cursor-pointer transition-colors ${
            section === 'plan' ? 'bg-white/[0.12] text-[#F5F2EC]' : 'text-[#9E978B] hover:text-[#F5F2EC]'
          }`}
        >
          Focus &amp; Habits
        </button>
        <button
          type="button"
          onClick={() => setSection('map')}
          className={`flex-1 py-2 min-h-[36px] rounded-lg text-xs font-medium cursor-pointer flex items-center justify-center gap-1.5 transition-colors ${
            section === 'map' ? 'bg-[#79B89B]/22 text-[#79B89B]' : 'text-[#9E978B] hover:text-[#F5F2EC]'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" /> Map &amp; Run
        </button>
      </div>

      {section === 'map' && (
        <div className="animate-plaus-in">
          <CoachMapView
            runs={runs}
            onSaveRun={onSaveRun}
            onSavePlace={onSavePlace}
            onNotify={onNotify}
            onSpeakCue={onSpeakCue}
            onShareToCircle={onShareToCircle}
          />
        </div>
      )}

      {section === 'plan' && (
        <div className="space-y-5 animate-plaus-in">
          {/* Live Focus / Pomodoro Timer */}
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#F5F2EC]">Focus timer</span>
              <div className="flex items-center gap-1">
                {TIMER_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setRunning(false);
                      setPresetSecs(p.secs);
                      setRemaining(p.secs);
                    }}
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                      presetSecs === p.secs
                        ? 'bg-[#79B89B]/20 text-[#79B89B]'
                        : 'text-[#9E978B] hover:text-[#F5F2EC]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="font-mono tabular-nums text-3xl text-[#F5F2EC]">
                {mm}:{ss}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!running) onPlayFocusMusic();
                    setRunning((r) => !r);
                  }}
                  className="px-4 min-h-[40px] rounded-full text-xs font-medium bg-[#79B89B] text-[#0C0C0E] hover:opacity-90 active:scale-[0.96] transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {running ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setRemaining(presetSecs);
                  }}
                  aria-label="Reset timer"
                  className="min-w-[40px] min-h-[40px] rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-[#B4ADA1] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="h-1 rounded-full bg-white/[0.07] overflow-hidden">
              <div
                className="h-full bg-[#79B89B] transition-all duration-700"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Daily Habit Tracker */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#F5F2EC]">Daily habits</span>
              <span className="text-[#9E978B]">
                {habits.filter((h) => h.lastDoneDate === today).length}/{habits.length} done
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!habitInput.trim()) return;
                onAddHabit(habitInput.trim());
                setHabitInput('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={habitInput}
                onChange={(e) => setHabitInput(e.target.value)}
                placeholder="Add habit (water, run, read 10p)…"
                className="flex-1 min-h-[40px] px-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#79B89B]/60"
              />
              <button
                type="submit"
                aria-label="Add habit"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-[#79B89B]/18 border border-[#79B89B]/35 text-[#79B89B] hover:bg-[#79B89B]/28 flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            {habits.length > 0 && (
              <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                {habits.map((h) => {
                  const done = h.lastDoneDate === today;
                  return (
                    <div key={h.id} className="py-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleHabit(h.id)}
                        className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            done
                              ? 'bg-[#79B89B] border-[#79B89B] text-[#0C0C0E]'
                              : 'border-white/25 text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                        <span
                          className={`text-xs truncate ${done ? 'line-through text-[#7C766C]' : 'text-[#F5F2EC]'}`}
                        >
                          {h.label}
                        </span>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        {h.streak > 0 && (
                          <span className="text-[11px] font-mono text-[#79B89B] flex items-center gap-0.5">
                            <Flame className="w-3 h-3" /> {h.streak}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteHabit(h.id)}
                          aria-label="Delete habit"
                          className="text-[#7C766C] hover:text-[#D96B52] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Coaching Builder */}
          <div className="pt-2 border-t border-white/[0.07] space-y-2.5">
            <p className="text-xs font-medium text-[#F5F2EC] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#79B89B]" /> Instant plan builder
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={toolInput}
                onChange={(e) => setToolInput(e.target.value)}
                placeholder="Fridge items, workout goal, or study topic…"
                className="flex-1 min-h-[40px] px-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#79B89B]/60"
              />
              <button
                type="button"
                disabled={toolLoading || !toolInput.trim()}
                onClick={() => runCoachTool('custom', toolInput)}
                className="px-3.5 min-h-[40px] rounded-xl text-xs font-medium bg-[#79B89B] text-[#0C0C0E] hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                {toolLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Build'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {QUICK_PLAYBOOKS.map(({ id, label, icon: Icon, prompt }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onAskCompanion(prompt)}
                  className="px-3 py-2 min-h-[38px] rounded-xl bg-white/[0.03] border border-white/[0.07] hover:bg-white/[0.08] text-xs text-[#F5F2EC] flex items-center gap-2 cursor-pointer transition-all active:scale-[0.97]"
                >
                  <Icon className="w-3.5 h-3.5 text-[#79B89B] shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>

            {toolOutput && (
              <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] space-y-2.5 animate-plaus-in">
                <p className="text-xs text-[#B4ADA1] leading-relaxed whitespace-pre-wrap plaus-selectable">
                  {toolOutput}
                </p>
                <div className="flex items-center flex-wrap gap-3 text-[11px]">
                  <button
                    type="button"
                    onClick={() => onSpeakCue(toolOutput)}
                    className="text-[#79B89B] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" /> Hear plan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(toolOutput).catch(() => {});
                      setCopiedPlan(true);
                      window.setTimeout(() => setCopiedPlan(false), 1600);
                    }}
                    className="text-[#9E978B] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
                  >
                    {copiedPlan ? (
                      <>
                        <Check className="w-3 h-3 text-[#79B89B]" />
                        <span className="text-[#79B89B]">Copied</span>
                      </>
                    ) : (
                      'Copy plan'
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onAskCompanion(`Walk me through this step by step: ${toolOutput}`)}
                    className="text-[#79B89B] hover:underline cursor-pointer"
                  >
                    Talk through with Sora →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
