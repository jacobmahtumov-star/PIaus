import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Heart,
  Laugh,
  Loader2,
  Moon,
  Music,
  Pause,
  Play,
  RefreshCw,
  Send,
  Volume2,
  Wind,
} from 'lucide-react';
import {
  EMOTION_LABELS,
  FRIEND_STYLES,
  MUSIC_VIBES,
  type EmotionState,
  type FriendStyleId,
  type GratitudeEntry,
  type MemoryCapsule,
  type MusicVibeId,
} from '../../types/plaus';
import { SoundscapeMixerPanel } from '../SoundscapeMixerPanel';

interface FriendSuiteProps {
  friendStyle: FriendStyleId;
  onSelectStyle: (style: FriendStyleId) => void;
  currentEmotion: EmotionState;
  onSelectEmotion: (emotion: EmotionState) => void;
  playingVibe: MusicVibeId | null;
  isMusicPlaying: boolean;
  musicVolume: number;
  onPlayVibe: (vibe: MusicVibeId) => void;
  onToggleMusic: () => void;
  onVolumeChange: (val: number) => void;
  onSleepTimer: (mins: number | null) => void;
  sleepMinutes: number | null;
  gratitudeList: GratitudeEntry[];
  onAddGratitude: (text: string) => void;
  capsules: MemoryCapsule[];
  onAddCapsule: (note: string, recipient: string) => void;
  nickname: string;
  onSaveNickname: (name: string) => void;
  onAskCompanion: (prompt: string) => void;
  onSpeakText: (text: string) => Promise<void>;
  onSendCircleSpark: (text: string) => void;
  onOpenBedtimeRadio?: () => void;
}

const HUMAN_QUESTIONS = [
  'What is something small that quietly made your week better?',
  'If we had two free hours together tonight with no phones, what would we do?',
  'Who taught you how to feel safe when life got loud?',
  'What kind of rest does your body actually crave right now?',
  'What memory always makes you smile before you even finish telling it?',
  'What is one thing you wish people asked you more often?',
  'What does home sound like to you?',
  'If you could give your worried mind one honest sentence, what would it say?',
];

const CHECK_IN_NUDGES = [
  { id: 'water', label: 'Glass of water' },
  { id: 'stretch', label: 'Shoulder stretch' },
  { id: 'eyes', label: 'Rest eyes 20s' },
  { id: 'text', label: 'Check on someone' },
];

const FUN_BUTTONS: Array<{
  id: 'joke' | 'roast' | 'riddle' | 'wyr' | 'story' | 'hype' | 'showerthought';
  label: string;
}> = [
  { id: 'joke', label: 'Tell a joke' },
  { id: 'roast', label: 'Playful roast' },
  { id: 'riddle', label: 'Riddle' },
  { id: 'wyr', label: 'Would you rather' },
  { id: 'story', label: 'Wild story' },
  { id: 'hype', label: 'Hype me up' },
  { id: 'showerthought', label: 'Shower thought' },
];

