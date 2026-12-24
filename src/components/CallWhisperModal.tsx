import { useEffect, useState } from 'react';
import { Check, Copy, Ear, Loader2, Send, Trash2, Volume2, X } from 'lucide-react';
import type { ModeId } from '../types/plaus';

interface WhisperOption {
  tone: string;
  phrase: string;
}

interface WhisperEntry {
  id: string;
  scenario: string;
  lastSaid: string;
  options: WhisperOption[];
  tip: string;
}

interface CallWhisperModalProps {
  open: boolean;
  initialScenario?: string;
  onClose: () => void;
  onSpeakText: (text: string, mode?: ModeId) => Promise<void>;
}

const SCENARIOS = [
  'Salary / raise talk',
  'Difficult boss',
  'Landlord / rent',
  'Medical / billing call',
  'Family boundary',
  'Client pushback',
];

export function CallWhisperModal({
  open,
  initialScenario = 'Salary / raise talk',
  onClose,
  onSpeakText,
}: CallWhisperModalProps) {
  const [scenario, setScenario] = useState(initialScenario);
  const [goal, setGoal] = useState('');
  const [lastSaid, setLastSaid] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [entries, setEntries] = useState<WhisperEntry[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (open && initialScenario) {
      setScenario(initialScenario);
      setError('');
    }
  }, [open, initialScenario]);

  if (!open) return null;

  async function askWhisper(e?: React.FormEvent) {
    e?.preventDefault();
    const heard = lastSaid.trim();
    if (!heard) {
      setError('Type or paste what they just said.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/whisper/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario,
          lastSaid: heard,
          goal: goal.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not craft a whisper right now.');
      const entry: WhisperEntry = {
        id: `wh_${Date.now()}`,
        scenario,
        lastSaid: heard,
        options: Array.isArray(data.options) ? data.options : [],
        tip: data.tip || 'Pause two quiet seconds before answering.',
      };
      setEntries((prev) => [entry, ...prev].slice(0, 6));
      setLastSaid('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Whisper paused — try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Quiet Call Whisper Mode"
    >
      <div className="w-full max-w-xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#101014] border border-white/10 shadow-2xl overflow-hidden plaus-sheet-safe">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.08] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#79B89B]/15 border border-[#79B89B]/30 flex items-center justify-center text-[#79B89B] shrink-0">
              <Ear className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-medium text-[#F5F2EC] truncate">Quiet Call Whisper</h2>
              <p className="text-[11px] text-[#9E978B] truncate">
                Silent calm phrasing while you are in a tough talk
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close whisper mode"
            className="w-9 h-9 rounded-full bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-[#B4ADA1] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto plaus-hscroll pb-0.5">
            {SCENARIOS.map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setScenario(sc)}
                className={`px-3 py-1.5 min-h-[34px] rounded-xl text-xs whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  scenario === sc
                    ? 'bg-[#79B89B] border-[#79B89B] text-[#0C0C0E] font-medium'
                    : 'bg-white/[0.03] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
                }`}
              >
                {sc}
              </button>
            ))}
          </div>

          <form onSubmit={askWhisper} className="space-y-2.5">
            <input
              type="text"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Your goal (optional, e.g. hold firm on $85k or end gently)"
              className="w-full min-h-[40px] px-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-[#F5F2EC] placeholder:text-[#7C766C]"
            />
            <textarea
              value={lastSaid}
              onChange={(e) => setLastSaid(e.target.value)}
              rows={2}
              placeholder="What did they just say? (Silent mode — nothing plays unless you tap Hear)"
              className="w-full p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] resize-none focus:outline-none focus:border-[#79B89B]/60"
            />
            <div className="flex items-center justify-between gap-2">
              {entries.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setEntries([])}
                  className="text-[11px] text-[#7C766C] hover:text-[#D96B52] flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Clear history
                </button>
              ) : (
                <span className="text-[11px] text-[#7C766C]">3 instant calm reply lines</span>
              )}
              <button
                type="submit"
                disabled={loading || !lastSaid.trim()}
                className="px-4 py-2 min-h-[40px] rounded-xl bg-[#79B89B] text-[#0C0C0E] text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Get replies
              </button>
            </div>
          </form>

          {error && <p className="text-xs text-[#D96B52]">{error}</p>}

          <div className="space-y-4">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="p-4 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#9E978B]">
                  <span className="truncate">Heard: “{entry.lastSaid}”</span>
                  <span className="text-[#79B89B] shrink-0">{entry.scenario}</span>
                </div>

                <div className="space-y-2">
                  {entry.options.map((opt, idx) => {
                    const key = `${entry.id}_${idx}`;
                    return (
                      <div
                        key={key}
                        className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-[#79B89B]">{opt.tone}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onSpeakText(opt.phrase, 'work')}
                              title="Hear privately"
                              className="p-1.5 rounded-lg bg-white/[0.05] text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(opt.phrase).catch(() => {});
                                setCopiedKey(key);
                                window.setTimeout(() => setCopiedKey(null), 1800);
                              }}
                              className="px-2 py-1 rounded-lg bg-white/[0.05] text-[11px] text-[#D6D0C4] flex items-center gap-1 cursor-pointer"
                            >
                              {copiedKey === key ? (
                                <Check className="w-3 h-3 text-[#79B89B]" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              {copiedKey === key ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-[#F5F2EC] leading-relaxed">{opt.phrase}</p>
                      </div>
                    );
                  })}
                </div>

                <p className="text-[11px] text-[#B4ADA1] italic border-t border-white/[0.06] pt-2">
                  Pace tip: {entry.tip}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
