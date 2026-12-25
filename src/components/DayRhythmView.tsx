import { useMemo, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Brain,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Copy,
  Download,
  Ear,
  FileText,
  Globe2,
  Heart,
  History,
  Loader2,
  Lock,
  Mic,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  TrendingUp,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  EMOTION_LABELS,
  LANGUAGE_OPTIONS,
  MEMORY_CATEGORY_LABELS,
  MODE_META,
  type ActionNote,
  type AdaptiveProfile,
  type ConversationArchiveItem,
  type CustomVoiceProfile,
  type EmotionState,
  type FutureVoiceLetter,
  type GratitudeEntry,
  type HabitItem,
  type LanguageCode,
  type LovedPerson,
  type MemoirChapter,
  type MemoryCapsule,
  type MemoryCategory,
  type MemoryFact,
  type ModeId,
  type MoodCheckIn,
  type PriorityTask,
  type Reminder,
  type RunSessionRecord,
  type SavedPlaceItem,
  type VoiceDumpEntry,
} from '../types/plaus';
import { formatMemoryAgeLabel } from '../utils/livingPresence';
import { FutureVoiceLettersSection, LivingMemoirSection } from './LegacyView';
import {
  PatternInsightsSection,
  PeopleTrackerSection,
  VoiceDumpSection,
} from './LifeHubSections';
import { LifeTimelineSection } from './LifeTimelineSection';
import { PWAInstallButton } from './PWAControls';

interface DayRhythmViewProps {
  currentTime: Date;
  notificationPermission: NotificationPermission | 'unsupported';
  onRequestTimeAlerts: () => Promise<void>;
  reminders: Reminder[];
  customVoices: CustomVoiceProfile[];
  onAddReminder: (r: Omit<Reminder, 'id' | 'createdAt'>) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onTestReminder: (r: Reminder) => void;
  gratitudeList: GratitudeEntry[];
  capsules: MemoryCapsule[];
  notes: ActionNote[];
  // Memory & Mood
  memories: MemoryFact[];
  autoMemory: boolean;
  onToggleAutoMemory: () => void;
  onAddMemory: (text: string, category: MemoryCategory, followUpDate?: string) => void;
  onDeleteMemory: (id: string) => void;
  onMarkMemoryCheckedIn?: (id: string) => void;
  moodHistory: MoodCheckIn[];
  onLogMood: (emotion: EmotionState) => void;
  // Archive
  archive: ConversationArchiveItem[];
  onDeleteArchive: (id: string) => void;
  onAskCompanion: (prompt: string) => void;
  // Profile, Language & Cross-Device Sync
  nickname: string;
  pronouns: string;
  city: string;
  language: LanguageCode;
  practiceLanguage: boolean;
  onUpdateProfile: (patch: {
    nickname?: string;
    pronouns?: string;
    city?: string;
    language?: LanguageCode;
    practiceLanguage?: boolean;
  }) => void;
  adaptive?: AdaptiveProfile;
  onUpdateAdaptive?: (patch: Partial<AdaptiveProfile>) => void;
  savedPlacesCount?: number;
  runsCount?: number;
  // Future Voice Letters & Living Memoir
  letters?: FutureVoiceLetter[];
  onAddLetter?: (letter: FutureVoiceLetter) => void;
  onUnlockLetter?: (id: string) => void;
  onDeleteLetter?: (id: string) => void;
  chapters?: MemoirChapter[];
  onAddChapter?: (chapter: MemoirChapter) => void;
  onDeleteChapter?: (id: string) => void;
  onSpeakText?: (text: string) => Promise<void>;
  onNotify?: (msg: string) => void;
  // Connected Life: People Tracker, Voice Dump, Pattern Insights
  people?: LovedPerson[];
  onAddPerson?: (person: LovedPerson) => void;
  onUpdatePerson?: (id: string, patch: Partial<LovedPerson>) => void;
  onDeletePerson?: (id: string) => void;
  dumps?: VoiceDumpEntry[];
  onAddDump?: (entry: VoiceDumpEntry) => void;
  onApplyDump?: (entry: VoiceDumpEntry) => void;
  habits?: HabitItem[];
  runs?: RunSessionRecord[];
  savedPlaces?: SavedPlaceItem[];
  // Quick studio launchers & Heart handoff
  onDraftHeartMessage?: (person: LovedPerson, reason: string) => void;
  onOpenBedtimeRadio?: () => void;
  onOpenWhisper?: (scenario?: string) => void;
  onOpenPhotoReader?: (lens?: 'plain' | 'translate' | 'bill' | 'medicine' | 'read') => void;
  // Daily Tasks (priorities)
  priorities?: PriorityTask[];
  onAddPriority?: (text: string) => void;
  onTogglePriority?: (id: string) => void;
  onDeletePriority?: (id: string) => void;
  // Comfort & Accessibility
  textSize?: 'normal' | 'large';
  onChangeTextSize?: (size: 'normal' | 'large') => void;
  voiceSpeed?: number;
  onChangeVoiceSpeed?: (speed: number) => void;
  reduceMotion?: boolean;
  onToggleReduceMotion?: () => void;
  toneSenseEnabled?: boolean;
  onToggleToneSense?: () => void;
  onOpenWelcome?: () => void;
  onExportJournal?: () => void;
  onResetAllData?: () => void;
  syncCode: string;
  lastSyncedAt: string | null;
  onCreateSyncSpace: () => Promise<void>;
  onPushSync: () => Promise<void>;
  onPullSync: (code: string) => Promise<void>;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

const MOOD_SCORES: Record<EmotionState, number> = {
  joyful: 5,
  hopeful: 4.5,
  warm: 4.2,
  calm: 3.8,
  focused: 3.6,
  curious: 3.5,
  reflective: 2.8,
  tired: 2.2,
  anxious: 1.6,
};

export function DayRhythmView({
  currentTime,
  notificationPermission,
  onRequestTimeAlerts,
  reminders,
  customVoices,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onTestReminder,
  gratitudeList,
  capsules,
  notes,
  memories,
  autoMemory,
  onToggleAutoMemory,
  onAddMemory,
  onDeleteMemory,
  onMarkMemoryCheckedIn,
  moodHistory,
  onLogMood,
  archive,
  onDeleteArchive,
  onAskCompanion,
  nickname,
  pronouns,
  city,
  language,
  practiceLanguage,
  onUpdateProfile,
  adaptive,
  onUpdateAdaptive,
  savedPlacesCount = 0,
  runsCount = 0,
  letters = [],
  onAddLetter = () => {},
  onUnlockLetter = () => {},
  onDeleteLetter = () => {},
  chapters = [],
  onAddChapter = () => {},
  onDeleteChapter = () => {},
  onSpeakText = async () => {},
  onNotify = () => {},
  people = [],
  onAddPerson = () => {},
  onUpdatePerson = () => {},
  onDeletePerson = () => {},
  dumps = [],
  onAddDump = () => {},
  onApplyDump = () => {},
  habits = [],
  runs = [],
  savedPlaces = [],
  onDraftHeartMessage,
  onOpenBedtimeRadio,
  onOpenWhisper,
  onOpenPhotoReader,
  priorities = [],
  onAddPriority,
  onTogglePriority,
  onDeletePriority,
  textSize = 'normal',
  onChangeTextSize,
  voiceSpeed = 1,
  onChangeVoiceSpeed,
  reduceMotion = false,
  onToggleReduceMotion,
  toneSenseEnabled = true,
  onToggleToneSense,
  onOpenWelcome,
  onExportJournal,
  onResetAllData,
  syncCode,
  lastSyncedAt,
  onCreateSyncSpace,
  onPushSync,
  onPullSync,
  onExportBackup,
  onImportBackup,
}: DayRhythmViewProps) {
  const [tab, setTab] = useState<
    'rhythm' | 'people' | 'dump' | 'timeline' | 'insights' | 'memory' | 'letters' | 'chapters' | 'archive' | 'sync'
  >('rhythm');
  const [title, setTitle] = useState('');
  const [newTask, setNewTask] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [time, setTime] = useState('15:00');
  const [recurring, setRecurring] = useState<'daily' | 'weekdays' | 'once'>('daily');
  const [mode, setMode] = useState<ModeId>('friend');
  const [voiceProfileId, setVoiceProfileId] = useState('mode-default');

  // Memory form
  const [memText, setMemText] = useState('');
  const [memCat, setMemCat] = useState<MemoryCategory>('person');
  const [memDate, setMemDate] = useState('');
  const [memSearch, setMemSearch] = useState('');
  const [memFilter, setMemFilter] = useState<MemoryCategory | 'all'>('all');

  // Sync state
  const [joinSyncCode, setJoinSyncCode] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);
  const [copiedSync, setCopiedSync] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const clockLabel = new Intl.DateTimeFormat([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(currentTime);

  const dateLabel = new Intl.DateTimeFormat([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(currentTime);

  // 7-day Mood Rhythm spark bars + check-in streak
  const { last7Days, streak } = useMemo(() => {
    const days: Array<{ key: string; label: string; score: number; emotion?: EmotionState }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat([], { weekday: 'narrow' }).format(d);
      const dayEntries = moodHistory.filter((m) => m.dateKey === key);
      const latest = dayEntries[0];
      const avg =
        dayEntries.length > 0
          ? dayEntries.reduce((acc, m) => acc + (MOOD_SCORES[m.emotion] || 3), 0) / dayEntries.length
          : 0;
      days.push({ key, label, score: avg, emotion: latest?.emotion });
    }

    let s = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].score > 0) s += 1;
      else if (i < days.length - 1) break;
    }
    return { last7Days: days, streak: s };
  }, [moodHistory]);

