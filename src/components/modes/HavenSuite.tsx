import { useState } from 'react';
import { Check, CloudRain, Copy, Flame, Loader2, Moon, RefreshCw, Volume2 } from 'lucide-react';
import { HAVEN_STYLES, type HavenStyleId } from '../../types/plaus';

interface HavenSuiteProps {
  havenStyle: HavenStyleId;
  onSelectStyle: (style: HavenStyleId) => void;
  onAskCompanion: (prompt: string) => void;
  onSpeakText: (text: string) => Promise<void>;
  onStartRain: () => void;
  onOpenBreath: () => void;
  onSaveNote?: (title: string, body: string) => void;
  onOpenBedtimeRadio?: () => void;
}

const HAVEN_TOOLS: Array<{
  id: 'unsent' | 'untangle' | 'grief' | 'crossroads' | 'night' | 'release';
  label: string;
}> = [
  { id: 'unsent', label: 'Unsent letter' },
  { id: 'untangle', label: 'Untangle worry' },
  { id: 'grief', label: 'Honor loss' },
  { id: 'crossroads', label: 'Crossroads' },
  { id: 'night', label: '3 AM calm' },
  { id: 'release', label: 'Let it go' },
];

export function HavenSuite({
  havenStyle,
  onSelectStyle,
  onAskCompanion,
  onSpeakText,
  onStartRain,
  onOpenBreath,
  onSaveNote,
  onOpenBedtimeRadio,
}: HavenSuiteProps) {
  const [thought, setThought] = useState('');
  const [kind, setKind] = useState<typeof HAVEN_TOOLS[number]['id']>('untangle');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [released, setReleased] = useState(false);
  const [copied, setCopied] = useState(false);

  async function hold(nextKind = kind) {
    setKind(nextKind);
    setLoading(true);
    setResponse('');
    try {
      const res = await fetch('/api/haven/hold', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: nextKind,
          input: thought.trim() || undefined,
          havenStyle,
        }),
      });
      const data = await res.json();
      setResponse(data.text || '');
    } catch {
      setResponse('You don’t have to solve all of this tonight. Let it rest beside you for a while.');
    } finally {
      setLoading(false);
    }
  }

  function releasePrivateThought() {
    if (!thought.trim()) return;
    setReleasing(true);
    window.setTimeout(() => {
      setThought('');
      setReleasing(false);
      setReleased(true);
      window.setTimeout(() => setReleased(false), 3200);
    }, 650);
  }

  const activeStyle = HAVEN_STYLES.find((s) => s.id === havenStyle) || HAVEN_STYLES[0];

  return (
    <div className="space-y-5">
      {/* 10 Sanctuary Personalities */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#F5F2EC]">Sanctuary tone</span>
          <span className="text-[#9D8FD8] truncate">{activeStyle.vibe}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {HAVEN_STYLES.map((s) => {
            const active = havenStyle === s.id;
            return (
              <button
                key={s.id}
                type="button"
                title={s.promptHint}
                onClick={() => onSelectStyle(s.id)}
                className={`py-2 px-1.5 min-h-[36px] rounded-xl text-[11px] font-medium cursor-pointer transition-all active:scale-[0.96] border truncate ${
                  active
                    ? 'bg-[#9D8FD8] text-[#0C0C0E] border-[#9D8FD8]'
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

      {/* Private Unload & Release Ritual */}
      <div className="space-y-2.5">
        <textarea
          value={thought}
          onChange={(e) => setThought(e.target.value)}
          rows={3}
          placeholder="Say what you haven’t been able to say out loud. Unsent, unjudged, safe…"
          className={`w-full p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.09] text-xs text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#9D8FD8]/60 resize-none transition-all duration-500 ${
            releasing ? 'opacity-0 scale-95 blur-sm' : 'opacity-100'
          }`}
        />
        {released && (
          <p className="text-xs text-[#9D8FD8] text-center animate-plaus-in">
            Set down. Not stored anywhere.
          </p>
        )}

        <div className="grid grid-cols-3 gap-1.5">
          {HAVEN_TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={loading}
              onClick={() => hold(t.id)}
              className={`py-2 px-2 min-h-[38px] rounded-xl text-[11px] font-medium border cursor-pointer transition-all active:scale-[0.97] ${
                kind === t.id && response
                  ? 'bg-[#9D8FD8]/20 border-[#9D8FD8]/50 text-[#F5F2EC]'
                  : 'bg-white/[0.03] border-white/[0.07] text-[#B4ADA1] hover:text-[#F5F2EC]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={releasePrivateThought}
          disabled={!thought.trim() || releasing}
          className="w-full py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-[11px] text-[#9E978B] hover:text-[#F5F2EC] disabled:opacity-35 flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Flame className="w-3.5 h-3.5 text-[#9D8FD8]" /> Burn &amp; release privately (never saved)
        </button>

        {loading && (
          <div className="py-4 flex items-center justify-center gap-2 text-xs text-[#9E978B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#9D8FD8]" /> Sitting with that for a moment…
          </div>
        )}

        {!loading && response && (
          <div className="p-4 rounded-2xl bg-[#16151E] border border-[#9D8FD8]/28 space-y-3 animate-plaus-in">
            <p className="font-display text-sm text-[#F5F2EC] leading-relaxed whitespace-pre-wrap plaus-selectable">
              {response}
            </p>
            <div className="flex items-center flex-wrap gap-3 text-[11px]">
              <button
                type="button"
                onClick={() => onSpeakText(response)}
                className="flex items-center gap-1 text-[#9D8FD8] hover:underline cursor-pointer"
              >
                <Volume2 className="w-3 h-3" /> Hear softly
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(response).catch(() => {});
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1600);
                }}
                className="flex items-center gap-1 text-[#9E978B] hover:text-[#F5F2EC] cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-[#9D8FD8]" /> : <Copy className="w-3 h-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => hold(kind)}
                className="flex items-center gap-1 text-[#9E978B] hover:text-[#F5F2EC] cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Try again
              </button>
              {onSaveNote && (
                <button
                  type="button"
                  onClick={() => onSaveNote(`Haven · ${activeStyle.label}`, response)}
                  className="text-[#9E978B] hover:text-[#F5F2EC] cursor-pointer"
                >
                  Keep note
                </button>
              )}
              <button
                type="button"
                onClick={() => onAskCompanion(`Stay with me quietly on this: ${thought || response}`)}
                className="text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer"
              >
                Talk slowly with Eli →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quiet Sanctuary Quick Actions */}
      <div className={`grid gap-2 pt-3 border-t border-white/[0.07] ${onOpenBedtimeRadio ? 'grid-cols-3' : 'grid-cols-2'}`}>
        <button
          type="button"
          onClick={onStartRain}
          className="py-2.5 px-3 min-h-[40px] rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-xs text-[#F5F2EC] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <CloudRain className="w-3.5 h-3.5 text-[#9D8FD8]" /> Soft rain
        </button>
        <button
          type="button"
          onClick={onOpenBreath}
          className="py-2.5 px-3 min-h-[40px] rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-xs text-[#F5F2EC] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Moon className="w-3.5 h-3.5 text-[#9D8FD8]" /> Breathe
        </button>
        {onOpenBedtimeRadio && (
          <button
            type="button"
            onClick={onOpenBedtimeRadio}
            className="py-2.5 px-3 min-h-[40px] rounded-xl bg-[#9D8FD8]/15 hover:bg-[#9D8FD8]/25 border border-[#9D8FD8]/35 text-xs text-[#E4DDFB] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" /> Bedtime
          </button>
        )}
      </div>

      <p className="text-[11px] text-[#7C766C] leading-relaxed text-center pt-1">
        If tonight ever feels too heavy to carry alone, reach out to someone you trust or call{' '}
        <span className="text-[#B4ADA1]">988</span> (US/CA) or visit{' '}
        <a
          href="https://findahelpline.com"
          target="_blank"
          rel="noreferrer"
          className="underline text-[#9D8FD8]"
        >
          findahelpline.com
        </a>
        .
      </p>
    </div>
  );
}
