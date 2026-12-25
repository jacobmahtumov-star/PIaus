import { useEffect, useState } from 'react';
import {
  Calculator,
  Camera,
  Check,
  Clock,
  Copy,
  Ear,
  Globe2,
  Loader2,
  Plus,
  Trash2,
  Volume2,
} from 'lucide-react';
import { evalMathLocal } from '../../utils/clientMath';
import { playReminderChime } from '../../audio/chimeEngine';
import {
  WORK_STYLES,
  type ActionNote,
  type PriorityTask,
  type SourceCitation,
  type WorkStyleId,
} from '../../types/plaus';
import { DocCheckerPanel } from '../DocCheckerPanel';

interface WorkSuiteProps {
  workStyle: WorkStyleId;
  onSelectStyle: (style: WorkStyleId) => void;
  priorities: PriorityTask[];
  onAddPriority: (text: string) => void;
  onTogglePriority: (id: string) => void;
  onDeletePriority: (id: string) => void;
  notes: ActionNote[];
  onSaveNote: (title: string, body: string) => void;
  onQuickReminder: (title: string, time: string) => void;
  onAskCompanion: (prompt: string) => void;
  onSpeakText?: (text: string) => Promise<void>;
  onOpenPhotoReader?: (lens?: 'plain' | 'bill') => void;
  onOpenWhisper?: (scenario?: string) => void;
}

const WORLD_CITIES = [
  { city: 'Lagos', tz: 'Africa/Lagos' },
  { city: 'London', tz: 'Europe/London' },
  { city: 'New York', tz: 'America/New_York' },
  { city: 'Dubai', tz: 'Asia/Dubai' },
  { city: 'Tokyo', tz: 'Asia/Tokyo' },
];

const PLAYBOOKS = [
  { label: 'Untangle stuck project', prompt: 'My project is behind schedule with too many moving parts and unclear ownership. Give me the sharpest plan to rescue it.' },
  { label: 'Negotiate higher pay', prompt: 'I want to negotiate significantly higher compensation without burning bridges. Give me leverage points and exact wording.' },
  { label: 'Launch in 30 days', prompt: 'I need to take a raw idea to first paying users in 30 days with tight resources.' },
  { label: 'Hard conversation', prompt: 'I need to give blunt, honest feedback to a teammate who keeps missing deadlines.' },
];

