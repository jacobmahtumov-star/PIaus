import { useMemo, useState } from 'react';
import { Calculator, Check, Copy, Ear, ExternalLink, Loader2, Save, ShieldCheck, Volume2 } from 'lucide-react';
import { STEWARD_STYLES, type StewardStyleId } from '../../types/plaus';
import { DocCheckerPanel } from '../DocCheckerPanel';

interface CitationLink {
  url: string;
  title?: string;
  domain?: string;
}

function safeSourceUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
}

interface StewardSuiteProps {
  stewardStyle: StewardStyleId;
  onChangeStyle: (s: StewardStyleId) => void;
  onSpeakText: (text: string) => Promise<void>;
  onSaveNote: (title: string, body: string) => void;
  onAskCompanion?: (prompt: string) => void;
  onOpenPhotoReader?: (lens?: 'bill' | 'plain') => void;
  onOpenWhisper?: (scenario?: string) => void;
}

const TOOLS: Array<{ id: 'afford' | 'negotiate' | 'debt' | 'rentbuy' | 'subscriptions'; label: string; hint: string }> = [
  { id: 'afford', label: 'Can I afford it?', hint: 'Share item price, income, and savings buffer…' },
  { id: 'negotiate', label: 'Raise / script', hint: 'Role, years there, rent hike, or client bill…' },
  { id: 'debt', label: 'Debt plan', hint: 'Balances & rough interest rates (no judgment)…' },
  { id: 'rentbuy', label: 'Rent vs buy', hint: 'City, monthly rent, home price & time horizon…' },
  { id: 'subscriptions', label: 'Trim leaks', hint: 'List recurring bills or rough monthly spends…' },
];

