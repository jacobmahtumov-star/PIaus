import { useState } from 'react';
import { Check, Copy, Heart, Loader2, RefreshCw, Sparkles, Volume2 } from 'lucide-react';
import { HEART_STYLES, type HeartStyleId, type LovedPerson } from '../../types/plaus';

interface HeartSuiteProps {
  heartStyle: HeartStyleId;
  onSelectStyle: (style: HeartStyleId) => void;
  onAskCompanion: (prompt: string) => void;
  onSpeakText: (text: string) => Promise<void>;
  onSaveNote: (title: string, body: string) => void;
  onSendFamilyPulse: () => void;
  people?: LovedPerson[];
}

const HEART_TOOLS: Array<{
  id: 'apology' | 'love_note' | 'boundary' | 'date_idea' | 'repair' | 'checkin';
  label: string;
}> = [
  { id: 'love_note', label: 'Love note' },
  { id: 'apology', label: 'Sincere apology' },
  { id: 'repair', label: 'Repair fight' },
  { id: 'boundary', label: 'Calm boundary' },
  { id: 'date_idea', label: 'Date ideas' },
  { id: 'checkin', label: 'Check-in text' },
];

const CONNECTION_QUESTIONS = [
  'What is one quiet thing I did lately that made you feel loved?',
  'When life feels heavy, what helps you feel closest to me — listening, hugs, or quiet time?',
  'Is there something small between us you’ve been waiting for the right moment to say?',
  'What memory of us still makes your chest feel warm out of nowhere?',
  'How can I show up better for you this month without you having to ask?',
];

export function HeartSuite({
  heartStyle,
  onSelectStyle,
  onAskCompanion,
  onSpeakText,
  onSaveNote,
  onSendFamilyPulse,
  people = [],
}: HeartSuiteProps) {
  const [recipient, setRecipient] = useState('');
  const [context, setContext] = useState('');
  const [kind, setKind] = useState<typeof HEART_TOOLS[number]['id']>('love_note');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qIdx, setQIdx] = useState(0);

  async function craft(nextKind = kind) {
    setKind(nextKind);
    setLoading(true);
    setOutput('');
    try {
      const res = await fetch('/api/heart/craft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: nextKind,
          recipient: recipient.trim() || undefined,
          input: context.trim() || undefined,
          heartStyle,
        }),
      });
      const data = await res.json();
      setOutput(data.text || '');
    } catch {
      setOutput('Hey — I’ve been thinking about you and wanted to say clearly how much you matter to me.');
    } finally {
      setLoading(false);
    }
  }

  const activeStyle = HEART_STYLES.find((s) => s.id === heartStyle) || HEART_STYLES[0];

  return (
    <div className="space-y-5">
      {/* 10 Human Heart Personalities */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#F5F2EC]">Heart voice</span>
          <span className="text-[#D98A9E] truncate">{activeStyle.vibe}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {HEART_STYLES.map((s) => {
            const active = heartStyle === s.id;
            return (
              <button
                key={s.id}
                type="button"
                title={s.promptHint}
                onClick={() => onSelectStyle(s.id)}
                className={`py-2 px-1.5 min-h-[36px] rounded-xl text-[11px] font-medium cursor-pointer transition-all active:scale-[0.96] border truncate ${
                  active
                    ? 'bg-[#D98A9E] text-[#0C0C0E] border-[#D98A9E]'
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

      {/* Message & Repair Studio */}
      <div className="space-y-2.5">
        {people.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto plaus-hscroll pb-0.5">
            {people.slice(0, 6).map((person) => {
              const label = person.relation ? `${person.name} (${person.relation})` : person.name;
              const selected = recipient === label;
              return (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => setRecipient(label)}
                  className={`px-2.5 py-1 min-h-[30px] rounded-lg text-[11px] whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#D98A9E]/20 border-[#D98A9E]/50 text-[#F5F2EC]'
                      : 'bg-white/[0.03] border-white/[0.07] text-[#9E978B] hover:text-[#F5F2EC]'
                  }`}
                >
                  {person.name}
                </button>
              );
            })}
          </div>
        )}
        <input
          type="text"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder="Who is this for? (partner, mom, friend, sibling…)"
          className="w-full min-h-[40px] px-3.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#D98A9E]/60"
        />
        <textarea
          value={context}
          onChange={(e) => setContext(e.target.value)}
          rows={2}
          placeholder="What happened, or what do you wish you could say?"
          className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#D98A9E]/60 resize-none"
        />
        <div className="grid grid-cols-3 gap-1.5">
          {HEART_TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={loading}
              onClick={() => craft(t.id)}
              className={`py-2 px-2 min-h-[38px] rounded-xl text-[11px] font-medium border cursor-pointer transition-all active:scale-[0.97] ${
                kind === t.id && output
                  ? 'bg-[#D98A9E]/20 border-[#D98A9E]/50 text-[#F5F2EC]'
                  : 'bg-white/[0.03] border-white/[0.07] text-[#B4ADA1] hover:text-[#F5F2EC]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading && (
          <div className="py-4 flex items-center justify-center gap-2 text-xs text-[#9E978B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#D98A9E]" /> Finding the right words…
          </div>
        )}

        {!loading && output && (
          <div className="p-4 rounded-2xl bg-[#18151A] border border-[#D98A9E]/30 space-y-3 animate-plaus-in">
            <p className="font-display text-sm text-[#F5F2EC] leading-relaxed whitespace-pre-wrap plaus-selectable">
              {output}
            </p>
            <div className="flex items-center flex-wrap gap-3 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(output).catch(() => {});
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1600);
                }}
                className="flex items-center gap-1 text-[#9E978B] hover:text-[#F5F2EC] cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-[#D98A9E]" /> : <Copy className="w-3 h-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => onSpeakText(output)}
                className="flex items-center gap-1 text-[#D98A9E] hover:underline cursor-pointer"
              >
                <Volume2 className="w-3 h-3" /> Hear it
              </button>
              <button
                type="button"
                onClick={() => onSaveNote(`Heart · ${recipient.trim() || 'Letter'}`, output)}
                className="text-[#9E978B] hover:text-[#F5F2EC] cursor-pointer"
              >
                Save note
              </button>
              <button
                type="button"
                onClick={() => onAskCompanion(`Help me rehearse saying this naturally: ${output}`)}
                className="text-[#D98A9E] hover:underline cursor-pointer"
              >
                Rehearse →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Deep Question to Ask Someone You Love */}
      <div className="pt-3 border-t border-white/[0.07] space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#9E978B] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#D98A9E]" /> Ask tonight
          </span>
          <button
            type="button"
            onClick={() => setQIdx((i) => (i + 1) % CONNECTION_QUESTIONS.length)}
            className="text-[#D98A9E] flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" /> Next
          </button>
        </div>
        <p className="font-display text-sm text-[#F5F2EC] leading-snug">
          “{CONNECTION_QUESTIONS[qIdx]}”
        </p>
      </div>

      {/* One-tap Family warmth pulse */}
      <button
        type="button"
        onClick={onSendFamilyPulse}
        className="w-full py-2.5 px-4 min-h-[42px] rounded-xl bg-[#D98A9E]/15 border border-[#D98A9E]/35 hover:bg-[#D98A9E]/25 text-xs font-medium text-[#F5F2EC] flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
      >
        <Heart className="w-3.5 h-3.5 text-[#D98A9E]" /> Send a quiet warmth pulse to Family
      </button>
    </div>
  );
}
