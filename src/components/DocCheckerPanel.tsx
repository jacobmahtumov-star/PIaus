import { useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Camera,
  Check,
  Copy,
  FileSearch,
  Loader2,
  Volume2,
} from 'lucide-react';
import type { ModeId } from '../types/plaus';

type DocKind = 'bill' | 'lease' | 'medical' | 'contract' | 'general';

interface DocCheckResult {
  title: string;
  summary: string;
  whatYouOweOrCommit: string[];
  redFlags: string[];
  questionsToAsk: string[];
  suggestedReply: string;
}

interface DocCheckerPanelProps {
  defaultKind?: DocKind;
  accentHex?: string;
  onSpeakText?: (text: string) => Promise<void>;
  onSaveNote?: (title: string, body: string, mode?: ModeId) => void;
  onOpenPhotoReader?: (lens: 'bill' | 'plain') => void;
}

const DOC_KINDS: Array<{ id: DocKind; label: string }> = [
  { id: 'bill', label: 'Bill' },
  { id: 'lease', label: 'Lease' },
  { id: 'medical', label: 'Medical' },
  { id: 'contract', label: 'Contract' },
  { id: 'general', label: 'Other' },
];

export function DocCheckerPanel({
  defaultKind = 'bill',
  accentHex = '#6FB09C',
  onSpeakText,
  onSaveNote,
  onOpenPhotoReader,
}: DocCheckerPanelProps) {
  const [docKind, setDocKind] = useState<DocKind>(defaultKind);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<DocCheckResult | null>(null);
  const [copiedReply, setCopiedReply] = useState(false);
  const [saved, setSaved] = useState(false);

  async function runCheck(e: React.FormEvent) {
    e.preventDefault();
    if (text.trim().length < 15) {
      setError('Paste at least a sentence or two from the document.');
      return;
    }
    setLoading(true);
    setError('');
    setSaved(false);
    try {
      const res = await fetch('/api/doc/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim(), docKind }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not review that document right now.');
      setResult(data as DocCheckResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan paused — try again.');
    } finally {
      setLoading(false);
    }
  }

  function formatAll(r: DocCheckResult) {
    return [
      r.title,
      r.summary,
      r.whatYouOweOrCommit.length ? `What you owe / commit:\n- ${r.whatYouOweOrCommit.join('\n- ')}` : '',
      r.redFlags.length ? `Watch for:\n- ${r.redFlags.join('\n- ')}` : '',
      r.questionsToAsk.length ? `Questions to ask:\n- ${r.questionsToAsk.join('\n- ')}` : '',
      r.suggestedReply ? `Draft reply:\n${r.suggestedReply}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-3.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 text-xs font-medium" style={{ color: accentHex }}>
          <FileSearch className="w-4 h-4" />
          <span>Plain-English bill & contract checker</span>
        </div>
        {onOpenPhotoReader && (
          <button
            type="button"
            onClick={() => onOpenPhotoReader(docKind === 'bill' ? 'bill' : 'plain')}
            className="px-2.5 py-1.5 min-h-[32px] rounded-xl bg-white/[0.05] border border-white/10 text-[11px] text-[#F5F2EC] hover:bg-white/[0.1] flex items-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" /> Scan photo instead
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto plaus-hscroll pb-0.5">
        {DOC_KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            onClick={() => setDocKind(k.id)}
            className={`px-3 py-1.5 min-h-[32px] rounded-xl text-[11px] whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
              docKind === k.id
                ? 'text-[#0C0C0E] font-medium border-transparent'
                : 'bg-white/[0.03] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
            }`}
            style={docKind === k.id ? { backgroundColor: accentHex } : undefined}
          >
            {k.label}
          </button>
        ))}
      </div>

      <form onSubmit={runCheck} className="space-y-2.5">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          placeholder="Paste dense bill charges, lease clauses, medical terms, or fine print…"
          className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC] placeholder:text-[#7C766C] resize-y"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-[#7C766C]">Reading aid only — verify legal/medical calls</span>
          <button
            type="submit"
            disabled={loading || text.trim().length < 15}
            className="px-4 py-2 min-h-[38px] rounded-xl text-[#0C0C0E] text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            style={{ backgroundColor: accentHex }}
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Check plain English'}
          </button>
        </div>
      </form>

      {error && <p className="text-xs text-[#D96B52]">{error}</p>}

      {result && (
        <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] space-y-3">
          <div>
            <h4 className="text-sm font-medium text-[#F5F2EC]">{result.title}</h4>
            <p className="text-xs text-[#D6D0C4] leading-relaxed mt-1">{result.summary}</p>
          </div>

          {result.redFlags.length > 0 && (
            <div className="p-2.5 rounded-xl bg-[#D96B52]/10 border border-[#D96B52]/30 space-y-1">
              <p className="text-[11px] font-medium text-[#F2B5A5] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Traps & fine print to watch
              </p>
              <ul className="space-y-1 text-xs text-[#F5D8D0] list-disc pl-4">
                {result.redFlags.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          )}

          {result.whatYouOweOrCommit.length > 0 && (
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-wider text-[#9E978B]">Numbers & commitments</p>
              <ul className="space-y-1 text-xs text-[#D6D0C4] list-disc pl-4">
                {result.whatYouOweOrCommit.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {result.questionsToAsk.length > 0 && (
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-wider text-[#9E978B]">Questions to ask</p>
              <ul className="space-y-1 text-xs text-[#B4ADA1] list-disc pl-4">
                {result.questionsToAsk.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>
          )}

          {result.suggestedReply && (
            <div className="p-3 rounded-xl bg-black/30 border border-white/[0.07] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] uppercase tracking-wider text-[#9E978B]">Suggested reply</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(result.suggestedReply).catch(() => {});
                    setCopiedReply(true);
                    window.setTimeout(() => setCopiedReply(false), 1800);
                  }}
                  className="text-[11px] text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
                >
                  {copiedReply ? <Check className="w-3 h-3 text-[#79B89B]" /> : <Copy className="w-3 h-3" />}
                  {copiedReply ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-xs text-[#D6D0C4] leading-relaxed">{result.suggestedReply}</p>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1 flex-wrap">
            {onSpeakText && (
              <button
                type="button"
                onClick={() => onSpeakText(result.summary)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.06] text-[11px] text-[#F5F2EC] flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" /> Hear summary
              </button>
            )}
            {onSaveNote && (
              <button
                type="button"
                onClick={() => {
                  onSaveNote(result.title, formatAll(result), docKind === 'contract' ? 'work' : 'steward');
                  setSaved(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-white/[0.06] text-[11px] text-[#F5F2EC] flex items-center gap-1.5 cursor-pointer"
              >
                {saved ? <Check className="w-3.5 h-3.5 text-[#79B89B]" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                {saved ? 'Saved note' : 'Save note'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
