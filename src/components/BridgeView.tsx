import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  BookmarkCheck,
  Camera,
  Check,
  Copy,
  FlipVertical2,
  Loader2,
  Maximize2,
  Mic,
  RefreshCw,
  Send,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { fileToBase64 } from '../audio/voiceClient';
import {
  LANGUAGE_OPTIONS,
  type BridgeContextMode,
  type BridgeTurn,
  type LanguageCode,
  type SavedBridgePhrase,
} from '../types/plaus';

interface BridgeViewProps {
  turns: BridgeTurn[];
  savedPhrases: SavedBridgePhrase[];
  onAddTurn: (turn: BridgeTurn) => void;
  onReplaceTurn: (turn: BridgeTurn) => void;
  onClearTurns: () => void;
  onToggleSavePhrase: (phrase: Omit<SavedBridgePhrase, 'id' | 'createdAt'>) => void;
  onRemoveSavedPhrase: (id: string) => void;
  onSpeakText: (text: string, lang: LanguageCode, rate?: number) => Promise<void>;
  onNotify: (msg: string) => void;
  onOpenPhotoReader?: (lens?: 'translate') => void;
}

const PERSON_A_LANGS = LANGUAGE_OPTIONS.filter((l) => l.code !== 'auto');
const PERSON_B_LANGS = LANGUAGE_OPTIONS;

const TONES: Array<{ id: 'warm' | 'respectful' | 'casual' | 'clear'; label: string }> = [
  { id: 'warm', label: 'Warm' },
  { id: 'respectful', label: 'Respectful' },
  { id: 'casual', label: 'Casual' },
  { id: 'clear', label: 'Direct' },
];

const CONTEXT_MODES: Array<{ id: BridgeContextMode; label: string; hint: string }> = [
  { id: 'general', label: 'Everyday', hint: 'Natural warmth for daily conversations' },
  { id: 'medical', label: 'Medical', hint: 'Unambiguous clarity for symptoms, allergies & help' },
  { id: 'travel', label: 'Travel', hint: 'Instant clarity for transit, hotels & directions' },
  { id: 'family', label: 'Family', hint: 'Affectionate phrasing with proper elder respect' },
  { id: 'business', label: 'Work', hint: 'Poised, diplomatic, formal phrasing' },
];

interface PhraseDeck {
  id: string;
  label: string;
  context: BridgeContextMode;
  phrases: string[];
}

