import { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Loader2,
  Play,
  Plus,
  Reply,
  Send,
  Square,
  Trash2,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  HUMAN_STYLES,
  MODE_META,
  type CustomPersona,
  type HumanCouncilTurn,
  type HumanSeat,
  type HumanStyleId,
  type LovedPerson,
  type MemoryFact,
  type ModeId,
} from '../../types/plaus';

const HUMAN_TURNS_KEY = 'plaus_human_turns_v1';

interface HumanPlusSuiteProps {
  humanStyle: HumanStyleId;
  onChangeStyle: (s: HumanStyleId) => void;
  memories: MemoryFact[];
  people?: LovedPerson[];
  customPersonas?: CustomPersona[];
  onOpenCustomPersonas?: () => void;
  nickname: string;
  onSpeakText: (text: string, mode: ModeId) => Promise<void>;
  onStopSpeaking?: () => void;
  onSaveNote: (title: string, body: string) => void;
  onSaveMemory: (text: string) => void;
  onAskVoice: (prompt: string) => void;
}

const SEAT_CATALOG: Array<Omit<HumanSeat, 'id'>> = [
  { mode: 'friend', styleId: 'warm', name: 'Jules', role: 'Warm Close Friend', accentHex: MODE_META.friend.accentHex },
  { mode: 'friend', styleId: 'sarcastic', name: 'Jules (Wit)', role: 'Dry Wit & Honesty', accentHex: MODE_META.friend.accentHex },
  { mode: 'friend', styleId: 'grandparent', name: 'Elder Jules', role: 'Long-View Wisdom', accentHex: MODE_META.friend.accentHex },
  { mode: 'work', styleId: 'straightforward', name: 'Marcus', role: 'Blunt Strategist', accentHex: MODE_META.work.accentHex },
  { mode: 'work', styleId: 'negotiator', name: 'Marcus (Deal)', role: 'Leverage & Worth', accentHex: MODE_META.work.accentHex },
  { mode: 'work', styleId: 'skeptic', name: 'Marcus (Risk)', role: 'Pre-Mortem Skeptic', accentHex: MODE_META.work.accentHex },
  { mode: 'heart', styleId: 'tender', name: 'Nora', role: 'Heart & Bonds', accentHex: MODE_META.heart.accentHex },
  { mode: 'heart', styleId: 'boundary', name: 'Nora (Protect)', role: 'Self-Respect', accentHex: MODE_META.heart.accentHex },
  { mode: 'coach', styleId: 'steady', name: 'Sora', role: 'Action & Habits', accentHex: MODE_META.coach.accentHex },
  { mode: 'haven', styleId: 'stoic', name: 'Eli', role: 'Stillness & Peace', accentHex: MODE_META.haven.accentHex },
  { mode: 'roots', styleId: 'elder', name: 'Amara', role: 'Family & Roots', accentHex: MODE_META.roots.accentHex },
  { mode: 'steward', styleId: 'pragmatic', name: 'Devon', role: 'Money & Trade-offs', accentHex: MODE_META.steward.accentHex },
  { mode: 'craft', styleId: 'advocate', name: 'Kai', role: 'Fair Counterview', accentHex: MODE_META.craft.accentHex },
  { mode: 'news', styleId: 'analyst', name: 'Nadia', role: 'Big-Picture Context', accentHex: MODE_META.news.accentHex },
];

const PRESET_TABLES: Array<{ label: string; seatNames: string[]; style: HumanStyleId }> = [
  { label: 'Life Crossroads', seatNames: ['Jules', 'Marcus', 'Nora', 'Eli'], style: 'council' },
  { label: 'Hard Truths', seatNames: ['Marcus (Risk)', 'Jules (Wit)', 'Nora (Protect)'], style: 'debate' },
  { label: 'Love & Career', seatNames: ['Nora', 'Marcus (Deal)', 'Devon'], style: 'debate' },
  { label: '2 AM Comfort', seatNames: ['Eli', 'Elder Jules', 'Nora'], style: 'warmtable' },
  { label: 'Bold Launch', seatNames: ['Marcus', 'Kai', 'Sora', 'Devon'], style: 'hypecrew' },
  { label: 'Family Peace', seatNames: ['Amara', 'Nora (Protect)', 'Eli'], style: 'family' },
];

const STARTER_QUESTIONS = [
  'Should I leave a stable job I outgrew for something uncertain?',
  'How do I tell someone I love them without losing my own peace?',
  'I feel stretched thin across work, money, and family — where do I start?',
];