export function StewardSuite({
  stewardStyle,
  onChangeStyle,
  onSpeakText,
  onSaveNote,
  onAskCompanion,
  onOpenPhotoReader,
  onOpenWhisper,
}: StewardSuiteProps) {
  const [kind, setKind] = useState<'afford' | 'negotiate' | 'debt' | 'rentbuy' | 'subscriptions'>('afford');
  const [input, setInput] = useState('');
  const [reply, setReply] = useState('');
  const [citations, setCitations] = useState<CitationLink[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Instant zero-latency interactive Paycheck Splitter (50 / 30 / 20 calm default)
  const [paycheck, setPaycheck] = useState('3200');
  const [needsPct, setNeedsPct] = useState(50);
  const [futurePct, setFuturePct] = useState(20);
  const [savings, setSavings] = useState('6400');

  const split = useMemo(() => {
    const total = Math.max(0, Number(paycheck) || 0);
    const lifePct = Math.max(0, 100 - needsPct - futurePct);
    const needs = Math.round((total * needsPct) / 100);
    const saved = Math.max(0, Number(savings) || 0);
    const bufferMonths = needs > 0 ? saved / needs : 0;
    return {
      total,
      needs,
      future: Math.round((total * futurePct) / 100),
      life: Math.round((total * lifePct) / 100),
      lifePct,
      bufferMonths,
    };
  }, [paycheck, needsPct, futurePct, savings]);

  const activeTool = TOOLS.find((t) => t.id === kind) || TOOLS[0];
  const activeStyle = STEWARD_STYLES.find((s) => s.id === stewardStyle) || STEWARD_STYLES[0];

  async function askSteward(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/steward/advise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, input: input.trim(), stewardStyle }),
      });
      const data = await res.json();
      if (data.text) setReply(data.text);
      setCitations(
        Array.isArray(data.citations)
          ? data.citations.filter((c: CitationLink) => Boolean(safeSourceUrl(c?.url))).slice(0, 5)
          : []
      );
    } catch {
      setReply('Wait 48 hours, verify your essentials buffer stays intact, and compare the monthly cost against one hour of your calm peace.');
      setCitations([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#F5F2EC]">Money voice</span>
          <span className="text-[#6FB09C] truncate">{activeStyle.vibe}</span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto plaus-hscroll pb-0.5">
          {STEWARD_STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              title={s.promptHint}
              onClick={() => onChangeStyle(s.id)}
              className={`px-3 py-1.5 min-h-[34px] rounded-xl text-xs whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                stewardStyle === s.id
                  ? 'bg-[#6FB09C] border-[#6FB09C] text-[#0C0C0E] font-medium'
                  : 'bg-white/[0.03] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-[#9E978B]">{activeStyle.promptHint}</p>
      </div>

      {/* Instant Paycheck Calm Splitter */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs text-[#6FB09C] font-medium">
            <Calculator className="w-4 h-4" />
            <span>Calm paycheck split</span>
          </div>
          <input
            type="number"
            min="0"
            value={paycheck}
            onChange={(e) => setPaycheck(e.target.value)}
            aria-label="Take-home income"
            className="w-32 min-h-[36px] px-3 rounded-lg bg-white/[0.05] border border-white/10 text-sm text-[#F5F2EC] tabular-nums text-right"
          />
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
            <p className="text-[11px] text-[#9E978B]">Essentials · {needsPct}%</p>
            <p className="font-display text-lg text-[#F5F2EC] tabular-nums mt-0.5">
              {split.needs.toLocaleString()}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#6FB09C]/[0.1] border border-[#6FB09C]/25">
            <p className="text-[11px] text-[#6FB09C]">Future · {futurePct}%</p>
            <p className="font-display text-lg text-[#F5F2EC] tabular-nums mt-0.5">
              {split.future.toLocaleString()}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
            <p className="text-[11px] text-[#9E978B]">Living & Joy · {split.lifePct}%</p>
            <p className="font-display text-lg text-[#F5F2EC] tabular-nums mt-0.5">
              {split.life.toLocaleString()}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-[11px] text-[#9E978B]">
          <label className="space-y-1">
            <span>Essentials ({needsPct}%)</span>
            <input
              type="range"
              min="30"
              max="80"
              value={needsPct}
              onChange={(e) => {
                const v = Number(e.target.value);
                setNeedsPct(v);
                if (v + futurePct > 100) setFuturePct(100 - v);
              }}
              className="w-full accent-[#6FB09C]"
            />
          </label>
          <label className="space-y-1">
            <span>Future savings ({futurePct}%)</span>
            <input
              type="range"
              min="0"
              max={100 - needsPct}
              value={futurePct}
              onChange={(e) => setFuturePct(Number(e.target.value))}
              className="w-full accent-[#6FB09C]"
            />
          </label>
        </div>
        {/* Emergency Buffer Estimator */}
        <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs text-[#B4ADA1]">
            <ShieldCheck className="w-4 h-4 text-[#6FB09C] shrink-0" />
            <span>
              Emergency cushion:{' '}
              <span className="font-medium text-[#F5F2EC] tabular-nums">
                {split.needs > 0 ? `${split.bufferMonths.toFixed(1)} mo` : '—'}
              </span>{' '}
              <span className="text-[11px] text-[#7C766C]">
                {split.bufferMonths >= 6
                  ? '(solid)'
                  : split.bufferMonths >= 3
                    ? '(steady)'
                    : '(building)'}
              </span>
            </span>
          </div>
          <input
            type="number"
            min="0"
            value={savings}
            onChange={(e) => setSavings(e.target.value)}
            aria-label="Current savings cushion"
            placeholder="Savings"
            className="w-32 min-h-[34px] px-3 rounded-lg bg-white/[0.05] border border-white/10 text-xs text-[#F5F2EC] tabular-nums text-right"
          />
        </div>
      </div>

      {/* Decision Helper */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#141418] border border-[#6FB09C]/24 space-y-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setKind(t.id)}
              className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs cursor-pointer transition-colors ${
                kind === t.id
                  ? 'bg-white/[0.12] text-[#F5F2EC] font-medium'
                  : 'text-[#9E978B] hover:text-[#F5F2EC]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={askSteward} className="space-y-2.5">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={2}
            placeholder={activeTool.hint}
            className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] resize-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2 min-h-[40px] rounded-xl bg-[#6FB09C] text-[#0C0C0E] text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Get calm breakdown
          </button>
        </form>

        {reply && (
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-3 animate-plaus-in">
            <p className="text-sm text-[#E5DFD5] leading-relaxed whitespace-pre-wrap plaus-selectable">
              {reply}
            </p>
            {citations.length > 0 && (
              <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-[#7C766C]">Live sources:</span>
                {citations.map((c) => {
                  const href = safeSourceUrl(c.url);
                  if (!href) return null;
                  return (
                    <a
                      key={href}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[11px] text-[#B4ADA1] hover:text-[#F5F2EC] max-w-[220px]"
                    >
                      <span className="truncate">{c.domain || c.title || 'Source'}</span>
                      <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-70" />
                    </a>
                  );
                })}
              </div>
            )}
            <div className="flex items-center gap-3.5 text-xs flex-wrap">
              <button
                type="button"
                onClick={() => onSpeakText(reply)}
                className="text-[#6FB09C] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" /> Read aloud
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(reply).catch(() => {});
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1600);
                }}
                className="text-[#B4ADA1] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#6FB09C]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => onSaveNote(`Steward · ${activeTool.label}`, reply)}
                className="text-[#B4ADA1] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Save plan
              </button>
              {onAskCompanion && (
                <button
                  type="button"
                  onClick={() => onAskCompanion(`Talk through this money move calmly with me: ${reply.slice(0, 220)}`)}
                  className="text-[#6FB09C] hover:underline cursor-pointer"
                >
                  Talk with Devon →
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {onOpenWhisper && (
        <button
          type="button"
          onClick={() => onOpenWhisper('Medical / billing call')}
          className="w-full py-2.5 px-3.5 min-h-[40px] rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] text-xs text-[#E5DFD5] flex items-center justify-center gap-2 cursor-pointer"
        >
          <Ear className="w-3.5 h-3.5 text-[#6FB09C]" />
          Open Quiet Call Whisper for a live billing / landlord call
        </button>
      )}

      <DocCheckerPanel
        defaultKind="bill"
        accentHex="#6FB09C"
        onSpeakText={onSpeakText}
        onSaveNote={(title, body) => onSaveNote(title, body)}
        onOpenPhotoReader={onOpenPhotoReader}
      />
    </div>
  );
}
