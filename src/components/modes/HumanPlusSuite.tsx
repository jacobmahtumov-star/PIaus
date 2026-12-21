import { useState } from 'react';
import {
  BookmarkPlus,
  Loader2,
  Plus,
  Send,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  HUMAN_STYLES,
  MODE_META,
  type HumanCouncilTurn,
  type HumanSeat,
  type HumanStyleId,
  type MemoryFact,
  type ModeId,
} from '../../types/plaus';

interface HumanPlusSuiteProps {
  humanStyle: HumanStyleId;
  onChangeStyle: (s: HumanStyleId) => void;
  memories: MemoryFact[];
  nickname: string;
  onSpeakText: (text: string, mode: ModeId) => Promise<void>;
  onSaveNote: (title: string, body: string) => void;
  onSaveMemory: (text: string) => void;
  onAskVoice: (prompt: string) => void;
}

const SEAT_CATALOG: Array<Omit<HumanSeat, 'id'>> = [
  { mode: 'friend', styleId: 'warm', name: 'Jules', role: 'Warm Close Friend', accentHex: MODE_META.friend.accentHex },
  { mode: 'friend', styleId: 'grandparent', name: 'Elder Jules', role: 'Long-View Wisdom', accentHex: MODE_META.friend.accentHex },
  { mode: 'work', styleId: 'straightforward', name: 'Marcus', role: 'Blunt Strategist', accentHex: MODE_META.work.accentHex },
  { mode: 'work', styleId: 'negotiator', name: 'Marcus (Deal)', role: 'Leverage & Worth', accentHex: MODE_META.work.accentHex },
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

export function HumanPlusSuite({
  humanStyle,
  onChangeStyle,
  memories,
  nickname,
  onSpeakText,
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
  const [history, setHistory] = useState<HumanCouncilTurn[]>([]);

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

  async function conveneTable(customQuestion?: string) {
    const clean = (customQuestion ?? question).trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/human/council', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: clean,
          seats: seats.map(({ id, mode, styleId, name, role }) => ({ id, mode, styleId, name, role })),
          humanStyle,
          memories: memories.slice(0, 6).map((m) => m.text),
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection paused — try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Personality / vibe strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto plaus-hscroll pb-0.5">
        {HUMAN_STYLES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onChangeStyle(s.id)}
            className={`px-3 py-1.5 min-h-[34px] rounded-xl text-xs whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              humanStyle === s.id
                ? 'bg-[#E3C37A] border-[#E3C37A] text-[#0C0C0E] font-medium'
                : 'bg-white/[0.03] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
            }`}
          >
            {s.label}
          </button>
        ))}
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
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-2 border-t border-white/[0.06]">
            {SEAT_CATALOG.filter((c) => !seats.some((s) => s.name === c.name)).map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => {
                  addSeat(item);
                  if (seats.length >= 3) setPickerOpen(false);
                }}
                className="p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.09] border border-white/[0.07] text-left cursor-pointer"
              >
                <p className="text-xs font-medium" style={{ color: item.accentHex }}>
                  {item.name}
                </p>
                <p className="text-[11px] text-[#9E978B] truncate">{item.role}</p>
              </button>
            ))}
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
            placeholder="Bring the real question — every seated personality answers in their own voice…"
            className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] resize-none focus:outline-none focus:border-[#E3C37A]/60"
          />
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex gap-1.5 flex-wrap">
              {STARTER_QUESTIONS.slice(0, 2).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => conveneTable(q)}
                  className="text-[11px] text-[#9E978B] hover:text-[#E3C37A] underline underline-offset-2 cursor-pointer"
                >
                  {q.slice(0, 38)}…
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
      {history.map((turn) => (
        <article
          key={turn.id}
          className="p-4 sm:p-5 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-3 animate-plaus-in"
        >
          <p className="text-xs text-[#9E978B]">You asked: “{turn.question}”</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {turn.replies.map((r) => (
              <div
                key={r.seatId}
                className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1.5"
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
            ))}
          </div>
          <div className="p-3.5 rounded-xl bg-[#E3C37A]/[0.09] border border-[#E3C37A]/25 space-y-2">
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
        </article>
      ))}
    </div>
  );
}
