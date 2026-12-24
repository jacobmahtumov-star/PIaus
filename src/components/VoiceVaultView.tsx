import { useRef, useState } from 'react';
import {
  Check,
  Loader2,
  Mic,
  Play,
  Square,
  Trash2,
  Upload,
  UserPlus,
  Volume2,
} from 'lucide-react';
import { fileToBase64 } from '../audio/voiceClient';
import {
  MODE_GROUPS,
  MODE_META,
  type CustomVoiceProfile,
  type ModeId,
  type StudioVoice,
} from '../types/plaus';

interface VoiceVaultViewProps {
  studioVoices: StudioVoice[];
  customVoices: CustomVoiceProfile[];
  activeVoicesByMode: Record<ModeId, string>;
  onSelectVoiceForMode: (mode: ModeId, voiceId: string) => void;
  onVoiceCreated: (profile: CustomVoiceProfile) => void;
  onVoiceDeleted: (id: string) => void;
  onPreviewSpeech: (text: string, mode: ModeId, voiceId: string) => Promise<void>;
  onOpenCustomPersonas?: () => void;
  customPersonasCount?: number;
}

export function VoiceVaultView({
  studioVoices,
  customVoices,
  activeVoicesByMode,
  onSelectVoiceForMode,
  onVoiceCreated,
  onVoiceDeleted,
  onPreviewSpeech,
  onOpenCustomPersonas,
  customPersonasCount = 0,
}: VoiceVaultViewProps) {
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('Mother');
  const [notes, setNotes] = useState('');
  const [consent, setConsent] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioName, setAudioName] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [assignMode, setAssignMode] = useState<ModeId>('friend');

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function startRecording() {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setAudioBlob(blob);
        setAudioName(`Recorded voice sample (${recordSec || 1}s)`);
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      setRecordSec(0);
      timerRef.current = window.setInterval(() => setRecordSec((s) => s + 1), 1000);
    } catch {
      setError('Microphone permission is needed to record a sample.');
    }
  }

  function stopRecording() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setRecording(false);
  }

  function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioBlob(file);
    setAudioName(file.name);
    setError('');
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!name.trim()) {
      setError('Enter the person’s name first.');
      return;
    }
    if (!audioBlob) {
      setError('Record or upload a short voice clip.');
      return;
    }
    if (!consent) {
      setError('Please confirm permission to create this voice profile.');
      return;
    }

    setSubmitting(true);
    try {
      const audioBase64 = await fileToBase64(audioBlob);
      const res = await fetch('/api/voices/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          relationship: relationship.trim() || 'Loved one',
          notes: notes.trim(),
          consent,
          audioBase64,
          mimeType: audioBlob.type || 'audio/webm',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not analyze voice clip.');
      onVoiceCreated(data.profile);
      setName('');
      setNotes('');
      setAudioBlob(null);
      setAudioName('');
      setConsent(false);
      setSuccessMsg(`Saved ${data.profile.name}. You can assign them to Friend, Work, or News anytime.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePreview(id: string, text: string, mode: ModeId) {
    setPreviewingId(id);
    try {
      await onPreviewSpeech(text, mode, id);
    } finally {
      setPreviewingId(null);
    }
  }

  return (
    <div className="h-full overflow-y-auto plaus-scroll px-5 sm:px-8 lg:px-12 py-6 sm:py-8">
      <div className="max-w-5xl mx-auto space-y-10 pb-16">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-normal text-[#F5F2EC] tracking-tight">
              Voice Vault
            </h1>
            <p className="text-sm text-[#B4ADA1] mt-2 leading-relaxed">
              Choose a distinct human voice for Friend, Work, and News — or upload a short clip of a loved one so Plaus carries their warmth, cadence, and familiar phrasing into every conversation.
            </p>
          </div>
          {onOpenCustomPersonas && (
            <button
              type="button"
              onClick={onOpenCustomPersonas}
              className="px-4 py-2.5 min-h-[42px] rounded-xl bg-[#E3C37A] text-[#0C0C0E] text-xs font-medium flex items-center gap-2 shrink-0 cursor-pointer self-start sm:self-end"
            >
              <UserPlus className="w-4 h-4" />
              Build personality{customPersonasCount > 0 ? ` (${customPersonasCount})` : ''}
            </button>
          )}
        </div>

        {/* Upload / Record Loved One Section */}
        <section className="p-6 sm:p-7 rounded-2xl bg-[#141418] border border-white/[0.08]">
          <h2 className="font-display text-xl text-[#F5F2EC]">Add a personal voice profile</h2>
          <p className="text-xs text-[#9E978B] mt-1 leading-relaxed">
            Upload 10–60 seconds of clear speech (for example, your mother’s voice). Plaus analyzes her speaking rhythm, warmth, and expressions, saves her sample privately for replay, and matches her to the closest natural studio voice tone.
          </p>

          <form onSubmit={handleSaveProfile} className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#B4ADA1] mb-1.5">Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Mom, Elena, Grandpa…"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#E8A054]/60"
                />
              </div>
              <div>
                <label className="block text-xs text-[#B4ADA1] mb-1.5">Relationship</label>
                <input
                  type="text"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  placeholder="Mother, brother, mentor, best friend…"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#E8A054]/60"
                />
              </div>
              <div>
                <label className="block text-xs text-[#B4ADA1] mb-1.5">Warmth or phrases they say</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Gentle laugh, calls me sweetheart, asks if I ate"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#E8A054]/60"
                />
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4">
              <div className="p-4 rounded-xl bg-white/[0.03] border border-dashed border-white/15 space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleFilePick}
                  className="hidden"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/10 hover:bg-white/[0.11] active:scale-[0.98] transition-all text-xs font-medium text-[#F5F2EC] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" /> Upload clip
                  </button>
                  <button
                    type="button"
                    onClick={recording ? stopRecording : startRecording}
                    className={`flex-1 min-h-[44px] px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-all ${
                      recording
                        ? 'bg-[#D96B52] text-[#0C0C0E]'
                        : 'bg-[#E8A054]/20 border border-[#E8A054]/25 text-[#F5F2EC] hover:bg-[#E8A054]/30'
                    }`}
                  >
                    {recording ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" /> Stop ({recordSec}s)
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4" /> Record live
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-[#9E978B] truncate">
                  {audioName || 'Supports MP3, WAV, M4A, or WebM up to 12 MB.'}
                </p>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#B4ADA1] leading-relaxed cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 accent-[#E8A054]"
                />
                <span>I confirm I have permission from this person to store and use their voice sample privately on this device.</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] rounded-full bg-[#F5F2EC] text-[#0C0C0E] text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'Listening & building voice profile…' : 'Save voice profile'}
              </button>
            </div>
          </form>

          {error && <p className="mt-3 text-xs text-[#D96B52]">{error}</p>}
          {successMsg && <p className="mt-3 text-xs text-[#E8A054]">{successMsg}</p>}
        </section>

        {/* Saved Personal Voices */}
        {customVoices.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-xl text-[#F5F2EC]">Your personal voices</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customVoices.map((v) => (
                <div
                  key={v.id}
                  className="p-5 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg text-[#F5F2EC]">{v.name}</h3>
                      <p className="text-xs text-[#9E978B]">
                        {v.relationship} · Matched tone: {v.baseVoiceId}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onVoiceDeleted(v.id)}
                      aria-label={`Remove ${v.name}`}
                      className="p-2 text-[#7C766C] hover:text-[#D96B52] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#B4ADA1] leading-relaxed">{v.warmthProfile}</p>
                  <p className="text-[11px] text-[#7C766C] leading-relaxed">{v.cadenceNotes}</p>

                  <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-white/[0.06]">
                    {v.hasSampleAudio && (
                      <button
                        type="button"
                        onClick={() => {
                          const audio = new Audio(`/api/voices/${v.id}/sample`);
                          audio.play().catch(() => {});
                        }}
                        className="px-3.5 py-2 min-h-[38px] rounded-full text-xs text-[#F5F2EC] bg-white/[0.06] border border-white/10 hover:bg-white/[0.12] active:scale-[0.97] transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3 h-3" /> Original clip
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={previewingId === v.id}
                      onClick={() =>
                        handlePreview(
                          v.id,
                          `Hey love, I'm right here whenever you want to talk. Have you drank enough water today?`,
                          'friend'
                        )
                      }
                      className="px-3.5 py-2 min-h-[38px] rounded-full text-xs text-[#E8A054] bg-[#E8A054]/12 border border-[#E8A054]/20 hover:bg-[#E8A054]/20 active:scale-[0.97] transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      {previewingId === v.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Volume2 className="w-3 h-3" />
                      )}
                      Hear reply
                    </button>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    {MODE_GROUPS.map((group) => (
                      <div key={group.id} className="space-y-1">
                        <p className="text-[11px] text-[#7C766C]">{group.label}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {group.modes.map((m) => {
                            const active = activeVoicesByMode[m] === v.id;
                            return (
                              <button
                                key={m}
                                type="button"
                                onClick={() => onSelectVoiceForMode(m, v.id)}
                                className={`px-3 py-1.5 min-h-[34px] rounded-xl text-[11px] font-medium cursor-pointer active:scale-[0.97] transition-all border whitespace-nowrap ${
                                  active
                                    ? 'bg-[#F5F2EC] border-[#F5F2EC] text-[#0C0C0E]'
                                    : 'bg-white/[0.04] border-white/[0.06] text-[#9E978B] hover:text-[#F5F2EC] hover:bg-white/[0.08]'
                                }`}
                              >
                                {active ? `✓ ${MODE_META[m].label}` : MODE_META[m].label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Studio Voice Library */}
        <section className="space-y-4">
          <div>
            <h2 className="font-display text-xl text-[#F5F2EC]">Studio voices</h2>
            <p className="text-xs text-[#9E978B] mt-0.5">
              Pick which mode you’re assigning, then tap any voice to listen or activate.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            {MODE_GROUPS.map((group) => (
              <div key={group.id} className="space-y-1.5">
                <p className="text-[11px] text-[#7C766C]">{group.label}</p>
                <div className="flex flex-wrap gap-1">
                  {group.modes.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setAssignMode(m)}
                      className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        assignMode === m
                          ? 'bg-[#F5F2EC] text-[#0C0C0E]'
                          : 'bg-white/[0.04] text-[#9E978B] hover:text-[#F5F2EC] hover:bg-white/[0.08]'
                      }`}
                    >
                      {MODE_META[m].label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
            {studioVoices.map((voice) => {
              const isActive =
                activeVoicesByMode[assignMode] === voice.id ||
                (activeVoicesByMode[assignMode] === 'mode-default' &&
                  MODE_META[assignMode].defaultVoiceId === voice.id);
              const sampleLines: Record<ModeId, string> = {
                friend: `Hey, I'm ${voice.displayName}. Grab a seat and tell me how today really went.`,
                human: `Welcome to the table — I'm ${voice.displayName}. Let's look at this from every human angle.`,
                work: `This is ${voice.displayName}. Let's clear the noise and get your next move locked in.`,
                coach: `I'm ${voice.displayName}. Steady breath, steady stride — let's build today's rhythm.`,
                steward: `I'm ${voice.displayName}. No stress, clear numbers. Let's walk through the decision calmly.`,
                news: `I'm ${voice.displayName}. Here is what matters most across the world today.`,
                heart: `Hey, I'm ${voice.displayName}. Tell me who's on your heart — we can take this slowly.`,
                roots: `I'm ${voice.displayName}. Settle in — let's tell a story worth remembering.`,
                haven: `I'm ${voice.displayName}. Nothing to prove tonight. Just breathe out slowly.`,
                craft: `I'm ${voice.displayName}. Tell me the spark and let's shape it into something alive.`,
                ground: `I'm ${voice.displayName}. I am right here with you. Plant both feet and exhale slowly.`,
              };
              const sampleLine = sampleLines[assignMode];

              return (
                <div
                  key={voice.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 max-w-lg">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#F5F2EC]">{voice.displayName}</span>
                      <span className="text-xs text-[#7C766C]">
                        {voice.warmth} · {voice.accent}
                      </span>
                    </div>
                    <p className="text-xs text-[#9E978B]">{voice.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={previewingId === voice.id}
                      onClick={() => handlePreview(voice.id, sampleLine, assignMode)}
                      className="px-3.5 py-2 min-h-[40px] rounded-full text-xs text-[#B4ADA1] bg-white/[0.03] border border-white/12 hover:text-[#F5F2EC] hover:bg-white/[0.08] active:scale-[0.97] transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      {previewingId === voice.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectVoiceForMode(assignMode, voice.id)}
                      className={`px-4 py-2 min-h-[40px] rounded-full text-xs font-medium cursor-pointer active:scale-[0.97] transition-all flex items-center gap-1.5 whitespace-nowrap ${
                        isActive
                          ? 'bg-[#E8A054] text-[#0C0C0E] shadow-sm'
                          : 'bg-white/[0.08] border border-white/10 text-[#F5F2EC] hover:bg-white/[0.15]'
                      }`}
                    >
                      {isActive && <Check className="w-3.5 h-3.5" />}
                      {isActive ? 'Active' : `Use`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
