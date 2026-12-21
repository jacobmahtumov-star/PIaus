import { useState } from 'react';
import {
  BookmarkPlus,
  Loader2,
  MessageSquareHeart,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { MemoryFact, MirrorEntry, MoodCheckIn } from '../types/plaus';

interface MirrorViewProps {
  entries: MirrorEntry[];
  memories: MemoryFact[];
  moodHistory: MoodCheckIn[];
  nickname: string;
  onAddEntry: (entry: MirrorEntry) => void;
  onDeleteEntry: (id: string) => void;
  onSaveMemory: (text: string) => void;
  onSealLetterBack?: (title: string, text: string) => void;
  onSpeakText: (text: string) => Promise<void>;
}

const FUTURE_PROMPTS = [
  'Should I leave what feels safe for something that scares me?',
  'Am I worrying about the wrong thing right now?',
  'What will I be most proud of choosing this year?',
];

const REHEARSE_ROLES = [
  'My partner',
  'My boss / manager',
  'My parent',
  'A close friend',
  'A difficult client',
];

export function MirrorView({
  entries,
  memories,
  moodHistory,
  nickname,
  onAddEntry,
  onDeleteEntry,
  onSaveMemory,
  onSealLetterBack,
  onSpeakText,
}: MirrorViewProps) {
  const [mode, setMode] = useState<'future5' | 'rehearse'>('future5');
  const [roleLabel, setRoleLabel] = useState('My partner');
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const moodSummary =
    moodHistory.length > 0
      ? moodHistory
          .slice(0, 7)
          .map((m) => m.emotion)
          .join(', ')
      : '';

  async function submit(customMsg?: string) {
    const clean = (customMsg ?? message).trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/mirror/reflect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          topic: topic.trim() || undefined,
          roleLabel,
          message: clean,
          memories: memories.slice(0, 8).map((m) => m.text),
          moodSummary,
          nickname,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not reach reflection right now.');

      const entry: MirrorEntry = {
        id: `mir_${Date.now()}`,
        mode,
        topic: topic.trim() || (mode === 'future5' ? '5 years ahead' : roleLabel),
        roleLabel: mode === 'future5' ? 'You, 5 years from now' : roleLabel,
        userPrompt: clean,
        reply: data.reply,
        keyTakeaway: data.keyTakeaway || undefined,
        createdAt: new Date().toISOString(),
      };
      onAddEntry(entry);
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="h-full overflow-y-auto plaus-scroll px-4 sm:px-8 lg:px-12 py-5 sm:py-8">
      <div className="max-w-3xl mx-auto space-y-6 pb-16">
        <div className="pb-4 border-b border-white/[0.08]">
          <p className="text-[11px] uppercase tracking-wider text-[#9D8FD8]">The Mirror</p>
          <h1 className="font-display text-2xl sm:text-3xl text-[#F5F2EC] mt-0.5">
            See clearly before you choose
          </h1>
          <p className="text-xs text-[#9E978B] mt-1">
            Speak with your grounded self five years ahead, or rehearse a hard conversation before it happens.
          </p>
        </div>

        {/* Mode toggle */}
        <div className="flex items-center gap-1 p-1 rounded-full bg-[#141418] border border-white/[0.08] w-fit">
          <button
            type="button"
            onClick={() => setMode('future5')}
            className={`px-4 py-2 min-h-[38px] rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-all ${
              mode === 'future5'
                ? 'bg-[#9D8FD8] text-[#0C0C0E]'
                : 'text-[#9E978B] hover:text-[#F5F2EC]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> 5-Year You
          </button>
          <button
            type="button"
            onClick={() => setMode('rehearse')}
            className={`px-4 py-2 min-h-[38px] rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-all ${
              mode === 'rehearse'
                ? 'bg-[#E3949B] text-[#0C0C0E]'
                : 'text-[#9E978B] hover:text-[#F5F2EC]'
            }`}
          >
            <MessageSquareHeart className="w-3.5 h-3.5" /> Rehearse a talk
          </button>
        </div>

        {/* Composer */}
        <div className="p-5 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-3.5">
          {mode === 'future5' ? (
            <div className="flex flex-wrap gap-1.5">
              {FUTURE_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => submit(p)}
                  className="px-3 py-1.5 rounded-full text-xs bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={roleLabel}
                onChange={(e) => setRoleLabel(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
              >
                {REHEARSE_ROLES.map((r) => (
                  <option key={r} value={r} className="bg-[#141418]">
                    Rehearsing with: {r}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="What’s the conversation about?"
                className="min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC] placeholder:text-[#7C766C]"
              />
            </div>
          )}

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            placeholder={
              mode === 'future5'
                ? 'Tell your future self what crossroads you’re standing at…'
                : 'Type the first sentence you want to practice saying…'
            }
            className="w-full p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] resize-none focus:outline-none focus:border-[#9D8FD8]/60"
          />

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="text-[11px] text-[#7C766C]">
              {memories.length > 0
                ? `Grounded in ${Math.min(memories.length, 8)} of your saved memories.`
                : 'Save memories in Day so reflections grow more personal.'}
            </span>
            <button
              type="button"
              disabled={loading || !message.trim()}
              onClick={() => submit()}
              className="px-5 py-2.5 min-h-[42px] rounded-full text-xs font-medium bg-[#F5F2EC] text-[#0C0C0E] hover:opacity-90 disabled:opacity-40 cursor-pointer flex items-center gap-2"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {mode === 'future5' ? 'Ask Future You' : 'Practice reply'}
            </button>
          </div>
          {error && <p className="text-xs text-[#D96B52]">{error}</p>}
        </div>

        {/* Entries */}
        <div className="space-y-3">
          {entries.length === 0 ? (
            <p className="text-sm text-[#7C766C] py-8 border-y border-white/[0.07] text-center">
              Your reflections and practice runs stay privately right here.
            </p>
          ) : (
            entries.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-3 animate-plaus-in"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p
                      className="text-xs font-medium"
                      style={{ color: item.mode === 'future5' ? '#9D8FD8' : '#E3949B' }}
                    >
                      {item.roleLabel}
                    </p>
                    <p className="text-[11px] text-[#7C766C]">
                      You asked: “{item.userPrompt}”
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(item.id)}
                    aria-label="Delete reflection"
                    className="p-1.5 text-[#7C766C] hover:text-[#D96B52] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="font-display text-base text-[#F5F2EC] leading-relaxed plaus-selectable">
                  {item.reply}
                </p>
                {item.keyTakeaway && (
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs text-[#B4ADA1] plaus-selectable">
                    <span className="text-[#E8A054] font-medium">Takeaway: </span>
                    {item.keyTakeaway}
                  </div>
                )}
                <div className="flex items-center gap-4 text-xs pt-0.5">
                  <button
                    type="button"
                    onClick={() => onSpeakText(item.reply)}
                    className="text-[#E8A054] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Hear aloud
                  </button>
                  {item.keyTakeaway && (
                    <button
                      type="button"
                      onClick={() => onSaveMemory(item.keyTakeaway!)}
                      className="text-[#B4ADA1] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" /> Save takeaway
                    </button>
                  )}
                  {onSealLetterBack && (
                    <button
                      type="button"
                      onClick={() => onSealLetterBack(`From Mirror · ${item.topic}`, item.reply)}
                      className="text-[#9D8FD8] hover:underline cursor-pointer"
                    >
                      Seal 6-mo letter
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