  const filteredMemories = useMemo(() => {
    const q = memSearch.trim().toLowerCase();
    return memories.filter((m) => {
      if (memFilter !== 'all' && m.category !== memFilter) return false;
      if (q && !m.text.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [memories, memFilter, memSearch]);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onAddReminder({
      title: title.trim(),
      time,
      recurring,
      mode,
      voiceProfileId,
      enabled: true,
      spokenScript: `Hey, it's ${time}. Time to ${title.trim().toLowerCase()}.`,
    });
    setTitle('');
  }

  function handleAddMemorySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!memText.trim()) return;
    onAddMemory(memText.trim(), memCat, memDate || undefined);
    setMemText('');
    setMemDate('');
  }

  async function runSync(fn: () => Promise<void>) {
    setSyncBusy(true);
    try {
      await fn();
    } finally {
      setSyncBusy(false);
    }
  }

  function copySyncLink() {
    if (!syncCode) return;
    const url = `${window.location.origin}/?sync=${encodeURIComponent(syncCode)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedSync(true);
    window.setTimeout(() => setCopiedSync(false), 1800);
  }

  return (
    <div className="h-full overflow-y-auto plaus-scroll px-5 sm:px-8 lg:px-12 py-6 sm:py-8">
      <div className="max-w-5xl mx-auto space-y-8 pb-16">
        {/* Live Clock & Time Access Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
          <div>
            <p className="text-xs text-[#9E978B]">{dateLabel}</p>
            <h1 className="font-mono tabular-nums text-4xl sm:text-5xl text-[#F5F2EC] tracking-tight mt-1">
              {clockLabel}
            </h1>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {streak > 0 && (
              <span className="text-xs font-medium text-[#E8A054]">
                {streak}-day check-in rhythm
              </span>
            )}
            {notificationPermission === 'granted' ? (
              <span className="flex items-center gap-2 text-xs text-[#E8A054]">
                <Bell className="w-4 h-4" /> Spoken alerts ready
              </span>
            ) : (
              <button
                type="button"
                onClick={onRequestTimeAlerts}
                className="px-4 py-2.5 min-h-[42px] rounded-full text-xs font-medium bg-[#F5F2EC] text-[#0C0C0E] hover:opacity-90 active:scale-[0.97] transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-sm"
              >
                <Clock className="w-4 h-4" /> Enable time alerts
              </button>
            )}
          </div>
        </div>

        {(onOpenPhotoReader || onOpenWhisper || onOpenBedtimeRadio) && (
          <div className="flex items-center gap-2 overflow-x-auto plaus-hscroll pb-0.5">
            {onOpenPhotoReader && (
              <button
                type="button"
                onClick={() => onOpenPhotoReader('plain')}
                className="px-3.5 py-2 min-h-[38px] rounded-xl bg-[#141418] hover:bg-white/[0.08] border border-white/[0.09] text-xs text-[#F5F2EC] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-[#8AB4D8]" /> Camera Reader
              </button>
            )}
            {onOpenWhisper && (
              <button
                type="button"
                onClick={() => onOpenWhisper('Salary / raise talk')}
                className="px-3.5 py-2 min-h-[38px] rounded-xl bg-[#141418] hover:bg-white/[0.08] border border-white/[0.09] text-xs text-[#F5F2EC] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Ear className="w-3.5 h-3.5 text-[#79B89B]" /> Call Whisper
              </button>
            )}
            {onOpenBedtimeRadio && (
              <button
                type="button"
                onClick={onOpenBedtimeRadio}
                className="px-3.5 py-2 min-h-[38px] rounded-xl bg-[#141418] hover:bg-white/[0.08] border border-white/[0.09] text-xs text-[#F5F2EC] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Moon className="w-3.5 h-3.5 text-[#9D8FD8]" /> Bedtime Radio
              </button>
            )}
          </div>
        )}

        {/* Organized 3-Group Tab Navigation (Today / Story / You) */}
        {(() => {
          const dayGroups = [
            {
              id: 'today',
              label: 'Today',
              items: [
                { id: 'rhythm' as const, label: 'Rhythm', Icon: Clock },
                { id: 'dump' as const, label: 'Dump', Icon: Mic },
                { id: 'people' as const, label: `People${people.length ? ` (${people.length})` : ''}`, Icon: Heart },
              ],
            },
            {
              id: 'story',
              label: 'Story',
              items: [
                { id: 'timeline' as const, label: 'Timeline', Icon: Calendar },
                { id: 'insights' as const, label: 'Insights', Icon: TrendingUp },
                { id: 'memory' as const, label: `Memory (${memories.length})`, Icon: Brain },
                { id: 'letters' as const, label: `Letters${letters.length ? ` (${letters.length})` : ''}`, Icon: Lock },
                { id: 'chapters' as const, label: 'Chapters', Icon: BookOpen },
                { id: 'archive' as const, label: 'History', Icon: History },
              ],
            },
            {
              id: 'you',
              label: 'You',
              items: [
                { id: 'sync' as const, label: 'Sync & You', Icon: Cloud },
              ],
            },
          ];
          const activeGroup =
            dayGroups.find((g) => g.items.some((i) => i.id === tab)) || dayGroups[0];
          return (
            <div className="space-y-3">
              <div className="flex items-center gap-1 p-1 rounded-full bg-[#141418] border border-white/[0.08] w-fit">
                {dayGroups.map((g) => {
                  const isCurrent = g.id === activeGroup.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setTab(g.items[0].id)}
                      className={`px-4 py-1.5 min-h-[36px] rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-[0.97] ${
                        isCurrent
                          ? 'bg-[#F5F2EC] text-[#0C0C0E]'
                          : 'text-[#9E978B] hover:text-[#F5F2EC]'
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>

              {activeGroup.items.length > 1 && (
                <div className="flex items-center gap-5 border-b border-white/[0.08] plaus-hscroll">
                  {activeGroup.items.map(({ id, label, Icon }) => {
                    const active = tab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setTab(id)}
                        className={`pb-2.5 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors ${
                          active
                            ? 'text-[#F5F2EC] border-[#E8A054]'
                            : 'text-[#9E978B] hover:text-[#F5F2EC] border-transparent'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* TAB 1: RHYTHM (Reminders + Mood 7-Day Sparkline + Archives) */}
        {tab === 'rhythm' && (
          <div className="space-y-9">
            {/* Worth Remembering Today: due letters, upcoming birthdays, gentle check-in nudges */}
            {(() => {
              const todayStr = new Date().toISOString().slice(0, 10);
              const dueLetters = letters.filter(
                (l) => l.sealed && l.unlockType === 'date' && l.unlockDate && l.unlockDate <= todayStr
              );
              const nowMs = Date.now();
              const soonBirthdays = people.filter((p) => {
                if (!p.birthday) return false;
                const parsed = p.birthday.match(/(\d{1,2})[-/](\d{1,2})$/);
                if (!parsed) return false;
                const month = Number(parsed[1]) - 1;
                const day = Number(parsed[2]);
                const next = new Date();
                next.setHours(0, 0, 0, 0);
                next.setMonth(month, day);
                if (next.getTime() < nowMs - 86400000) next.setFullYear(next.getFullYear() + 1);
                const diffDays = Math.round((next.getTime() - nowMs) / 86400000);
                return diffDays >= 0 && diffDays <= 7;
              });
              const gentleNudges = people.filter((p) => {
                if (!p.lastContactedAt) return false;
                const days = Math.floor((nowMs - new Date(p.lastContactedAt).getTime()) / 86400000);
                return days >= 14;
              });
              if (dueLetters.length === 0 && soonBirthdays.length === 0 && gentleNudges.length === 0) {
                return null;
              }
              return (
                <section className="p-5 rounded-2xl bg-[#16151B] border border-[#E8A054]/28 space-y-2.5">
                  <p className="text-xs font-medium text-[#E8A054]">Worth remembering today</p>
                  <div className="divide-y divide-white/[0.06]">
                    {dueLetters.map((l) => (
                      <div key={l.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                        <span className="text-[#F5F2EC]">Letter ready to open: {l.title}</span>
                        <button
                          type="button"
                          onClick={() => setTab('letters')}
                          className="text-[#E8A054] hover:underline shrink-0 cursor-pointer"
                        >
                          Open letters
                        </button>
                      </div>
                    ))}
                    {soonBirthdays.map((p) => (
                      <div key={`bd-${p.id}`} className="py-2 flex items-center justify-between gap-3 text-xs">
                        <span className="text-[#F5F2EC]">
                          {p.name}’s birthday is coming up ({p.birthday})
                        </span>
                        <button
                          type="button"
                          onClick={() => setTab('people')}
                          className="text-[#E8A054] hover:underline shrink-0 cursor-pointer"
                        >
                          View people
                        </button>
                      </div>
                    ))}
                    {gentleNudges.slice(0, 2).map((p) => (
                      <div key={`nd-${p.id}`} className="py-2 flex items-center justify-between gap-3 text-xs">
                        <span className="text-[#B4ADA1]">
                          It’s been a couple weeks since you checked in with {p.name}.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdatePerson(p.id, { lastContactedAt: todayStr });
                            onNotify(`Checked in with ${p.name}.`);
                          }}
                          className="text-[#79B89B] hover:underline shrink-0 cursor-pointer"
                        >
                          Mark checked in
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })()}

            {/* Today's Tasks (synced with Voice Dump, Work mode & Evening Wind-Down) */}
            {onAddPriority && onTogglePriority && onDeletePriority && (
              <section className="p-5 sm:p-6 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-4">
                <div>
                  <h2 className="font-display text-xl text-[#F5F2EC]">Today’s tasks</h2>
                  <p className="text-xs text-[#9E978B] mt-0.5">
                    Connected with Voice Dump, Work mode, and Evening Wind-Down.
                  </p>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newTask.trim()) return;
                    onAddPriority(newTask.trim());
                    setNewTask('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                    placeholder="Add one clear thing to finish today…"
                    className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#E8A054]/60"
                  />
                  <button
                    type="submit"
                    className="px-4 min-h-[42px] rounded-xl bg-[#F5F2EC] text-[#0C0C0E] text-xs font-medium hover:opacity-90 cursor-pointer shrink-0"
                  >
                    Add
                  </button>
                </form>
                {priorities.length === 0 ? (
                  <p className="text-xs text-[#7C766C]">
                    Nothing queued yet — add a task here or speak a Voice Dump to sort your day automatically.
                  </p>
                ) : (
                  <ul className="divide-y divide-white/[0.06]">
                    {priorities.slice(0, 12).map((p) => (
                      <li key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onTogglePriority(p.id)}
                          className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${
                              p.done ? 'text-[#79B89B]' : 'text-[#7C766C]'
                            }`}
                          />
                          <span
                            className={`text-sm truncate ${
                              p.done ? 'text-[#7C766C] line-through' : 'text-[#F5F2EC]'
                            }`}
                          >
                            {p.text}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePriority(p.id)}
                          aria-label="Delete task"
                          className="p-1.5 text-[#7C766C] hover:text-[#D96B52] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {/* 7-day Mood Rhythm */}
            <section className="p-5 sm:p-6 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="font-display text-xl text-[#F5F2EC]">Mood rhythm</h2>
                  <p className="text-xs text-[#9E978B] mt-0.5">
                    Tap how today feels to track your gentle 7-day curve.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['calm', 'joyful', 'warm', 'focused', 'tired', 'anxious'] as EmotionState[]).map(
                    (e) => (
                      <button
                        key={e}
                        type="button"
                        onClick={() => onLogMood(e)}
                        className="px-3 py-1.5 min-h-[32px] rounded-full text-[11px] bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-[#F5F2EC] cursor-pointer active:scale-[0.96] transition-all"
                      >
                        {EMOTION_LABELS[e]}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2">
                {last7Days.map((day) => {
                  const pct = day.score > 0 ? Math.max(18, Math.round((day.score / 5) * 100)) : 8;
                  return (
                    <div key={day.key} className="flex flex-col items-center justify-end h-full gap-1.5">
                      <div
                        className="w-full max-w-[38px] rounded-full transition-all duration-500"
                        style={{
                          height: `${pct}%`,
                          backgroundColor: day.score > 0 ? '#E8A054' : 'rgba(255,255,255,0.08)',
                          opacity: day.score > 0 ? 0.35 + (day.score / 5) * 0.65 : 1,
                        }}
                        title={day.emotion ? `${EMOTION_LABELS[day.emotion]}` : 'No check-in'}
                      />
                      <span className="text-[11px] text-[#7C766C]">{day.label}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Add Spoken Reminder */}
            <section className="p-6 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-4">
              <div>
                <h2 className="font-display text-xl text-[#F5F2EC]">Schedule a spoken reminder</h2>
                <p className="text-xs text-[#9E978B] mt-1">
                  When the clock hits this exact minute — like 15:00 for your pills — Plaus chimes softly and speaks aloud in the voice you choose.
                </p>
              </div>

              <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Drink my pills, call Mom, stretch…"
                  className="sm:col-span-5 min-h-[44px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#E8A054]/60"
                />
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="sm:col-span-2 min-h-[44px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm font-mono tabular-nums text-[#F5F2EC]"
                />
                <select
                  value={recurring}
                  onChange={(e) => setRecurring(e.target.value as 'daily' | 'weekdays' | 'once')}
                  className="sm:col-span-2 min-h-[44px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
                >
                  <option value="daily" className="bg-[#141418]">Every day</option>
                  <option value="weekdays" className="bg-[#141418]">Weekdays</option>
                  <option value="once" className="bg-[#141418]">Once</option>
                </select>
                <select
                  value={voiceProfileId}
                  onChange={(e) => {
                    setVoiceProfileId(e.target.value);
                    if (e.target.value === 'mode-default') setMode('friend');
                  }}
                  className="sm:col-span-3 min-h-[44px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
                >
                  <option value="mode-default" className="bg-[#141418]">
                    Active voice ({MODE_META[mode].companionName})
                  </option>
                  {customVoices.map((v) => (
                    <option key={v.id} value={v.id} className="bg-[#141418]">
                      {v.name} ({v.relationship})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="sm:col-span-12 sm:w-fit px-5 py-2.5 min-h-[44px] rounded-full bg-[#E8A054] text-[#0C0C0E] text-xs font-medium hover:opacity-90 active:scale-[0.97] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Save reminder
                </button>
              </form>
            </section>

            {/* Reminder List */}
            <section className="space-y-3">
              <h2 className="font-display text-xl text-[#F5F2EC]">Scheduled reminders</h2>
              {reminders.length === 0 ? (
                <p className="text-sm text-[#7C766C] py-6 border-y border-white/[0.07]">
                  No reminders yet — add one above or say “Remind me to drink my pills at 15:00” while talking.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
                  {reminders.map((r) => {
                    const customName = customVoices.find((v) => v.id === r.voiceProfileId)?.name;
                    return (
                      <div
                        key={r.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-4">
                          <span className="font-mono tabular-nums text-2xl text-[#F5F2EC] w-16">
                            {r.time}
                          </span>
                          <div>
                            <p
                              className={`text-sm font-medium ${
                                r.enabled ? 'text-[#F5F2EC]' : 'text-[#7C766C] line-through'
                              }`}
                            >
                              {r.title}
                            </p>
                            <p className="text-xs text-[#9E978B]">
                              {r.recurring === 'daily'
                                ? 'Every day'
                                : r.recurring === 'weekdays'
                                  ? 'Weekdays'
                                  : 'Once'}{' '}
                              ·{' '}
                              {r.postcardAudioUrl
                                ? 'Voice postcard audio'
                                : `Voice: ${customName || MODE_META[r.mode].companionName}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onTestReminder(r)}
                            className="px-3.5 py-2 min-h-[38px] rounded-full text-xs text-[#E8A054] bg-[#E8A054]/12 border border-[#E8A054]/20 hover:bg-[#E8A054]/20 active:scale-[0.97] transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" /> Play now
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleReminder(r.id)}
                            className={`px-3.5 py-2 min-h-[38px] rounded-full text-xs border cursor-pointer active:scale-[0.97] transition-all ${
                              r.enabled
                                ? 'bg-white/10 border-white/12 text-[#F5F2EC]'
                                : 'bg-white/[0.03] border-white/[0.06] text-[#7C766C]'
                            }`}
                          >
                            {r.enabled ? 'On' : 'Paused'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteReminder(r.id)}
                            aria-label="Delete reminder"
                            className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-[#7C766C] hover:text-[#D96B52] hover:bg-white/[0.05] active:scale-[0.95] transition-all cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Daily Archives */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2">
              <div>
                <h3 className="font-display text-lg text-[#F5F2EC] mb-3">Gratitude</h3>
                {gratitudeList.length === 0 ? (
                  <p className="text-xs text-[#7C766C]">Capture quiet moments inside Friend mode or Evening Wind-Down.</p>
                ) : (
                  <ul className="divide-y divide-white/[0.06]">
                    {gratitudeList.slice(0, 6).map((g) => (
                      <li key={g.id} className="py-2.5 text-xs text-[#B4ADA1] leading-relaxed">
                        {g.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="font-display text-lg text-[#F5F2EC] mb-3">Memory Capsules</h3>
                {capsules.length === 0 ? (
                  <p className="text-xs text-[#7C766C]">Seal notes for yourself or someone you love.</p>
                ) : (
                  <ul className="divide-y divide-white/[0.06]">
                    {capsules.slice(0, 6).map((c) => (
                      <li key={c.id} className="py-2.5 text-xs">
                        <span className="text-[#E8A054]">For {c.recipient}</span>
                        <p className="text-[#B4ADA1] mt-0.5 leading-relaxed">{c.note}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="font-display text-lg text-[#F5F2EC] mb-3">Saved Notes</h3>
                {notes.length === 0 ? (
                  <p className="text-xs text-[#7C766C]">Action notes saved by voice or Work mode appear here.</p>
                ) : (
                  <ul className="divide-y divide-white/[0.06]">
                    {notes.slice(0, 6).map((n) => (
                      <li key={n.id} className="py-2.5 text-xs">
                        <span className="text-[#F5F2EC] font-medium">{n.title}</span>
                        <p className="text-[#B4ADA1] mt-0.5 leading-relaxed">{n.body}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: MEMORY & FOLLOW-UPS */}
        {tab === 'memory' && (
          <div className="space-y-6">
            <section className="p-6 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-4">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="font-display text-xl text-[#F5F2EC]">Real memory & follow-ups</h2>
                  <p className="text-xs text-[#9E978B] mt-1 max-w-xl leading-relaxed">
                    Plaus weaves these into every mode naturally — remembering birthdays, goals, tough days, and inside jokes so it checks back in like a real friend.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleAutoMemory}
                  className={`px-3.5 py-2 min-h-[38px] rounded-full text-xs font-medium border cursor-pointer transition-all ${
                    autoMemory
                      ? 'bg-[#E8A054]/18 border-[#E8A054]/40 text-[#E8A054]'
                      : 'bg-white/[0.04] border-white/10 text-[#9E978B]'
                  }`}
                >
                  Auto-remember: {autoMemory ? 'On' : 'Off'}
                </button>
              </div>

              <form onSubmit={handleAddMemorySubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  value={memText}
                  onChange={(e) => setMemText(e.target.value)}
                  placeholder="Mom’s birthday is May 14, big pitch Friday, loves quiet rain…"
                  className="sm:col-span-6 min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C]"
                />
                <select
                  value={memCat}
                  onChange={(e) => setMemCat(e.target.value as MemoryCategory)}
                  className="sm:col-span-2 min-h-[42px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
                >
                  {(Object.keys(MEMORY_CATEGORY_LABELS) as MemoryCategory[]).map((k) => (
                    <option key={k} value={k} className="bg-[#141418]">
                      {MEMORY_CATEGORY_LABELS[k]}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={memDate}
                  onChange={(e) => setMemDate(e.target.value)}
                  aria-label="Optional follow-up date"
                  className="sm:col-span-2 min-h-[42px] px-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 min-h-[42px] rounded-full bg-[#E8A054] text-[#0C0C0E] text-xs font-medium hover:opacity-90 active:scale-[0.97] transition-all cursor-pointer"
                >
                  Remember
                </button>
              </form>
            </section>

            {/* Filter & Search */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'person', 'goal', 'date', 'preference', 'joke', 'care'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setMemFilter(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs cursor-pointer border transition-all ${
                      memFilter === cat
                        ? 'bg-[#F5F2EC] border-[#F5F2EC] text-[#0C0C0E]'
                        : 'bg-white/[0.04] border-white/[0.07] text-[#9E978B] hover:text-[#F5F2EC]'
                    }`}
                  >
                    {cat === 'all' ? 'All' : MEMORY_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
              <div className="relative min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-[#7C766C] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={memSearch}
                  onChange={(e) => setMemSearch(e.target.value)}
                  placeholder="Search memories…"
                  className="w-full min-h-[36px] pl-8 pr-3 rounded-full bg-[#141418] border border-white/10 text-xs text-[#F5F2EC]"
                />
              </div>
            </div>

            {filteredMemories.length === 0 ? (
              <p className="text-sm text-[#7C766C] py-8 border-y border-white/[0.07]">
                No memories saved yet. Add one above or just talk naturally — Plaus picks up what matters.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
                {filteredMemories.map((m) => {
                  const ageLabel = formatMemoryAgeLabel(m.createdAt);
                  const todayIso = new Date().toISOString().slice(0, 10);
                  const isDue = Boolean(m.followUpDate && !m.checkInDone && m.followUpDate <= todayIso);
                  return (
                    <div key={m.id} className="py-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm text-[#F5F2EC] leading-snug">{m.text}</p>
                        <p className="text-[11px] text-[#9E978B] mt-1 flex flex-wrap items-center gap-x-1.5">
                          <span>{MEMORY_CATEGORY_LABELS[m.category]}</span>
                          {ageLabel && <span>· {ageLabel}</span>}
                          {m.followUpDate && !m.checkInDone && (
                            <span className={isDue ? 'text-[#E8A054] font-medium' : ''}>
                              · {isDue ? 'Follow up due' : `Follow up ${m.followUpDate}`}
                            </span>
                          )}
                          {m.checkInDone && <span className="text-[#79B89B]">· Checked in</span>}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onMarkMemoryCheckedIn?.(m.id);
                            onAskCompanion(`Check in with me naturally about this: ${m.text}`);
                          }}
                          className="px-3 py-1.5 rounded-full text-xs bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer transition-all"
                        >
                          Talk
                        </button>
                        {isDue && onMarkMemoryCheckedIn && (
                          <button
                            type="button"
                            onClick={() => onMarkMemoryCheckedIn(m.id)}
                            className="px-2.5 py-1.5 rounded-full text-xs text-[#79B89B] hover:bg-[#79B89B]/10 border border-[#79B89B]/25 cursor-pointer transition-all"
                          >
                            Done
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteMemory(m.id)}
                          aria-label="Delete memory"
                          className="p-2 text-[#7C766C] hover:text-[#D96B52] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CONVERSATION ARCHIVE */}
        {tab === 'archive' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-xl text-[#F5F2EC]">Saved conversations</h2>
              <p className="text-xs text-[#9E978B] mt-1">
                Every time you save a conversation from the Talk stage, it lands here so you can revisit good talks and breakthroughs.
              </p>
            </div>
            {archive.length === 0 ? (
              <p className="text-sm text-[#7C766C] py-8 border-y border-white/[0.07]">
                No saved conversations yet. Tap “Save chat” inside Talk when a conversation hits home.
              </p>
            ) : (
              <div className="space-y-3">
                {archive.map((item) => (
                  <div
                    key={item.id}
                    className="p-5 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-[#F5F2EC]">{item.title}</p>
                        <p className="text-[11px] text-[#9E978B]">
                          {MODE_META[item.mode].label} ·{' '}
                          {new Date(item.savedAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          · {item.lines.length} turns
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteArchive(item.id)}
                        aria-label="Delete conversation"
                        className="p-1.5 text-[#7C766C] hover:text-[#D96B52] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto plaus-scroll pr-1">
                      {item.lines.map((l) => (
                        <p key={l.id} className="text-xs leading-relaxed text-[#B4ADA1]">
                          <span className="text-[#F5F2EC] font-medium">{l.voiceLabel}:</span>{' '}
                          {l.text}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: FUTURE VOICE LETTERS */}
        {tab === 'letters' && (
          <FutureVoiceLettersSection
            letters={letters}
            onAddLetter={onAddLetter}
            onUnlockLetter={onUnlockLetter}
            onDeleteLetter={onDeleteLetter}
            onSpeakText={onSpeakText}
            onNotify={onNotify}
          />
        )}

        {/* TAB: LIVING MEMOIR CHAPTERS */}
        {tab === 'chapters' && (
          <LivingMemoirSection
            chapters={chapters}
            nickname={nickname}
            memories={memories}
            gratitudeList={gratitudeList}
            moodHistory={moodHistory}
            runsCount={runsCount}
            placesCount={savedPlacesCount}
            archive={archive}
            onAddChapter={onAddChapter}
            onDeleteChapter={onDeleteChapter}
            onSpeakText={onSpeakText}
            onNotify={onNotify}
          />
        )}

        {/* TAB: PEOPLE YOU LOVE */}
        {tab === 'people' && (
          <PeopleTrackerSection
            people={people}
            onAddPerson={onAddPerson}
            onUpdatePerson={onUpdatePerson}
            onDeletePerson={onDeletePerson}
            onNotify={onNotify}
            onDraftHeartMessage={onDraftHeartMessage}
          />
        )}

        {/* TAB: VOICE DUMP -> SORTED LIFE */}
        {tab === 'dump' && (
          <VoiceDumpSection
            dumps={dumps}
            onAddDump={onAddDump}
            onApplyDump={onApplyDump}
            onNotify={onNotify}
          />
        )}

        {/* TAB: LIFE TIMELINE */}
        {tab === 'timeline' && (
          <LifeTimelineSection
            moodHistory={moodHistory}
            runs={runs}
            savedPlaces={savedPlaces}
            gratitudeList={gratitudeList}
            memoirChapters={chapters}
            memories={memories}
          />
        )}

        {/* TAB: PATTERN INSIGHTS */}
        {tab === 'insights' && (
          <PatternInsightsSection
            moodHistory={moodHistory}
            habits={habits}
            runs={runs}
            memories={memories}
            gratitudeList={gratitudeList}
            adaptive={adaptive}
          />
        )}

        {/* TAB 4: CROSS-DEVICE SYNC, LANGUAGES & PROFILE */}
        {tab === 'sync' && (
          <div className="space-y-6">
            {/* Personal Profile & Smart Language */}
            <section className="p-6 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-4">
              <div className="flex items-center gap-2">
                <Globe2 className="w-4 h-4 text-[#E8A054]" />
                <h2 className="font-display text-xl text-[#F5F2EC]">You & Language</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs text-[#9E978B] mb-1.5">What should Plaus call you?</label>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => onUpdateProfile({ nickname: e.target.value })}
                    placeholder="Your name or nickname"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9E978B] mb-1.5">Pronouns (optional)</label>
                  <input
                    type="text"
                    value={pronouns}
                    onChange={(e) => onUpdateProfile({ pronouns: e.target.value })}
                    placeholder="he/him, she/her, they/them"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9E978B] mb-1.5">City (for Morning weather)</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => onUpdateProfile({ city: e.target.value })}
                    placeholder="Lagos, London, New York, Istanbul…"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9E978B] mb-1.5">Conversation language</label>
                  <select
                    value={language}
                    onChange={(e) => onUpdateProfile({ language: e.target.value as LanguageCode })}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC]"
                  >
                    {LANGUAGE_OPTIONS.map((l) => (
                      <option key={l.code} value={l.code} className="bg-[#141418]">
                        {l.label} — {l.native}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {language !== 'auto' && (
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ practiceLanguage: !practiceLanguage })}
                  className={`px-4 py-2 min-h-[38px] rounded-full text-xs font-medium border cursor-pointer transition-all ${
                    practiceLanguage
                      ? 'bg-[#E8A054]/18 border-[#E8A054]/40 text-[#E8A054]'
                      : 'bg-white/[0.04] border-white/10 text-[#B4ADA1]'
                  }`}
                >
                  Practice mode (gentle corrections): {practiceLanguage ? 'On' : 'Off'}
                </button>
              )}
            </section>

            {/* Adaptive Fit — How Plaus adapts to you */}
            {adaptive && onUpdateAdaptive && (
              <section className="p-6 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <h2 className="font-display text-xl text-[#F5F2EC]">How Plaus adapts to you</h2>
                    <p className="text-xs text-[#9E978B] mt-1 max-w-xl leading-relaxed">
                      Every talk teaches Plaus your rhythm — reply length, warmth, humor, and favorite mode — quietly and privately on your device.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateAdaptive({ autoAdapt: !adaptive.autoAdapt })}
                    className={`px-3.5 py-2 min-h-[36px] rounded-full text-xs font-medium border cursor-pointer transition-all ${
                      adaptive.autoAdapt
                        ? 'bg-[#E8A054]/18 border-[#E8A054]/40 text-[#E8A054]'
                        : 'bg-white/[0.04] border-white/10 text-[#9E978B]'
                    }`}
                  >
                    Auto-adapt: {adaptive.autoAdapt ? 'On' : 'Off'}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                    <p className="font-mono tabular-nums text-lg text-[#F5F2EC]">{adaptive.totalTurns}</p>
                    <p className="text-[11px] text-[#9E978B]">Talks learned</p>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                    <p className="font-mono tabular-nums text-lg text-[#F5F2EC]">{runsCount}</p>
                    <p className="text-[11px] text-[#9E978B]">Runs logged</p>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                    <p className="font-mono tabular-nums text-lg text-[#F5F2EC]">{savedPlacesCount}</p>
                    <p className="text-[11px] text-[#9E978B]">Saved places</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                  <div>
                    <p className="text-[11px] text-[#9E978B] mb-1.5">Reply length</p>
                    <div className="flex gap-1">
                      {(['short', 'balanced', 'deep'] as const).map((len) => (
                        <button
                          key={len}
                          type="button"
                          onClick={() => onUpdateAdaptive({ replyLength: len })}
                          className={`flex-1 py-1.5 rounded-lg text-[11px] font-medium capitalize cursor-pointer border transition-colors ${
                            adaptive.replyLength === len
                              ? 'bg-[#E8A054] border-[#E8A054] text-[#0C0C0E]'
                              : 'bg-white/[0.04] border-white/[0.08] text-[#B4ADA1]'
                          }`}
                        >
                          {len}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-[#9E978B] mb-1.5">
                      <span>Warmth</span>
                      <span className="font-mono text-[#F5F2EC]">{adaptive.warmthLevel}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={adaptive.warmthLevel}
                      onChange={(e) => onUpdateAdaptive({ warmthLevel: Number(e.target.value) })}
                      className="w-full accent-[#E8A054]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-[#9E978B] mb-1.5">
                      <span>Playfulness</span>
                      <span className="font-mono text-[#F5F2EC]">{adaptive.humorLevel}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={adaptive.humorLevel}
                      onChange={(e) => onUpdateAdaptive({ humorLevel: Number(e.target.value) })}
                      className="w-full accent-[#E8A054]"
                    />
                  </div>
                </div>

                {adaptive.learnedNotes.length > 0 && (
                  <div className="pt-2 border-t border-white/[0.06] flex flex-wrap gap-1.5">
                    {adaptive.learnedNotes.map((note) => (
                      <span
                        key={note}
                        className="px-2.5 py-1 rounded-full text-[11px] bg-white/[0.05] text-[#B4ADA1] border border-white/[0.08]"
                      >
                        {note}
                      </span>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Cross-Device Sync Spaces */}
            <section className="p-6 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-4">
              <div>
                <h2 className="font-display text-xl text-[#F5F2EC]">Sync across your devices</h2>
                <p className="text-xs text-[#9E978B] mt-1 leading-relaxed max-w-xl">
                  Keep your reminders, memories, mood rhythm, notes, and settings linked across your iPhone, iPad, and laptop — zero outside logins required.
                </p>
              </div>

              {syncCode ? (
                <div className="p-4 rounded-xl bg-white/[0.04] border border-[#E8A054]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-[#9E978B]">Your private Sync Code</p>
                    <p className="font-mono text-2xl text-[#E8A054] tracking-wider">{syncCode}</p>
                    {lastSyncedAt && (
                      <p className="text-[11px] text-[#7C766C] mt-0.5">
                        Last synced {new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={copySyncLink}
                      className="px-3.5 py-2 min-h-[38px] rounded-full text-xs bg-white/[0.08] hover:bg-white/[0.14] text-[#F5F2EC] flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedSync ? <Check className="w-3.5 h-3.5 text-[#E8A054]" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedSync ? 'Link copied' : 'Copy link'}
                    </button>
                    <button
                      type="button"
                      disabled={syncBusy}
                      onClick={() => runSync(onPushSync)}
                      className="px-3.5 py-2 min-h-[38px] rounded-full text-xs bg-[#E8A054] text-[#0C0C0E] font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      {syncBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                      Sync now
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={syncBusy}
                  onClick={() => runSync(onCreateSyncSpace)}
                  className="px-5 py-2.5 min-h-[44px] rounded-full bg-[#E8A054] text-[#0C0C0E] text-xs font-medium hover:opacity-90 active:scale-[0.97] transition-all flex items-center gap-2 cursor-pointer"
                >
                  {syncBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
                  Create private Sync Code
                </button>
              )}

              <div className="pt-3 border-t border-white/[0.07] flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={joinSyncCode}
                  onChange={(e) => setJoinSyncCode(e.target.value.toUpperCase())}
                  placeholder="Enter code from another device (PLS-XXXXX)"
                  className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-mono text-[#F5F2EC]"
                />
                <button
                  type="button"
                  disabled={!joinSyncCode.trim() || syncBusy}
                  onClick={() =>
                    runSync(async () => {
                      await onPullSync(joinSyncCode.trim());
                      setJoinSyncCode('');
                    })
                  }
                  className="px-4 min-h-[42px] rounded-xl bg-white/10 hover:bg-white/18 text-xs font-medium text-[#F5F2EC] cursor-pointer disabled:opacity-40"
                >
                  Pull from device
                </button>
              </div>
            </section>

            {/* Comfort & Reading Preferences */}
            {(onChangeTextSize || onChangeVoiceSpeed || onToggleReduceMotion || onToggleToneSense || onOpenWelcome) && (
              <section className="p-6 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-4">
                <div>
                  <h2 className="font-display text-xl text-[#F5F2EC]">Comfort & accessibility</h2>
                  <p className="text-xs text-[#9E978B] mt-0.5">
                    Tune reading size, natural voice pace, gentle tone sense, and motion for how your eyes and ears prefer to rest.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {onChangeTextSize && (
                    <div>
                      <p className="text-[11px] text-[#9E978B] mb-1.5">Text size</p>
                      <div className="flex gap-1">
                        {(['normal', 'large'] as const).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => onChangeTextSize(s)}
                            className={`flex-1 py-2 rounded-lg text-xs font-medium capitalize cursor-pointer border transition-colors ${
                              textSize === s
                                ? 'bg-[#F5F2EC] border-[#F5F2EC] text-[#0C0C0E]'
                                : 'bg-white/[0.04] border-white/[0.08] text-[#B4ADA1]'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {onChangeVoiceSpeed && (
                    <div>
                      <p className="text-[11px] text-[#9E978B] mb-1.5">Voice pace</p>
                      <div className="flex gap-1">
                        {[
                          { v: 0.85, label: 'Slow' },
                          { v: 1, label: 'Normal' },
                          { v: 1.15, label: 'Brisk' },
                        ].map(({ v, label }) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => onChangeVoiceSpeed(v)}
                            className={`flex-1 py-2 rounded-lg text-xs font-medium cursor-pointer border transition-colors ${
                              Math.abs(voiceSpeed - v) < 0.03
                                ? 'bg-[#F5F2EC] border-[#F5F2EC] text-[#0C0C0E]'
                                : 'bg-white/[0.04] border-white/[0.08] text-[#B4ADA1]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {onToggleReduceMotion && (
                    <div>
                      <p className="text-[11px] text-[#9E978B] mb-1.5">Gentle motion</p>
                      <button
                        type="button"
                        onClick={onToggleReduceMotion}
                        className={`w-full py-2 rounded-lg text-xs font-medium cursor-pointer border transition-colors ${
                          reduceMotion
                            ? 'bg-[#E8A054]/20 border-[#E8A054]/45 text-[#E8A054]'
                            : 'bg-white/[0.04] border-white/[0.08] text-[#B4ADA1]'
                        }`}
                      >
                        {reduceMotion ? 'Reduced motion: On' : 'Standard motion'}
                      </button>
                    </div>
                  )}
                  {onToggleToneSense && (
                    <div>
                      <p className="text-[11px] text-[#9E978B] mb-1.5">Voice tone sense</p>
                      <button
                        type="button"
                        onClick={onToggleToneSense}
                        title="Gently shows whether someone sounds playful, tired beneath jokes, hurting, or energized"
                        className={`w-full py-2 rounded-lg text-xs font-medium cursor-pointer border transition-colors ${
                          toneSenseEnabled
                            ? 'bg-[#79B89B]/20 border-[#79B89B]/45 text-[#79B89B]'
                            : 'bg-white/[0.04] border-white/[0.08] text-[#B4ADA1]'
                        }`}
                      >
                        {toneSenseEnabled ? 'Tone sense: On' : 'Tone sense: Quiet'}
                      </button>
                    </div>
                  )}
                </div>
                {onOpenWelcome && (
                  <button
                    type="button"
                    onClick={onOpenWelcome}
                    className="text-xs text-[#9E978B] hover:text-[#F5F2EC] underline cursor-pointer"
                  >
                    Re-open welcome setup guide
                  </button>
                )}
              </section>
            )}

            {/* Offline JSON Backup & Readable Life Journal */}
            <section className="p-5 rounded-2xl bg-[#141418] border border-white/[0.08] flex items-center justify-between gap-4 flex-wrap">
              <div>
                <h3 className="text-sm font-medium text-[#F5F2EC]">Private backups & keepsake</h3>
                <p className="text-xs text-[#9E978B] mt-0.5">
                  Save a full restore file or download your memories, gratitude, letters & notes as a readable journal.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <PWAInstallButton />
                {onExportJournal && (
                  <button
                    type="button"
                    onClick={onExportJournal}
                    className="px-3.5 py-2 min-h-[38px] rounded-full text-xs bg-white/[0.06] border border-white/10 text-[#F5F2EC] hover:bg-white/[0.12] flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" /> Journal
                  </button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportBackup(f);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="px-3.5 py-2 min-h-[38px] rounded-full text-xs bg-white/[0.06] border border-white/10 text-[#F5F2EC] hover:bg-white/[0.12] flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> Restore
                </button>
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="px-3.5 py-2 min-h-[38px] rounded-full text-xs bg-[#F5F2EC] text-[#0C0C0E] font-medium hover:opacity-90 flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export
                </button>
              </div>
            </section>

            {/* Safe inline 2-step reset */}
            {onResetAllData && (
              <section className="p-5 rounded-2xl bg-[#141418] border border-white/[0.08] flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h3 className="text-sm font-medium text-[#F5F2EC]">Start fresh on this device</h3>
                  <p className="text-xs text-[#9E978B] mt-0.5">
                    Clears local notes, reminders, memories, and settings on this browser only.
                  </p>
                </div>
                {confirmReset ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3.5 py-2 min-h-[38px] rounded-full text-xs bg-white/[0.06] text-[#F5F2EC] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        onResetAllData();
                      }}
                      className="px-4 py-2 min-h-[38px] rounded-full text-xs font-medium bg-[#D96B52] text-white cursor-pointer"
                    >
                      Confirm reset
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="px-3.5 py-2 min-h-[38px] rounded-full text-xs text-[#D96B52] border border-[#D96B52]/30 hover:bg-[#D96B52]/10 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset device data
                  </button>
                )}
              </section>
            )}

            {/* Quiet keyboard shortcuts guide */}
            <div className="px-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[11px] text-[#7C766C]">
              <div className="flex flex-wrap gap-x-5 gap-y-1.5">
                <span><strong className="text-[#B4ADA1]">⌘K / Ctrl+K</strong> Quick actions</span>
                <span><strong className="text-[#B4ADA1]">G</strong> All modes</span>
                <span><strong className="text-[#B4ADA1]">1–9, 0, -</strong> Jump mode</span>
                <span><strong className="text-[#B4ADA1]">Esc</strong> Stop voice or close</span>
              </div>
              <span className="tracking-wider uppercase text-[10px] text-[#6D675D]">
                Built by Plaus.Production
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
