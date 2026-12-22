import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Heart,
  Loader2,
  Mic,
  Phone,
  ShieldCheck,
  Square,
  Trash2,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { fileToBase64 } from '../audio/voiceClient';
import {
  EMOTION_LABELS,
  MODE_META,
  type AdaptiveProfile,
  type EmotionState,
  type GratitudeEntry,
  type HabitItem,
  type LovedPerson,
  type MemoryFact,
  type ModeId,
  type MoodCheckIn,
  type RunSessionRecord,
  type VoiceDumpEntry,
} from '../types/plaus';

// 1. People You Love Tracker (birthdays, allergies, emergency contacts, gentle check-in nudges)
interface PeopleTrackerProps {
  people: LovedPerson[];
  onAddPerson: (person: LovedPerson) => void;
  onUpdatePerson: (id: string, patch: Partial<LovedPerson>) => void;
  onDeletePerson: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function PeopleTrackerSection({
  people,
  onAddPerson,
  onUpdatePerson,
  onDeletePerson,
  onNotify,
}: PeopleTrackerProps) {
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const [birthday, setBirthday] = useState('');
  const [phone, setPhone] = useState('');
  const [favoriteThing, setFavoriteThing] = useState('');
  const [allergies, setAllergies] = useState('');
  const [isEmergency, setIsEmergency] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    onAddPerson({
      id: `ppl_${Date.now()}`,
      name: name.trim(),
      relation: relation.trim() || 'Loved one',
      birthday: birthday.trim() || undefined,
      phone: phone.trim() || undefined,
      favoriteThing: favoriteThing.trim() || undefined,
      allergies: allergies.trim() || undefined,
      lastContactedAt: todayIso,
      isEmergencyContact: isEmergency,
      createdAt: new Date().toISOString(),
    });
    setName('');
    setRelation('');
    setBirthday('');
    setPhone('');
    setFavoriteThing('');
    setAllergies('');
    setIsEmergency(false);
    onNotify(`Added ${name.trim()} to your circle of care.`);
  }

  function daysSince(iso?: string): number | null {
    if (!iso) return null;
    const diff = Date.now() - new Date(iso).getTime();
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  }

