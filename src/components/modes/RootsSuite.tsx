import { useState } from 'react';
import { BookOpen, Check, Copy, Loader2, Moon, Save, Volume2 } from 'lucide-react';
import { ROOTS_STYLES, type RootsStyleId } from '../../types/plaus';

interface RootsSuiteProps {
  rootsStyle: RootsStyleId;
  onChangeStyle: (s: RootsStyleId) => void;
  onSpeakText: (text: string) => Promise<void>;
  onSaveNote: (title: string, body: string) => void;
  onSaveMemory: (text: string) => void;
  onAskCompanion?: (prompt: string) => void;
  onOpenBedtimeRadio?: () => void;
}

const KINDS: Array<{ id: 'bedtime' | 'elder' | 'homework' | 'tradition'; label: string; placeholder: string }> = [
  { id: 'bedtime', label: 'Bedtime story', placeholder: 'Child’s name, age & favorite animal or dream…' },
  { id: 'elder', label: 'Elder questions', placeholder: 'Who are you talking with? (e.g. Grandma, childhood in Lagos, recipes)…' },
  { id: 'homework', label: 'Homework help', placeholder: 'What topic or question should I break down patiently?' },
  { id: 'tradition', label: 'Family ritual', placeholder: 'Sunday dinner, holiday, rainy weekend, or birthday idea…' },
];

export function RootsSuite({
  rootsStyle,
  onChangeStyle,
  onSpeakText,
  onSaveNote,
  onSaveMemory,
  onAskCompanion,
  onOpenBedtimeRadio,
}: RootsSuiteProps) {
  const [kind, setKind] = useState<'bedtime' | 'elder' | 'homework' | 'tradition'>('bedtime');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const activeKind = KINDS.find((k) => k.id === kind) || KINDS[0];
  const activeStyle = ROOTS_STYLES.find((s) => s.id === rootsStyle) || ROOTS_STYLES[0];

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/roots/craft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, input: input.trim(), rootsStyle }),
      });
      const data = await res.json();
      if (data.text) setOutput(data.text);
    } catch {
      setOutput('Take a breath and tell the story simply from memory — the warmth of your voice is what stays with them.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#F5F2EC]">Family voice</span>
          <span className="text-[#C99A72] truncate">{activeStyle.vibe}</span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto plaus-hscroll pb-0.5">
          {ROOTS_STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              title={s.promptHint}
              onClick={() => onChangeStyle(s.id)}
              className={`px-3 py-1.5 min-h-[34px] rounded-xl text-xs whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                rootsStyle === s.id
                  ? 'bg-[#C99A72] border-[#C99A72] text-[#0C0C0E] font-medium'
                  : 'bg-white/[0.03] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-[#9E978B]">{activeStyle.promptHint}</p>
      </div>

      <div className="p-4 sm:p-5 rounded-2xl bg-[#141418] border border-[#C99A72]/25 space-y-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setKind(k.id)}
              className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs cursor-pointer transition-colors ${
                kind === k.id
                  ? 'bg-white/[0.12] text-[#F5F2EC] font-medium'
                  : 'text-[#9E978B] hover:text-[#F5F2EC]'
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>

        <form onSubmit={generate} className="space-y-2.5">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={2}
            placeholder={activeKind.placeholder}
            className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] resize-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2 min-h-[40px] rounded-xl bg-[#C99A72] text-[#0C0C0E] text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookOpen className="w-3.5 h-3.5" />}
            Create for family
          </button>
        </form>

        {output && (
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-3 animate-plaus-in">
            <p className="text-sm text-[#E5DFD5] leading-relaxed whitespace-pre-wrap plaus-selectable">
              {output}
            </p>
            <div className="flex items-center gap-3.5 text-xs flex-wrap">
              <button
                type="button"
                onClick={() => onSpeakText(output)}
                className="text-[#C99A72] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" /> Read aloud
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(output).catch(() => {});
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1600);
                }}
                className="text-[#B4ADA1] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#C99A72]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => onSaveNote(`Roots · ${activeKind.label}`, output)}
                className="text-[#B4ADA1] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Keep in notes
              </button>
              <button
                type="button"
                onClick={() => onSaveMemory(`Family ${activeKind.label}: ${input.trim().slice(0, 80)}`)}
                className="text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer"
              >
                Save to memory
              </button>
              {onAskCompanion && (
                <button
                  type="button"
                  onClick={() => onAskCompanion(`Continue this family moment gently with me: ${output.slice(0, 220)}`)}
                  className="text-[#C99A72] hover:underline cursor-pointer"
                >
                  Talk with Amara →
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {onOpenBedtimeRadio && (
        <button
          type="button"
          onClick={onOpenBedtimeRadio}
          className="w-full py-2.5 px-4 min-h-[42px] rounded-xl bg-[#9D8FD8]/14 hover:bg-[#9D8FD8]/22 border border-[#9D8FD8]/30 text-xs text-[#E4DDFB] flex items-center justify-center gap-2 cursor-pointer"
        >
          <Moon className="w-3.5 h-3.5" /> Open Bedtime Story Radio (with soft rain & sleep timer)
        </button>
      )}
    </div>
  );
}