function loadSavedTurns(): HumanCouncilTurn[] {
  try {
    const raw = window.localStorage.getItem(HUMAN_TURNS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

export function HumanPlusSuite({
  humanStyle,
  onChangeStyle,
  memories,
  people = [],
  customPersonas = [],
  onOpenCustomPersonas,
  nickname,
  onSpeakText,
  onStopSpeaking,
  onSaveNote,
  onSaveMemory,
  onAskVoice,
}: HumanPlusSuiteProps) {
  const [seats, setSeats] = useState<HumanSeat[]>(() =>
    ['Jules', 'Marcus', 'Nora'].map((n, i) => {
      const found = SEAT_CATALOG.find((c) => c.name === n) || SEAT_CATALOG[i];
      return { ...found, id: `seat_${i}_${found.name}` };
    })
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<HumanCouncilTurn[]>(loadSavedTurns);

  // Follow-up round state
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [followUpText, setFollowUpText] = useState('');

  // Multi-voice sequential playback
  const [playingTurnId, setPlayingTurnId] = useState<string | null>(null);
  const [speakingSeatId, setSpeakingSeatId] = useState<string | null>(null);
  const cancelPlaybackRef = useRef(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(HUMAN_TURNS_KEY, JSON.stringify(history.slice(0, 12)));
    } catch {
      // Ignore quota errors
    }
  }, [history]);

  useEffect(() => {
    return () => {
      cancelPlaybackRef.current = true;
    };
  }, []);

  const activeStyleMeta = HUMAN_STYLES.find((s) => s.id === humanStyle) || HUMAN_STYLES[0];

  function applyPreset(p: (typeof PRESET_TABLES)[number]) {
    const next: HumanSeat[] = p.seatNames.map((n, i) => {
      const found = SEAT_CATALOG.find((c) => c.name === n) || SEAT_CATALOG[0];
      return { ...found, id: `seat_${i}_${found.name}` };
    });
    setSeats(next);
    onChangeStyle(p.style);
  }

  function addSeat(item: Omit<HumanSeat, 'id'>) {
    if (seats.length >= 4) return;
    if (seats.some((s) => s.name === item.name)) return;
    setSeats((prev) => [...prev, { ...item, id: `seat_${Date.now()}_${item.name}` }]);
  }

  function removeSeat(id: string) {
    if (seats.length <= 2) return;
    setSeats((prev) => prev.filter((s) => s.id !== id));
  }

  async function conveneTable(customQuestion?: string, priorTurn?: HumanCouncilTurn) {
    const clean = (customQuestion ?? question).trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const previousTurns = priorTurn
        ? [{ question: priorTurn.question, synthesis: priorTurn.synthesis }]
        : undefined;
      const res = await fetch('/api/human/council', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: clean,
          seats: seats.map(({ id, mode, styleId, name, role, customPrompt }) => ({
            id,
            mode,
            styleId,
            name,
            role,
            ...(customPrompt ? { customPrompt } : {}),
          })),
          humanStyle,
          memories: memories.slice(0, 6).map((m) => m.text),
          people: people.slice(0, 6).map((p) => ({ name: p.name, relation: p.relation })),
          previousTurns,
          nickname,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not convene the table right now.');
      const mergedReplies = seats.map((s) => {
        const hit = (data.replies || []).find(
          (r: { seatId?: string; speaker?: string }) => r.seatId === s.id || r.speaker === s.name
        );
        return {
          seatId: s.id,
          speaker: s.name,
          mode: s.mode,
          styleLabel: s.role,
          accentHex: s.accentHex,
          text: hit?.text || 'Take one calm, honest step forward today.',
        };
      });
      const turn: HumanCouncilTurn = {
        id: `hc_${Date.now()}`,
        question: clean,
        replies: mergedReplies,
        synthesis: data.synthesis || 'Choose the move you can respect tomorrow morning.',
        createdAt: new Date().toISOString(),
      };
      setHistory((prev) => [turn, ...prev].slice(0, 12));
      setQuestion('');
      setFollowUpText('');
      setReplyOpenId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection paused — try again.');
    } finally {
      setLoading(false);
    }
  }

  function stopFullTable() {
    cancelPlaybackRef.current = true;
    setPlayingTurnId(null);
    setSpeakingSeatId(null);
    onStopSpeaking?.();
  }

  async function playFullTable(turn: HumanCouncilTurn) {
    if (playingTurnId === turn.id) {
      stopFullTable();
      return;
    }
    stopFullTable();
    cancelPlaybackRef.current = false;
    setPlayingTurnId(turn.id);
    for (const r of turn.replies) {
      if (cancelPlaybackRef.current) break;
      setSpeakingSeatId(r.seatId);
      try {
        await onSpeakText(r.text, r.mode);
      } catch {
        // Continue cleanly to next seat
      }
    }
    if (!cancelPlaybackRef.current) {
      setSpeakingSeatId('synthesis');
      try {
        await onSpeakText(`Table takeaway. ${turn.synthesis}`, 'human');
      } catch {
        // Ignore playback cancel
      }
    }
    if (!cancelPlaybackRef.current) {
      setPlayingTurnId(null);
      setSpeakingSeatId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Personality / vibe strip */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#F5F2EC]">Room energy</span>
          <span className="text-[#E3C37A]">{activeStyleMeta.vibe}</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {HUMAN_STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onChangeStyle(s.id)}
              title={s.promptHint}
              className={`px-2 py-2 min-h-[36px] rounded-xl text-[11px] font-medium truncate cursor-pointer border transition-colors ${
                humanStyle === s.id
                  ? 'bg-[#E3C37A] border-[#E3C37A] text-[#0C0C0E]'
                  : 'bg-white/[0.03] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-[#7C766C]">{activeStyleMeta.promptHint}</p>
      </div>

      {/* Presets & Active Table Seats */}
      <div className="p-4 rounded-2xl bg-[#141418] border border-[#E3C37A]/22 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs text-[#E3C37A] font-medium">
            <Users className="w-4 h-4" />
            <span>Your Human+ table ({seats.length}/4 seats)</span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {PRESET_TABLES.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="px-2.5 py-1 rounded-lg text-[11px] bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {seats.map((seat) => (
            <div
              key={seat.id}
              className="pl-3 pr-2 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 flex items-center gap-2 text-xs"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: seat.accentHex }}
              />
              <span className="text-[#F5F2EC] font-medium">{seat.name}</span>
              <span className="text-[#7C766C] hidden sm:inline">· {seat.role}</span>
              {seats.length > 2 && (
                <button
                  type="button"
                  onClick={() => removeSeat(seat.id)}
                  aria-label={`Remove ${seat.name}`}
                  className="p-0.5 text-[#7C766C] hover:text-[#D96B52] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
          {seats.length < 4 && (
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              className="px-3 py-1.5 rounded-xl border border-dashed border-white/20 text-xs text-[#E3C37A] hover:bg-white/[0.04] flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add seat
            </button>
          )}
        </div>

        {pickerOpen && seats.length < 4 && (
          <div className="space-y-2 pt-2 border-t border-white/[0.06]">
            {onOpenCustomPersonas && (
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[#9E978B]">
                  Invite built-in or your own personalities
                </span>
                <button
                  type="button"
                  onClick={onOpenCustomPersonas}
                  className="text-[#E3C37A] hover:underline font-medium cursor-pointer"
                >
                  + Create / edit custom
                </button>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {[
                ...customPersonas.map((cp) => ({
                  mode: cp.baseMode,
                  styleId: 'warm',
                  name: cp.name,
                  role: cp.role,
                  accentHex: cp.accentHex,
                  customPrompt: `Tone: ${cp.tone}. Honesty level: ${cp.honesty}. Focus: ${cp.focusRules}`,
                })),
                ...SEAT_CATALOG,
              ]
                .filter((c) => !seats.some((s) => s.name === c.name))
                .map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => {
                      addSeat(item);
                      if (seats.length >= 3) setPickerOpen(false);
                    }}
                    className="p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.09] border border-white/[0.07] text-left cursor-pointer"
                  >
                    <p className="text-xs font-medium truncate" style={{ color: item.accentHex }}>
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[#9E978B] truncate">{item.role}</p>
                  </button>
                ))}
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            conveneTable();
          }}
          className="space-y-2.5 pt-1"
        >
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={2}
            placeholder="Bring the real question — every seated voice reacts to the others…"
            className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] resize-none focus:outline-none focus:border-[#E3C37A]/60"
          />
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex gap-2 flex-wrap">
              {STARTER_QUESTIONS.slice(0, 2).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => conveneTable(q)}
                  className="text-[11px] text-[#9E978B] hover:text-[#E3C37A] underline underline-offset-2 cursor-pointer"
                >
                  {q.slice(0, 34)}…
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="px-4 py-2 min-h-[40px] rounded-xl bg-[#E3C37A] text-[#0C0C0E] text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ml-auto"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Ask the table
            </button>
          </div>
        </form>
        {error && <p className="text-xs text-[#D96B52]">{error}</p>}
      </div>

      {/* Roundtable Responses */}
      {history.map((turn) => {
        const isPlayingThis = playingTurnId === turn.id;
        return (
          <article
            key={turn.id}
            className="p-4 sm:p-5 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-3 animate-plaus-in"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-[#9E978B]">You asked: “{turn.question}”</p>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => playFullTable(turn)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 cursor-pointer border transition-colors ${
                    isPlayingThis
                      ? 'bg-[#E3C37A] border-[#E3C37A] text-[#0C0C0E]'
                      : 'bg-white/[0.05] border-white/10 text-[#E3C37A] hover:bg-white/[0.1]'
                  }`}
                >
                  {isPlayingThis ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3" />}
                  {isPlayingThis ? 'Stop' : 'Play table'}
                </button>
                <button
                  type="button"
                  onClick={() => setHistory((prev) => prev.filter((t) => t.id !== turn.id))}
                  aria-label="Remove roundtable"
                  className="p-1 text-[#7C766C] hover:text-[#D96B52] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {turn.replies.map((r) => {
                const isSpeaking = isPlayingThis && speakingSeatId === r.seatId;
                return (
                  <div
                    key={r.seatId}
                    className={`p-3.5 rounded-xl bg-white/[0.03] border transition-colors space-y-1.5 ${
                      isSpeaking ? 'border-[#E3C37A]/70 bg-white/[0.06]' : 'border-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium" style={{ color: r.accentHex }}>
                        {r.speaker} · <span className="text-[#7C766C] font-normal">{r.styleLabel}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onSpeakText(r.text, r.mode)}
                        aria-label={`Hear ${r.speaker}`}
                        className="p-1 text-[#9E978B] hover:text-[#F5F2EC] cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm text-[#E5DFD5] leading-relaxed plaus-selectable">
                      {r.text}
                    </p>
                  </div>
                );
              })}
            </div>

            <div
              className={`p-3.5 rounded-xl bg-[#E3C37A]/[0.09] border space-y-2 transition-colors ${
                isPlayingThis && speakingSeatId === 'synthesis'
                  ? 'border-[#E3C37A]'
                  : 'border-[#E3C37A]/25'
              }`}
            >
              <p className="text-xs text-[#F5F2EC] leading-relaxed plaus-selectable">
                <span className="text-[#E3C37A] font-medium">Table takeaway: </span>
                {turn.synthesis}
              </p>
              <div className="flex items-center gap-4 text-xs flex-wrap">
                <button
                  type="button"
                  onClick={() => onSpeakText(turn.synthesis, 'human')}
                  className="text-[#E3C37A] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Hear takeaway
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReplyOpenId((cur) => (cur === turn.id ? null : turn.id));
                    setFollowUpText('');
                  }}
                  className="text-[#E3C37A] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Reply className="w-3.5 h-3.5" /> Follow up
                </button>
                <button
                  type="button"
                  onClick={() => onSaveMemory(turn.synthesis)}
                  className="text-[#B4ADA1] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" /> Save to memory
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSaveNote(
                      `Human+ — ${turn.question.slice(0, 36)}`,
                      `${turn.replies.map((r) => `${r.speaker}: ${r.text}`).join('\n\n')}\n\nTakeaway: ${turn.synthesis}`
                    )
                  }
                  className="text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer"
                >
                  Save as note
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onAskVoice(
                      `Continue our Human+ table about "${turn.question}". Takeaway was: "${turn.synthesis}".`
                    )
                  }
                  className="text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer"
                >
                  Talk it through
                </button>
              </div>
            </div>

            {replyOpenId === turn.id && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (followUpText.trim()) conveneTable(followUpText.trim(), turn);
                }}
                className="flex items-center gap-2 pt-1"
              >
                <input
                  type="text"
                  value={followUpText}
                  onChange={(e) => setFollowUpText(e.target.value)}
                  placeholder="Push back, add a twist, or ask a follow-up…"
                  autoFocus
                  className="flex-1 min-h-[40px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#E3C37A]/60"
                />
                <button
                  type="submit"
                  disabled={loading || !followUpText.trim()}
                  className="px-3.5 min-h-[40px] rounded-xl bg-[#E3C37A] text-[#0C0C0E] text-xs font-medium cursor-pointer disabled:opacity-40"
                >
                  Continue
                </button>
              </form>
            )}
          </article>
        );
      })}
    </div>
  );
}