export function FriendSuite({
  friendStyle,
  onSelectStyle,
  currentEmotion,
  onSelectEmotion,
  playingVibe,
  isMusicPlaying,
  musicVolume,
  onPlayVibe,
  onToggleMusic,
  onVolumeChange,
  onSleepTimer,
  sleepMinutes,
  gratitudeList,
  onAddGratitude,
  capsules,
  onAddCapsule,
  nickname,
  onSaveNickname,
  onAskCompanion,
  onSpeakText,
  onSendCircleSpark,
  onOpenBedtimeRadio,
}: FriendSuiteProps) {
  const [section, setSection] = useState<'fun' | 'music' | 'care'>('fun');
  const [funTopic, setFunTopic] = useState('');
  const [funResult, setFunResult] = useState('');
  const [funKind, setFunKind] = useState<string>('');
  const [funLoading, setFunLoading] = useState(false);
  const [funError, setFunError] = useState('');
  const [showRiddleAnswer, setShowRiddleAnswer] = useState(false);
  const [funCopied, setFunCopied] = useState(false);

  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale'>('Inhale');
  const [breathSec, setBreathSec] = useState(4);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [gratitudeInput, setGratitudeInput] = useState('');
  const [capsuleNote, setCapsuleNote] = useState('');
  const [capsuleTo, setCapsuleTo] = useState('Future me');
  const [sparkText, setSparkText] = useState('');
  const [sparkSent, setSparkSent] = useState(false);
  const [nickInput, setNickInput] = useState(nickname);
  const [nudgesDone, setNudgesDone] = useState<string[]>([]);

  useEffect(() => {
    setNickInput(nickname);
  }, [nickname]);

  useEffect(() => {
    if (!breathingActive) return;
    let phase: 'Inhale' | 'Hold' | 'Exhale' = 'Inhale';
    let remaining = 4;
    setBreathPhase(phase);
    setBreathSec(remaining);

    const timer = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (phase === 'Inhale') {
          phase = 'Hold';
          remaining = 7;
        } else if (phase === 'Hold') {
          phase = 'Exhale';
          remaining = 8;
        } else {
          phase = 'Inhale';
          remaining = 4;
        }
        setBreathPhase(phase);
      }
      setBreathSec(remaining);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [breathingActive]);

  async function runFun(kind: typeof FUN_BUTTONS[number]['id']) {
    setFunLoading(true);
    setFunError('');
    setFunKind(kind);
    setShowRiddleAnswer(false);
    try {
      const res = await fetch('/api/friend/fun', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, friendStyle, topic: funTopic.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not grab that right now.');
      setFunResult(data.text || '');
    } catch (err) {
      setFunError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setFunLoading(false);
    }
  }

  const parsedRiddle =
    funKind === 'riddle' && funResult.includes('Answer:')
      ? {
          q: funResult.split('Answer:')[0].replace(/^Riddle:\s*/i, '').trim(),
          a: funResult.split('Answer:').slice(1).join('Answer:').trim(),
        }
      : null;

  return (
    <div className="space-y-5">
      {/* Sub-personality selector */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-[#9E978B]">Friend vibe</span>
          <span className="text-[#E8A054] truncate">
            {(FRIEND_STYLES.find((s) => s.id === friendStyle) || FRIEND_STYLES[0]).vibe}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {FRIEND_STYLES.map((st) => {
            const active = friendStyle === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onSelectStyle(st.id)}
                title={st.promptHint}
                className={`py-2 px-2 min-h-[38px] rounded-xl text-xs font-medium transition-all duration-150 cursor-pointer border active:scale-[0.98] ${
                  active
                    ? 'bg-[#E8A054] text-[#0C0C0E] border-[#E8A054] shadow-sm shadow-[#E8A054]/20'
                    : 'bg-white/[0.03] border-white/[0.08] text-[#B4ADA1] hover:bg-white/[0.07] hover:text-[#F5F2EC]'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-[#9E978B]">
          {(FRIEND_STYLES.find((s) => s.id === friendStyle) || FRIEND_STYLES[0]).promptHint}
        </p>
      </div>

      {/* Section tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06]">
        {(
          [
            { id: 'fun', label: 'Laughs & Games' },
            { id: 'music', label: 'Soundscapes' },
            { id: 'care', label: 'Care & Notes' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`flex-1 py-2 min-h-[36px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              section === tab.id
                ? 'bg-white/[0.12] text-[#F5F2EC]'
                : 'text-[#9E978B] hover:text-[#F5F2EC]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {section === 'fun' && (
        <div className="space-y-4 animate-plaus-in">
          <input
            type="text"
            value={funTopic}
            onChange={(e) => setFunTopic(e.target.value)}
            placeholder="Optional topic (e.g. Mondays, cooking, dating)…"
            className="w-full min-h-[40px] px-3.5 rounded-xl bg-white/[0.04] border border-white/[0.09] text-xs text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#E8A054]/60"
          />

          <div className="grid grid-cols-2 gap-2">
            {FUN_BUTTONS.map((btn) => (
              <button
                key={btn.id}
                type="button"
                disabled={funLoading}
                onClick={() => runFun(btn.id)}
                className={`py-2.5 px-3 min-h-[42px] rounded-xl text-xs font-medium transition-all cursor-pointer border active:scale-[0.98] flex items-center justify-center gap-1.5 ${
                  funKind === btn.id && funResult
                    ? 'bg-[#E8A054]/18 border-[#E8A054]/45 text-[#F5F2EC]'
                    : 'bg-white/[0.03] border-white/[0.08] text-[#E5DFD5] hover:bg-white/[0.07]'
                }`}
              >
                <Laugh className="w-3.5 h-3.5 shrink-0 opacity-70" />
                <span className="truncate">{btn.label}</span>
              </button>
            ))}
          </div>

          {funLoading && (
            <div className="py-5 flex items-center justify-center gap-2 text-xs text-[#9E978B]">
              <Loader2 className="w-4 h-4 animate-spin text-[#E8A054]" /> Cooking something good…
            </div>
          )}

          {funError && <p className="text-xs text-[#D96B52]">{funError}</p>}

          {!funLoading && funResult && (
            <div className="p-4 rounded-2xl bg-[#18181D] border border-[#E8A054]/25 space-y-3 animate-plaus-in">
              {parsedRiddle ? (
                <>
                  <p className="font-display text-base text-[#F5F2EC] leading-relaxed">
                    {parsedRiddle.q}
                  </p>
                  {showRiddleAnswer ? (
                    <p className="text-xs text-[#E8A054] leading-relaxed">
                      Answer: {parsedRiddle.a}
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowRiddleAnswer(true)}
                      className="text-xs font-medium text-[#E8A054] hover:underline cursor-pointer"
                    >
                      Reveal answer →
                    </button>
                  )}
                </>
              ) : (
                <p className="font-display text-base text-[#F5F2EC] leading-relaxed whitespace-pre-wrap plaus-selectable">
                  {funResult}
                </p>
              )}
              <div className="flex items-center flex-wrap gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => onSpeakText(funResult)}
                  className="text-xs text-[#E8A054] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Hear it
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(funResult).catch(() => {});
                    setFunCopied(true);
                    window.setTimeout(() => setFunCopied(false), 1600);
                  }}
                  className="text-xs text-[#B4ADA1] hover:text-[#F5F2EC] inline-flex items-center gap-1 cursor-pointer"
                >
                  {funCopied ? <Check className="w-3.5 h-3.5 text-[#E8A054]" /> : <Copy className="w-3.5 h-3.5" />}
                  {funCopied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => onAskCompanion(`React to this with me: ${funResult}`)}
                  className="text-xs text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer"
                >
                  Talk about it →
                </button>
              </div>
            </div>
          )}

          {/* Deep conversation prompt */}
          <div className="pt-4 border-t border-white/[0.07]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-[#9E978B]">Deep question</span>
              <button
                type="button"
                onClick={() => setQuestionIdx((i) => (i + 1) % HUMAN_QUESTIONS.length)}
                className="flex items-center gap-1 text-xs text-[#E8A054] hover:opacity-80 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Next
              </button>
            </div>
            <p className="font-display text-base text-[#F5F2EC] leading-snug">
              “{HUMAN_QUESTIONS[questionIdx]}”
            </p>
            <button
              type="button"
              onClick={() => onAskCompanion(`Let's talk honestly about this: ${HUMAN_QUESTIONS[questionIdx]}`)}
              className="mt-2.5 text-xs font-medium text-[#E8A054] hover:underline cursor-pointer"
            >
              Ask together →
            </button>
          </div>
        </div>
      )}

      {section === 'music' && (
        <div className="space-y-4 animate-plaus-in">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-[#F5F2EC]">Chill soundscapes</h3>
            {playingVibe && (
              <button
                type="button"
                onClick={onToggleMusic}
                className="flex items-center gap-1.5 text-xs text-[#E8A054] cursor-pointer"
              >
                {isMusicPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isMusicPlaying ? 'Pause' : 'Resume'}
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {MUSIC_VIBES.map((vibe) => {
              const active = playingVibe === vibe.id && isMusicPlaying;
              return (
                <button
                  key={vibe.id}
                  type="button"
                  onClick={() => onPlayVibe(vibe.id)}
                  className={`p-3.5 rounded-xl text-left transition-all cursor-pointer border active:scale-[0.98] ${
                    active
                      ? 'bg-[#E8A054]/15 border-[#E8A054]/45'
                      : 'bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#F5F2EC] truncate">{vibe.title}</span>
                    <Music
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: active ? '#E8A054' : '#7C766C' }}
                    />
                  </div>
                  <p className="text-xs text-[#9E978B] mt-1">{vibe.subtitle}</p>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-white/[0.07] space-y-3">
            <div className="flex items-center gap-3">
              <Volume2 className="w-4 h-4 text-[#9E978B] shrink-0" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={musicVolume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                aria-label="Music volume"
                className="flex-1 accent-[#E8A054] cursor-pointer"
              />
              <span className="text-xs text-[#9E978B] font-mono tabular-nums w-9 text-right">
                {Math.round(musicVolume * 100)}%
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="flex items-center gap-1.5 text-xs text-[#B4ADA1]">
                <Moon className="w-3.5 h-3.5" /> Sleep fade
              </span>
              <div className="flex items-center gap-1.5">
                {[null, 10, 20, 45].map((mins) => (
                  <button
                    key={String(mins)}
                    type="button"
                    onClick={() => onSleepTimer(mins)}
                    className={`px-2.5 py-1.5 min-h-[32px] rounded-lg text-xs cursor-pointer transition-colors ${
                      sleepMinutes === mins
                        ? 'bg-[#E8A054]/20 text-[#F5F2EC]'
                        : 'text-[#9E978B] hover:text-[#F5F2EC] bg-white/[0.04]'
                    }`}
                  >
                    {mins === null ? 'Off' : `${mins}m`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <SoundscapeMixerPanel onOpenBedtimeRadio={onOpenBedtimeRadio} />
        </div>
      )}

      {section === 'care' && (
        <div className="space-y-5 animate-plaus-in">
          <div>
            <h3 className="text-xs text-[#9E978B] mb-2">How does right now feel?</h3>
            <div className="grid grid-cols-3 gap-1.5">
              {(Object.keys(EMOTION_LABELS) as EmotionState[]).map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => onSelectEmotion(em)}
                  className={`py-2 px-2 min-h-[36px] rounded-xl text-xs font-medium cursor-pointer border transition-colors ${
                    currentEmotion === em
                      ? 'bg-[#E8A054]/20 border-[#E8A054]/50 text-[#F5F2EC]'
                      : 'bg-white/[0.03] border-white/[0.07] text-[#B4ADA1]'
                  }`}
                >
                  {EMOTION_LABELS[em]}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border border-[#E8A054]/50 transition-transform duration-1000 ${
                  breathingActive && breathPhase === 'Inhale'
                    ? 'scale-110 bg-[#E8A054]/25'
                    : 'scale-95 bg-white/[0.04]'
                }`}
              >
                <Wind className="w-4 h-4 text-[#E8A054]" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#F5F2EC]">
                  {breathingActive ? `${breathPhase} · ${breathSec}s` : '4-7-8 Calm Breath'}
                </p>
                <p className="text-[11px] text-[#9E978B]">Softens tension fast</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBreathingActive((a) => !a)}
              className="px-3.5 py-2 min-h-[36px] rounded-full text-xs font-medium bg-white/10 text-[#F5F2EC] hover:bg-white/15 cursor-pointer"
            >
              {breathingActive ? 'Stop' : 'Begin'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {CHECK_IN_NUDGES.map((item) => {
              const done = nudgesDone.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setNudgesDone((p) => (p.includes(item.id) ? p.filter((x) => x !== item.id) : [...p, item.id]))
                  }
                  className={`flex items-center gap-2 px-3 py-2 min-h-[38px] rounded-xl text-xs cursor-pointer border ${
                    done
                      ? 'bg-[#E8A054]/15 border-[#E8A054]/40 text-[#F5F2EC]'
                      : 'bg-white/[0.03] border-white/[0.07] text-[#B4ADA1]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 shrink-0" style={{ color: done ? '#E8A054' : '#7C766C' }} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-white/[0.07] space-y-2">
            <p className="text-xs text-[#9E978B] flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-[#E8A054]" /> Gratitude & capsules
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!gratitudeInput.trim()) return;
                onAddGratitude(gratitudeInput.trim());
                setGratitudeInput('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={gratitudeInput}
                onChange={(e) => setGratitudeInput(e.target.value)}
                placeholder="One warm thing worth keeping…"
                className="flex-1 min-h-[38px] px-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC]"
              />
              <button
                type="submit"
                className="px-3.5 min-h-[38px] rounded-xl text-xs font-medium bg-white/10 text-[#F5F2EC] cursor-pointer"
              >
                Keep
              </button>
            </form>
            {gratitudeList.length > 0 && (
              <p className="text-[11px] text-[#9E978B]">{gratitudeList.length} gratitude notes saved in Day</p>
            )}
          </div>

          <div className="pt-3 border-t border-white/[0.07] space-y-2">
            <input
              type="text"
              value={capsuleTo}
              onChange={(e) => setCapsuleTo(e.target.value)}
              placeholder="Seal note for (e.g. Future me, Mom)"
              className="w-full min-h-[36px] px-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC]"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={capsuleNote}
                onChange={(e) => setCapsuleNote(e.target.value)}
                placeholder="Leave a comforting message…"
                className="flex-1 min-h-[38px] px-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!capsuleNote.trim()) return;
                  onAddCapsule(capsuleNote.trim(), capsuleTo.trim() || 'Future me');
                  setCapsuleNote('');
                }}
                className="px-3.5 min-h-[38px] rounded-xl text-xs font-medium bg-[#E8A054]/20 text-[#F5F2EC] cursor-pointer"
              >
                Seal
              </button>
            </div>
            {capsules.length > 0 && (
              <p className="text-[11px] text-[#9E978B]">{capsules.length} capsules stored in Day</p>
            )}
          </div>

          <div className="pt-3 border-t border-white/[0.07] flex gap-2">
            <input
              type="text"
              value={nickInput}
              onChange={(e) => setNickInput(e.target.value)}
              placeholder="Your nickname"
              className="flex-1 min-h-[38px] px-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC]"
            />
            <button
              type="button"
              onClick={() => onSaveNickname(nickInput.trim())}
              className="px-3.5 min-h-[38px] rounded-xl text-xs font-medium bg-[#E8A054] text-[#0C0C0E] cursor-pointer"
            >
              Save name
            </button>
          </div>

          <div className="pt-3 border-t border-white/[0.07] flex gap-2">
            <input
              type="text"
              value={sparkText}
              onChange={(e) => {
                setSparkText(e.target.value);
                setSparkSent(false);
              }}
              placeholder="Send spark to Family Hearth…"
              className="flex-1 min-h-[38px] px-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC]"
            />
            <button
              type="button"
              onClick={() => {
                if (!sparkText.trim()) return;
                onSendCircleSpark(sparkText.trim());
                setSparkText('');
                setSparkSent(true);
              }}
              aria-label="Send to Family Hearth"
              className="min-w-[40px] min-h-[38px] rounded-xl bg-white/10 text-[#F5F2EC] flex items-center justify-center cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
          {sparkSent && <p className="text-xs text-[#E8A054]">Sent to Family Hearth.</p>}
        </div>
      )}
    </div>
  );
}