const PHRASE_DECKS: PhraseDeck[] = [
  {
    id: 'medical',
    label: 'Urgent & Medical',
    context: 'medical',
    phrases: [
      'I need a doctor right away, please help me.',
      'I have a severe food allergy. Please check every ingredient.',
      'Could you call an ambulance to this address?',
      'I take daily medication — can I write down the name?',
      'I do not understand yet. Please speak slowly or write it down.',
    ],
  },
  {
    id: 'family',
    label: 'Heart & Family',
    context: 'family',
    phrases: [
      'Thank you for always being patient and listening to me.',
      'I am really grateful to spend this time with you.',
      'I am sorry for hurting your feelings — you matter deeply to me.',
      'Have you eaten today? Please take care of yourself.',
      'I love you and I am proud of you.',
    ],
  },
  {
    id: 'travel',
    label: 'Travel & Ways',
    context: 'travel',
    phrases: [
      'Excuse me, could you point me toward the nearest station?',
      'How long does it take to walk there?',
      'I am lost — could you show me on this map?',
      'What time does the last train or bus leave tonight?',
    ],
  },
  {
    id: 'food',
    label: 'Food & Care',
    context: 'travel',
    phrases: [
      'No peanuts, tree nuts, or shellfish in this dish, please.',
      'Is there a vegetarian or halal option you recommend?',
      'Could we have warm water and the bill when you have a moment?',
      'This tastes wonderful — please thank the kitchen for us.',
    ],
  },
  {
    id: 'kindness',
    label: 'Everyday Kindness',
    context: 'general',
    phrases: [
      'Good morning — thank you for your help today.',
      'Take your time, there is no rush at all.',
      'It is genuinely nice to meet you.',
      'You made my day a little brighter, thank you.',
    ],
  },
];

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function BridgeView({
  turns,
  savedPhrases,
  onAddTurn,
  onReplaceTurn,
  onClearTurns,
  onToggleSavePhrase,
  onRemoveSavedPhrase,
  onSpeakText,
  onNotify,
  onOpenPhotoReader,
}: BridgeViewProps) {
  const [langA, setLangA] = useState<LanguageCode>('en');
  const [langB, setLangB] = useState<LanguageCode>('es');
  const [langC, setLangC] = useState<LanguageCode | ''>('');
  const [idiomNotes, setIdiomNotes] = useState<Record<string, string>>({});
  const [idiomBusyId, setIdiomBusyId] = useState<string | null>(null);
  const [tone, setTone] = useState<'warm' | 'respectful' | 'casual' | 'clear'>('warm');
  const [contextMode, setContextMode] = useState<BridgeContextMode>('general');
  const [tabletopFlip, setTabletopFlip] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [slowMode, setSlowMode] = useState(false);
  const [activeDeckId, setActiveDeckId] = useState<string>('medical');
  const [railTab, setRailTab] = useState<'phrases' | 'saved'>('phrases');

  const [textA, setTextA] = useState('');
  const [textB, setTextB] = useState('');
  const [busySide, setBusySide] = useState<'A' | 'B' | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [recordingSide, setRecordingSide] = useState<'A' | 'B' | null>(null);
  const [recordSec, setRecordSec] = useState(0);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showCardTurn, setShowCardTurn] = useState<{
    translatedText: string;
    originalText: string;
    pronunciation?: string;
    backTranslation?: string;
    targetLang: LanguageCode;
  } | null>(null);
  const [showCardFlipped, setShowCardFlipped] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const discardOnStopRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const autoSpeakRef = useRef(autoSpeak);
  const slowModeRef = useRef(slowMode);
  autoSpeakRef.current = autoSpeak;
  slowModeRef.current = slowMode;

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns.length]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      discardOnStopRef.current = true;
      try {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          recorderRef.current.stop();
        }
      } catch {
        // Ignore stop errors on unmount
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const labelFor = (code: LanguageCode) => {
    if (code === 'auto') return 'Auto-detect';
    return LANGUAGE_OPTIONS.find((l) => l.code === code)?.label || code.toUpperCase();
  };

  const ttsCodeFor = (code: LanguageCode) =>
    LANGUAGE_OPTIONS.find((l) => l.code === code)?.ttsCode || 'en-US';

  const speakWithFallback = async (text: string, lang: LanguageCode, rate?: number) => {
    const chosenRate = rate ?? (slowModeRef.current ? 0.78 : 1);
    const spokenLang: LanguageCode = lang === 'auto' ? 'en' : lang;
    try {
      await onSpeakText(text, spokenLang, chosenRate);
    } catch {
      // Offline / weak connection browser speech fallback so travelers always get audio
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(text);
          utter.lang = ttsCodeFor(spokenLang);
          utter.rate = chosenRate;
          window.speechSynthesis.speak(utter);
          onNotify('Using offline device voice while connection recovers.');
        } catch {
          onNotify('Audio unavailable right now — show the screen card instead.');
        }
      } else {
        onNotify('Audio unavailable right now — show the screen card instead.');
      }
    }
  };

  async function translateTurn(
    side: 'A' | 'B',
    payload: {
      text?: string;
      audioBase64?: string;
      audioMimeType?: string;
      contextOverride?: BridgeContextMode;
      replaceTurnId?: string;
    }
  ) {
    const fromLang = side === 'A' ? langA : langB;
    const toLang = side === 'A' ? langB : langA;
    if (fromLang !== 'auto' && toLang === 'auto') {
      onNotify('Choose a target language on the other side first.');
      return;
    }
    const effectiveTo: LanguageCode = toLang === 'auto' ? 'en' : toLang;
    const effectiveContext = payload.contextOverride || contextMode;

    if (payload.replaceTurnId) setRetryingId(payload.replaceTurnId);
    else setBusySide(side);
    setError('');

    try {
      const res = await fetch('/api/bridge/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: payload.text,
          audioBase64: payload.audioBase64,
          audioMimeType: payload.audioMimeType,
          fromLang,
          toLang: effectiveTo,
          tone,
          contextMode: effectiveContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not translate right now.');

      const turn: BridgeTurn = {
        id: payload.replaceTurnId || `br_${Date.now()}`,
        side,
        sourceLang: fromLang,
        targetLang: effectiveTo,
        detectedLang: data.detectedLang || undefined,
        originalText: data.originalText,
        translatedText: data.translatedText,
        backTranslation: data.backTranslation || undefined,
        toneNote: data.toneNote || undefined,
        pronunciation: data.pronunciation || undefined,
        contextMode: effectiveContext,
        isFallback: Boolean(data.isFallback),
        timestamp: new Date().toISOString(),
      };

      if (payload.replaceTurnId) onReplaceTurn(turn);
      else onAddTurn(turn);

      if (!payload.replaceTurnId) {
        if (side === 'A') setTextA('');
        else setTextB('');
      }

      if (autoSpeakRef.current && !turn.isFallback) {
        speakWithFallback(turn.translatedText, effectiveTo).catch(() => {});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection interrupted. Check network and retry.');
    } finally {
      setBusySide(null);
      setRetryingId(null);
    }
  }

  function stopTimer() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecordSec(0);
  }

  function cancelRecording() {
    discardOnStopRef.current = true;
    stopTimer();
    try {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    } catch {
      // Ignore
    }
    setRecordingSide(null);
    onNotify('Recording cancelled.');
  }

  async function toggleMic(side: 'A' | 'B') {
    if (recordingSide === side) {
      discardOnStopRef.current = false;
      stopTimer();
      try {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          recorderRef.current.stop();
        }
      } catch {
        // Ignore
      }
      setRecordingSide(null);
      return;
    }
    if (recordingSide !== null && recorderRef.current) {
      discardOnStopRef.current = true;
      stopTimer();
      try {
        if (recorderRef.current.state !== 'inactive') recorderRef.current.stop();
      } catch {
        // Ignore
      }
      setRecordingSide(null);
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      onNotify('Voice capture is unavailable on this browser — type your message instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      discardOnStopRef.current = false;
      const rec = new MediaRecorder(stream);
      recorderRef.current = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        const shouldDiscard = discardOnStopRef.current;
        discardOnStopRef.current = false;
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        chunksRef.current = [];
        if (shouldDiscard) return;
        if (blob.size < 350) {
          onNotify('That clip was too short to hear clearly — hold and speak a full phrase.');
          return;
        }
        try {
          const audioBase64 = await fileToBase64(blob);
          translateTurn(side, {
            audioBase64,
            audioMimeType: blob.type || 'audio/webm',
          });
        } catch {
          onNotify('Could not read audio clip — please try again.');
        }
      };
      rec.start();
      setRecordingSide(side);
      setRecordSec(0);
      timerRef.current = window.setInterval(() => setRecordSec((s) => s + 1), 1000);
    } catch {
      onNotify('Allow microphone access in your browser to use live voice translation.');
    }
  }

  function swapLanguages() {
    if (langB === 'auto') {
      onNotify('Pick a specific language for the other person before swapping sides.');
      return;
    }
    setLangA(langB);
    setLangB(langA);
  }

  function handleChangeLangA(next: LanguageCode) {
    if (next === langB) {
      setLangB(langA);
    }
    setLangA(next);
  }

  function handleChangeLangB(next: LanguageCode) {
    if (next !== 'auto' && next === langA) {
      setLangA(langB === 'auto' ? 'en' : langB);
    }
    setLangB(next);
  }

  function copyText(id: string, text: string) {
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopiedId(id);
        window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1600);
      },
      () => onNotify('Select the text to copy manually.')
    );
  }

  const isSaved = (originalText: string, targetLang: LanguageCode) =>
    savedPhrases.some(
      (p) => p.originalText === originalText && p.targetLang === targetLang
    );

  const activeDeck = PHRASE_DECKS.find((d) => d.id === activeDeckId) || PHRASE_DECKS[0];
  const activeContextHint =
    CONTEXT_MODES.find((c) => c.id === contextMode)?.hint || '';
  const latestTurn = turns.length > 0 ? turns[turns.length - 1] : null;

  return (
    <div className="h-full overflow-y-auto plaus-scroll px-4 sm:px-6 lg:px-10 py-5 sm:py-7">
      <div className="max-w-6xl mx-auto space-y-5 pb-16">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div className="space-y-1">
            <p className="text-xs text-[#E8A054] font-medium">Bridge live translation</p>
            <h1 className="font-display text-2xl sm:text-3xl text-[#F5F2EC] tracking-tight text-balance">
              Speak across any language with warmth
            </h1>
            <p className="text-xs text-[#9E978B] max-w-xl">
              Preserves respect, tone, pronunciation, and meaning check — ready for hospitals, travel, family dinners, and quiet moments.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {onOpenPhotoReader && (
              <button
                type="button"
                onClick={() => onOpenPhotoReader('translate')}
                className="px-3.5 py-2 min-h-[40px] rounded-xl text-xs border bg-[#E8A054]/14 border-[#E8A054]/35 text-[#F5D9B5] hover:bg-[#E8A054]/22 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                title="Translate menus, signs, or letters from a photo"
              >
                <Camera className="w-3.5 h-3.5" />
                Snap & translate
              </button>
            )}
            <button
              type="button"
              onClick={() => setAutoSpeak((v) => !v)}
              className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs border flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                autoSpeak
                  ? 'bg-white/[0.08] border-white/15 text-[#F5F2EC]'
                  : 'bg-white/[0.02] border-white/[0.08] text-[#9E978B]'
              }`}
              title="Automatically read translations aloud"
            >
              {autoSpeak ? <Volume2 className="w-3.5 h-3.5 text-[#E8A054]" /> : <VolumeX className="w-3.5 h-3.5" />}
              {autoSpeak ? 'Auto-speak on' : 'Silent mode'}
            </button>
            <button
              type="button"
              onClick={() => setSlowMode((v) => !v)}
              className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs border cursor-pointer transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                slowMode
                  ? 'bg-[#E8A054]/20 border-[#E8A054]/45 text-[#E8A054]'
                  : 'bg-white/[0.02] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
              }`}
              title="Slow spoken playback for learners, elders, or noisy spaces"
            >
              {slowMode ? 'Slow 0.8×' : 'Normal 1×'}
            </button>
            <button
              type="button"
              onClick={() => setTabletopFlip((f) => !f)}
              className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs border flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                tabletopFlip
                  ? 'bg-[#8AB4D8]/20 border-[#8AB4D8]/45 text-[#8AB4D8]'
                  : 'bg-white/[0.02] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
              }`}
              title="Rotate the other person’s controls and latest reply for face-to-face table use"
            >
              <FlipVertical2 className="w-3.5 h-3.5" />
              Tabletop flip
            </button>
            {turns.length > 0 && (
              <button
                type="button"
                onClick={onClearTurns}
                aria-label="Clear bridge conversation"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-white/[0.03] border border-white/[0.08] text-[#9E978B] hover:text-[#D96B52] flex items-center justify-center cursor-pointer"
                title="Clear conversation"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Main 2-column desktop studio */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT: Live Interpreter Arena */}
          <div className="lg:col-span-8 space-y-4">
            {/* Language Pair + Situation + Tone */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-4">
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0 space-y-1">
                  <label className="text-[11px] text-[#9E978B] block pl-1">Your language</label>
                  <select
                    value={langA}
                    onChange={(e) => handleChangeLangA(e.target.value as LanguageCode)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.05] border border-white/10 text-sm text-[#F5F2EC] focus:outline-none focus:border-[#E8A054]/60"
                  >
                    {PERSON_A_LANGS.map((l) => (
                      <option key={l.code} value={l.code} className="bg-[#141418]">
                        {l.label} — {l.native}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={swapLanguages}
                  aria-label="Swap languages"
                  className="mt-5 min-w-[44px] min-h-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-[#E8A054] cursor-pointer shrink-0 active:scale-[0.95]"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
                <div className="flex-1 min-w-0 space-y-1">
                  <label className="text-[11px] text-[#9E978B] block pl-1">Their language</label>
                  <select
                    value={langB}
                    onChange={(e) => handleChangeLangB(e.target.value as LanguageCode)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.05] border border-white/10 text-sm text-[#F5F2EC] focus:outline-none focus:border-[#8AB4D8]/60"
                  >
                    {PERSON_B_LANGS.map((l) => (
                      <option key={l.code} value={l.code} className="bg-[#141418]">
                        {l.code === 'auto' ? 'Auto-detect language' : `${l.label} — ${l.native}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <label className="text-[#9E978B] whitespace-nowrap">3rd table language:</label>
                <select
                  value={langC}
                  onChange={(e) => setLangC(e.target.value as LanguageCode | '')}
                  className="min-h-[34px] px-2.5 rounded-lg bg-white/[0.04] border border-white/[0.09] text-xs text-[#F5F2EC]"
                >
                  <option value="" className="bg-[#141418]">Off (2-person)</option>
                  {PERSON_A_LANGS.filter((l) => l.code !== langA && l.code !== langB).map((l) => (
                    <option key={l.code} value={l.code} className="bg-[#141418]">
                      + {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-white/[0.06]">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1 flex-wrap p-1 rounded-xl bg-white/[0.03] border border-white/[0.06] w-fit">
                    {CONTEXT_MODES.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setContextMode(c.id)}
                        className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs cursor-pointer transition-colors whitespace-nowrap ${
                          contextMode === c.id
                            ? 'bg-[#E8A054] text-[#0C0C0E] font-medium'
                            : 'text-[#B4ADA1] hover:text-[#F5F2EC]'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#7C766C] pl-1">{activeContextHint}</p>
                </div>

                <div className="flex items-center gap-1 flex-wrap">
                  {TONES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTone(t.id)}
                      className={`px-2.5 py-1.5 min-h-[32px] rounded-lg text-xs cursor-pointer border transition-colors whitespace-nowrap ${
                        tone === t.id
                          ? 'bg-white/[0.12] border-white/25 text-[#F5F2EC] font-medium'
                          : 'bg-transparent border-white/[0.07] text-[#9E978B] hover:text-[#F5F2EC]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Person B Side (flips smoothly along with latest message when tabletopFlip is enabled) */}
            <div
              className={`p-4 rounded-2xl bg-[#141418] border border-[#8AB4D8]/28 space-y-3 transition-transform duration-300 ${
                tabletopFlip ? 'rotate-180' : ''
              }`}
            >
              {tabletopFlip && latestTurn && latestTurn.side === 'A' && (
                <div className="p-3 rounded-xl bg-[#8AB4D8]/[0.10] border border-[#8AB4D8]/25">
                  <p className="text-[11px] text-[#8AB4D8] mb-0.5">
                    Message for you · {labelFor(latestTurn.targetLang)}
                  </p>
                  <p className="font-display text-lg text-[#F5F2EC] leading-snug plaus-selectable">
                    {latestTurn.translatedText}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#8AB4D8]">
                  Other speaker · {labelFor(langB)}
                </span>
                <span className="text-[#7C766C] text-[11px]">
                  Translates to {labelFor(langA)}
                </span>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (textB.trim()) translateTurn('B', { text: textB.trim() });
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={textB}
                  onChange={(e) => setTextB(e.target.value)}
                  placeholder={
                    langB === 'auto'
                      ? 'Type or speak in any language…'
                      : `Type in ${labelFor(langB)}…`
                  }
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#8AB4D8]/60"
                />
                {recordingSide === 'B' && (
                  <button
                    type="button"
                    onClick={cancelRecording}
                    aria-label="Cancel recording"
                    className="min-w-[44px] min-h-[44px] rounded-xl bg-white/[0.06] text-[#B4ADA1] hover:text-white flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={busySide === 'B'}
                  onClick={() => toggleMic('B')}
                  aria-label={`Speak ${labelFor(langB)}`}
                  className={`min-h-[44px] rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                    recordingSide === 'B'
                      ? 'px-3 bg-[#D96B52] text-white'
                      : 'min-w-[44px] bg-[#8AB4D8] text-[#0C0C0E] hover:opacity-90'
                  }`}
                >
                  {recordingSide === 'B' ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span className="text-xs font-medium tabular-nums">
                        {formatElapsed(recordSec)}
                      </span>
                    </>
                  ) : busySide === 'B' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="submit"
                  disabled={!textB.trim() || busySide === 'B'}
                  aria-label="Translate"
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-[#F5F2EC] flex items-center justify-center cursor-pointer disabled:opacity-35 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#D96B52]/12 border border-[#D96B52]/30 text-xs text-[#F5C7BA] flex items-center justify-between gap-2">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => setError('')}
                  className="p-1 hover:text-white cursor-pointer"
                  aria-label="Dismiss message"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Live Conversation Stream */}
            <div className="space-y-3 min-h-[180px] max-h-[420px] overflow-y-auto plaus-scroll pr-1">
              {turns.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-2 border-y border-white/[0.07]">
                  <p className="font-display text-lg text-[#E5DFD5]">
                    Place your phone between you and speak naturally
                  </p>
                  <p className="text-xs text-[#9E978B] max-w-md mx-auto">
                    Tap either microphone, type a message, or pick a ready phrase from the right panel for urgent medical, family, or travel moments.
                  </p>
                </div>
              ) : (
                turns.map((turn) => {
                  const isA = turn.side === 'A';
                  const saved = isSaved(turn.originalText, turn.targetLang);
                  return (
                    <article
                      key={turn.id}
                      className={`p-4 sm:p-5 rounded-2xl border space-y-2 animate-plaus-in ${
                        turn.isFallback
                          ? 'bg-[#D96B52]/[0.07] border-[#D96B52]/30'
                          : isA
                          ? 'bg-[#E8A054]/[0.07] border-[#E8A054]/24'
                          : 'bg-[#8AB4D8]/[0.07] border-[#8AB4D8]/24'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-[#9E978B]">
                        <div className="flex items-center gap-2">
                          <span>
                            {turn.detectedLang && turn.sourceLang === 'auto'
                              ? turn.detectedLang
                              : labelFor(turn.sourceLang)}{' '}
                            → {labelFor(turn.targetLang)}
                          </span>
                          {turn.contextMode && turn.contextMode !== 'general' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="capitalize">{turn.contextMode}</span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => speakWithFallback(turn.translatedText, turn.targetLang, 1)}
                            className="px-2 py-1 min-h-[30px] rounded-lg text-[#F5F2EC] hover:bg-white/[0.08] flex items-center gap-1 cursor-pointer"
                            title="Speak at normal pace"
                          >
                            <Volume2 className="w-3.5 h-3.5 text-[#E8A054]" /> Speak
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              speakWithFallback(turn.translatedText, turn.targetLang, 0.78)
                            }
                            className="px-2 py-1 min-h-[30px] rounded-lg text-[#B4ADA1] hover:text-[#F5F2EC] hover:bg-white/[0.08] cursor-pointer tabular-nums"
                            title="Speak slowly and clearly"
                          >
                            0.8×
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowCardFlipped(tabletopFlip && isA);
                              setShowCardTurn({
                                translatedText: turn.translatedText,
                                originalText: turn.originalText,
                                pronunciation: turn.pronunciation,
                                backTranslation: turn.backTranslation,
                                targetLang: turn.targetLang,
                              });
                            }}
                            aria-label="Show full-screen card"
                            title="Show full-screen reading card"
                            className="p-1.5 min-w-[30px] min-h-[30px] rounded-lg text-[#B4ADA1] hover:text-[#F5F2EC] hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => copyText(turn.id, turn.translatedText)}
                            aria-label="Copy translation"
                            title="Copy translation"
                            className="p-1.5 min-w-[30px] min-h-[30px] rounded-lg text-[#B4ADA1] hover:text-[#F5F2EC] hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
                          >
                            {copiedId === turn.id ? (
                              <Check className="w-3.5 h-3.5 text-[#79B89B]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          {!turn.isFallback && (
                            <button
                              type="button"
                              onClick={() =>
                                onToggleSavePhrase({
                                  sourceLang: turn.sourceLang,
                                  targetLang: turn.targetLang,
                                  originalText: turn.originalText,
                                  translatedText: turn.translatedText,
                                  pronunciation: turn.pronunciation,
                                  contextMode: turn.contextMode || 'general',
                                })
                              }
                              aria-label={saved ? 'Remove saved phrase' : 'Save phrase'}
                              title={saved ? 'Saved to phrasebook' : 'Save phrase for later'}
                              className="p-1.5 min-w-[30px] min-h-[30px] rounded-lg text-[#B4ADA1] hover:text-[#E8A054] hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
                            >
                              {saved ? (
                                <BookmarkCheck className="w-3.5 h-3.5 text-[#E8A054]" />
                              ) : (
                                <Bookmark className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="font-display text-xl text-[#F5F2EC] leading-snug plaus-selectable">
                        {turn.translatedText}
                      </p>

                      <p className="text-xs text-[#9E978B] plaus-selectable">
                        {turn.originalText}
                      </p>

                      {(turn.pronunciation || turn.backTranslation || turn.toneNote) && (
                        <div className="pt-2 border-t border-white/[0.06] space-y-1 text-xs text-[#B4ADA1]">
                          {turn.pronunciation && (
                            <p className="plaus-selectable">
                              <span className="text-[#E8A054]">Say: </span>
                              {turn.pronunciation}
                            </p>
                          )}
                          {turn.backTranslation && (
                            <p className="plaus-selectable">
                              <span className="text-[#79B89B]">Meaning check: </span>
                              {turn.backTranslation}
                            </p>
                          )}
                          {turn.toneNote && (
                            <p className="text-[#9E978B]">{turn.toneNote}</p>
                          )}
                        </div>
                      )}

                      {!turn.isFallback && (
                        <div className="pt-1 flex items-center gap-3 flex-wrap text-xs">
                          <button
                            type="button"
                            disabled={idiomBusyId === turn.id}
                            onClick={async () => {
                              if (idiomNotes[turn.id]) {
                                setIdiomNotes((prev) => {
                                  const next = { ...prev };
                                  delete next[turn.id];
                                  return next;
                                });
                                return;
                              }
                              setIdiomBusyId(turn.id);
                              try {
                                const res = await fetch('/api/bridge/idiom', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    phrase: turn.originalText,
                                    translatedText: turn.translatedText,
                                    sourceLang: turn.sourceLang,
                                    targetLang: turn.targetLang,
                                  }),
                                });
                                const data = await res.json();
                                if (data.explanation) {
                                  setIdiomNotes((prev) => ({ ...prev, [turn.id]: data.explanation }));
                                }
                              } catch {
                                onNotify('Could not unpack nuance right now.');
                              } finally {
                                setIdiomBusyId(null);
                              }
                            }}
                            className="text-[#8AB4D8] hover:underline cursor-pointer"
                          >
                            {idiomBusyId === turn.id
                              ? 'Unpacking…'
                              : idiomNotes[turn.id]
                              ? 'Hide cultural meaning'
                              : 'What does that really mean?'}
                          </button>

                          {langC && langC !== turn.targetLang && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await fetch('/api/bridge/translate', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                      text: turn.originalText,
                                      fromLang: turn.sourceLang,
                                      toLang: langC,
                                      tone,
                                      contextMode: turn.contextMode || contextMode,
                                    }),
                                  });
                                  const data = await res.json();
                                  if (data.translatedText) {
                                    onAddTurn({
                                      id: `br3_${Date.now()}`,
                                      side: turn.side,
                                      sourceLang: turn.sourceLang,
                                      targetLang: langC,
                                      originalText: turn.originalText,
                                      translatedText: data.translatedText,
                                      pronunciation: data.pronunciation || undefined,
                                      backTranslation: data.backTranslation || undefined,
                                      toneNote: `3rd seat · ${labelFor(langC)}`,
                                      timestamp: new Date().toISOString(),
                                    });
                                    if (autoSpeakRef.current) {
                                      speakWithFallback(data.translatedText, langC).catch(() => {});
                                    }
                                  }
                                } catch {
                                  onNotify('Could not translate for 3rd seat right now.');
                                }
                              }}
                              className="text-[#E8A054] hover:underline cursor-pointer"
                            >
                              Also say in {labelFor(langC)}
                            </button>
                          )}
                        </div>
                      )}

                      {idiomNotes[turn.id] && (
                        <div className="p-3 rounded-xl bg-[#8AB4D8]/[0.08] border border-[#8AB4D8]/22 text-xs text-[#E5DFD5] leading-relaxed plaus-selectable">
                          {idiomNotes[turn.id]}
                        </div>
                      )}

                      {turn.isFallback && (
                        <button
                          type="button"
                          disabled={retryingId === turn.id}
                          onClick={() =>
                            translateTurn(turn.side, {
                              text: turn.originalText,
                              contextOverride: turn.contextMode,
                              replaceTurnId: turn.id,
                            })
                          }
                          className="mt-1 px-3 py-1.5 min-h-[34px] rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-xs text-[#F5F2EC] flex items-center gap-1.5 cursor-pointer"
                        >
                          {retryingId === turn.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5" />
                          )}
                          Retry translation
                        </button>
                      )}
                    </article>
                  );
                })
              )}
              <div ref={feedEndRef} />
            </div>

            {/* Person A (Your Side) */}
            <div className="p-4 rounded-2xl bg-[#141418] border border-[#E8A054]/30 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#E8A054]">
                  You · {labelFor(langA)}
                </span>
                <span className="text-[#7C766C] text-[11px]">
                  Translates to {labelFor(langB)}
                </span>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (textA.trim()) translateTurn('A', { text: textA.trim() });
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={textA}
                  onChange={(e) => setTextA(e.target.value)}
                  placeholder={`Type in ${labelFor(langA)}…`}
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#E8A054]/60"
                />
                {recordingSide === 'A' && (
                  <button
                    type="button"
                    onClick={cancelRecording}
                    aria-label="Cancel recording"
                    className="min-w-[44px] min-h-[44px] rounded-xl bg-white/[0.06] text-[#B4ADA1] hover:text-white flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={busySide === 'A'}
                  onClick={() => toggleMic('A')}
                  aria-label={`Speak ${labelFor(langA)}`}
                  className={`min-h-[44px] rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                    recordingSide === 'A'
                      ? 'px-3 bg-[#D96B52] text-white'
                      : 'min-w-[44px] bg-[#E8A054] text-[#0C0C0E] hover:opacity-90'
                  }`}
                >
                  {recordingSide === 'A' ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span className="text-xs font-medium tabular-nums">
                        {formatElapsed(recordSec)}
                      </span>
                    </>
                  ) : busySide === 'A' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="submit"
                  disabled={!textA.trim() || busySide === 'A'}
                  aria-label="Translate"
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-[#F5F2EC] flex items-center justify-center cursor-pointer disabled:opacity-35 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT: Situation Phrasebooks & Saved Phrases */}
          <aside className="lg:col-span-4 p-4 sm:p-5 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-4">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.06]">
              <button
                type="button"
                onClick={() => setRailTab('phrases')}
                className={`flex-1 py-2 min-h-[36px] rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  railTab === 'phrases'
                    ? 'bg-white/[0.11] text-[#F5F2EC]'
                    : 'text-[#9E978B] hover:text-[#F5F2EC]'
                }`}
              >
                Phrasebooks
              </button>
              <button
                type="button"
                onClick={() => setRailTab('saved')}
                className={`flex-1 py-2 min-h-[36px] rounded-lg text-xs font-medium cursor-pointer transition-colors tabular-nums ${
                  railTab === 'saved'
                    ? 'bg-white/[0.11] text-[#F5F2EC]'
                    : 'text-[#9E978B] hover:text-[#F5F2EC]'
                }`}
              >
                Saved ({savedPhrases.length})
              </button>
            </div>

            {railTab === 'phrases' ? (
              <div className="space-y-3">
                <div className="flex gap-1.5 flex-wrap">
                  {PHRASE_DECKS.map((deck) => (
                    <button
                      key={deck.id}
                      type="button"
                      onClick={() => {
                        setActiveDeckId(deck.id);
                        setContextMode(deck.context);
                      }}
                      className={`px-2.5 py-1.5 min-h-[32px] rounded-lg text-xs cursor-pointer border transition-colors ${
                        activeDeckId === deck.id
                          ? 'bg-[#E8A054]/20 border-[#E8A054]/45 text-[#E8A054] font-medium'
                          : 'bg-transparent border-white/[0.07] text-[#B4ADA1] hover:text-[#F5F2EC]'
                      }`}
                    >
                      {deck.label}
                    </button>
                  ))}
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {activeDeck.phrases.map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      disabled={busySide === 'A'}
                      onClick={() =>
                        translateTurn('A', {
                          text: phrase,
                          contextOverride: activeDeck.context,
                        })
                      }
                      className="w-full py-3 text-left text-xs sm:text-[13px] text-[#E5DFD5] hover:text-[#E8A054] transition-colors cursor-pointer leading-snug disabled:opacity-50"
                    >
                      {phrase}
                    </button>
                  ))}
                </div>
              </div>
            ) : savedPhrases.length === 0 ? (
              <p className="text-xs text-[#7C766C] py-6 text-center leading-relaxed">
                Tap the bookmark icon on any translated message to keep allergies, addresses, or favorite phrases ready one tap away.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {savedPhrases.map((p) => (
                  <div key={p.id} className="py-3 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display text-sm text-[#F5F2EC] leading-snug plaus-selectable">
                        {p.translatedText}
                      </p>
                      <button
                        type="button"
                        onClick={() => onRemoveSavedPhrase(p.id)}
                        aria-label="Delete saved phrase"
                        className="p-1 text-[#7C766C] hover:text-[#D96B52] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] text-[#9E978B] plaus-selectable">
                      {p.originalText}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] pt-0.5">
                      <button
                        type="button"
                        onClick={() => speakWithFallback(p.translatedText, p.targetLang, 1)}
                        className="text-[#E8A054] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" /> Speak
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowCardFlipped(false);
                          setShowCardTurn({
                            translatedText: p.translatedText,
                            originalText: p.originalText,
                            pronunciation: p.pronunciation,
                            targetLang: p.targetLang,
                          });
                        }}
                        className="text-[#B4ADA1] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
                      >
                        <Maximize2 className="w-3 h-3" /> Show card
                      </button>
                      <span className="text-[#7C766C] ml-auto">
                        {labelFor(p.targetLang)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* Full-Screen High-Contrast Show Card (for hospitals, airports, loud rooms, elders) */}
      {showCardTurn && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Show phrase card"
          className="fixed inset-0 z-50 bg-[#0C0C0E]/96 backdrop-blur-md flex flex-col justify-between p-6 sm:p-10 plaus-sheet-safe"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-[#9E978B]">
              Show screen · {labelFor(showCardTurn.targetLang)}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCardFlipped((v) => !v)}
                className={`px-3 py-2 min-h-[40px] rounded-xl text-xs border flex items-center gap-1.5 cursor-pointer ${
                  showCardFlipped
                    ? 'bg-[#8AB4D8]/20 border-[#8AB4D8]/45 text-[#8AB4D8]'
                    : 'bg-white/[0.06] border-white/12 text-[#F5F2EC]'
                }`}
              >
                <FlipVertical2 className="w-3.5 h-3.5" /> Flip
              </button>
              <button
                type="button"
                onClick={() => setShowCardTurn(null)}
                aria-label="Close card"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-white/[0.08] text-[#F5F2EC] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className={`max-w-3xl mx-auto text-center space-y-5 transition-transform duration-300 ${
              showCardFlipped ? 'rotate-180' : ''
            }`}
          >
            <p className="font-display text-3xl sm:text-5xl text-[#F5F2EC] leading-tight text-balance plaus-selectable">
              {showCardTurn.translatedText}
            </p>
            {showCardTurn.pronunciation && (
              <p className="text-base sm:text-lg text-[#E8A054] plaus-selectable">
                {showCardTurn.pronunciation}
              </p>
            )}
            <p className="text-sm text-[#9E978B] plaus-selectable">
              {showCardTurn.originalText}
            </p>
            {showCardTurn.backTranslation && (
              <p className="text-xs text-[#79B89B]">
                Meaning check: {showCardTurn.backTranslation}
              </p>
            )}
          </div>

          <div className="flex items-center justify-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() =>
                speakWithFallback(showCardTurn.translatedText, showCardTurn.targetLang, 1)
              }
              className="px-6 py-3 min-h-[48px] rounded-xl bg-[#E8A054] text-[#0C0C0E] font-medium text-sm flex items-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" /> Play aloud
            </button>
            <button
              type="button"
              onClick={() =>
                speakWithFallback(showCardTurn.translatedText, showCardTurn.targetLang, 0.78)
              }
              className="px-6 py-3 min-h-[48px] rounded-xl bg-white/[0.08] border border-white/15 text-[#F5F2EC] text-sm cursor-pointer tabular-nums"
            >
              Play slowly (0.8×)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