export function WorkSuite({
  workStyle,
  onSelectStyle,
  priorities,
  onAddPriority,
  onTogglePriority,
  onDeletePriority,
  notes,
  onSaveNote,
  onQuickReminder,
  onAskCompanion,
  onSpeakText,
  onOpenPhotoReader,
  onOpenWhisper,
}: WorkSuiteProps) {
  const [tab, setTab] = useState<'warroom' | 'execute' | 'world'>('warroom');

  const [solveTask, setSolveTask] = useState<'warroom' | 'research' | 'rewrite' | 'meeting'>('warroom');
  const [solveInput, setSolveInput] = useState('');
  const [solveTone, setSolveTone] = useState('blunt, concise & confident');
  const [solveOut, setSolveOut] = useState('');
  const [solveCitations, setSolveCitations] = useState<SourceCitation[]>([]);
  const [solveLoading, setSolveLoading] = useState(false);
  const [solveError, setSolveError] = useState('');
  const [solveCopied, setSolveCopied] = useState(false);

  const [expr, setExpr] = useState('1250 * 0.15 + 420');
  const [calcResult, setCalcResult] = useState('607.5');
  const [calcErr, setCalcErr] = useState('');

  const [focusMins, setFocusMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  const [taskInput, setTaskInput] = useState('');
  const [remTitle, setRemTitle] = useState('');
  const [remTime, setRemTime] = useState('15:00');
  const [remSaved, setRemSaved] = useState(false);

  const [optA, setOptA] = useState({ name: 'Option A', impact: 4, ease: 3 });
  const [optB, setOptB] = useState({ name: 'Option B', impact: 3, ease: 5 });

  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playReminderChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  function runCalc(nextExpr = expr) {
    const res = evalMathLocal(nextExpr);
    if (res.ok) {
      setCalcResult(res.formatted);
      setCalcErr('');
    } else {
      setCalcErr(res.error);
    }
  }

  async function runSolver(customPrompt?: string, customTask?: typeof solveTask) {
    const taskToUse = customTask || solveTask;
    const inputToUse = (customPrompt ?? solveInput).trim();
    if (!inputToUse) return;

    setSolveLoading(true);
    setSolveError('');
    setSolveOut('');
    setSolveCitations([]);
    try {
      const res = await fetch('/api/work/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: taskToUse,
          input: inputToUse,
          tone: solveTone,
          workStyle,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not process request.');
      setSolveOut(data.text || '');
      setSolveCitations(data.citations || []);
    } catch (err) {
      setSolveError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSolveLoading(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-5">
      {/* Sub-personality selector */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-[#9E978B]">Work personality</span>
          <span className="text-[#8AB4D8] truncate">
            {(WORK_STYLES.find((s) => s.id === workStyle) || WORK_STYLES[0]).vibe}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {WORK_STYLES.map((st) => {
            const active = workStyle === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onSelectStyle(st.id)}
                title={st.promptHint}
                className={`py-2 px-2 min-h-[38px] rounded-xl text-xs font-medium transition-all duration-150 cursor-pointer border active:scale-[0.98] ${
                  active
                    ? 'bg-[#8AB4D8] text-[#0C0C0E] border-[#8AB4D8] shadow-sm shadow-[#8AB4D8]/20'
                    : 'bg-white/[0.03] border-white/[0.08] text-[#B4ADA1] hover:bg-white/[0.07] hover:text-[#F5F2EC]'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-[#9E978B]">
          {(WORK_STYLES.find((s) => s.id === workStyle) || WORK_STYLES[0]).promptHint}
        </p>
      </div>

      {/* Section Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06]">
        {(
          [
            { id: 'warroom', label: 'War Room' },
            { id: 'execute', label: 'Execute' },
            { id: 'world', label: 'Decide' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex-1 py-2 min-h-[36px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'bg-white/[0.12] text-[#F5F2EC]'
                : 'text-[#9E978B] hover:text-[#F5F2EC]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'warroom' && (
        <div className="space-y-4 animate-plaus-in">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'warroom', label: 'Hard Problem' },
                { id: 'research', label: 'Live Facts' },
                { id: 'rewrite', label: 'Tone Rewrite' },
                { id: 'meeting', label: 'Call Prep' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSolveTask(opt.id)}
                className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  solveTask === opt.id
                    ? 'bg-[#8AB4D8]/25 text-[#F5F2EC]'
                    : 'bg-white/[0.04] text-[#9E978B] hover:text-[#F5F2EC]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {solveTask === 'warroom' && (
            <div className="grid grid-cols-2 gap-1.5">
              {PLAYBOOKS.map((pb) => (
                <button
                  key={pb.label}
                  type="button"
                  onClick={() => {
                    setSolveInput(pb.prompt);
                    runSolver(pb.prompt, 'warroom');
                  }}
                  className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] hover:bg-white/[0.07] text-[11px] text-[#B4ADA1] hover:text-[#F5F2EC] text-left cursor-pointer transition-colors"
                >
                  {pb.label}
                </button>
              ))}
            </div>
          )}

          {solveTask === 'research' && (
            <button
              type="button"
              onClick={() => {
                const q = 'What is happening in Nigeria right now across economy, tech, and major headlines?';
                setSolveInput(q);
                runSolver(q, 'research');
              }}
              className="text-xs text-[#8AB4D8] hover:underline cursor-pointer"
            >
              Quick check: Nigeria live briefing →
            </button>
          )}

          {solveTask === 'rewrite' && (
            <select
              value={solveTone}
              onChange={(e) => setSolveTone(e.target.value)}
              className="w-full min-h-[38px] px-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC]"
            >
              <option value="blunt, concise & confident" className="bg-[#141418]">Blunt & confident</option>
              <option value="warm & diplomatic" className="bg-[#141418]">Warm & diplomatic</option>
              <option value="firm & unshakeable" className="bg-[#141418]">Firm & unshakeable</option>
              <option value="executive 3-line summary" className="bg-[#141418]">Executive 3-line summary</option>
            </select>
          )}

          <textarea
            value={solveInput}
            onChange={(e) => setSolveInput(e.target.value)}
            rows={3}
            placeholder={
              solveTask === 'warroom'
                ? 'Hand me the hardest, messiest problem you’re dealing with…'
                : solveTask === 'research'
                  ? 'Ask about any country, market, regulation, or live event…'
                  : solveTask === 'rewrite'
                    ? 'Paste a rough draft or tough email…'
                    : 'Who is the call with and what outcome do you need?'
            }
            className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#8AB4D8]/60 resize-none"
          />

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => runSolver()}
              disabled={solveLoading || !solveInput.trim()}
              className="px-4 py-2 min-h-[42px] rounded-xl text-xs font-medium bg-[#8AB4D8] text-[#0C0C0E] hover:opacity-90 disabled:opacity-50 cursor-pointer flex items-center gap-2 active:scale-[0.98]"
            >
              {solveLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {solveTask === 'warroom' ? 'Tear it apart' : 'Run'}
            </button>
            <button
              type="button"
              disabled={!solveInput.trim()}
              onClick={() => onAskCompanion(solveInput.trim())}
              className="px-4 py-2 min-h-[42px] rounded-xl text-xs font-medium border border-white/15 text-[#F5F2EC] hover:bg-white/10 disabled:opacity-40 cursor-pointer"
            >
              Talk aloud
            </button>
          </div>

          {solveError && <p className="text-xs text-[#D96B52]">{solveError}</p>}

          {solveOut && (
            <div className="p-4 rounded-2xl bg-[#18181D] border border-[#8AB4D8]/25 space-y-3 animate-plaus-in">
              <p className="text-xs text-[#F5F2EC] whitespace-pre-wrap leading-relaxed plaus-selectable">{solveOut}</p>
              <div className="flex items-center flex-wrap gap-3.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(solveOut).catch(() => {});
                    setSolveCopied(true);
                    window.setTimeout(() => setSolveCopied(false), 1600);
                  }}
                  className="flex items-center gap-1 text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer"
                >
                  {solveCopied ? <Check className="w-3 h-3 text-[#8AB4D8]" /> : <Copy className="w-3 h-3" />}
                  {solveCopied ? 'Copied' : 'Copy'}
                </button>
                {onSpeakText && (
                  <button
                    type="button"
                    onClick={() => onSpeakText(solveOut)}
                    className="flex items-center gap-1 text-[#8AB4D8] hover:underline cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" /> Hear it
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSaveNote(`Work · ${solveTask}`, solveOut)}
                  className="text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer"
                >
                  Save note
                </button>
              </div>
              {solveCitations.length > 0 && (
                <div className="pt-2 border-t border-white/[0.06] flex flex-wrap gap-x-3 gap-y-1">
                  {solveCitations
                    .slice(0, 4)
                    .filter((c) => /^https?:\/\//i.test(c.url))
                    .map((c, i) => (
                      <a
                        key={c.url}
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-[#8AB4D8] hover:underline truncate max-w-[200px]"
                      >
                        {c.domain || c.title || `Source ${i + 1}`}
                      </a>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'execute' && (
        <div className="space-y-5 animate-plaus-in">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Calculator className="w-4 h-4 text-[#8AB4D8]" />
              <h3 className="text-sm font-medium text-[#F5F2EC]">Instant Calculator</h3>
            </div>
            <input
              type="text"
              value={expr}
              onChange={(e) => {
                setExpr(e.target.value);
                runCalc(e.target.value);
              }}
              placeholder="e.g. 18% of 2450"
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm font-mono tabular-nums text-[#F5F2EC]"
            />
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className={calcErr ? 'text-[#D96B52]' : 'text-[#9E978B]'}>
                {calcErr || 'Supports +, -, *, /, ^, %, ( )'}
              </span>
              <span className="font-mono tabular-nums text-lg font-medium text-[#8AB4D8]">
                = {calcResult}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.07]">
            <h3 className="text-sm font-medium text-[#F5F2EC] mb-2">Top priorities</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!taskInput.trim()) return;
                onAddPriority(taskInput.trim());
                setTaskInput('');
              }}
              className="flex gap-2 mb-2.5"
            >
              <input
                type="text"
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                placeholder="Add a key priority…"
                className="flex-1 min-h-[40px] px-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC]"
              />
              <button
                type="submit"
                aria-label="Add priority"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-[#8AB4D8]/20 text-[#F5F2EC] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
            <div className="divide-y divide-white/[0.06]">
              {priorities.map((p) => (
                <div key={p.id} className="flex items-center gap-2.5 py-2">
                  <button
                    type="button"
                    onClick={() => onTogglePriority(p.id)}
                    aria-label="Toggle complete"
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                      p.done ? 'bg-[#8AB4D8] border-[#8AB4D8] text-[#0C0C0E]' : 'border-white/25'
                    }`}
                  >
                    {p.done && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <span
                    className={`flex-1 text-xs ${p.done ? 'line-through text-[#7C766C]' : 'text-[#F5F2EC]'}`}
                  >
                    {p.text}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeletePriority(p.id)}
                    aria-label="Delete task"
                    className="p-1.5 text-[#7C766C] hover:text-[#D96B52] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#9E978B]">Focus sprint</p>
              <p className="font-mono tabular-nums text-2xl text-[#F5F2EC]">{mm}:{ss}</p>
              <div className="flex gap-1.5 mt-1.5">
                {[25, 50, 90].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setFocusMins(m);
                      setSecondsLeft(m * 60);
                      setTimerRunning(false);
                    }}
                    className={`px-2 py-1 rounded-md text-[11px] cursor-pointer ${
                      focusMins === m ? 'bg-[#8AB4D8]/25 text-[#F5F2EC]' : 'text-[#9E978B] bg-white/[0.04]'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="px-4 py-2.5 min-h-[42px] rounded-full text-xs font-medium bg-[#8AB4D8] text-[#0C0C0E] cursor-pointer"
            >
              {timerRunning ? 'Pause' : 'Start'}
            </button>
          </div>

          <div className="pt-4 border-t border-white/[0.07] space-y-2">
            <h3 className="text-sm font-medium text-[#F5F2EC]">Quick reminder</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={remTitle}
                onChange={(e) => {
                  setRemTitle(e.target.value);
                  setRemSaved(false);
                }}
                placeholder="Call client / drink pills"
                className="flex-1 min-h-[40px] px-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC]"
              />
              <input
                type="time"
                value={remTime}
                onChange={(e) => setRemTime(e.target.value)}
                className="w-28 min-h-[40px] px-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs font-mono text-[#F5F2EC]"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!remTitle.trim()) return;
                onQuickReminder(remTitle.trim(), remTime);
                setRemTitle('');
                setRemSaved(true);
              }}
              className="px-3.5 py-2 min-h-[36px] rounded-xl text-xs font-medium bg-white/10 text-[#F5F2EC] cursor-pointer"
            >
              Set reminder
            </button>
            {remSaved && <span className="ml-3 text-xs text-[#8AB4D8]">Scheduled for {remTime}.</span>}
          </div>
        </div>
      )}

      {tab === 'world' && (
        <div className="space-y-5 animate-plaus-in">
          <div>
            <div className="flex items-center gap-2 mb-2.5">
              <Globe2 className="w-4 h-4 text-[#8AB4D8]" />
              <h3 className="text-sm font-medium text-[#F5F2EC]">World Clocks</h3>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {WORLD_CITIES.map((c) => (
                <div key={c.city} className="py-2 flex items-center justify-between text-xs">
                  <span className="text-[#B4ADA1] flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-[#7C766C]" /> {c.city}
                  </span>
                  <span className="font-mono tabular-nums text-[#F5F2EC]">
                    {new Intl.DateTimeFormat('en-GB', {
                      timeZone: c.tz,
                      hour: '2-digit',
                      minute: '2-digit',
                    }).format(now)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.07] space-y-2.5">
            <h3 className="text-sm font-medium text-[#F5F2EC]">Decision Compare</h3>
            {[
              { state: optA, set: setOptA },
              { state: optB, set: setOptB },
            ].map(({ state, set }, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={state.name}
                    onChange={(e) => set({ ...state, name: e.target.value })}
                    className="bg-transparent text-xs font-medium text-[#F5F2EC] focus:outline-none w-36"
                  />
                  <span className="font-mono tabular-nums text-xs text-[#8AB4D8]">
                    {state.impact * 2 + state.ease}/15
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-[11px] text-[#9E978B]">
                  <label className="flex items-center gap-2">
                    Impact
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={state.impact}
                      onChange={(e) => set({ ...state, impact: Number(e.target.value) })}
                      className="w-16 accent-[#8AB4D8]"
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    Ease
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={state.ease}
                      onChange={(e) => set({ ...state, ease: Number(e.target.value) })}
                      className="w-16 accent-[#8AB4D8]"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-white/[0.07] space-y-2">
            <h3 className="text-sm font-medium text-[#F5F2EC]">Action Note</h3>
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Title"
              className="w-full min-h-[38px] px-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC]"
            />
            <textarea
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              rows={2}
              placeholder="Decision or insight to keep…"
              className="w-full p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC] resize-none"
            />
            <button
              type="button"
              onClick={() => {
                if (!noteBody.trim()) return;
                onSaveNote(noteTitle.trim() || 'Work note', noteBody.trim());
                setNoteTitle('');
                setNoteBody('');
              }}
              className="px-3.5 py-2 min-h-[36px] rounded-xl text-xs font-medium bg-white/10 text-[#F5F2EC] cursor-pointer"
            >
              Save note
            </button>
            {notes.length > 0 && (
              <p className="text-[11px] text-[#9E978B]">{notes.length} notes stored in Day</p>
            )}
          </div>

          <DocCheckerPanel
            defaultKind="contract"
            accentHex="#8AB4D8"
            onSpeakText={onSpeakText}
            onSaveNote={(title, body) => onSaveNote(title, body)}
            onOpenPhotoReader={onOpenPhotoReader}
          />
        </div>
      )}

      {(onOpenWhisper || onOpenPhotoReader) && (
        <div className="flex items-center gap-2 pt-2 border-t border-white/[0.06] flex-wrap">
          {onOpenWhisper && (
            <button
              type="button"
              onClick={() => onOpenWhisper('Difficult boss')}
              className="flex-1 min-w-[140px] py-2 px-3 min-h-[38px] rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] text-[11px] text-[#E5DFD5] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Ear className="w-3.5 h-3.5 text-[#8AB4D8]" /> Call Whisper
            </button>
          )}
          {onOpenPhotoReader && (
            <button
              type="button"
              onClick={() => onOpenPhotoReader('plain')}
              className="flex-1 min-w-[140px] py-2 px-3 min-h-[38px] rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] text-[11px] text-[#E5DFD5] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#8AB4D8]" /> Scan contract / letter
            </button>
          )}
        </div>
      )}
    </div>
  );
}
