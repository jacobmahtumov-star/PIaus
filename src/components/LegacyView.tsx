import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  Loader2,
  Lock,
  LockOpen,
  Mic,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import type {
  ConversationArchiveItem,
  FutureVoiceLetter,
  GratitudeEntry,
  MemoirChapter,
  MemoryFact,
  MoodCheckIn,
} from '../types/plaus';

interface LegacyLettersSectionProps {
  letters: FutureVoiceLetter[];
  onAddLetter: (letter: FutureVoiceLetter) => void;
  onUnlockLetter: (id: string) => void;
  onDeleteLetter: (id: string) => void;
  onSpeakText: (text: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

const MOMENT_PRESETS = [
  'Open when you miss me',
  'Open on your 18th birthday',
  'Open on your wedding morning',
  'Open on a hard day',
  'Open when you achieve your dream',
];

export function FutureVoiceLettersSection({
  letters,
  onAddLetter,
  onUnlockLetter,
  onDeleteLetter,
  onSpeakText,
  onNotify,
}: LegacyLettersSectionProps) {
  const [title, setTitle] = useState('');
  const [recipient, setRecipient] = useState('');
  const [unlockType, setUnlockType] = useState<'date' | 'moment'>('moment');
  const [unlockDate, setUnlockDate] = useState('');
  const [unlockMoment, setUnlockMoment] = useState(MOMENT_PRESETS[0]);
  const [messageText, setMessageText] = useState('');
  const [drafting, setDrafting] = useState(false);

  const [recording, setRecording] = useState(false);
  const [audioDataUrl, setAudioDataUrl] = useState<string | undefined>(undefined);
  const [durationSec, setDurationSec] = useState(0);
  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      try {
        if (recRef.current && recRef.current.state !== 'inactive') recRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function toggleRecord() {
    if (recording) {
      recRef.current?.stop();
      setRecording(false);
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      setDurationSec(0);
      const rec = new MediaRecorder(stream);
      recRef.current = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        chunksRef.current = [];
        if (blob.size > 200) {
          const reader = new FileReader();
          reader.onload = () => setAudioDataUrl(String(reader.result || ''));
          reader.readAsDataURL(blob);
          onNotify('Voice letter recorded — ready to seal.');
        }
      };
      rec.start();
      setRecording(true);
      timerRef.current = window.setInterval(() => setDurationSec((s) => s + 1), 1000);
    } catch {
      onNotify('Allow microphone access to record a voice letter.');
    }
  }

  async function helpDraft() {
    setDrafting(true);
    try {
      const res = await fetch('/api/letters/craft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient: recipient.trim() || 'someone I love',
          occasion: unlockType === 'date' ? unlockDate || 'a special future date' : unlockMoment,
          feeling: messageText.trim() || 'I love you and I am proud of who you are becoming',
        }),
      });
      const data = await res.json();
      if (data.text) setMessageText(data.text);
    } catch {
      onNotify('Could not draft right now — write straight from your heart.');
    } finally {
      setDrafting(false);
    }
  }

  function sealLetter(e: React.FormEvent) {
    e.preventDefault();
    if (!messageText.trim() && !audioDataUrl) {
      onNotify('Record your voice or write a short note before sealing.');
      return;
    }
    const letter: FutureVoiceLetter = {
      id: `ltr_${Date.now()}`,
      title: title.trim() || (unlockType === 'moment' ? unlockMoment : `For ${unlockDate || 'the future'}`),
      recipient: recipient.trim() || 'Future you',
      unlockType,
      unlockDate: unlockType === 'date' ? unlockDate : undefined,
      unlockMoment: unlockType === 'moment' ? unlockMoment : undefined,
      messageText: messageText.trim(),
      audioDataUrl,
      durationSec: durationSec || undefined,
      sealed: true,
      createdAt: new Date().toISOString(),
    };
    onAddLetter(letter);
    setTitle('');
    setRecipient('');
    setMessageText('');
    setAudioDataUrl(undefined);
    setDurationSec(0);
    onNotify(`Sealed voice letter for ${letter.recipient}.`);
  }

  const todayKey = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <section className="p-6 rounded-2xl bg-[#141418] border border-[#E8A054]/25 space-y-4">
        <div>
          <h2 className="font-display text-xl text-[#F5F2EC]">Future Voice Letters</h2>
          <p className="text-xs text-[#9E978B] mt-1 leading-relaxed">
            Leave your real voice or words sealed for a future birthday, milestone, or hard day — kept privately on your device and in your backups.
          </p>
        </div>

        <form onSubmit={sealLetter} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="Who is this for? (e.g. My daughter, Future me)"
              className="min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC]"
            />
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Letter title (optional)"
              className="min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC]"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setUnlockType('moment')}
              className={`px-3 py-1.5 rounded-full text-xs cursor-pointer border ${
                unlockType === 'moment'
                  ? 'bg-[#E8A054] border-[#E8A054] text-[#0C0C0E] font-medium'
                  : 'bg-white/[0.04] border-white/10 text-[#B4ADA1]'
              }`}
            >
              Open when…
            </button>
            <button
              type="button"
              onClick={() => setUnlockType('date')}
              className={`px-3 py-1.5 rounded-full text-xs cursor-pointer border ${
                unlockType === 'date'
                  ? 'bg-[#E8A054] border-[#E8A054] text-[#0C0C0E] font-medium'
                  : 'bg-white/[0.04] border-white/10 text-[#B4ADA1]'
              }`}
            >
              Specific date
            </button>
            {unlockType === 'moment' ? (
              <select
                value={unlockMoment}
                onChange={(e) => setUnlockMoment(e.target.value)}
                className="flex-1 min-w-[180px] min-h-[36px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
              >
                {MOMENT_PRESETS.map((m) => (
                  <option key={m} value={m} className="bg-[#141418]">
                    {m}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="date"
                value={unlockDate}
                onChange={(e) => setUnlockDate(e.target.value)}
                className="min-h-[36px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
              />
            )}
          </div>

          <textarea
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            rows={3}
            placeholder="Write what you want them to hear in your voice…"
            className="w-full p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] resize-none"
          />

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={toggleRecord}
              className={`px-4 py-2 min-h-[40px] rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer border transition-all ${
                recording
                  ? 'bg-[#D96B52] border-[#D96B52] text-white animate-pulse'
                  : 'bg-white/[0.06] border-white/12 text-[#F5F2EC] hover:bg-white/[0.12]'
              }`}
            >
              {recording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5 text-[#E8A054]" />}
              {recording ? `Recording ${durationSec}s…` : audioDataUrl ? 'Re-record voice' : 'Record voice'}
            </button>
            <button
              type="button"
              disabled={drafting}
              onClick={helpDraft}
              className="px-3.5 py-2 min-h-[40px] rounded-full text-xs bg-white/[0.04] border border-white/10 text-[#B4ADA1] hover:text-[#F5F2EC] flex items-center gap-1.5 cursor-pointer"
            >
              {drafting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#E8A054]" />}
              Help shape words
            </button>
            <button
              type="submit"
              className="ml-auto px-5 py-2 min-h-[40px] rounded-full text-xs font-medium bg-[#E8A054] text-[#0C0C0E] hover:opacity-90 flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" /> Seal letter
            </button>
          </div>
          {audioDataUrl && (
            <audio controls src={audioDataUrl} className="w-full h-9 pt-1" />
          )}
        </form>
      </section>

      {letters.length === 0 ? (
        <p className="text-sm text-[#7C766C] py-6 border-y border-white/[0.07] text-center">
          No sealed voice letters yet. Leave one for someone you love today.
        </p>
      ) : (
        <div className="space-y-3">
          {letters.map((l) => {
            const dateLocked = l.unlockType === 'date' && l.unlockDate && l.unlockDate > todayKey;
            return (
              <div
                key={l.id}
                className="p-5 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-[#E8A054] font-medium">For {l.recipient}</p>
                    <h3 className="font-display text-lg text-[#F5F2EC]">{l.title}</h3>
                    <p className="text-[11px] text-[#7C766C]">
                      {l.unlockType === 'date' ? `Sealed until ${l.unlockDate}` : l.unlockMoment}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteLetter(l.id)}
                    aria-label="Delete letter"
                    className="p-1.5 text-[#7C766C] hover:text-[#D96B52] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {l.sealed ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (dateLocked) {
                        onNotify(`This letter is sealed until ${l.unlockDate}. Tap again only when the day arrives.`);
                      }
                      onUnlockLetter(l.id);
                    }}
                    className="px-4 py-2 min-h-[38px] rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-xs text-[#F5F2EC] flex items-center gap-1.5 cursor-pointer"
                  >
                    <LockOpen className="w-3.5 h-3.5 text-[#E8A054]" />
                    {dateLocked ? `Unseal early (${l.unlockDate})` : 'Open sealed letter'}
                  </button>
                ) : (
                  <div className="space-y-2.5 animate-plaus-in">
                    {l.audioDataUrl && (
                      <audio controls src={l.audioDataUrl} className="w-full h-9" />
                    )}
                    {l.messageText && (
                      <p className="text-sm text-[#E5DFD5] leading-relaxed whitespace-pre-wrap plaus-selectable">
                        {l.messageText}
                      </p>
                    )}
                    {l.messageText && (
                      <button
                        type="button"
                        onClick={() => onSpeakText(l.messageText)}
                        className="text-xs text-[#E8A054] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Listen aloud
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface MemoirSectionProps {
  chapters: MemoirChapter[];
  nickname: string;
  memories: MemoryFact[];
  gratitudeList: GratitudeEntry[];
  moodHistory: MoodCheckIn[];
  runsCount: number;
  placesCount: number;
  archive: ConversationArchiveItem[];
  onAddChapter: (chapter: MemoirChapter) => void;
  onDeleteChapter: (id: string) => void;
  onSpeakText: (text: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function LivingMemoirSection({
  chapters,
  nickname,
  memories,
  gratitudeList,
  moodHistory,
  runsCount,
  placesCount,
  archive,
  onAddChapter,
  onDeleteChapter,
  onSpeakText,
  onNotify,
}: MemoirSectionProps) {
  const [periodLabel, setPeriodLabel] = useState(() =>
    new Intl.DateTimeFormat([], { month: 'long', year: 'numeric' }).format(new Date())
  );
  const [composing, setComposing] = useState(false);

  async function compose() {
    setComposing(true);
    try {
      const res = await fetch('/api/memoir/compose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname,
          periodLabel: periodLabel.trim(),
          memories: memories.slice(0, 8).map((m) => m.text),
          gratitude: gratitudeList.slice(0, 6).map((g) => g.text),
          moods: moodHistory.slice(0, 10).map((m) => m.emotion),
          runsCount,
          placesCount,
          archiveTitles: archive.slice(0, 5).map((a) => a.title),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not compose chapter.');
      const chapter: MemoirChapter = {
        id: `ch_${Date.now()}`,
        title: data.title,
        periodLabel: periodLabel.trim(),
        highlightLine: data.highlightLine,
        body: data.body,
        statsSummary: data.statsSummary || '',
        createdAt: new Date().toISOString(),
      };
      onAddChapter(chapter);
      onNotify(`Wrote chapter: ${chapter.title}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to write chapter right now.');
    } finally {
      setComposing(false);
    }
  }

  function downloadChapter(c: MemoirChapter) {
    const content = `${c.title}\n${c.periodLabel}\n\n"${c.highlightLine}"\n\n${c.body}\n\n— ${c.statsSummary}\nKept privately in Plaus`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `plaus-chapter-${c.periodLabel.toLowerCase().replace(/\s+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <section className="p-6 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-4">
        <div className="flex items-start gap-3">
          <BookOpen className="w-5 h-5 text-[#E8A054] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-xl text-[#F5F2EC]">Living Memoir — Your Chapters</h2>
            <p className="text-xs text-[#9E978B] mt-1 leading-relaxed">
              Weaves your real memories, gratitude notes, mood rhythm, runs, saved places, and talks into a calm spoken chapter you can keep forever.
            </p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={periodLabel}
            onChange={(e) => setPeriodLabel(e.target.value)}
            placeholder="Chapter period (e.g. December 2026)"
            className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC]"
          />
          <button
            type="button"
            disabled={composing}
            onClick={compose}
            className="px-5 py-2.5 min-h-[42px] rounded-full bg-[#E8A054] text-[#0C0C0E] text-xs font-medium hover:opacity-90 flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            {composing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Write chapter
          </button>
        </div>
      </section>

      {chapters.length === 0 ? (
        <p className="text-sm text-[#7C766C] py-6 border-y border-white/[0.07] text-center">
          No chapters written yet. Tap “Write chapter” whenever you want to capture this season of your life.
        </p>
      ) : (
        <div className="space-y-4">
          {chapters.map((c) => (
            <article
              key={c.id}
              className="p-6 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-3 animate-plaus-in"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#E8A054]">{c.periodLabel}</p>
                  <h3 className="font-display text-2xl text-[#F5F2EC] mt-0.5">{c.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteChapter(c.id)}
                  aria-label="Delete chapter"
                  className="p-1.5 text-[#7C766C] hover:text-[#D96B52] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="font-display italic text-sm text-[#E5DFD5] p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] plaus-selectable">
                “{c.highlightLine}”
              </p>
              <p className="text-sm text-[#B4ADA1] leading-relaxed whitespace-pre-wrap plaus-selectable">
                {c.body}
              </p>
              <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2 flex-wrap text-xs">
                <span className="text-[#7C766C]">{c.statsSummary}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSpeakText(`${c.title}. ${c.highlightLine}. ${c.body}`)}
                    className="text-[#E8A054] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Read aloud
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadChapter(c)}
                    className="text-[#B4ADA1] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Save text
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
