import { useState } from 'react';
import { Check, Copy, Loader2, RefreshCw, Sparkles, Volume2 } from 'lucide-react';
import { CRAFT_STYLES, type CraftStyleId } from '../../types/plaus';

interface CraftSuiteProps {
  craftStyle: CraftStyleId;
  onSelectStyle: (style: CraftStyleId) => void;
  onAskCompanion: (prompt: string) => void;
  onSpeakText: (text: string) => Promise<void>;
  onSaveNote: (title: string, body: string) => void;
}

const CRAFT_TOOLS: Array<{
  id: 'lyrics' | 'story' | 'travel' | 'edit' | 'names' | 'twist';
  label: string;
}> = [
  { id: 'lyrics', label: 'Lyrics / Poem' },
  { id: 'story', label: 'Story scene' },
  { id: 'travel', label: 'Dream trip' },
  { id: 'edit', label: 'Tighten draft' },
  { id: 'names', label: 'Original names' },
  { id: 'twist', label: 'Bold twists' },
];

const CREATIVE_SPARKS = [
  'Describe a goodbye without ever using the word goodbye.',
  'Design a tiny cafe open only from 1 AM to 4 AM.',
  'Start a story on the exact second someone realizes they got on the wrong train.',
  'Write 4 lines someone would actually text their future self.',
  'Imagine a city where music changes with the weather.',
];

export function CraftSuite({
  craftStyle,
  onSelectStyle,
  onAskCompanion,
  onSpeakText,
  onSaveNote,
}: CraftSuiteProps) {
  const [input, setInput] = useState('');
  const [kind, setKind] = useState<typeof CRAFT_TOOLS[number]['id']>('story');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sparkIdx, setSparkIdx] = useState(0);
  const [vibeTone, setVibeTone] = useState<'punchy' | 'lyrical' | 'raw'>('punchy');

  async function runSpark(nextKind = kind, nextTone = vibeTone) {
    setKind(nextKind);
    setLoading(true);
    setOutput('');
    try {
      const res = await fetch('/api/craft/spark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: nextKind,
          input: input.trim() || CREATIVE_SPARKS[sparkIdx],
          craftStyle,
          vibeTone: nextTone,
        }),
      });
      const data = await res.json();
      setOutput(data.text || '');
    } catch {
      setOutput('Start right after the turning point, keep the single vivid image, and cut half the adjectives.');
    } finally {
      setLoading(false);
    }
  }

  const activeStyle = CRAFT_STYLES.find((s) => s.id === craftStyle) || CRAFT_STYLES[0];

  return (
    <div className="space-y-5">
      {/* 10 Creative Personalities */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#F5F2EC]">Creative voice</span>
          <span className="text-[#D8B86A] truncate">{activeStyle.vibe}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {CRAFT_STYLES.map((s) => {
            const active = craftStyle === s.id;
            return (
              <button
                key={s.id}
                type="button"
                title={s.promptHint}
                onClick={() => onSelectStyle(s.id)}
                className={`py-2 px-1.5 min-h-[36px] rounded-xl text-[11px] font-medium cursor-pointer transition-all active:scale-[0.96] border truncate ${
                  active
                    ? 'bg-[#D8B86A] text-[#0C0C0E] border-[#D8B86A]'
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

      {/* Studio Input */}
      <div className="space-y-2.5">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={3}
          placeholder="Drop a lyric mood, rough draft, city to dream about, or brand idea…"
          className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#D8B86A]/60 resize-none"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-[#9E978B]">Edge</span>
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.07]">
            {(['punchy', 'lyrical', 'raw'] as const).map((tone) => (
              <button
                key={tone}
                type="button"
                onClick={() => {
                  setVibeTone(tone);
                  if (output) runSpark(kind, tone);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize cursor-pointer transition-colors ${
                  vibeTone === tone
                    ? 'bg-[#D8B86A] text-[#0C0C0E]'
                    : 'text-[#9E978B] hover:text-[#F5F2EC]'
                }`}
              >
                {tone}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {CRAFT_TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={loading}
              onClick={() => runSpark(t.id)}
              className={`py-2 px-2 min-h-[38px] rounded-xl text-[11px] font-medium border cursor-pointer transition-all active:scale-[0.97] ${
                kind === t.id && output
                  ? 'bg-[#D8B86A]/20 border-[#D8B86A]/50 text-[#F5F2EC]'
                  : 'bg-white/[0.03] border-white/[0.07] text-[#B4ADA1] hover:text-[#F5F2EC]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading && (
          <div className="py-4 flex items-center justify-center gap-2 text-xs text-[#9E978B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#D8B86A]" /> Shaping something original…
          </div>
        )}

        {!loading && output && (
          <div className="p-4 rounded-2xl bg-[#181713] border border-[#D8B86A]/30 space-y-3 animate-plaus-in">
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
                {copied ? <Check className="w-3 h-3 text-[#D8B86A]" /> : <Copy className="w-3 h-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => onSpeakText(output)}
                className="flex items-center gap-1 text-[#D8B86A] hover:underline cursor-pointer"
              >
                <Volume2 className="w-3 h-3" /> Read aloud
              </button>
              <button
                type="button"
                onClick={() => onSaveNote(`Craft · ${kind}`, output)}
                className="text-[#9E978B] hover:text-[#F5F2EC] cursor-pointer"
              >
                Save draft
              </button>
              <button
                type="button"
                onClick={() => runSpark(kind)}
                className="flex items-center gap-1 text-[#9E978B] hover:text-[#F5F2EC] cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Again
              </button>
              <button
                type="button"
                onClick={() => onAskCompanion(`Let's push this further together: ${output}`)}
                className="text-[#D8B86A] hover:underline cursor-pointer"
              >
                Jam with Kai →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Creative Constraint Deck */}
      <div className="pt-3 border-t border-white/[0.07] space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#9E978B] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#D8B86A]" /> Break blank page
          </span>
          <button
            type="button"
            onClick={() => setSparkIdx((i) => (i + 1) % CREATIVE_SPARKS.length)}
            className="text-[#D8B86A] flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" /> Shuffle
          </button>
        </div>
        <p className="font-display text-sm text-[#F5F2EC] leading-snug">
          “{CREATIVE_SPARKS[sparkIdx]}”
        </p>
        <button
          type="button"
          onClick={() => {
            setInput(CREATIVE_SPARKS[sparkIdx]);
            runSpark('story');
          }}
          className="text-xs font-medium text-[#D8B86A] hover:underline cursor-pointer"
        >
          Spin this into a scene →
        </button>
      </div>
    </div>
  );
}