  return (
    <div className="space-y-6">
      <section className="p-5 sm:p-6 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-4">
        <div>
          <h2 className="font-display text-xl text-[#F5F2EC]">People you love</h2>
          <p className="text-xs text-[#9E978B] mt-1">
            Keep birthdays, allergies, favorites, and gentle check-in nudges privately on your device. Anyone marked Emergency also shows up offline in Ground mode.
          </p>
        </div>

        <form onSubmit={add} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name (e.g. Mom, David)"
              className="min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC]"
            />
            <input
              type="text"
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              placeholder="Relationship (e.g. Sister, Partner)"
              className="min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC]"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone number (optional)"
              className="min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC]"
            />
            <input
              type="text"
              value={birthday}
              onChange={(e) => setBirthday(e.target.value)}
              placeholder="Birthday / anniversary (e.g. May 14)"
              className="min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC]"
            />
            <input
              type="text"
              value={favoriteThing}
              onChange={(e) => setFavoriteThing(e.target.value)}
              placeholder="Favorite coffee, flower, or gift idea"
              className="min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC]"
            />
            <input
              type="text"
              value={allergies}
              onChange={(e) => setAllergies(e.target.value)}
              placeholder="Allergies / care note (optional)"
              className="min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC]"
            />
          </div>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <label className="flex items-center gap-2 text-xs text-[#E5DFD5] cursor-pointer">
              <input
                type="checkbox"
                checked={isEmergency}
                onChange={(e) => setIsEmergency(e.target.checked)}
                className="accent-[#79B89B]"
              />
              Show in Ground emergency contacts
            </label>
            <button
              type="submit"
              disabled={!name.trim()}
              className="px-4 py-2 min-h-[40px] rounded-xl bg-[#E8A054] text-[#0C0C0E] text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <UserPlus className="w-3.5 h-3.5" /> Add person
            </button>
          </div>
        </form>
      </section>

      {people.length === 0 ? (
        <p className="text-sm text-[#7C766C] py-6 border-y border-white/[0.07] text-center">
          No people saved yet. Start with the 2 or 3 people you never want to drift from.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {people.map((p) => {
            const days = daysSince(p.lastContactedAt);
            const nudge = days !== null && days >= 14;
            return (
              <div
                key={p.id}
                className="p-4 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-display text-lg text-[#F5F2EC]">{p.name}</p>
                      {p.isEmergencyContact && (
                        <ShieldCheck className="w-3.5 h-3.5 text-[#79B89B]" aria-label="Emergency contact" />
                      )}
                    </div>
                    <p className="text-xs text-[#9E978B]">
                      {p.relation}
                      {p.birthday ? ` · ${p.birthday}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeletePerson(p.id)}
                    aria-label={`Remove ${p.name}`}
                    className="p-1 text-[#7C766C] hover:text-[#D96B52] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {(p.favoriteThing || p.allergies) && (
                  <p className="text-xs text-[#B4ADA1] plaus-selectable">
                    {p.favoriteThing ? `Loves: ${p.favoriteThing}` : ''}
                    {p.favoriteThing && p.allergies ? ' · ' : ''}
                    {p.allergies ? `Note: ${p.allergies}` : ''}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-xs flex-wrap">
                  <span className={nudge ? 'text-[#E8A054]' : 'text-[#7C766C]'}>
                    {days === null
                      ? 'Not logged yet'
                      : days === 0
                      ? 'Reached out today'
                      : nudge
                      ? `${days} days ago · say hi soon`
                      : `${days}d since last check-in`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdatePerson(p.id, { lastContactedAt: todayIso });
                        onNotify(`Marked ${p.name} as reached out today.`);
                      }}
                      className="text-[#79B89B] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Checked in
                    </button>
                    {p.phone && (
                      <a
                        href={`tel:${p.phone}`}
                        className="text-[#E8A054] hover:underline flex items-center gap-1"
                      >
                        <Phone className="w-3 h-3" /> Call
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// 2. Voice Dump -> Sorted Life
interface VoiceDumpProps {
  dumps: VoiceDumpEntry[];
  onAddDump: (entry: VoiceDumpEntry) => void;
  onApplyDump: (entry: VoiceDumpEntry) => void;
  onNotify: (msg: string) => void;
}

export function VoiceDumpSection({
  dumps,
  onAddDump,
  onApplyDump,
  onNotify,
}: VoiceDumpProps) {
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sec, setSec] = useState(0);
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
        // Ignore
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function sortDump(payload: { text?: string; audioBase64?: string; audioMimeType?: string }) {
    setBusy(true);
    try {
      const res = await fetch('/api/dump/sort', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not sort right now.');
      const entry: VoiceDumpEntry = {
        id: `dmp_${Date.now()}`,
        rawText: data.rawText,
        reflection: data.reflection,
        mood: (data.mood as EmotionState) || 'reflective',
        tasks: Array.isArray(data.tasks) ? data.tasks : [],
        memories: Array.isArray(data.memories) ? data.memories : [],
        gratitude: data.gratitude || undefined,
        createdAt: new Date().toISOString(),
      };
      onAddDump(entry);
      setText('');
      onNotify('Untangled your thoughts — tap Apply to save into your Day.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to sort right now.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleMic() {
    if (recording) {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      recRef.current?.stop();
      setRecording(false);
      setSec(0);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const rec = new MediaRecorder(stream);
      recRef.current = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        chunksRef.current = [];
        if (blob.size < 350) {
          onNotify('Clip was too short — speak freely for a few seconds.');
          return;
        }
        const audioBase64 = await fileToBase64(blob);
        sortDump({ audioBase64, audioMimeType: blob.type || 'audio/webm' });
      };
      rec.start();
      setRecording(true);
      setSec(0);
      timerRef.current = window.setInterval(() => setSec((s) => s + 1), 1000);
    } catch {
      onNotify('Allow microphone access to record a voice dump.');
    }
  }

  return (
    <div className="space-y-6">
      <section className="p-5 sm:p-6 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-4">
        <div>
          <h2 className="font-display text-xl text-[#F5F2EC]">Voice dump → sorted life</h2>
          <p className="text-xs text-[#9E978B] mt-1">
            Pour out everything crowding your head. Plaus untangles it into calm tasks, a mood note, gratitude, and memories ready for your Day & Memoir.
          </p>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          placeholder="Or type messy thoughts straight from your head…"
          className="w-full p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] resize-none"
        />

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            disabled={busy}
            onClick={toggleMic}
            className={`px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors ${
              recording
                ? 'bg-[#D96B52] text-white'
                : 'bg-white/[0.07] border border-white/12 text-[#F5F2EC] hover:bg-white/[0.12]'
            }`}
          >
            {recording ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop & sort ({sec}s)
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 text-[#E8A054]" /> Record voice ramble
              </>
            )}
          </button>
          <button
            type="button"
            disabled={busy || !text.trim()}
            onClick={() => sortDump({ text: text.trim() })}
            className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#E8A054] text-[#0C0C0E] text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ml-auto"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            Sort my thoughts
          </button>
        </div>
      </section>

      {dumps.map((d) => (
        <article
          key={d.id}
          className="p-5 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-3 animate-plaus-in"
        >
          <p className="text-xs text-[#9E978B]">
            Felt {EMOTION_LABELS[d.mood] || d.mood} · {new Date(d.createdAt).toLocaleDateString()}
          </p>
          <p className="font-display text-base text-[#F5F2EC] leading-relaxed plaus-selectable">
            {d.reflection}
          </p>
          {d.tasks.length > 0 && (
            <div className="space-y-1">
              <p className="text-[11px] text-[#E8A054] font-medium">Next steps found</p>
              <ul className="space-y-1 text-xs text-[#E5DFD5]">
                {d.tasks.map((t) => (
                  <li key={t} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#79B89B] mt-0.5 shrink-0" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {d.memories.length > 0 && (
            <p className="text-xs text-[#B4ADA1]">
              <span className="text-[#9D8FD8] font-medium">Worth keeping: </span>
              {d.memories.join(' · ')}
            </p>
          )}
          {d.gratitude && (
            <p className="text-xs text-[#B4ADA1]">
              <span className="text-[#D98A9E] font-medium">Bright spot: </span>
              {d.gratitude}
            </p>
          )}
          <div className="pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={() => onApplyDump(d)}
              className="px-4 py-2 min-h-[38px] rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs text-[#F5F2EC] cursor-pointer"
            >
              Add all to my Day
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}

// 3. Pattern Insights ("What actually makes you calmer & brighter")
interface PatternInsightsProps {
  moodHistory: MoodCheckIn[];
  habits: HabitItem[];
  runs: RunSessionRecord[];
  memories: MemoryFact[];
  gratitudeList: GratitudeEntry[];
  adaptive?: AdaptiveProfile;
}

export function PatternInsightsSection({
  moodHistory,
  habits,
  runs,
  memories,
  gratitudeList,
  adaptive,
}: PatternInsightsProps) {
  const insights = useMemo(() => {
    const moodCounts: Record<string, number> = {};
    moodHistory.forEach((m) => {
      moodCounts[m.emotion] = (moodCounts[m.emotion] || 0) + 1;
    });
    const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0] as
      | EmotionState
      | undefined;

    const totalRunKm = runs.reduce((acc, r) => acc + (r.distanceKm || 0), 0);
    const modeCounts = adaptive?.modeCounts || {};
    const topModeEntry = Object.entries(modeCounts).sort((a, b) => (b[1] || 0) - (a[1] || 0))[0];
    const topMode = topModeEntry ? (topModeEntry[0] as ModeId) : undefined;
    const activeHabits = habits.filter((h) => h.streak > 0).length;

    return {
      topMood,
      totalRunKm,
      topMode,
      activeHabits,
      restDaysHonored: Math.max(0, 7 - Math.min(7, moodHistory.slice(0, 7).length)),
    };
  }, [moodHistory, habits, runs, adaptive]);

  return (
    <div className="space-y-5">
      <section className="p-5 sm:p-6 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-4">
        <div className="flex items-start gap-3">
          <TrendingUp className="w-5 h-5 text-[#79B89B] mt-0.5 shrink-0" />
          <div>
            <h2 className="font-display text-xl text-[#F5F2EC]">Your real rhythm</h2>
            <p className="text-xs text-[#9E978B] mt-1">
              Quiet patterns calculated straight from your own check-ins, runs, and habits — rest days count too.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
            <p className="text-[11px] text-[#9E978B]">Most felt</p>
            <p className="font-display text-lg text-[#F5F2EC] mt-0.5">
              {insights.topMood ? EMOTION_LABELS[insights.topMood] : '—'}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
            <p className="text-[11px] text-[#9E978B]">Run distance</p>
            <p className="font-display text-lg text-[#F5F2EC] tabular-nums mt-0.5">
              {insights.totalRunKm.toFixed(1)} km
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
            <p className="text-[11px] text-[#9E978B]">Kept habits</p>
            <p className="font-display text-lg text-[#F5F2EC] tabular-nums mt-0.5">
              {insights.activeHabits} active
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
            <p className="text-[11px] text-[#9E978B]">Memories saved</p>
            <p className="font-display text-lg text-[#F5F2EC] tabular-nums mt-0.5">
              {memories.length}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#79B89B]/[0.08] border border-[#79B89B]/22 flex items-start gap-3">
          <Heart className="w-4 h-4 text-[#79B89B] mt-0.5 shrink-0" />
          <p className="text-xs text-[#E5DFD5] leading-relaxed">
            {insights.topMode
              ? `You gravitate most toward ${MODE_META[insights.topMode]?.label || insights.topMode} mode right now. `
              : 'Keep checking in gently — patterns appear as your real weeks unfold. '}
            {gratitudeList.length > 0
              ? `You have written ${gratitudeList.length} gratitude ${gratitudeList.length === 1 ? 'note' : 'notes'} — small anchors like those consistently steady harder days.`
              : 'Even one honest gratitude note each week changes how you remember a month.'}
          </p>
        </div>
      </section>
    </div>
  );
}
