import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Camera,
  Check,
  Copy,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import { LANGUAGE_OPTIONS, type ModeId } from '../types/plaus';

export type PhotoLensId = 'plain' | 'translate' | 'bill' | 'medicine' | 'read';

interface VisionResult {
  title: string;
  plainSummary: string;
  keyPoints: string[];
  redFlags: string[];
  questionsToAsk: string[];
  spokenText: string;
}

interface PhotoReaderModalProps {
  open: boolean;
  initialLens?: PhotoLensId;
  onClose: () => void;
  onSpeakText: (text: string, mode?: ModeId) => Promise<void>;
  onSaveNote: (title: string, body: string, mode?: ModeId) => void;
}

const LENSES: Array<{ id: PhotoLensId; label: string; hint: string }> = [
  { id: 'plain', label: 'Plain English', hint: 'Simplify any letter, notice, or sign' },
  { id: 'translate', label: 'Translate', hint: 'Menus, signs, or labels into your language' },
  { id: 'bill', label: 'Bill & Fees', hint: 'Spot due dates, traps & hidden charges' },
  { id: 'medicine', label: 'Label / Rx', hint: 'Read dosing instructions clearly' },
  { id: 'read', label: 'Read Aloud', hint: 'Transcribe & hear what it says' },
];

async function downscaleToJpegBase64(file: File): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that photo.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('That file could not be opened as an image.'));
      img.onload = () => {
        const maxEdge = 1280;
        let { width, height } = img;
        if (width > maxEdge || height > maxEdge) {
          if (width >= height) {
            height = Math.round((height * maxEdge) / width);
            width = maxEdge;
          } else {
            width = Math.round((width * maxEdge) / height);
            height = maxEdge;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image preparation failed on this device.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ dataUrl, base64, mimeType: 'image/jpeg' });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function PhotoReaderModal({
  open,
  initialLens = 'plain',
  onClose,
  onSpeakText,
  onSaveNote,
}: PhotoReaderModalProps) {
  const [lens, setLens] = useState<PhotoLensId>(initialLens);
  const [targetLang, setTargetLang] = useState('English');
  const [note, setNote] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [payload, setPayload] = useState<{ base64: string; mimeType: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<VisionResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const cameraRef = useRef<HTMLInputElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setLens(initialLens);
      setError('');
    }
  }, [open, initialLens]);

  if (!open) return null;

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError('');
    setResult(null);
    setSaved(false);
    try {
      const scaled = await downscaleToJpegBase64(file);
      setPreviewUrl(scaled.dataUrl);
      setPayload({ base64: scaled.base64, mimeType: scaled.mimeType });
      await analyzeImage(scaled.base64, scaled.mimeType, lens);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load that image.');
    }
  }

  async function analyzeImage(
    base64 = payload?.base64 || '',
    mimeType = payload?.mimeType || 'image/jpeg',
    activeLens = lens
  ) {
    if (!base64) {
      setError('Snap or pick a photo first.');
      return;
    }
    setLoading(true);
    setError('');
    setSaved(false);
    try {
      const res = await fetch('/api/vision/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          lens: activeLens,
          targetLang,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not read that photo right now.');
      setResult(data as VisionResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reading paused — try again.');
    } finally {
      setLoading(false);
    }
  }

  function resetPhoto() {
    setPreviewUrl('');
    setPayload(null);
    setResult(null);
    setError('');
    setNote('');
    setSaved(false);
  }

  function formatPlainOutput(r: VisionResult) {
    const parts = [r.title, r.plainSummary];
    if (r.keyPoints.length > 0) parts.push(`Key points:\n- ${r.keyPoints.join('\n- ')}`);
    if (r.redFlags.length > 0) parts.push(`Watch for:\n- ${r.redFlags.join('\n- ')}`);
    if (r.questionsToAsk.length > 0) parts.push(`Questions to ask:\n- ${r.questionsToAsk.join('\n- ')}`);
    return parts.join('\n\n');
  }

  const activeLensMeta = LENSES.find((l) => l.id === lens) || LENSES[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Camera and Photo Reader"
    >
      <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#101014] border border-white/10 shadow-2xl overflow-hidden plaus-sheet-safe">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.08] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#8AB4D8]/15 border border-[#8AB4D8]/30 flex items-center justify-center text-[#8AB4D8] shrink-0">
              <Camera className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-medium text-[#F5F2EC] truncate">Camera & Photo Reader</h2>
              <p className="text-[11px] text-[#9E978B] truncate">{activeLensMeta.hint}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reader"
            className="w-9 h-9 rounded-full bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-[#B4ADA1] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Lens selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto plaus-hscroll pb-0.5">
            {LENSES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLens(item.id)}
                className={`px-3 py-1.5 min-h-[34px] rounded-xl text-xs whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  lens === item.id
                    ? 'bg-[#8AB4D8] border-[#8AB4D8] text-[#0C0C0E] font-medium'
                    : 'bg-white/[0.03] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {lens === 'translate' && (
            <div className="flex items-center gap-2">
              <label htmlFor="photo-lang" className="text-xs text-[#9E978B] shrink-0">
                Translate into
              </label>
              <select
                id="photo-lang"
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="flex-1 min-h-[38px] px-3 rounded-xl bg-white/[0.05] border border-white/10 text-xs text-[#F5F2EC]"
              >
                {LANGUAGE_OPTIONS.filter((l) => l.code !== 'auto').map((l) => (
                  <option key={l.code} value={l.label} className="bg-[#141418]">
                    {l.label} ({l.native})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Hidden file inputs */}
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          {!previewUrl ? (
            <div className="p-6 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] text-center space-y-4">
              <p className="text-sm text-[#F5F2EC]">
                Snap a menu, bill, lease page, letter, or medicine label.
              </p>
              <p className="text-xs text-[#9E978B] max-w-sm mx-auto">
                Photos are resized right on your device for speed and read aloud in plain English.
              </p>
              <div className="flex items-center justify-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => cameraRef.current?.click()}
                  className="px-4 py-2.5 min-h-[42px] rounded-xl bg-[#8AB4D8] text-[#0C0C0E] text-xs font-medium flex items-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4" /> Take photo
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="px-4 py-2.5 min-h-[42px] rounded-xl bg-white/[0.06] border border-white/10 text-[#F5F2EC] text-xs font-medium flex items-center gap-2 cursor-pointer hover:bg-white/[0.1]"
                >
                  <ImageIcon className="w-4 h-4" /> Choose image
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden bg-black/50 border border-white/10">
                <img
                  src={previewUrl}
                  alt="Captured document preview"
                  className="w-full max-h-56 object-contain mx-auto"
                />
                <button
                  type="button"
                  onClick={resetPhoto}
                  className="absolute top-2.5 right-2.5 px-2.5 py-1.5 rounded-full bg-black/75 border border-white/15 text-[11px] text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> New photo
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional question (e.g. Is there a late fee?)"
                  className="flex-1 min-h-[40px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC] placeholder:text-[#7C766C]"
                />
                <button
                  type="button"
                  onClick={() => analyzeImage()}
                  disabled={loading}
                  className="px-4 py-2 min-h-[40px] rounded-xl bg-[#8AB4D8] text-[#0C0C0E] text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Read again'}
                </button>
              </div>
            </div>
          )}

          {loading && (
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07] flex items-center gap-3 text-xs text-[#B4ADA1]">
              <Loader2 className="w-4 h-4 animate-spin text-[#8AB4D8] shrink-0" />
              Reading every line carefully in plain English…
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-[#D96B52]/12 border border-[#D96B52]/35 text-xs text-[#F5CFC6]">
              {error}
            </div>
          )}

          {result && (
            <div className="p-4 rounded-2xl bg-[#141418] border border-white/10 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-medium text-[#F5F2EC]">{result.title}</h3>
                  <p className="text-xs text-[#D6D0C4] leading-relaxed mt-1.5">
                    {result.plainSummary}
                  </p>
                </div>
              </div>

              {result.redFlags.length > 0 && (
                <div className="p-3 rounded-xl bg-[#D96B52]/10 border border-[#D96B52]/30 space-y-1.5">
                  <p className="text-[11px] font-medium text-[#F2B5A5] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> Watch closely
                  </p>
                  <ul className="space-y-1 text-xs text-[#F5D8D0] list-disc pl-4">
                    {result.redFlags.map((flag, idx) => (
                      <li key={idx}>{flag}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.keyPoints.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#9E978B]">Key details</p>
                  <ul className="space-y-1 text-xs text-[#D6D0C4] list-disc pl-4">
                    {result.keyPoints.map((pt, idx) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.questionsToAsk.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#9E978B]">Good questions to ask</p>
                  <ul className="space-y-1 text-xs text-[#B4ADA1] list-disc pl-4">
                    {result.questionsToAsk.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => onSpeakText(result.spokenText || result.plainSummary, lens === 'bill' ? 'steward' : 'work')}
                  className="px-3 py-2 min-h-[36px] rounded-xl bg-[#8AB4D8]/18 border border-[#8AB4D8]/35 text-xs text-[#D5E6F5] flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Hear aloud
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(formatPlainOutput(result)).catch(() => {});
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                  }}
                  className="px-3 py-2 min-h-[36px] rounded-xl bg-white/[0.05] border border-white/10 text-xs text-[#D6D0C4] flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#79B89B]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSaveNote(result.title, formatPlainOutput(result), lens === 'bill' ? 'steward' : 'work');
                    setSaved(true);
                  }}
                  className="px-3 py-2 min-h-[36px] rounded-xl bg-white/[0.05] border border-white/10 text-xs text-[#D6D0C4] flex items-center gap-1.5 cursor-pointer"
                >
                  {saved ? <Check className="w-3.5 h-3.5 text-[#79B89B]" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                  {saved ? 'Saved note' : 'Save note'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
