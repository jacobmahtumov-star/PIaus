import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  BookmarkPlus,
  CalendarClock,
  Camera,
  Car,
  ChevronLeft,
  ChevronRight,
  Command,
  Ear,
  Globe2,
  Headphones,
  LayoutGrid,
  MessageCircle,
  MessageSquareText,
  Mic,
  Moon,
  Music,
  Pause,
  Play,
  Send,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Users,
  Volume2,
  Wind,
  X,
} from 'lucide-react';
import { PlausLogo } from './components/PlausLogo';
import { VoiceOrb } from './components/VoiceOrb';
import { DeviceSheet } from './components/DeviceSheet';
import { CirclesView } from './components/CirclesView';
import { VoiceVaultView } from './components/VoiceVaultView';
import { DayRhythmView } from './components/DayRhythmView';
import { BridgeView } from './components/BridgeView';
import { MirrorView } from './components/MirrorView';
import { RitualOverlay } from './components/RitualOverlay';
import { CommandPalette } from './components/CommandPalette';
import { BreathingPacer } from './components/BreathingPacer';
import { CalmResetModal } from './components/CalmResetModal';
import { ThreadDrawer } from './components/ThreadDrawer';
import { FriendSuite } from './components/modes/FriendSuite';
import { WorkSuite } from './components/modes/WorkSuite';
import { NewsSuite } from './components/modes/NewsSuite';
import { CoachSuite } from './components/modes/CoachSuite';
import { HeartSuite } from './components/modes/HeartSuite';
import { HavenSuite } from './components/modes/HavenSuite';
import { CraftSuite } from './components/modes/CraftSuite';
import { HumanPlusSuite } from './components/modes/HumanPlusSuite';
import { RootsSuite } from './components/modes/RootsSuite';
import { StewardSuite } from './components/modes/StewardSuite';
import { GroundSuite } from './components/modes/GroundSuite';
import { CarWalkModal } from './components/CarWalkModal';
import { ModeDirectoryModal } from './components/ModeDirectoryModal';
import { WelcomeModal } from './components/WelcomeModal';
import { PhotoReaderModal, type PhotoLensId } from './components/PhotoReaderModal';
import { CallWhisperModal } from './components/CallWhisperModal';
import { BedtimeRadioModal } from './components/BedtimeRadioModal';
import { CustomPersonaModal } from './components/CustomPersonaModal';
import { OfflineBanner, PWAInstallButton } from './components/PWAControls';
import { musicEngine } from './audio/ambientMusicEngine';
import {
  MicCaptureStream,
  PcmPlaybackQueue,
  fileToBase64,
  playBase64Wav,
  setGlobalAudioSinkId,
  stopWavPlayback,
} from './audio/voiceClient';
import { LiveProsodyTracker } from './audio/prosodyAnalyzer';
import { findGentleFollowUp, getCompanionLivingState } from './utils/livingPresence';
import {
  playModeShiftChime,
  playPulseChime,
  playReminderChime,
  unlockAudioEngine,
} from './audio/chimeEngine';
import {
  ALL_MODE_IDS,
  COACH_STYLES,
  CRAFT_STYLES,
  DEFAULT_ADAPTIVE_PROFILE,
  EMOTION_LABELS,
  FRIEND_STYLES,
  GROUND_STYLES,
  HAVEN_STYLES,
  HEART_STYLES,
  HUMAN_STYLES,
  LANGUAGE_OPTIONS,
  MODE_META,
  getModeGroup,
  getStarterPrompts,
  MUSIC_VIBES,
  NEWS_STYLES,
  ROOTS_STYLES,
  STEWARD_STYLES,
  WORK_STYLES,
  type ActionNote,
  type AdaptiveProfile,
  type BridgeTurn,
  type Circle,
  type CoachStyleId,
  type ConversationArchiveItem,
  type ConversationLine,
  type CraftStyleId,
  type CustomPersona,
  type CustomVoiceProfile,
  type EmotionState,
  type FriendStyleId,
  type FutureVoiceLetter,
  type GratitudeEntry,
  type GroundStyleId,
  type HabitItem,
  type HavenStyleId,
  type HeartStyleId,
  type HumanStyleId,
  type LanguageCode,
  type LovedPerson,
  type MedicalSafetyCard,
  type MemoirChapter,
  type MemoryCapsule,
  type MemoryCategory,
  type MemoryFact,
  type MirrorEntry,
  type ModeId,
  type MoodCheckIn,
  type MusicVibeId,
  type NavTab,
  type NewsStory,
  type NewsStyleId,
  type PinnedPersonality,
  type PriorityTask,
  type Reminder,
  type RootsStyleId,
  type RunSessionRecord,
  type SavedBridgePhrase,
  type SavedPlaceItem,
  type StewardStyleId,
  type StudioVoice,
  type ToneReading,
  type ToolActionEvent,
  type VoiceDumpEntry,
  type WorkStyleId,
} from './types/plaus';

const STORAGE_KEY = 'plaus_state_v1';

interface LocalPersisted {
  nickname: string;
  pronouns: string;
  city: string;
  language: LanguageCode;
  practiceLanguage: boolean;
  activeVoicesByMode: Record<ModeId, string>;
  friendStyle: FriendStyleId;
  workStyle: WorkStyleId;
  newsStyle: NewsStyleId;
  coachStyle: CoachStyleId;
  heartStyle: HeartStyleId;
  havenStyle: HavenStyleId;
  craftStyle: CraftStyleId;
  rootsStyle: RootsStyleId;
  stewardStyle: StewardStyleId;
  groundStyle: GroundStyleId;
  humanStyle: HumanStyleId;
  lovedPeople: LovedPerson[];
  medicalCard: MedicalSafetyCard;
  voiceDumps: VoiceDumpEntry[];
  adaptive: AdaptiveProfile;
  habits: HabitItem[];
  runs: RunSessionRecord[];
  savedPlaces: SavedPlaceItem[];
  reminders: Reminder[];
  priorities: PriorityTask[];
  gratitudeList: GratitudeEntry[];
  capsules: MemoryCapsule[];
  letters: FutureVoiceLetter[];
  chapters: MemoirChapter[];
  mirrorEntries: MirrorEntry[];
  bridgeTurns: BridgeTurn[];
  bridgeSavedPhrases: SavedBridgePhrase[];
  notes: ActionNote[];
  savedStories: NewsStory[];
  memories: MemoryFact[];
  autoMemory: boolean;
  moodHistory: MoodCheckIn[];
  archive: ConversationArchiveItem[];
  syncCode: string;
  lastSyncedAt: string | null;
  newsLength: 'flash' | 'brief' | 'deep';
  calmMode: boolean;
  onboarded: boolean;
  pinnedModes: ModeId[];
  pinnedPersonalities: PinnedPersonality[];
  textSize: 'normal' | 'large';
  voiceSpeed: number;
  reduceMotion: boolean;
}

function todayDateKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function loadLocal(): LocalPersisted {
  const defaults: LocalPersisted = {
    nickname: '',
    pronouns: '',
    city: '',
    language: 'auto',
    practiceLanguage: false,
    activeVoicesByMode: {
      friend: 'mode-default',
      work: 'mode-default',
      news: 'mode-default',
      coach: 'mode-default',
      heart: 'mode-default',
      haven: 'mode-default',
      craft: 'mode-default',
      roots: 'mode-default',
      steward: 'mode-default',
      ground: 'mode-default',
      human: 'mode-default',
    },
    friendStyle: 'warm',
    workStyle: 'confident',
    newsStyle: 'anchor',
    coachStyle: 'steady',
    heartStyle: 'tender',
    havenStyle: 'anchor',
    craftStyle: 'muse',
    rootsStyle: 'bedtime',
    stewardStyle: 'calm',
    groundStyle: 'steady',
    humanStyle: 'council',
    lovedPeople: [],
    medicalCard: {
      bloodType: '',
      allergies: '',
      medications: '',
      conditions: '',
      countryHint: '',
    },
    voiceDumps: [],
    adaptive: DEFAULT_ADAPTIVE_PROFILE,
    habits: [],
    runs: [],
    savedPlaces: [],
    reminders: [],
    priorities: [],
    gratitudeList: [],
    capsules: [],
    letters: [],
    chapters: [],
    mirrorEntries: [],
    bridgeTurns: [],
    bridgeSavedPhrases: [],
    notes: [],
    savedStories: [],
    memories: [],
    autoMemory: true,
    moodHistory: [],
    archive: [],
    syncCode: '',
    lastSyncedAt: null,
    newsLength: 'brief',
    calmMode: true,
    onboarded: false,
    pinnedModes: [],
    pinnedPersonalities: [],
    textSize: 'normal',
    voiceSpeed: 1,
    reduceMotion: false,
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<LocalPersisted>;
    return {
      ...defaults,
      ...parsed,
      activeVoicesByMode: {
        ...defaults.activeVoicesByMode,
        ...(parsed.activeVoicesByMode || {}),
      },
      adaptive: {
        ...DEFAULT_ADAPTIVE_PROFILE,
        ...(parsed.adaptive || {}),
        modeCounts: {
          ...DEFAULT_ADAPTIVE_PROFILE.modeCounts,
          ...(parsed.adaptive?.modeCounts || {}),
        },
        learnedNotes: Array.isArray(parsed.adaptive?.learnedNotes)
          ? parsed.adaptive.learnedNotes
          : [],
      },
      friendStyle: FRIEND_STYLES.some((s) => s.id === parsed.friendStyle)
        ? (parsed.friendStyle as FriendStyleId)
        : defaults.friendStyle,
      workStyle: WORK_STYLES.some((s) => s.id === parsed.workStyle)
        ? (parsed.workStyle as WorkStyleId)
        : defaults.workStyle,
      newsStyle: NEWS_STYLES.some((s) => s.id === parsed.newsStyle)
        ? (parsed.newsStyle as NewsStyleId)
        : defaults.newsStyle,
      coachStyle: COACH_STYLES.some((s) => s.id === parsed.coachStyle)
        ? (parsed.coachStyle as CoachStyleId)
        : defaults.coachStyle,
      heartStyle: HEART_STYLES.some((s) => s.id === parsed.heartStyle)
        ? (parsed.heartStyle as HeartStyleId)
        : defaults.heartStyle,
      havenStyle: HAVEN_STYLES.some((s) => s.id === parsed.havenStyle)
        ? (parsed.havenStyle as HavenStyleId)
        : defaults.havenStyle,
      craftStyle: CRAFT_STYLES.some((s) => s.id === parsed.craftStyle)
        ? (parsed.craftStyle as CraftStyleId)
        : defaults.craftStyle,
      rootsStyle: ROOTS_STYLES.some((s) => s.id === parsed.rootsStyle)
        ? (parsed.rootsStyle as RootsStyleId)
        : defaults.rootsStyle,
      stewardStyle: STEWARD_STYLES.some((s) => s.id === parsed.stewardStyle)
        ? (parsed.stewardStyle as StewardStyleId)
        : defaults.stewardStyle,
      groundStyle: GROUND_STYLES.some((s) => s.id === parsed.groundStyle)
        ? (parsed.groundStyle as GroundStyleId)
        : defaults.groundStyle,
      humanStyle: HUMAN_STYLES.some((s) => s.id === parsed.humanStyle)
        ? (parsed.humanStyle as HumanStyleId)
        : defaults.humanStyle,
      lovedPeople: Array.isArray(parsed.lovedPeople) ? parsed.lovedPeople : [],
      medicalCard: parsed.medicalCard
        ? { ...defaults.medicalCard, ...parsed.medicalCard }
        : defaults.medicalCard,
      voiceDumps: Array.isArray(parsed.voiceDumps) ? parsed.voiceDumps : [],
      habits: Array.isArray(parsed.habits) ? parsed.habits : [],
      runs: Array.isArray(parsed.runs) ? parsed.runs : [],
      savedPlaces: Array.isArray(parsed.savedPlaces) ? parsed.savedPlaces : [],
      language: LANGUAGE_OPTIONS.some((l) => l.code === parsed.language)
        ? (parsed.language as LanguageCode)
        : defaults.language,
      memories: Array.isArray(parsed.memories) ? parsed.memories : [],
      moodHistory: Array.isArray(parsed.moodHistory) ? parsed.moodHistory : [],
      archive: Array.isArray(parsed.archive) ? parsed.archive : [],
      letters: Array.isArray(parsed.letters) ? parsed.letters : [],
      chapters: Array.isArray(parsed.chapters) ? parsed.chapters : [],
      mirrorEntries: Array.isArray(parsed.mirrorEntries) ? parsed.mirrorEntries : [],
      bridgeTurns: Array.isArray(parsed.bridgeTurns) ? parsed.bridgeTurns : [],
      bridgeSavedPhrases: Array.isArray(parsed.bridgeSavedPhrases)
        ? parsed.bridgeSavedPhrases
        : [],
      onboarded:
        typeof parsed.onboarded === 'boolean'
          ? parsed.onboarded
          : Boolean(
              (typeof parsed.nickname === 'string' && parsed.nickname.trim()) ||
                (Array.isArray(parsed.memories) && parsed.memories.length > 0) ||
                (Array.isArray(parsed.reminders) && parsed.reminders.length > 0) ||
                (Array.isArray(parsed.lovedPeople) && parsed.lovedPeople.length > 0) ||
                (Array.isArray(parsed.priorities) && parsed.priorities.length > 0) ||
                (Array.isArray(parsed.chapters) && parsed.chapters.length > 0) ||
                (Array.isArray(parsed.letters) && parsed.letters.length > 0) ||
                (Array.isArray(parsed.archive) && parsed.archive.length > 0)
            ),
      pinnedModes: Array.isArray(parsed.pinnedModes)
        ? parsed.pinnedModes
            .filter((m): m is ModeId => ALL_MODE_IDS.includes(m as ModeId))
            .slice(0, 4)
        : [],
      pinnedPersonalities: Array.isArray(parsed.pinnedPersonalities)
        ? parsed.pinnedPersonalities
            .filter(
              (pp): pp is PinnedPersonality =>
                Boolean(
                  pp &&
                    typeof pp.id === 'string' &&
                    typeof pp.styleId === 'string' &&
                    typeof pp.label === 'string' &&
                    ALL_MODE_IDS.includes(pp.mode as ModeId)
                )
            )
            .slice(0, 5)
        : [],
      textSize: parsed.textSize === 'large' ? 'large' : 'normal',
      voiceSpeed:
        typeof parsed.voiceSpeed === 'number' && Number.isFinite(parsed.voiceSpeed)
          ? Math.min(1.35, Math.max(0.75, parsed.voiceSpeed))
          : 1,
      reduceMotion: Boolean(parsed.reduceMotion),
    };
  } catch {
    return defaults;
  }
}

export default function App() {
  const initial = useMemo(() => loadLocal(), []);

  const [navTab, setNavTab] = useState<NavTab>('talk');
  const [mode, setMode] = useState<ModeId>('friend');
  const [friendStyle, setFriendStyle] = useState<FriendStyleId>(initial.friendStyle);
  const [workStyle, setWorkStyle] = useState<WorkStyleId>(initial.workStyle);
  const [newsStyle, setNewsStyle] = useState<NewsStyleId>(initial.newsStyle);
  const [coachStyle, setCoachStyle] = useState<CoachStyleId>(initial.coachStyle);
  const [heartStyle, setHeartStyle] = useState<HeartStyleId>(initial.heartStyle);
  const [havenStyle, setHavenStyle] = useState<HavenStyleId>(initial.havenStyle);
  const [craftStyle, setCraftStyle] = useState<CraftStyleId>(initial.craftStyle);
  const [rootsStyle, setRootsStyle] = useState<RootsStyleId>(initial.rootsStyle);
  const [stewardStyle, setStewardStyle] = useState<StewardStyleId>(initial.stewardStyle);
  const [groundStyle, setGroundStyle] = useState<GroundStyleId>(initial.groundStyle);
  const [humanStyle, setHumanStyle] = useState<HumanStyleId>(initial.humanStyle);
  const [lovedPeople, setLovedPeople] = useState<LovedPerson[]>(initial.lovedPeople);
  const [medicalCard, setMedicalCard] = useState<MedicalSafetyCard>(initial.medicalCard);
  const [voiceDumps, setVoiceDumps] = useState<VoiceDumpEntry[]>(initial.voiceDumps);
  const [adaptive, setAdaptive] = useState<AdaptiveProfile>(initial.adaptive);
  const [habits, setHabits] = useState<HabitItem[]>(initial.habits);
  const [runs, setRuns] = useState<RunSessionRecord[]>(initial.runs);
  const [savedPlaces, setSavedPlaces] = useState<SavedPlaceItem[]>(initial.savedPlaces);
  const [letters, setLetters] = useState<FutureVoiceLetter[]>(initial.letters);
  const [chapters, setChapters] = useState<MemoirChapter[]>(initial.chapters);
  const [mirrorEntries, setMirrorEntries] = useState<MirrorEntry[]>(initial.mirrorEntries);
  const [bridgeTurns, setBridgeTurns] = useState<BridgeTurn[]>(initial.bridgeTurns);
  const [bridgeSavedPhrases, setBridgeSavedPhrases] = useState<SavedBridgePhrase[]>(
    initial.bridgeSavedPhrases
  );
  const [emotion, setEmotion] = useState<EmotionState>('calm');
  const [nickname, setNickname] = useState(initial.nickname);
  const [pronouns, setPronouns] = useState(initial.pronouns);
  const [city, setCity] = useState(initial.city);
  const [language, setLanguage] = useState<LanguageCode>(initial.language);
  const [practiceLanguage, setPracticeLanguage] = useState(initial.practiceLanguage);
  const [activeVoicesByMode, setActiveVoicesByMode] = useState<Record<ModeId, string>>(
    initial.activeVoicesByMode
  );

  // Voice catalog & personal voices from server
  const [studioVoices, setStudioVoices] = useState<StudioVoice[]>([]);
  const [customVoices, setCustomVoices] = useState<CustomVoiceProfile[]>([]);

  // Live voice engine state
  const [voiceState, setVoiceState] = useState<
    'idle' | 'connecting' | 'listening' | 'speaking' | 'thinking'
  >('idle');
  const [voiceError, setVoiceError] = useState('');
  const [micPermission, setMicPermission] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [liveTranscript, setLiveTranscript] = useState<ConversationLine[]>([]);
  const [draftText, setDraftText] = useState('');
  const [usingTurnMode, setUsingTurnMode] = useState(false);

  // Audio / Bluetooth state
  const [deviceSheetOpen, setDeviceSheetOpen] = useState(false);
  const [selectedSinkId, setSelectedSinkId] = useState('default');
  const [connectedBtName, setConnectedBtName] = useState<string | null>(null);
  const [toolkitOpenDesktop, setToolkitOpenDesktop] = useState(true);
  const [toolkitDrawerMobile, setToolkitDrawerMobile] = useState(false);

  // Ambient music state
  const [playingVibe, setPlayingVibe] = useState<MusicVibeId | null>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.42);
  const [sleepMinutes, setSleepMinutes] = useState<number | null>(null);

  // Daily life records, memory, mood & cross-device sync
  const [reminders, setReminders] = useState<Reminder[]>(initial.reminders);
  const [priorities, setPriorities] = useState<PriorityTask[]>(initial.priorities);
  const [gratitudeList, setGratitudeList] = useState<GratitudeEntry[]>(initial.gratitudeList);
  const [capsules, setCapsules] = useState<MemoryCapsule[]>(initial.capsules);
  const [notes, setNotes] = useState<ActionNote[]>(initial.notes);
  const [savedStories, setSavedStories] = useState<NewsStory[]>(initial.savedStories);
  const [memories, setMemories] = useState<MemoryFact[]>(initial.memories);
  const [autoMemory, setAutoMemory] = useState(initial.autoMemory);
  const [moodHistory, setMoodHistory] = useState<MoodCheckIn[]>(initial.moodHistory);
  const [archive, setArchive] = useState<ConversationArchiveItem[]>(initial.archive);
  const [syncCode, setSyncCode] = useState(initial.syncCode);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(initial.lastSyncedAt);
  const [newsLength, setNewsLength] = useState<'flash' | 'brief' | 'deep'>(initial.newsLength);
  const [calmMode, setCalmMode] = useState(initial.calmMode);
  const [onboarded, setOnboarded] = useState(initial.onboarded);
  const [welcomeOpen, setWelcomeOpen] = useState(!initial.onboarded);
  const [pinnedModes, setPinnedModes] = useState<ModeId[]>(initial.pinnedModes);
  const [pinnedPersonalities, setPinnedPersonalities] = useState<PinnedPersonality[]>(
    initial.pinnedPersonalities
  );
  const [textSize, setTextSize] = useState<'normal' | 'large'>(initial.textSize);
  const [voiceSpeed, setVoiceSpeed] = useState<number>(initial.voiceSpeed);
  const [reduceMotion, setReduceMotion] = useState<boolean>(initial.reduceMotion);
  const [toneSenseEnabled, setToneSenseEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('plaus_tone_sense_v1');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [toneReading, setToneReading] = useState<ToneReading | null>(null);
  const [tonePulseKey, setTonePulseKey] = useState(0);
  const [liveProsodyHint, setLiveProsodyHint] = useState<string>('');
  const prosodyTrackerRef = useRef<LiveProsodyTracker>(new LiveProsodyTracker());

  // Overlays: Rituals, Quick Palette, Guided Breathing, Steady Moment, Thread Drawer
  const [ritualKind, setRitualKind] = useState<'morning' | 'evening' | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [breathOpen, setBreathOpen] = useState(false);
  const [calmResetOpen, setCalmResetOpen] = useState(false);
  const [threadOpen, setThreadOpen] = useState(false);
  const [carWalkOpen, setCarWalkOpen] = useState(false);
  const [modeDirOpen, setModeDirOpen] = useState(false);
  const [photoReaderOpen, setPhotoReaderOpen] = useState(false);
  const [photoReaderLens, setPhotoReaderLens] = useState<PhotoLensId>('plain');
  const [whisperOpen, setWhisperOpen] = useState(false);
  const [whisperScenario, setWhisperScenario] = useState('Salary / raise talk');
  const [bedtimeOpen, setBedtimeOpen] = useState(false);
  const [personaCreatorOpen, setPersonaCreatorOpen] = useState(false);
  const [customPersonas, setCustomPersonas] = useState<CustomPersona[]>(() => {
    try {
      const raw = window.localStorage.getItem('plaus_custom_personas_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [dictating, setDictating] = useState(false);

  const openPhotoReader = useCallback((lens: PhotoLensId = 'plain') => {
    setPhotoReaderLens(lens);
    setPhotoReaderOpen(true);
  }, []);

  const openWhisper = useCallback((scenario = 'Salary / raise talk') => {
    setWhisperScenario(scenario);
    setWhisperOpen(true);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('plaus_custom_personas_v1', JSON.stringify(customPersonas));
    } catch {
      // Ignore storage quota errors
    }
  }, [customPersonas]);

  // Clock & Reminder alerts
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const [firingReminder, setFiringReminder] = useState<Reminder | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Circles real-time state
  const [circles, setCircles] = useState<Circle[]>([]);

  // Refs
  const wsRef = useRef<WebSocket | null>(null);
  const micRef = useRef<MicCaptureStream | null>(null);
  const pcmQueueRef = useRef<PcmPlaybackQueue | null>(null);
  const postcardAudioRef = useRef<HTMLAudioElement | null>(null);
  const dictRecorderRef = useRef<MediaRecorder | null>(null);
  const dictStreamRef = useRef<MediaStream | null>(null);
  const dictChunksRef = useRef<Blob[]>([]);
  const modeRef = useRef(mode);
  const friendStyleRef = useRef(friendStyle);
  const workStyleRef = useRef(workStyle);
  const newsStyleRef = useRef(newsStyle);
  const coachStyleRef = useRef(coachStyle);
  const heartStyleRef = useRef(heartStyle);
  const havenStyleRef = useRef(havenStyle);
  const craftStyleRef = useRef(craftStyle);
  const rootsStyleRef = useRef(rootsStyle);
  const stewardStyleRef = useRef(stewardStyle);
  const groundStyleRef = useRef(groundStyle);
  const humanStyleRef = useRef(humanStyle);
  const adaptiveRef = useRef(adaptive);
  const languageRef = useRef(language);
  const practiceRef = useRef(practiceLanguage);
  const memoriesRef = useRef(memories);
  const lovedPeopleRef = useRef(lovedPeople);
  const prioritiesRef = useRef(priorities);
  const moodHistoryRef = useRef(moodHistory);
  const activeVoicesRef = useRef(activeVoicesByMode);
  const voiceSpeedRef = useRef(voiceSpeed);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const speakingBufRef = useRef('');
  const hearingBufRef = useRef('');
  const lastExtractedCountRef = useRef(0);
  const pushLiveContextRef = useRef<
    (nextMode: ModeId, nextFriendStyle: FriendStyleId, nextWorkStyle: WorkStyleId) => void
  >(() => {});

  modeRef.current = mode;
  friendStyleRef.current = friendStyle;
  workStyleRef.current = workStyle;
  newsStyleRef.current = newsStyle;
  coachStyleRef.current = coachStyle;
  heartStyleRef.current = heartStyle;
  havenStyleRef.current = havenStyle;
  craftStyleRef.current = craftStyle;
  rootsStyleRef.current = rootsStyle;
  stewardStyleRef.current = stewardStyle;
  groundStyleRef.current = groundStyle;
  humanStyleRef.current = humanStyle;
  adaptiveRef.current = adaptive;
  languageRef.current = language;
  practiceRef.current = practiceLanguage;
  memoriesRef.current = memories;
  lovedPeopleRef.current = lovedPeople;
  prioritiesRef.current = priorities;
  moodHistoryRef.current = moodHistory;
  activeVoicesRef.current = activeVoicesByMode;
  voiceSpeedRef.current = voiceSpeed;

  const showToast = useCallback((text: string) => {
    setToastMsg(text);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === text ? null : cur));
    }, 3600);
  }, []);

  // Apply comfort & accessibility classes cleanly to document root
  useEffect(() => {
    document.documentElement.classList.toggle('plaus-text-lg', textSize === 'large');
  }, [textSize]);

  useEffect(() => {
    document.documentElement.classList.toggle('plaus-reduce-motion', reduceMotion);
  }, [reduceMotion]);

  // Quietly adapt Plaus to the user's rhythm & style over time
  const recordAdaptiveTurn = useCallback((usedMode: ModeId, messageText: string) => {
    const hour = new Date().getHours();
    const len = messageText.trim().length;
    setAdaptive((prev) => {
      const nextCount = (prev.modeCounts?.[usedMode] || 0) + 1;
      const nextTotal = prev.totalTurns + 1;
      const next: AdaptiveProfile = {
        ...prev,
        totalTurns: nextTotal,
        lastActiveHour: hour,
        modeCounts: { ...prev.modeCounts, [usedMode]: nextCount },
      };
      if (prev.autoAdapt) {
        if (nextTotal >= 4 && len > 0 && len < 42 && prev.replyLength !== 'short') {
          next.replyLength = 'short';
        } else if (nextTotal >= 6 && len > 220 && prev.replyLength !== 'deep') {
          next.replyLength = 'deep';
        }
        const notes = [...prev.learnedNotes];
        const lower = messageText.toLowerCase();
        if (/(haha|lol|joke|funny|lmao|roast)/.test(lower)) {
          next.humorLevel = Math.min(100, prev.humorLevel + 4);
          if (!notes.includes('Enjoys playful humor & jokes')) {
            notes.unshift('Enjoys playful humor & jokes');
          }
        }
        if (/(gentle|soft|calm|tired|overwhelmed|sad|hurt)/.test(lower)) {
          next.warmthLevel = Math.min(100, prev.warmthLevel + 4);
          if (!notes.includes('Prefers calm, grounded warmth')) {
            notes.unshift('Prefers calm, grounded warmth');
          }
        }
        if (/(short|brief|quick|bullet|straight)/.test(lower) && !notes.includes('Likes crisp, concise answers')) {
          notes.unshift('Likes crisp, concise answers');
        }
        next.learnedNotes = notes.slice(0, 6);
      }
      return next;
    });
  }, []);

  const buildPersistedPayload = useCallback(
    (): LocalPersisted => ({
      nickname,
      pronouns,
      city,
      language,
      practiceLanguage,
      activeVoicesByMode,
      friendStyle,
      workStyle,
      newsStyle,
      coachStyle,
      heartStyle,
      havenStyle,
      craftStyle,
      rootsStyle,
      stewardStyle,
      groundStyle,
      humanStyle,
      lovedPeople,
      medicalCard,
      voiceDumps,
      adaptive,
      habits,
      runs,
      savedPlaces,
      reminders,
      priorities,
      gratitudeList,
      capsules,
      letters,
      chapters,
      mirrorEntries,
      bridgeTurns,
      bridgeSavedPhrases,
      notes,
      savedStories,
      memories,
      autoMemory,
      moodHistory,
      archive,
      syncCode,
      lastSyncedAt,
      newsLength,
      calmMode,
      onboarded,
      pinnedModes,
      pinnedPersonalities,
      textSize,
      voiceSpeed,
      reduceMotion,
    }),
    [
      activeVoicesByMode,
      adaptive,
      archive,
      autoMemory,
      bridgeSavedPhrases,
      bridgeTurns,
      calmMode,
      capsules,
      chapters,
      city,
      coachStyle,
      craftStyle,
      friendStyle,
      gratitudeList,
      groundStyle,
      habits,
      havenStyle,
      heartStyle,
      humanStyle,
      language,
      lastSyncedAt,
      letters,
      lovedPeople,
      medicalCard,
      memories,
      mirrorEntries,
      moodHistory,
      newsLength,
      newsStyle,
      nickname,
      notes,
      onboarded,
      pinnedModes,
      pinnedPersonalities,
      practiceLanguage,
      priorities,
      pronouns,
      reduceMotion,
      reminders,
      rootsStyle,
      runs,
      savedPlaces,
      savedStories,
      stewardStyle,
      syncCode,
      textSize,
      voiceDumps,
      voiceSpeed,
      workStyle,
    ]
  );

  // Persist user data locally
  useEffect(() => {
    const payload = buildPersistedPayload();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [buildPersistedPayload]);

  // Helper to apply pulled/restored backup payloads cleanly
  const applyRestoredPayload = useCallback((p: Partial<LocalPersisted>) => {
    if (typeof p.nickname === 'string') setNickname(p.nickname);
    if (typeof p.pronouns === 'string') setPronouns(p.pronouns);
    if (typeof p.city === 'string') setCity(p.city);
    if (p.language && LANGUAGE_OPTIONS.some((l) => l.code === p.language)) setLanguage(p.language);
    if (typeof p.practiceLanguage === 'boolean') setPracticeLanguage(p.practiceLanguage);
    if (p.friendStyle && FRIEND_STYLES.some((s) => s.id === p.friendStyle)) setFriendStyle(p.friendStyle);
    if (p.workStyle && WORK_STYLES.some((s) => s.id === p.workStyle)) setWorkStyle(p.workStyle);
    if (p.newsStyle && NEWS_STYLES.some((s) => s.id === p.newsStyle)) setNewsStyle(p.newsStyle);
    if (p.coachStyle && COACH_STYLES.some((s) => s.id === p.coachStyle)) setCoachStyle(p.coachStyle);
    if (p.heartStyle && HEART_STYLES.some((s) => s.id === p.heartStyle)) setHeartStyle(p.heartStyle);
    if (p.havenStyle && HAVEN_STYLES.some((s) => s.id === p.havenStyle)) setHavenStyle(p.havenStyle);
    if (p.craftStyle && CRAFT_STYLES.some((s) => s.id === p.craftStyle)) setCraftStyle(p.craftStyle);
    if (p.rootsStyle && ROOTS_STYLES.some((s) => s.id === p.rootsStyle)) setRootsStyle(p.rootsStyle);
    if (p.stewardStyle && STEWARD_STYLES.some((s) => s.id === p.stewardStyle)) setStewardStyle(p.stewardStyle);
    if (p.groundStyle && GROUND_STYLES.some((s) => s.id === p.groundStyle)) setGroundStyle(p.groundStyle);
    if (p.humanStyle && HUMAN_STYLES.some((s) => s.id === p.humanStyle)) setHumanStyle(p.humanStyle);
    if (Array.isArray(p.lovedPeople)) setLovedPeople(p.lovedPeople);
    if (p.medicalCard) setMedicalCard((prev) => ({ ...prev, ...p.medicalCard }));
    if (Array.isArray(p.voiceDumps)) setVoiceDumps(p.voiceDumps);
    if (p.adaptive) {
      setAdaptive((prev) => ({
        ...prev,
        ...p.adaptive,
        modeCounts: { ...prev.modeCounts, ...(p.adaptive?.modeCounts || {}) },
        learnedNotes: Array.isArray(p.adaptive?.learnedNotes) ? p.adaptive.learnedNotes : prev.learnedNotes,
      }));
    }
    if (Array.isArray(p.habits)) setHabits(p.habits);
    if (Array.isArray(p.runs)) setRuns(p.runs);
    if (Array.isArray(p.savedPlaces)) setSavedPlaces(p.savedPlaces);
    if (p.activeVoicesByMode) setActiveVoicesByMode((prev) => ({ ...prev, ...p.activeVoicesByMode }));
    if (Array.isArray(p.reminders)) setReminders(p.reminders);
    if (Array.isArray(p.priorities)) setPriorities(p.priorities);
    if (Array.isArray(p.gratitudeList)) setGratitudeList(p.gratitudeList);
    if (Array.isArray(p.capsules)) setCapsules(p.capsules);
    if (Array.isArray(p.letters)) setLetters(p.letters);
    if (Array.isArray(p.chapters)) setChapters(p.chapters);
    if (Array.isArray(p.mirrorEntries)) setMirrorEntries(p.mirrorEntries);
    if (Array.isArray(p.bridgeTurns)) setBridgeTurns(p.bridgeTurns);
    if (Array.isArray(p.bridgeSavedPhrases)) setBridgeSavedPhrases(p.bridgeSavedPhrases);
    if (Array.isArray(p.notes)) setNotes(p.notes);
    if (Array.isArray(p.savedStories)) setSavedStories(p.savedStories);
    if (Array.isArray(p.memories)) setMemories(p.memories);
    if (typeof p.autoMemory === 'boolean') setAutoMemory(p.autoMemory);
    if (Array.isArray(p.moodHistory)) setMoodHistory(p.moodHistory);
    if (Array.isArray(p.archive)) setArchive(p.archive);
    if (p.newsLength) setNewsLength(p.newsLength);
    if (typeof p.calmMode === 'boolean') setCalmMode(p.calmMode);
    if (typeof p.onboarded === 'boolean') setOnboarded(p.onboarded);
    if (Array.isArray(p.pinnedModes)) {
      setPinnedModes(
        p.pinnedModes.filter((m): m is ModeId => ALL_MODE_IDS.includes(m as ModeId)).slice(0, 4)
      );
    }
    if (Array.isArray(p.pinnedPersonalities)) {
      setPinnedPersonalities(
        p.pinnedPersonalities
          .filter(
            (pp): pp is PinnedPersonality =>
              Boolean(
                pp &&
                  typeof pp.id === 'string' &&
                  typeof pp.styleId === 'string' &&
                  typeof pp.label === 'string' &&
                  ALL_MODE_IDS.includes(pp.mode as ModeId)
              )
          )
          .slice(0, 5)
      );
    }
    if (p.textSize === 'normal' || p.textSize === 'large') setTextSize(p.textSize);
    if (typeof p.voiceSpeed === 'number' && Number.isFinite(p.voiceSpeed)) {
      setVoiceSpeed(Math.min(1.35, Math.max(0.75, p.voiceSpeed)));
    }
    if (typeof p.reduceMotion === 'boolean') setReduceMotion(p.reduceMotion);
  }, []);

  // Pin / unpin favorite modes in All Modes directory (up to 4)
  const handleTogglePinMode = useCallback(
    (target: ModeId) => {
      setPinnedModes((prev) => {
        if (prev.includes(target)) {
          showToast(`Unpinned ${MODE_META[target].label}`);
          return prev.filter((m) => m !== target);
        }
        if (prev.length >= 4) {
          showToast('You can pin up to 4 favorite modes.');
          return prev;
        }
        showToast(`Pinned ${MODE_META[target].label}`);
        return [...prev, target];
      });
    },
    [showToast]
  );

  // Export a human-readable Life Journal (.txt keepsake)
  const handleExportJournal = useCallback(() => {
    const lines: string[] = [];
    const dateStr = todayDateKey();
    lines.push('PLAUS — Personal Life Journal');
    lines.push(`Exported: ${dateStr}`);
    if (nickname) lines.push(`Name: ${nickname}`);
    if (city) lines.push(`City: ${city}`);
    lines.push('');

    if (priorities.length > 0) {
      lines.push('== Today’s Tasks ==');
      priorities.forEach((p) => {
        lines.push(`[${p.done ? 'x' : ' '}] ${p.text}`);
      });
      lines.push('');
    }

    if (gratitudeList.length > 0) {
      lines.push('== Gratitude & Evening Reflections ==');
      gratitudeList.forEach((g) => {
        const day = g.createdAt ? g.createdAt.slice(0, 10) : '';
        lines.push(`- ${day ? `[${day}] ` : ''}${g.text}`);
      });
      lines.push('');
    }

    if (memories.length > 0) {
      lines.push('== Remembered Facts ==');
      memories.forEach((m) => {
        lines.push(`- (${m.category}) ${m.text}${m.followUpDate ? ` [Follow up: ${m.followUpDate}]` : ''}`);
      });
      lines.push('');
    }

    if (lovedPeople.length > 0) {
      lines.push('== People ==');
      lovedPeople.forEach((p) => {
        const bits = [
          p.relation,
          p.birthday ? `Birthday: ${p.birthday}` : '',
          p.lastContactedAt ? `Last talked: ${p.lastContactedAt.slice(0, 10)}` : '',
        ]
          .filter(Boolean)
          .join(' · ');
        lines.push(`- ${p.name}${bits ? ` (${bits})` : ''}`);
        if (p.favoriteThing) lines.push(`  Favorite: ${p.favoriteThing}`);
        if (p.allergies) lines.push(`  Allergies: ${p.allergies}`);
        if (p.notes) lines.push(`  Note: ${p.notes}`);
      });
      lines.push('');
    }

    if (chapters.length > 0) {
      lines.push('== Living Memoir Chapters ==');
      chapters.forEach((c) => {
        lines.push(`--- ${c.title} (${c.periodLabel || c.createdAt.slice(0, 10)}) ---`);
        lines.push(c.body);
        lines.push('');
      });
    }

    if (letters.length > 0) {
      lines.push('== Future Letters ==');
      letters.forEach((l) => {
        const dateLabel = l.unlockDate || l.unlockMoment || '';
        lines.push(`- ${l.title} (Unlock: ${dateLabel})`);
        if (l.sealed) {
          lines.push('  [Sealed — open inside PLAUS when the time comes]');
        } else {
          lines.push(`  ${l.messageText}`);
        }
      });
      lines.push('');
    }

    if (notes.length > 0) {
      lines.push('== Saved Notes ==');
      notes.forEach((n) => {
        lines.push(`- ${n.title}: ${n.body}`);
      });
      lines.push('');
    }

    if (bridgeSavedPhrases.length > 0) {
      lines.push('== Saved Bridge Phrases ==');
      bridgeSavedPhrases.forEach((ph) => {
        lines.push(`- ${ph.originalText} -> ${ph.translatedText}`);
      });
      lines.push('');
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PLAUS-Journal-${dateStr}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Life Journal downloaded.');
  }, [
    bridgeSavedPhrases,
    chapters,
    city,
    gratitudeList,
    letters,
    lovedPeople,
    memories,
    nickname,
    notes,
    priorities,
    showToast,
  ]);

  // Safe local reset (triggered only after inline 2-step confirmation inside Day -> Sync & You)
  const handleResetAllData = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem('plaus_human_turns_v1');
      window.localStorage.removeItem('plaus_custom_personas_v1');
    } catch {
      // Ignore storage errors
    }
    setCustomPersonas([]);
    stopWavPlayback();
    musicEngine.stop();
    musicEngine.stopLayers();
    setPlayingVibe(null);
    setIsMusicPlaying(false);
    setNickname('');
    setPronouns('');
    setCity('');
    setLanguage('auto');
    setPracticeLanguage(false);
    setFriendStyle('warm');
    setWorkStyle('confident');
    setNewsStyle('anchor');
    setCoachStyle('steady');
    setHeartStyle('tender');
    setHavenStyle('anchor');
    setCraftStyle('muse');
    setRootsStyle('bedtime');
    setStewardStyle('calm');
    setGroundStyle('steady');
    setHumanStyle('council');
    setLovedPeople([]);
    setMedicalCard({
      bloodType: '',
      allergies: '',
      medications: '',
      conditions: '',
      countryHint: '',
    });
    setVoiceDumps([]);
    setAdaptive(DEFAULT_ADAPTIVE_PROFILE);
    setHabits([]);
    setRuns([]);
    setSavedPlaces([]);
    setReminders([]);
    setPriorities([]);
    setGratitudeList([]);
    setCapsules([]);
    setLetters([]);
    setChapters([]);
    setMirrorEntries([]);
    setBridgeTurns([]);
    setBridgeSavedPhrases([]);
    setNotes([]);
    setSavedStories([]);
    setMemories([]);
    setAutoMemory(true);
    setMoodHistory([]);
    setArchive([]);
    setSyncCode('');
    setLastSyncedAt(null);
    setNewsLength('brief');
    setCalmMode(true);
    setLiveTranscript([]);
    setPinnedModes([]);
    setPinnedPersonalities([]);
    setTextSize('normal');
    setVoiceSpeed(1);
    setReduceMotion(false);
    setToneSenseEnabled(true);
    setToneReading(null);
    setLiveProsodyHint('');
    try {
      window.localStorage.removeItem('plaus_tone_sense_v1');
    } catch {
      // Ignore storage errors
    }
    setOnboarded(false);
    setWelcomeOpen(true);
    setNavTab('talk');
    showToast('Device data cleared.');
  }, [showToast]);

  // Quiet auto-memory extraction every 4 conversation turns when enabled
  useEffect(() => {
    if (!autoMemory) return;
    if (liveTranscript.length < 4) return;
    if (liveTranscript.length - lastExtractedCountRef.current < 4) return;
    lastExtractedCountRef.current = liveTranscript.length;

    fetch('/api/memories/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lines: liveTranscript.slice(-8).map((l) => ({ role: l.role, text: l.text })),
        existing: memoriesRef.current.map((m) => m.text),
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.memories) && data.memories.length > 0) {
          const added: MemoryFact[] = data.memories.map(
            (m: { text: string; category: MemoryCategory; followUpDate?: string }) => ({
              id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              text: m.text,
              category: m.category || 'preference',
              followUpDate: m.followUpDate,
              source: 'auto',
              createdAt: new Date().toISOString(),
            })
          );
          setMemories((prev) => {
            const existingNorm = new Set(prev.map((x) => x.text.trim().toLowerCase()));
            const unique = added.filter((x) => !existingNorm.has(x.text.trim().toLowerCase()));
            return [...unique, ...prev].slice(0, 120);
          });
          showToast(`Remembered: ${added[0].text}`);
        }
      })
      .catch(() => {});
  }, [autoMemory, liveTranscript, showToast]);

  // Global keyboard shortcuts (Cmd/Ctrl+K, 1/2/3 mode switch, Esc stop/close)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      if (e.key === 'Escape') {
        setPaletteOpen(false);
        setRitualKind(null);
        setBreathOpen(false);
        setCalmResetOpen(false);
        setThreadOpen(false);
        setCarWalkOpen(false);
        setModeDirOpen(false);
        setDeviceSheetOpen(false);
        setToolkitDrawerMobile(false);
        setWelcomeOpen(false);
        stopWavPlayback();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setModeDirOpen((o) => !o);
        return;
      }
      const shortcutKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-'];
      const keyIdx = shortcutKeys.indexOf(e.key);
      if (keyIdx !== -1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const nextMode = ALL_MODE_IDS[keyIdx];
        if (nextMode) {
          setNavTab('talk');
          setMode(nextMode);
          playModeShiftChime(
            nextMode === 'news' ? 'news' : nextMode === 'work' || nextMode === 'coach' ? 'work' : 'friend'
          );
          pushLiveContextRef.current(nextMode, friendStyleRef.current, workStyleRef.current);
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Handle shareable URL invite codes (?circle=HOME-24 or ?sync=PLS-XXXXX) on first load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const circleInvite = params.get('circle');
    const syncInvite = params.get('sync');
    if (circleInvite) {
      setNavTab('circles');
      fetch('/api/circles/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: circleInvite }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.circle) {
            setCircles((prev) =>
              prev.some((c) => c.id === data.circle.id) ? prev : [data.circle, ...prev]
            );
            showToast(`Joined ${data.circle.name}`);
          }
        })
        .catch(() => {});
    }
    if (syncInvite) {
      fetch(`/api/sync/${encodeURIComponent(syncInvite)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.payload) {
            applyRestoredPayload(data.payload);
            setSyncCode(data.code);
            setLastSyncedAt(data.updatedAt);
            showToast(`Synced with ${data.code}`);
          }
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Check existing mic permission once without prompting
  useEffect(() => {
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((status) => {
          setMicPermission(status.state);
          status.onchange = () => setMicPermission(status.state);
        })
        .catch(() => {});
    }
  }, []);

  // Load voices & circles from server + subscribe to live Circles WebSocket
  useEffect(() => {
    fetch('/api/voices')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.studio)) setStudioVoices(data.studio);
        if (Array.isArray(data.custom)) setCustomVoices(data.custom);
      })
      .catch(() => {});

    fetch('/api/circles')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.circles)) setCircles(data.circles);
      })
      .catch(() => {});

    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${window.location.host}/ws/circles`);
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'snapshot' && Array.isArray(msg.circles)) {
          setCircles(msg.circles);
        } else if (msg.type === 'circle_created' && msg.circle) {
          setCircles((prev) => [msg.circle, ...prev.filter((c) => c.id !== msg.circle.id)]);
        } else if (msg.type === 'message' && msg.circleId && msg.message) {
          setCircles((prev) =>
            prev.map((c) =>
              c.id === msg.circleId
                ? {
                    ...c,
                    members:
                      msg.message.author && !c.members.includes(msg.message.author)
                        ? [...c.members, msg.message.author]
                        : c.members,
                    messages: [...c.messages.filter((m) => m.id !== msg.message.id), msg.message],
                  }
                : c
            )
          );
          if (msg.message.kind === 'pulse') {
            playPulseChime();
            showToast(`${msg.message.author} sent a warmth pulse.`);
          }
        }
      } catch {
        // Ignore bad frame
      }
    };
    return () => ws.close();
  }, [showToast]);

  // Smooth music ducking whenever Plaus speaks
  useEffect(() => {
    musicEngine.setDucked(voiceState === 'speaking');
  }, [voiceState]);

  // Scroll transcript quietly to newest line
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [liveTranscript.length]);

  const activeMeta = MODE_META[mode];

  const activeVoiceLabel = useMemo(() => {
    const id = activeVoicesByMode[mode];
    if (!id || id === 'mode-default') return activeMeta.companionName;
    const custom = customVoices.find((v) => v.id === id);
    if (custom) return custom.name;
    const studio = studioVoices.find((v) => v.id === id);
    return studio?.displayName || activeMeta.companionName;
  }, [activeVoicesByMode, mode, activeMeta.companionName, customVoices, studioVoices]);

  // Synthesize studio WAV voice aloud (used for reminders, news digests, previews, Bridge)
  const speakTextAloud = useCallback(
    async (
      text: string,
      targetMode: ModeId = modeRef.current,
      targetVoiceId?: string,
      langOverride?: LanguageCode,
      playbackRate?: number,
      throwOnError = false
    ) => {
      const voiceId = targetVoiceId || activeVoicesRef.current[targetMode] || 'mode-default';
      setVoiceState('speaking');
      try {
        const res = await fetch('/api/speak', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            mode: targetMode,
            friendStyle: friendStyleRef.current,
            workStyle: workStyleRef.current,
            newsStyle: newsStyleRef.current,
            coachStyle: coachStyleRef.current,
            heartStyle: heartStyleRef.current,
            havenStyle: havenStyleRef.current,
            craftStyle: craftStyleRef.current,
            rootsStyle: rootsStyleRef.current,
            stewardStyle: stewardStyleRef.current,
            groundStyle: groundStyleRef.current,
            humanStyle: humanStyleRef.current,
            language: langOverride || languageRef.current,
            voiceProfileId: voiceId,
            emotion,
            fast: text.length > 700,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.audioBase64) {
          throw new Error(data.error || 'Voice playback unavailable.');
        }
        await playBase64Wav(
          data.audioBase64,
          data.mimeType || 'audio/wav',
          () => {
            setVoiceState((cur) => (cur === 'speaking' ? 'idle' : cur));
          },
          playbackRate ?? voiceSpeedRef.current
        );
      } catch (err) {
        setVoiceState('idle');
        if (throwOnError) throw err;
        setVoiceError(err instanceof Error ? err.message : 'Unable to speak right now.');
      }
    },
    [emotion]
  );

  // Trigger a spoken reminder cleanly (supports real Voice Postcard audio too!)
  const triggerReminder = useCallback(
    (r: Reminder) => {
      playReminderChime();
      setFiringReminder(r);
      if (r.postcardAudioUrl) {
        const audio = new Audio(r.postcardAudioUrl);
        postcardAudioRef.current = audio;
        audio.play().catch(() => {});
      } else {
        const script =
          r.spokenScript || `Hey, it's ${r.time}. Time to ${r.title.toLowerCase()}. Take a calm moment for yourself.`;
        speakTextAloud(script, r.mode, r.voiceProfileId).catch(() => {});
      }

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification(`Plaus · ${r.time}`, { body: r.title });
        } catch {
          // Notification may fail in sandbox iframe
        }
      }
    },
    [speakTextAloud]
  );

  // Second-by-second local clock for exact-minute spoken reminders (e.g. 15:00 pills!)
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = new Date();
      setCurrentTime(now);
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const dayOfWeek = now.getDay();

      setReminders((prev) => {
        let changed = false;
        const next = prev.map((r) => {
          if (!r.enabled || r.time !== hhmm || r.lastTriggeredDate === todayKey) return r;
          if (r.recurring === 'weekdays' && (dayOfWeek === 0 || dayOfWeek === 6)) return r;
          changed = true;
          // Trigger outside render commit
          window.setTimeout(() => triggerReminder(r), 50);
          return {
            ...r,
            lastTriggeredDate: todayKey,
            enabled: r.recurring === 'once' ? false : r.enabled,
          };
        });
        return changed ? next : prev;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [triggerReminder]);

  // Execute tool actions triggered mid-conversation by voice!
  const handleToolAction = useCallback(
    (action: ToolActionEvent) => {
      const p = action.payload || {};
      if (action.type === 'play_music') {
        const vibe = (String(p.vibe || 'midnight-vinyl') as MusicVibeId);
        const valid = MUSIC_VIBES.some((v) => v.id === vibe) ? vibe : 'midnight-vinyl';
        musicEngine.play(valid);
        setPlayingVibe(valid);
        setIsMusicPlaying(true);
        const label = MUSIC_VIBES.find((v) => v.id === valid)?.title || 'Chill music';
        showToast(`Playing ${label}`);
      } else if (action.type === 'stop_music') {
        musicEngine.pause();
        setIsMusicPlaying(false);
        showToast('Paused music');
      } else if (action.type === 'set_reminder') {
        const rawTime = String(p.time || '15:00').slice(0, 5);
        const rawTitle = String(p.title || 'Reminder').trim();
        const recRaw = String(p.recurring || 'daily');
        const recurring: 'daily' | 'weekdays' | 'once' =
          recRaw === 'once' || recRaw === 'weekdays' ? recRaw : 'daily';
        const rem: Reminder = {
          id: `rem_${Date.now()}`,
          title: rawTitle,
          time: rawTime,
          recurring,
          mode: modeRef.current,
          voiceProfileId: activeVoicesRef.current[modeRef.current] || 'mode-default',
          spokenScript:
            String(p.spokenScript || '') ||
            `Hey, it's ${rawTime}. Time to ${rawTitle.toLowerCase()}.`,
          enabled: true,
          createdAt: new Date().toISOString(),
        };
        setReminders((prev) => [rem, ...prev]);
        showToast(`Reminder set for ${rawTime}: ${rawTitle}`);
      } else if (action.type === 'switch_mode') {
        const nextMode = String(p.mode || 'friend') as ModeId;
        if (ALL_MODE_IDS.includes(nextMode)) {
          setMode(nextMode);
          playModeShiftChime(
            nextMode === 'news' ? 'news' : nextMode === 'work' || nextMode === 'coach' ? 'work' : 'friend'
          );
          showToast(`Switched to ${MODE_META[nextMode].label} mode`);
        }
      } else if (action.type === 'save_note') {
        const title = String(p.title || 'Voice Note');
        const body = String(p.body || '');
        if (body) {
          setNotes((prev) => [
            { id: `note_${Date.now()}`, title, body, mode: modeRef.current, createdAt: new Date().toISOString() },
            ...prev,
          ]);
          showToast(`Saved note: ${title}`);
        }
      } else if (action.type === 'calculate_expression') {
        const expr = String(p.expression || '');
        const result = String(p.result || '');
        if (result) {
          showToast(`${expr} = ${result}`);
        }
      } else if (action.type === 'post_circle_spark') {
        showToast('Shared your thought to your circle.');
      } else if (action.type === 'remember_fact') {
        const memText = String(p.text || '').trim();
        const rawCat = String(p.category || 'preference');
        const category = (['person', 'goal', 'date', 'preference', 'joke', 'care'].includes(rawCat)
          ? rawCat
          : 'preference') as MemoryCategory;
        if (memText) {
          const normalized = memText.toLowerCase();
          setMemories((prev) => {
            const existingIdx = prev.findIndex(
              (m) => m.text.trim().toLowerCase() === normalized
            );
            if (existingIdx >= 0) {
              const updated = [...prev];
              updated[existingIdx] = {
                ...updated[existingIdx],
                category,
                followUpDate:
                  typeof p.followUpDate === 'string'
                    ? p.followUpDate
                    : updated[existingIdx].followUpDate,
                checkInDone: false,
                createdAt: new Date().toISOString(),
              };
              return updated;
            }
            return [
              {
                id: `mem_${Date.now()}`,
                text: memText,
                category,
                followUpDate: typeof p.followUpDate === 'string' ? p.followUpDate : undefined,
                source: 'voice' as const,
                createdAt: new Date().toISOString(),
              },
              ...prev,
            ].slice(0, 120);
          });
          showToast(`Remembered: ${memText}`);
        }
      } else if (action.type === 'add_task') {
        const taskText = String(p.text || '').trim();
        if (taskText) {
          setPriorities((prev) => [
            { id: `p_${Date.now()}`, text: taskText, done: false, createdAt: new Date().toISOString() },
            ...prev,
          ]);
          showToast(`Added task: ${taskText}`);
        }
      } else if (action.type === 'log_mood') {
        const rawEmotion = String(p.emotion || 'calm').toLowerCase();
        const validEmotion = (
          ['calm', 'warm', 'joyful', 'reflective', 'anxious', 'tired', 'focused', 'curious', 'hopeful'].includes(rawEmotion)
            ? rawEmotion
            : 'calm'
        ) as EmotionState;
        const note = typeof p.note === 'string' && p.note.trim() ? p.note.trim() : undefined;
        setEmotion(validEmotion);
        setMoodHistory((prev) => [
          {
            id: `mood_${Date.now()}`,
            emotion: validEmotion,
            note,
            dateKey: todayDateKey(),
            timestamp: new Date().toISOString(),
          },
          ...prev,
        ].slice(0, 90));
        showToast(`Checked in as ${EMOTION_LABELS[validEmotion]}`);
      }
    },
    [showToast]
  );

  const stopLiveConversation = useCallback(() => {
    if (micRef.current) {
      micRef.current.stop();
      micRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.send(JSON.stringify({ type: 'stop' }));
        wsRef.current.close();
      } catch {
        // Ignore close errors
      }
      wsRef.current = null;
    }
    if (pcmQueueRef.current) {
      pcmQueueRef.current.clear();
    }
    stopWavPlayback();
    prosodyTrackerRef.current.reset();
    setLiveProsodyHint('');
    setVoiceState('idle');
  }, []);

  // Poll on-device vocal prosody gently during live hands-free listening
  useEffect(() => {
    if (voiceState !== 'listening' || !toneSenseEnabled) {
      prosodyTrackerRef.current.reset();
      if (voiceState !== 'listening') setLiveProsodyHint('');
      return;
    }
    const id = window.setInterval(() => {
      const mic = micRef.current;
      if (!mic) return;
      const stats = mic.getFrequencyStats();
      const cue = prosodyTrackerRef.current.pushSample(stats.energy, stats.highFreqRatio);
      if (cue) setLiveProsodyHint(cue.hint);
    }, 250);
    return () => window.clearInterval(id);
  }, [voiceState, toneSenseEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem('plaus_tone_sense_v1', String(toneSenseEnabled));
    } catch {
      // Ignore storage errors
    }
  }, [toneSenseEnabled]);

  // Start real-time full-duplex voice conversation (asks mic permission cleanly ONCE)
  const startLiveConversation = useCallback(async () => {
    unlockAudioEngine();
    setVoiceError('');
    setUsingTurnMode(false);
    setVoiceState('connecting');

    try {
      const mic = new MicCaptureStream();
      const pcmQueue = pcmQueueRef.current || new PcmPlaybackQueue();
      if (selectedSinkId && selectedSinkId !== 'default') {
        await pcmQueue.setOutputDevice(selectedSinkId).catch(() => {});
      }
      pcmQueueRef.current = pcmQueue;

      await mic.start((chunkBase64) => {
        const socket = wsRef.current;
        if (socket && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: 'audio', data: chunkBase64 }));
        }
      });
      micRef.current = mic;
      setMicPermission('granted');

      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const ws = new WebSocket(`${proto}://${window.location.host}/ws/live`);
      wsRef.current = ws;

      const sendStart = () => {
        if (ws.readyState !== WebSocket.OPEN) return;
        ws.send(
          JSON.stringify({
            type: 'start',
            mode: modeRef.current,
            friendStyle: friendStyleRef.current,
            workStyle: workStyleRef.current,
            newsStyle: newsStyleRef.current,
            coachStyle: coachStyleRef.current,
            heartStyle: heartStyleRef.current,
            havenStyle: havenStyleRef.current,
            craftStyle: craftStyleRef.current,
            rootsStyle: rootsStyleRef.current,
            stewardStyle: stewardStyleRef.current,
            groundStyle: groundStyleRef.current,
            humanStyle: humanStyleRef.current,
            adaptive: adaptiveRef.current,
            voiceProfileId: activeVoicesRef.current[modeRef.current],
            nickname,
            pronouns,
            city,
            language: languageRef.current,
            practiceLanguage: practiceRef.current,
            memories: memoriesRef.current.slice(0, 32).map((m) => ({
              text: m.text,
              category: m.category,
              followUpDate: m.followUpDate,
              createdAt: m.createdAt,
              lastCheckedInAt: m.lastCheckedInAt,
              checkInDone: m.checkInDone,
            })),
            people: lovedPeopleRef.current.slice(0, 10).map((person) => ({
              name: person.name,
              relation: person.relation,
              birthday: person.birthday,
              favoriteThing: person.favoriteThing,
              notes: person.notes,
            })),
            openTasks: prioritiesRef.current.filter((t) => !t.done).slice(0, 6).map((t) => t.text),
            recentMoods: moodHistoryRef.current
              .slice(0, 6)
              .map((m) => (m.note ? `${m.emotion} (${m.note})` : m.emotion)),
            localTime: new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit' }).format(
              new Date()
            ),
            newsLength,
            calmMode,
          })
        );
      };

      ws.onopen = sendStart;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'ready') {
            setVoiceState('listening');
          } else if (msg.type === 'audio' && msg.data) {
            setVoiceState('speaking');
            pcmQueue.enqueue(msg.data, () => {
              setVoiceState((cur) => (cur === 'speaking' && wsRef.current ? 'listening' : cur));
            });
          } else if (msg.type === 'interrupted') {
            pcmQueue.clear();
            setVoiceState('listening');
          } else if (msg.type === 'input_transcript' && msg.text) {
            hearingBufRef.current += msg.text;
            if (msg.emotion) setEmotion(msg.emotion as EmotionState);
            if (msg.toneReading) {
              setToneReading(msg.toneReading as ToneReading);
              setTonePulseKey((k) => k + 1);
            }
          } else if (msg.type === 'output_transcript' && msg.text) {
            speakingBufRef.current += msg.text;
          } else if (msg.type === 'turn_complete') {
            const heard = hearingBufRef.current.trim();
            const spoke = speakingBufRef.current.trim();
            hearingBufRef.current = '';
            speakingBufRef.current = '';
            if (heard || spoke) {
              setLiveTranscript((prev) => {
                const additions: ConversationLine[] = [];
                const ts = new Date().toISOString();
                if (heard) {
                  additions.push({
                    id: `u_${Date.now()}_${Math.random()}`,
                    role: 'user',
                    text: heard,
                    mode: modeRef.current,
                    voiceLabel: 'You',
                    timestamp: ts,
                  });
                }
                if (spoke) {
                  additions.push({
                    id: `a_${Date.now()}_${Math.random()}`,
                    role: 'companion',
                    text: spoke,
                    mode: modeRef.current,
                    voiceLabel: activeVoiceLabel,
                    timestamp: ts,
                  });
                }
                return [...prev.slice(-24), ...additions];
              });
            }
          } else if (msg.type === 'action' && msg.action) {
            handleToolAction(msg.action as ToolActionEvent);
          } else if (msg.type === 'error') {
            setVoiceError(msg.message || 'Live voice interrupted — switching to calm turn mode.');
            setUsingTurnMode(true);
            stopLiveConversation();
          }
        } catch {
          // Ignore malformed message
        }
      };

      ws.onerror = () => {
        setVoiceError('Live voice socket hit a snag. You can also type or ask below.');
        stopLiveConversation();
      };

      ws.onclose = () => {
        setVoiceState((cur) => (cur !== 'idle' ? 'idle' : cur));
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('denied') || msg.toLowerCase().includes('permission')) {
        setMicPermission('denied');
        setVoiceError('Microphone access was blocked. Allow it in your browser settings to talk hands-free.');
      } else {
        setVoiceError(msg || 'Could not start microphone.');
      }
      stopLiveConversation();
    }
  }, [activeVoiceLabel, calmMode, city, handleToolAction, newsLength, nickname, pronouns, selectedSinkId, stopLiveConversation]);

  // Send a typed message OR prompt button through live socket or studio turn engine
  const sendTurnMessage = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      unlockAudioEngine();
      setVoiceError('');
      setDraftText('');

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && !usingTurnMode) {
        setLiveTranscript((prev) => [
          ...prev.slice(-24),
          {
            id: `u_${Date.now()}`,
            role: 'user',
            text: clean,
            mode,
            voiceLabel: 'You',
            timestamp: new Date().toISOString(),
          },
        ]);
        wsRef.current.send(JSON.stringify({ type: 'text', text: clean }));
        return;
      }

      setLiveTranscript((prev) => [
        ...prev.slice(-24),
        {
          id: `u_${Date.now()}`,
          role: 'user',
          text: clean,
          mode,
          voiceLabel: 'You',
          timestamp: new Date().toISOString(),
        },
      ]);
      recordAdaptiveTurn(mode, clean);
      setVoiceState('thinking');

      try {
        const res = await fetch('/api/converse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: clean,
            mode,
            friendStyle: friendStyleRef.current,
            workStyle: workStyleRef.current,
            newsStyle: newsStyleRef.current,
            coachStyle: coachStyleRef.current,
            heartStyle: heartStyleRef.current,
            havenStyle: havenStyleRef.current,
            craftStyle: craftStyleRef.current,
            rootsStyle: rootsStyleRef.current,
            stewardStyle: stewardStyleRef.current,
            groundStyle: groundStyleRef.current,
            humanStyle: humanStyleRef.current,
            adaptive: adaptiveRef.current,
            voiceProfileId: activeVoicesByMode[mode] || 'mode-default',
            nickname,
            pronouns,
            city,
            language: languageRef.current,
            practiceLanguage: practiceRef.current,
            memories: memoriesRef.current.slice(0, 32).map((m) => ({
              text: m.text,
              category: m.category,
              followUpDate: m.followUpDate,
              createdAt: m.createdAt,
              lastCheckedInAt: m.lastCheckedInAt,
              checkInDone: m.checkInDone,
            })),
            people: lovedPeopleRef.current.slice(0, 10).map((person) => ({
              name: person.name,
              relation: person.relation,
              birthday: person.birthday,
              favoriteThing: person.favoriteThing,
              notes: person.notes,
            })),
            openTasks: prioritiesRef.current.filter((t) => !t.done).slice(0, 6).map((t) => t.text),
            recentMoods: moodHistoryRef.current
              .slice(0, 6)
              .map((m) => (m.note ? `${m.emotion} (${m.note})` : m.emotion)),
            localTime: new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit' }).format(
              new Date()
            ),
            newsLength,
            calmMode,
            history: liveTranscript.slice(-6).map((l) => ({ role: l.role, text: l.text })),
            speakReply: true,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not reach companion.');

        if (data.emotion) setEmotion(data.emotion as EmotionState);
        if (data.toneReading) {
          setToneReading(data.toneReading as ToneReading);
          setTonePulseKey((k) => k + 1);
        }
        if (Array.isArray(data.actions)) {
          data.actions.forEach((a: ToolActionEvent) => handleToolAction(a));
        }

        setLiveTranscript((prev) => [
          ...prev.slice(-24),
          {
            id: `a_${Date.now()}`,
            role: 'companion',
            text: data.replyText,
            mode,
            voiceLabel: data.voiceLabel || activeVoiceLabel,
            citations: data.citations || [],
            timestamp: new Date().toISOString(),
          },
        ]);

        if (data.audioBase64) {
          setVoiceState('speaking');
          await playBase64Wav(data.audioBase64, data.audioMimeType || 'audio/wav', () => {
            setVoiceState('idle');
          });
        } else {
          setVoiceState('idle');
        }
      } catch (err) {
        setVoiceState('idle');
        setVoiceError(err instanceof Error ? err.message : 'Something went wrong.');
      }
    },
    [
      activeVoiceLabel,
      activeVoicesByMode,
      calmMode,
      city,
      handleToolAction,
      liveTranscript,
      mode,
      newsLength,
      nickname,
      pronouns,
      recordAdaptiveTurn,
      usingTurnMode,
    ]
  );

  // Stop any quick dictation stream cleanly on unmount
  useEffect(() => {
    return () => {
      try {
        if (dictRecorderRef.current && dictRecorderRef.current.state !== 'inactive') {
          dictRecorderRef.current.stop();
        }
      } catch {
        // Ignore stop errors
      }
      dictStreamRef.current?.getTracks().forEach((t) => t.stop());
      dictStreamRef.current = null;
    };
  }, []);

  const sendVoiceTurn = useCallback(
    async (blob: Blob) => {
      unlockAudioEngine();
      setVoiceError('');
      setVoiceState('thinking');
      try {
        const audioBase64 = await fileToBase64(blob);
        const res = await fetch('/api/converse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64,
            audioMimeType: blob.type || 'audio/webm',
            mode: modeRef.current,
            friendStyle: friendStyleRef.current,
            workStyle: workStyleRef.current,
            newsStyle: newsStyleRef.current,
            coachStyle: coachStyleRef.current,
            heartStyle: heartStyleRef.current,
            havenStyle: havenStyleRef.current,
            craftStyle: craftStyleRef.current,
            rootsStyle: rootsStyleRef.current,
            stewardStyle: stewardStyleRef.current,
            groundStyle: groundStyleRef.current,
            humanStyle: humanStyleRef.current,
            adaptive: adaptiveRef.current,
            voiceProfileId: activeVoicesRef.current[modeRef.current] || 'mode-default',
            nickname,
            pronouns,
            city,
            language: languageRef.current,
            practiceLanguage: practiceRef.current,
            memories: memoriesRef.current.slice(0, 32).map((m) => ({
              text: m.text,
              category: m.category,
              followUpDate: m.followUpDate,
              createdAt: m.createdAt,
              lastCheckedInAt: m.lastCheckedInAt,
              checkInDone: m.checkInDone,
            })),
            people: lovedPeopleRef.current.slice(0, 10).map((person) => ({
              name: person.name,
              relation: person.relation,
              birthday: person.birthday,
              favoriteThing: person.favoriteThing,
              notes: person.notes,
            })),
            openTasks: prioritiesRef.current.filter((t) => !t.done).slice(0, 6).map((t) => t.text),
            recentMoods: moodHistoryRef.current
              .slice(0, 6)
              .map((m) => (m.note ? `${m.emotion} (${m.note})` : m.emotion)),
            localTime: new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit' }).format(
              new Date()
            ),
            newsLength,
            calmMode,
            history: liveTranscript.slice(-6).map((l) => ({ role: l.role, text: l.text })),
            speakReply: true,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not process voice message.');
        if (data.emotion) setEmotion(data.emotion as EmotionState);
        if (data.toneReading) {
          setToneReading(data.toneReading as ToneReading);
          setTonePulseKey((k) => k + 1);
        }
        if (Array.isArray(data.actions)) {
          data.actions.forEach((a: ToolActionEvent) => handleToolAction(a));
        }
        recordAdaptiveTurn(modeRef.current, data.userText || '');
        const ts = new Date().toISOString();
        setLiveTranscript((prev) => [
          ...prev.slice(-24),
          {
            id: `u_${Date.now()}`,
            role: 'user',
            text: data.userText || '(Voice message)',
            mode: modeRef.current,
            voiceLabel: 'You',
            timestamp: ts,
          },
          {
            id: `a_${Date.now() + 1}`,
            role: 'companion',
            text: data.replyText,
            mode: modeRef.current,
            voiceLabel: data.voiceLabel || activeVoiceLabel,
            citations: data.citations || [],
            timestamp: ts,
          },
        ]);
        if (data.audioBase64) {
          setVoiceState('speaking');
          await playBase64Wav(data.audioBase64, data.audioMimeType || 'audio/wav', () => {
            setVoiceState('idle');
          });
        } else {
          setVoiceState('idle');
        }
      } catch (err) {
        setVoiceState('idle');
        setVoiceError(err instanceof Error ? err.message : 'Unable to send voice note right now.');
      }
    },
    [activeVoiceLabel, calmMode, city, handleToolAction, liveTranscript, newsLength, nickname, pronouns, recordAdaptiveTurn]
  );

  const handleToggleDictation = useCallback(async () => {
    if (dictating) {
      if (dictRecorderRef.current && dictRecorderRef.current.state !== 'inactive') {
        dictRecorderRef.current.stop();
      }
      setDictating(false);
      return;
    }
    if (voiceState === 'listening' || voiceState === 'speaking' || voiceState === 'connecting') {
      stopLiveConversation();
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicPermission('granted');
      dictStreamRef.current = stream;
      dictChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      dictRecorderRef.current = recorder;
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) dictChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        dictStreamRef.current = null;
        const blob = new Blob(dictChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        dictChunksRef.current = [];
        if (blob.size > 200) {
          sendVoiceTurn(blob);
        }
      };
      recorder.start();
      setDictating(true);
      showToast('Recording voice turn — tap again to send.');
    } catch {
      setMicPermission('denied');
      setVoiceError('Microphone access is needed for quick voice messages.');
    }
  }, [dictating, sendVoiceTurn, showToast, stopLiveConversation, voiceState]);

  const handleSaveCurrentChat = useCallback(() => {
    if (liveTranscript.length === 0) return;
    const firstUser = liveTranscript.find((l) => l.role === 'user')?.text;
    const title = firstUser ? firstUser.slice(0, 48) : `${MODE_META[modeRef.current].label} talk`;
    setArchive((prev) => [
      {
        id: `arch_${Date.now()}`,
        title,
        mode: modeRef.current,
        lines: liveTranscript,
        savedAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    showToast('Saved conversation to History.');
  }, [liveTranscript, showToast]);

  const pushLiveContext = useCallback(
    (nextMode: ModeId, nextFriendStyle: FriendStyleId, nextWorkStyle: WorkStyleId) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'update_context',
            mode: nextMode,
            friendStyle: nextFriendStyle,
            workStyle: nextWorkStyle,
            newsStyle: newsStyleRef.current,
            coachStyle: coachStyleRef.current,
            heartStyle: heartStyleRef.current,
            havenStyle: havenStyleRef.current,
            craftStyle: craftStyleRef.current,
            rootsStyle: rootsStyleRef.current,
            stewardStyle: stewardStyleRef.current,
            groundStyle: groundStyleRef.current,
            humanStyle: humanStyleRef.current,
            adaptive: adaptiveRef.current,
            voiceProfileId: activeVoicesRef.current[nextMode],
            nickname,
            pronouns,
            city,
            language: languageRef.current,
            practiceLanguage: practiceRef.current,
            memories: memoriesRef.current.slice(0, 32).map((m) => ({
              text: m.text,
              category: m.category,
              followUpDate: m.followUpDate,
              createdAt: m.createdAt,
              lastCheckedInAt: m.lastCheckedInAt,
              checkInDone: m.checkInDone,
            })),
            people: lovedPeopleRef.current.slice(0, 10).map((person) => ({
              name: person.name,
              relation: person.relation,
              birthday: person.birthday,
              favoriteThing: person.favoriteThing,
              notes: person.notes,
            })),
            openTasks: prioritiesRef.current.filter((t) => !t.done).slice(0, 6).map((t) => t.text),
            recentMoods: moodHistoryRef.current
              .slice(0, 6)
              .map((m) => (m.note ? `${m.emotion} (${m.note})` : m.emotion)),
            localTime: new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit' }).format(
              new Date()
            ),
            newsLength,
            calmMode,
          })
        );
      }
    },
    [calmMode, city, newsLength, nickname, pronouns]
  );
  pushLiveContextRef.current = pushLiveContext;

  // Switch modes smoothly (even mid-conversation!)
  const handleSelectMode = useCallback(
    (nextMode: ModeId) => {
      if (nextMode === mode) return;
      setMode(nextMode);
      playModeShiftChime(
        nextMode === 'news' ? 'news' : nextMode === 'work' || nextMode === 'coach' ? 'work' : 'friend'
      );
      pushLiveContext(nextMode, friendStyleRef.current, workStyleRef.current);
    },
    [mode, pushLiveContext]
  );

  const handleSelectFriendStyle = useCallback(
    (nextStyle: FriendStyleId) => {
      setFriendStyle(nextStyle);
      const label = FRIEND_STYLES.find((s) => s.id === nextStyle)?.label || nextStyle;
      pushLiveContext(modeRef.current, nextStyle, workStyleRef.current);
      showToast(`Friend vibe set to ${label}`);
    },
    [pushLiveContext, showToast]
  );

  const handleSelectWorkStyle = useCallback(
    (nextStyle: WorkStyleId) => {
      setWorkStyle(nextStyle);
      const label = WORK_STYLES.find((s) => s.id === nextStyle)?.label || nextStyle;
      pushLiveContext(modeRef.current, friendStyleRef.current, nextStyle);
      showToast(`Work tone set to ${label}`);
    },
    [pushLiveContext, showToast]
  );

  const handleSelectNewsStyle = useCallback(
    (nextStyle: NewsStyleId) => {
      setNewsStyle(nextStyle);
      newsStyleRef.current = nextStyle;
      const label = NEWS_STYLES.find((s) => s.id === nextStyle)?.label || nextStyle;
      pushLiveContext(modeRef.current, friendStyleRef.current, workStyleRef.current);
      showToast(`News style set to ${label}`);
    },
    [pushLiveContext, showToast]
  );

  const handleSelectCoachStyle = useCallback(
    (nextStyle: CoachStyleId) => {
      setCoachStyle(nextStyle);
      coachStyleRef.current = nextStyle;
      const label = COACH_STYLES.find((s) => s.id === nextStyle)?.label || nextStyle;
      pushLiveContext(modeRef.current, friendStyleRef.current, workStyleRef.current);
      showToast(`Coach style set to ${label}`);
    },
    [pushLiveContext, showToast]
  );

  const handleSelectHeartStyle = useCallback(
    (nextStyle: HeartStyleId) => {
      setHeartStyle(nextStyle);
      heartStyleRef.current = nextStyle;
      const label = HEART_STYLES.find((s) => s.id === nextStyle)?.label || nextStyle;
      pushLiveContext(modeRef.current, friendStyleRef.current, workStyleRef.current);
      showToast(`Heart tone set to ${label}`);
    },
    [pushLiveContext, showToast]
  );

  const handleSelectHavenStyle = useCallback(
    (nextStyle: HavenStyleId) => {
      setHavenStyle(nextStyle);
      havenStyleRef.current = nextStyle;
      const label = HAVEN_STYLES.find((s) => s.id === nextStyle)?.label || nextStyle;
      pushLiveContext(modeRef.current, friendStyleRef.current, workStyleRef.current);
      showToast(`Haven tone set to ${label}`);
    },
    [pushLiveContext, showToast]
  );

  const handleSelectCraftStyle = useCallback(
    (nextStyle: CraftStyleId) => {
      setCraftStyle(nextStyle);
      craftStyleRef.current = nextStyle;
      const label = CRAFT_STYLES.find((s) => s.id === nextStyle)?.label || nextStyle;
      pushLiveContext(modeRef.current, friendStyleRef.current, workStyleRef.current);
      showToast(`Craft tone set to ${label}`);
    },
    [pushLiveContext, showToast]
  );

  const handleSelectRootsStyle = useCallback(
    (nextStyle: RootsStyleId) => {
      setRootsStyle(nextStyle);
      rootsStyleRef.current = nextStyle;
      const label = ROOTS_STYLES.find((s) => s.id === nextStyle)?.label || nextStyle;
      pushLiveContext(modeRef.current, friendStyleRef.current, workStyleRef.current);
      showToast(`Roots tone set to ${label}`);
    },
    [pushLiveContext, showToast]
  );

  const handleSelectStewardStyle = useCallback(
    (nextStyle: StewardStyleId) => {
      setStewardStyle(nextStyle);
      stewardStyleRef.current = nextStyle;
      const label = STEWARD_STYLES.find((s) => s.id === nextStyle)?.label || nextStyle;
      pushLiveContext(modeRef.current, friendStyleRef.current, workStyleRef.current);
      showToast(`Steward tone set to ${label}`);
    },
    [pushLiveContext, showToast]
  );

  const handleSelectGroundStyle = useCallback(
    (nextStyle: GroundStyleId) => {
      setGroundStyle(nextStyle);
      groundStyleRef.current = nextStyle;
      const label = GROUND_STYLES.find((s) => s.id === nextStyle)?.label || nextStyle;
      pushLiveContext(modeRef.current, friendStyleRef.current, workStyleRef.current);
      showToast(`Ground tone set to ${label}`);
    },
    [pushLiveContext, showToast]
  );

  const handleSelectHumanStyle = useCallback(
    (nextStyle: HumanStyleId) => {
      setHumanStyle(nextStyle);
      humanStyleRef.current = nextStyle;
      const label = HUMAN_STYLES.find((s) => s.id === nextStyle)?.label || nextStyle;
      pushLiveContext(modeRef.current, friendStyleRef.current, workStyleRef.current);
      showToast(`Human+ vibe set to ${label}`);
    },
    [pushLiveContext, showToast]
  );

  // Unified energy getter for the reactive 60fps canvas VoiceOrb
  const getOrbEnergy = useCallback(() => {
    const micE = micRef.current?.getEnergy() || 0;
    const spkE = pcmQueueRef.current?.getEnergy() || 0;
    const musE = musicEngine.getEnergy();
    return Math.max(micE, spkE, musE * 0.5);
  }, []);

  async function handleRequestMicOnly() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicPermission('granted');
      showToast('Microphone ready.');
    } catch {
      setMicPermission('denied');
    }
  }

  async function handleRequestTimeAlerts() {
    unlockAudioEngine();
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifPerm('unsupported');
      showToast('In-app spoken reminders enabled.');
      return;
    }
    const result = await Notification.requestPermission();
    setNotifPerm(result);
    showToast(
      result === 'granted'
        ? 'Time & spoken alerts enabled.'
        : 'In-app spoken reminders will still play while Plaus is open.'
    );
  }

  async function handleSendCircleMessage(
    circleId: string,
    text: string,
    kind: 'text' | 'pulse' | 'voice-spark' = 'text'
  ) {
    try {
      const res = await fetch(`/api/circles/${circleId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: nickname.trim() || 'You',
          text,
          kind,
          mood: emotion,
        }),
      });
      if (!res.ok) {
        showToast('Could not send message right now.');
      }
    } catch {
      showToast('Connection interrupted. Please try sending again.');
    }
  }

  function handleSendPulse(circleId: string) {
    playPulseChime();
    handleSendCircleMessage(circleId, 'Sent a quiet thinking-of-you pulse.', 'pulse');
  }

  async function handleCreateCircle(name: string, kind: 'family' | 'friends' | 'open', description: string) {
    try {
      const res = await fetch('/api/circles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, kind, description, creatorName: nickname.trim() || 'You' }),
      });
      if (res.ok) showToast(`Created ${name}`);
      else showToast('Could not create circle right now.');
    } catch {
      showToast('Connection interrupted. Could not create circle.');
    }
  }

  async function handleJoinByCode(code: string): Promise<boolean> {
    try {
      const res = await fetch('/api/circles/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      if (data.circle) {
        setCircles((prev) => (prev.some((c) => c.id === data.circle.id) ? prev : [data.circle, ...prev]));
        return true;
      }
      return false;
    } catch {
      showToast('Could not reach server to join circle.');
      return false;
    }
  }

  function handlePlayVibe(vibe: MusicVibeId) {
    unlockAudioEngine();
    if (playingVibe === vibe && isMusicPlaying) {
      musicEngine.pause();
      setIsMusicPlaying(false);
    } else {
      musicEngine.play(vibe);
      setPlayingVibe(vibe);
      setIsMusicPlaying(true);
    }
  }

  function handleToggleMusic() {
    if (!playingVibe) return;
    if (isMusicPlaying) {
      musicEngine.pause();
      setIsMusicPlaying(false);
    } else {
      musicEngine.play(playingVibe);
      setIsMusicPlaying(true);
    }
  }

  function handleVolumeChange(v: number) {
    setMusicVolume(v);
    musicEngine.setVolume(v);
  }

  function handleSleepTimer(mins: number | null) {
    setSleepMinutes(mins);
    musicEngine.setSleepTimer(mins);
    if (mins) showToast(`Music will fade gently in ${mins} min.`);
  }

  const activeStyleId =
    mode === 'friend'
      ? friendStyle
      : mode === 'work'
        ? workStyle
        : mode === 'news'
          ? newsStyle
          : mode === 'coach'
            ? coachStyle
            : mode === 'heart'
              ? heartStyle
              : mode === 'haven'
                ? havenStyle
                : mode === 'roots'
                  ? rootsStyle
                  : mode === 'steward'
                    ? stewardStyle
                    : mode === 'ground'
                      ? groundStyle
                      : mode === 'human'
                        ? humanStyle
                        : craftStyle;

  const livingPresence = useMemo(
    () =>
      getCompanionLivingState(
        mode,
        activeMeta.accentHex,
        toneReading,
        activeVoiceLabel !== activeMeta.companionName ? activeVoiceLabel : undefined,
        activeStyleId
      ),
    [
      mode,
      activeMeta.accentHex,
      activeMeta.companionName,
      toneReading,
      activeVoiceLabel,
      activeStyleId,
    ]
  );

  const orbLabel =
    voiceState === 'connecting'
      ? 'Connecting'
      : voiceState === 'listening'
        ? 'Listening'
        : voiceState === 'speaking'
          ? 'Speaking'
          : voiceState === 'thinking'
            ? 'Thinking'
            : 'Talk';

  const orbSublabel =
    voiceState === 'listening'
      ? livingPresence.listeningLine
      : voiceState === 'speaking'
        ? livingPresence.speakingLine
        : voiceState === 'connecting'
          ? 'Opening your live voice channel…'
          : voiceState === 'thinking'
            ? livingPresence.thinkingLine
            : livingPresence.whisper;

  const activeStyleLabel =
    mode === 'friend'
      ? FRIEND_STYLES.find((s) => s.id === friendStyle)?.label || 'Warm'
      : mode === 'work'
        ? WORK_STYLES.find((s) => s.id === workStyle)?.label || 'Confident'
        : mode === 'news'
          ? NEWS_STYLES.find((s) => s.id === newsStyle)?.label || 'Anchor'
          : mode === 'coach'
            ? COACH_STYLES.find((s) => s.id === coachStyle)?.label || 'Steady'
            : mode === 'heart'
              ? HEART_STYLES.find((s) => s.id === heartStyle)?.label || 'Tender'
              : mode === 'haven'
                ? HAVEN_STYLES.find((s) => s.id === havenStyle)?.label || 'Anchor'
                : mode === 'roots'
                  ? ROOTS_STYLES.find((s) => s.id === rootsStyle)?.label || 'Bedtime'
                  : mode === 'steward'
                    ? STEWARD_STYLES.find((s) => s.id === stewardStyle)?.label || 'Calm'
                    : mode === 'ground'
                      ? GROUND_STYLES.find((s) => s.id === groundStyle)?.label || 'Steady'
                      : mode === 'human'
                        ? HUMAN_STYLES.find((s) => s.id === humanStyle)?.label || 'Council'
                        : CRAFT_STYLES.find((s) => s.id === craftStyle)?.label || 'Muse';

  const activePersonalityPinId = `${mode}:${activeStyleId}`;
  const isCurrentPersonalityPinned = pinnedPersonalities.some(
    (pp) => pp.id === activePersonalityPinId
  );

  const handleTogglePinPersonality = useCallback(() => {
    const id = `${mode}:${activeStyleId}`;
    setPinnedPersonalities((prev) => {
      if (prev.some((pp) => pp.id === id)) {
        showToast(`Unpinned ${activeMeta.companionName} · ${activeStyleLabel}`);
        return prev.filter((pp) => pp.id !== id);
      }
      if (prev.length >= 5) {
        showToast('You can pin up to 5 favorite personalities.');
        return prev;
      }
      showToast(`Pinned ${activeMeta.companionName} · ${activeStyleLabel}`);
      return [...prev, { id, mode, styleId: activeStyleId, label: activeStyleLabel }];
    });
  }, [activeMeta.companionName, activeStyleId, activeStyleLabel, mode, showToast]);

  const handleJumpToPinnedPersonality = useCallback(
    (pp: PinnedPersonality) => {
      setNavTab('talk');
      handleSelectMode(pp.mode);
      if (pp.mode === 'friend') handleSelectFriendStyle(pp.styleId as FriendStyleId);
      else if (pp.mode === 'work') handleSelectWorkStyle(pp.styleId as WorkStyleId);
      else if (pp.mode === 'news') handleSelectNewsStyle(pp.styleId as NewsStyleId);
      else if (pp.mode === 'coach') handleSelectCoachStyle(pp.styleId as CoachStyleId);
      else if (pp.mode === 'heart') handleSelectHeartStyle(pp.styleId as HeartStyleId);
      else if (pp.mode === 'haven') handleSelectHavenStyle(pp.styleId as HavenStyleId);
      else if (pp.mode === 'craft') handleSelectCraftStyle(pp.styleId as CraftStyleId);
      else if (pp.mode === 'roots') handleSelectRootsStyle(pp.styleId as RootsStyleId);
      else if (pp.mode === 'steward') handleSelectStewardStyle(pp.styleId as StewardStyleId);
      else if (pp.mode === 'ground') handleSelectGroundStyle(pp.styleId as GroundStyleId);
      else if (pp.mode === 'human') handleSelectHumanStyle(pp.styleId as HumanStyleId);
    },
    [
      handleSelectCoachStyle,
      handleSelectCraftStyle,
      handleSelectFriendStyle,
      handleSelectGroundStyle,
      handleSelectHavenStyle,
      handleSelectHeartStyle,
      handleSelectHumanStyle,
      handleSelectMode,
      handleSelectNewsStyle,
      handleSelectRootsStyle,
      handleSelectStewardStyle,
      handleSelectWorkStyle,
    ]
  );

  const handleMarkMemoryCheckedIn = useCallback((id: string) => {
    const today = todayDateKey();
    setMemories((prev) =>
      prev.map((m) => (m.id === id ? { ...m, checkInDone: true, lastCheckedInAt: today } : m))
    );
  }, []);

  const gentleFollowUp = useMemo(
    () => findGentleFollowUp(memories, todayDateKey()),
    [memories]
  );

  const starterPrompts = getStarterPrompts(mode, activeStyleId);
  const currentVibeTitle = MUSIC_VIBES.find((v) => v.id === playingVibe)?.title;
  const lastTwoLines = liveTranscript.slice(-2);

  function renderActiveSuite(onAfterPrompt?: () => void) {
    const ask = (prompt: string) => {
      onAfterPrompt?.();
      sendTurnMessage(prompt);
    };

    if (mode === 'friend') {
      return (
        <FriendSuite
          friendStyle={friendStyle}
          onSelectStyle={handleSelectFriendStyle}
          currentEmotion={emotion}
          onSelectEmotion={setEmotion}
          playingVibe={playingVibe}
          isMusicPlaying={isMusicPlaying}
          musicVolume={musicVolume}
          onPlayVibe={handlePlayVibe}
          onToggleMusic={handleToggleMusic}
          onVolumeChange={handleVolumeChange}
          onSleepTimer={handleSleepTimer}
          sleepMinutes={sleepMinutes}
          gratitudeList={gratitudeList}
          onAddGratitude={(text) =>
            setGratitudeList((prev) => [
              { id: `g_${Date.now()}`, text, emotion, createdAt: new Date().toISOString() },
              ...prev,
            ])
          }
          capsules={capsules}
          onAddCapsule={(note, recipient) =>
            setCapsules((prev) => [
              { id: `cap_${Date.now()}`, note, recipient, createdAt: new Date().toISOString() },
              ...prev,
            ])
          }
          nickname={nickname}
          onSaveNickname={(n) => {
            setNickname(n);
            showToast(n ? `Saved. Nice to talk with you, ${n}.` : 'Nickname cleared.');
          }}
          onAskCompanion={ask}
          onSpeakText={(text) => speakTextAloud(text, 'friend')}
          onSendCircleSpark={(text) =>
            handleSendCircleMessage('family-hearth', text, 'voice-spark')
          }
          onOpenBedtimeRadio={() => setBedtimeOpen(true)}
        />
      );
    }

    if (mode === 'work') {
      return (
        <WorkSuite
          workStyle={workStyle}
          onSelectStyle={handleSelectWorkStyle}
          priorities={priorities}
          onAddPriority={(text) =>
            setPriorities((prev) => [
              { id: `p_${Date.now()}`, text, done: false, createdAt: new Date().toISOString() },
              ...prev,
            ])
          }
          onTogglePriority={(id) =>
            setPriorities((prev) =>
              prev.map((p) => (p.id === id ? { ...p, done: !p.done } : p))
            )
          }
          onDeletePriority={(id) => setPriorities((prev) => prev.filter((p) => p.id !== id))}
          notes={notes}
          onSaveNote={(title, body) => {
            setNotes((prev) => [
              { id: `n_${Date.now()}`, title, body, mode: 'work', createdAt: new Date().toISOString() },
              ...prev,
            ]);
            showToast('Saved note.');
          }}
          onQuickReminder={(title, time) => {
            setReminders((prev) => [
              {
                id: `rem_${Date.now()}`,
                title,
                time,
                recurring: 'daily',
                mode: 'work',
                voiceProfileId: activeVoicesByMode.work || 'mode-default',
                enabled: true,
                createdAt: new Date().toISOString(),
              },
              ...prev,
            ]);
            showToast(`Reminder set for ${time}`);
          }}
          onAskCompanion={ask}
          onSpeakText={(t) => speakTextAloud(t, 'work')}
          onOpenPhotoReader={(lens) => openPhotoReader(lens || 'plain')}
          onOpenWhisper={(sc) => openWhisper(sc || 'Difficult boss')}
        />
      );
    }

    if (mode === 'coach') {
      return (
        <CoachSuite
          coachStyle={coachStyle}
          onSelectStyle={handleSelectCoachStyle}
          habits={habits}
          onAddHabit={(label) => {
            setHabits((prev) => [
              { id: `hab_${Date.now()}`, label, streak: 0, createdAt: new Date().toISOString() },
              ...prev,
            ]);
            showToast(`Added habit: ${label}`);
          }}
          onToggleHabit={(id) => {
            const today = todayDateKey();
            setHabits((prev) =>
              prev.map((h) => {
                if (h.id !== id) return h;
                if (h.lastDoneDate === today) {
                  return { ...h, lastDoneDate: undefined, streak: Math.max(0, h.streak - 1) };
                }
                return { ...h, lastDoneDate: today, streak: h.streak + 1 };
              })
            );
          }}
          onDeleteHabit={(id) => setHabits((prev) => prev.filter((h) => h.id !== id))}
          runs={runs}
          onSaveRun={(run) => setRuns((prev) => [run, ...prev].slice(0, 60))}
          onSavePlace={(place) => {
            setSavedPlaces((prev) => [
              place,
              ...prev.filter((p) => p.name !== place.name),
            ].slice(0, 40));
            setNotes((prev) => [
              {
                id: `place_${Date.now()}`,
                title: `Place: ${place.name}`,
                body: `${place.address}${place.rating ? ` · ★ ${place.rating.toFixed(1)}` : ''}`,
                mode: 'coach',
                createdAt: new Date().toISOString(),
              },
              ...prev,
            ]);
          }}
          onAskCompanion={ask}
          onSpeakCue={(text) => {
            speakTextAloud(text, 'coach').catch(() => {});
          }}
          onPlayFocusMusic={() => {
            unlockAudioEngine();
            musicEngine.play('focus-lofi');
            setPlayingVibe('focus-lofi');
            setIsMusicPlaying(true);
          }}
          onSessionComplete={() => {
            playReminderChime();
            showToast('Focus session complete! Take a short breath.');
          }}
          onNotify={showToast}
          onShareToCircle={handleSendCircleMessage}
        />
      );
    }

    if (mode === 'heart') {
      return (
        <HeartSuite
          heartStyle={heartStyle}
          onSelectStyle={handleSelectHeartStyle}
          onAskCompanion={ask}
          onSpeakText={(t) => speakTextAloud(t, 'heart')}
          onSaveNote={(title, body) => {
            setNotes((prev) => [
              { id: `n_${Date.now()}`, title, body, mode: 'heart', createdAt: new Date().toISOString() },
              ...prev,
            ]);
            showToast('Saved to Day notes.');
          }}
          onSendFamilyPulse={() => {
            playPulseChime();
            handleSendCircleMessage('family-hearth', 'Sending a warm heart check-in.', 'pulse');
            showToast('Sent a warm pulse to Family.');
          }}
          people={lovedPeople}
        />
      );
    }

    if (mode === 'haven') {
      return (
        <HavenSuite
          havenStyle={havenStyle}
          onSelectStyle={handleSelectHavenStyle}
          onAskCompanion={ask}
          onSpeakText={(t) => speakTextAloud(t, 'haven')}
          onStartRain={() => {
            unlockAudioEngine();
            musicEngine.play('rainy-window');
            setPlayingVibe('rainy-window');
            setIsMusicPlaying(true);
            showToast('Playing rainy window.');
          }}
          onOpenBreath={() => setBreathOpen(true)}
          onSaveNote={(title, body) => {
            setNotes((prev) => [
              { id: `n_${Date.now()}`, title, body, mode: 'haven', createdAt: new Date().toISOString() },
              ...prev,
            ]);
            showToast('Saved reflection to Day notes.');
          }}
          onOpenBedtimeRadio={() => setBedtimeOpen(true)}
        />
      );
    }

    if (mode === 'craft') {
      return (
        <CraftSuite
          craftStyle={craftStyle}
          onSelectStyle={handleSelectCraftStyle}
          onAskCompanion={ask}
          onSpeakText={(t) => speakTextAloud(t, 'craft')}
          onSaveNote={(title, body) => {
            setNotes((prev) => [
              { id: `n_${Date.now()}`, title, body, mode: 'craft', createdAt: new Date().toISOString() },
              ...prev,
            ]);
            showToast('Saved draft to Day notes.');
          }}
        />
      );
    }

    if (mode === 'human') {
      return (
        <HumanPlusSuite
          humanStyle={humanStyle}
          onChangeStyle={handleSelectHumanStyle}
          memories={memories}
          nickname={nickname}
          onSpeakText={(t, m) => speakTextAloud(t, m)}
          onSaveNote={(title, body) => {
            setNotes((prev) => [
              { id: `n_${Date.now()}`, title, body, mode: 'human', createdAt: new Date().toISOString() },
              ...prev,
            ]);
            showToast('Saved roundtable takeaway to Day notes.');
          }}
          onSaveMemory={(text) => {
            setMemories((prev) => [
              {
                id: `mem_${Date.now()}`,
                text,
                category: 'goal',
                source: 'manual',
                createdAt: new Date().toISOString(),
              },
              ...prev,
            ]);
            showToast('Saved Human+ insight to memory.');
          }}
          onAskVoice={ask}
          people={lovedPeople}
          customPersonas={customPersonas}
          onOpenCustomPersonas={() => setPersonaCreatorOpen(true)}
          onStopSpeaking={() => stopWavPlayback()}
        />
      );
    }

    if (mode === 'roots') {
      return (
        <RootsSuite
          rootsStyle={rootsStyle}
          onChangeStyle={handleSelectRootsStyle}
          onSpeakText={(t) => speakTextAloud(t, 'roots')}
          onSaveNote={(title, body) => {
            setNotes((prev) => [
              { id: `n_${Date.now()}`, title, body, mode: 'roots', createdAt: new Date().toISOString() },
              ...prev,
            ]);
            showToast('Saved family story to Day notes.');
          }}
          onSaveMemory={(text) => {
            setMemories((prev) => [
              {
                id: `mem_${Date.now()}`,
                text,
                category: 'person',
                source: 'manual',
                createdAt: new Date().toISOString(),
              },
              ...prev,
            ]);
            showToast('Saved family memory.');
          }}
          onAskCompanion={ask}
          onOpenBedtimeRadio={() => setBedtimeOpen(true)}
        />
      );
    }

    if (mode === 'steward') {
      return (
        <StewardSuite
          stewardStyle={stewardStyle}
          onChangeStyle={handleSelectStewardStyle}
          onSpeakText={(t) => speakTextAloud(t, 'steward')}
          onSaveNote={(title, body) => {
            setNotes((prev) => [
              { id: `n_${Date.now()}`, title, body, mode: 'steward', createdAt: new Date().toISOString() },
              ...prev,
            ]);
            showToast('Saved money plan to Day notes.');
          }}
          onAskCompanion={ask}
          onOpenPhotoReader={(lens) => openPhotoReader(lens || 'bill')}
          onOpenWhisper={(sc) => openWhisper(sc || 'Medical / billing call')}
        />
      );
    }

    if (mode === 'ground') {
      return (
        <GroundSuite
          groundStyle={groundStyle}
          onChangeStyle={handleSelectGroundStyle}
          medicalCard={medicalCard}
          onUpdateMedicalCard={setMedicalCard}
          emergencyContacts={lovedPeople.filter((p) => p.isEmergencyContact)}
          onSpeakText={(t) => speakTextAloud(t, 'ground')}
          onSendEmergencyPulse={() => {
            playPulseChime();
            handleSendCircleMessage(
              'family-hearth',
              'Checking in from Ground — could use a quick call or text right now.',
              'pulse'
            );
            showToast('Sent urgent check-in pulse to Family.');
          }}
          onOpenPhotoReader={(lens) => openPhotoReader(lens || 'medicine')}
        />
      );
    }

    return (
      <NewsSuite
        newsStyle={newsStyle}
        onSelectStyle={handleSelectNewsStyle}
        newsLength={newsLength}
        onChangeLength={setNewsLength}
        calmMode={calmMode}
        onToggleCalm={() => setCalmMode((c) => !c)}
        onSpeakText={(t) => speakTextAloud(t, 'news')}
        onAskCompanion={ask}
        savedStories={savedStories}
        onToggleSaveStory={(story) =>
          setSavedStories((prev) =>
            prev.some((s) => s.headline === story.headline)
              ? prev.filter((s) => s.headline !== story.headline)
              : [story, ...prev]
          )
        }
      />
    );
  }

  return (
    <div className="h-dvh w-full flex flex-col overflow-hidden bg-[#0C0C0E] text-[#F5F2EC] relative">
      {/* Subtle full-bleed ambient mode backdrop */}
      {navTab === 'talk' && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <img
            src={activeMeta.ambientImage}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-[0.16] transition-opacity duration-700"
          />
          <div
            className="absolute inset-0 transition-all duration-1000 ease-out"
            style={{
              background: `radial-gradient(circle at 42% 40%, ${livingPresence.auraTint}${Math.round(
                Math.min(0.32, Math.max(0.12, livingPresence.auraOpacity)) * 255
              )
                .toString(16)
                .padStart(2, '0')} 0%, rgba(12,12,14,0.88) 54%, #0C0C0E 92%)`,
            }}
          />
        </div>
      )}

      {/* Offline readiness banner (shows only when disconnected) */}
      <OfflineBanner />

      {/* Clean 3-Zone Top Bar Contract — grows smoothly below Dynamic Island / notch / side insets */}
      <header className="relative z-30 min-h-[56px] lg:px-8 border-b border-white/[0.07] bg-[#0C0C0E]/88 backdrop-blur-md flex items-center justify-between gap-3 sm:gap-8 shrink-0 plaus-header-safe">
        <button
          type="button"
          onClick={() => setNavTab('talk')}
          className="flex items-center gap-2.5 min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] transition-transform"
        >
          <PlausLogo size={28} accentColor={activeMeta.accentHex} />
          <span className="font-display text-xl tracking-tight text-[#F5F2EC]">Plaus</span>
        </button>

        <nav className="hidden md:flex items-center gap-1 p-1 rounded-full bg-white/[0.03] border border-white/[0.06] text-sm font-medium">
          {(
            [
              { id: 'talk', label: 'Talk' },
              { id: 'bridge', label: 'Bridge' },
              { id: 'mirror', label: 'Mirror' },
              { id: 'circles', label: 'Circles' },
              { id: 'voices', label: 'Voices' },
              { id: 'day', label: 'Day' },
            ] as const
          ).map((item) => {
            const active = navTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setNavTab(item.id)}
                className={`px-3 lg:px-4 py-1.5 min-h-[36px] rounded-full flex items-center whitespace-nowrap shrink-0 transition-all cursor-pointer active:scale-[0.97] ${
                  active
                    ? 'bg-white/[0.11] text-[#F5F2EC] shadow-sm'
                    : 'text-[#9E978B] hover:text-[#F5F2EC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="hidden sm:flex">
            <PWAInstallButton compact />
          </div>
          <button
            type="button"
            onClick={() => setCarWalkOpen(true)}
            aria-label="Hands-free drive and walk mode"
            title="Hands-free drive & walk mode"
            className="min-h-[40px] min-w-[40px] rounded-full text-[#B4ADA1] hover:text-[#F5F2EC] bg-white/[0.04] border border-white/12 hover:bg-white/[0.09] active:scale-[0.96] flex items-center justify-center cursor-pointer transition-all"
          >
            <Car className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setRitualKind(new Date().getHours() >= 18 ? 'evening' : 'morning')}
            aria-label="Daily ritual"
            title={new Date().getHours() >= 18 ? 'Evening Wind-Down' : 'Morning Ritual'}
            className="min-h-[40px] min-w-[40px] rounded-full text-[#F5F2EC] bg-white/[0.04] border border-white/12 hover:bg-white/[0.09] active:scale-[0.96] flex items-center justify-center cursor-pointer transition-all"
          >
            {new Date().getHours() >= 18 ? (
              <Moon className="w-4 h-4 text-[#8AB4D8]" />
            ) : (
              <Sun className="w-4 h-4 text-[#E8A054]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Quick actions"
            title="Quick actions (⌘K)"
            className="min-h-[40px] min-w-[40px] rounded-full text-[#B4ADA1] hover:text-[#F5F2EC] bg-white/[0.04] border border-white/12 hover:bg-white/[0.09] active:scale-[0.96] flex items-center justify-center cursor-pointer transition-all"
          >
            <Command className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeviceSheetOpen(true)}
            aria-label="Audio and Bluetooth devices"
            className="px-3.5 py-2 min-h-[40px] min-w-[40px] justify-center rounded-full text-xs font-medium text-[#F5F2EC] bg-white/[0.04] border border-white/12 hover:bg-white/[0.09] hover:border-white/25 active:scale-[0.97] flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-all"
          >
            <Headphones className="w-4 h-4" />
            <span className="hidden sm:inline">{connectedBtName || 'Audio'}</span>
          </button>
        </div>
      </header>

      {/* Main Contained Viewport Area */}
      <main className="relative z-10 flex-1 min-h-0 overflow-hidden">
        {navTab === 'talk' && (
          <div className="h-full flex overflow-hidden">
            {/* Center Living Voice Stage */}
            <div className="flex-1 min-w-0 flex flex-col justify-between py-4 sm:p-6 lg:p-8 plaus-x-safe overflow-y-auto plaus-scroll">
              {/* Organized Chapter Mode Bar + All Modes Directory */}
              <div className="flex items-center justify-between gap-2 sm:gap-3">
                <div className="flex items-center gap-1 p-1 rounded-full bg-[#141418]/92 border border-white/[0.09] shadow-lg shadow-black/25 min-w-0">
                  <div className="flex items-center gap-0.5 sm:gap-1 plaus-hscroll">
                    {getModeGroup(mode).modes.map((m) => {
                      const meta = MODE_META[m];
                      const active = mode === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => handleSelectMode(m)}
                          className={`px-3 sm:px-4 py-1.5 min-h-[36px] rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.96] ${
                            active
                              ? 'text-[#0C0C0E] shadow-md'
                              : 'text-[#B4ADA1] hover:text-[#F5F2EC] hover:bg-white/[0.05]'
                          }`}
                          style={
                            active
                              ? { backgroundColor: meta.accentHex, boxShadow: `0 4px 18px -4px ${meta.accentHex}88` }
                              : undefined
                          }
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>
                  <span className="h-5 w-px bg-white/12 mx-0.5 shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setModeDirOpen(true)}
                    aria-label="Browse all 11 modes"
                    title="Browse all modes (G)"
                    className="px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-full text-xs font-medium text-[#B4ADA1] hover:text-[#F5F2EC] hover:bg-white/[0.08] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.96] transition-all"
                  >
                    <LayoutGrid className="w-3.5 h-3.5 text-[#E8A054]" />
                    <span className="hidden sm:inline">All modes</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setToolkitDrawerMobile(true)}
                    aria-label={`Open ${activeMeta.label} tools`}
                    className="lg:hidden min-h-[40px] min-w-[40px] px-3 sm:px-3.5 rounded-full bg-[#141418]/92 border border-white/12 hover:bg-white/[0.09] active:scale-[0.97] text-xs font-medium text-[#F5F2EC] flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" style={{ color: activeMeta.accentHex }} />
                    <span className="hidden sm:inline">Tools</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setToolkitOpenDesktop((o) => !o)}
                    aria-label={toolkitOpenDesktop ? 'Collapse mode panel' : 'Open mode panel'}
                    className="hidden lg:flex min-h-[40px] min-w-[40px] rounded-full bg-[#141418]/90 hover:bg-white/[0.1] border border-white/12 active:scale-[0.96] items-center justify-center text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer transition-all"
                  >
                    {toolkitOpenDesktop ? (
                      <ChevronRight className="w-4 h-4" />
                    ) : (
                      <ChevronLeft className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Centerpiece Voice Orb */}
              <div className="flex-1 flex flex-col items-center justify-center py-4">
                <div className="mb-2 flex items-center justify-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setNavTab('voices')}
                    className="text-xs text-[#9E978B] hover:text-[#F5F2EC] text-center transition-colors cursor-pointer inline-flex items-center gap-1.5 flex-wrap justify-center"
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors duration-700 ${
                        !reduceMotion && voiceState === 'idle' ? 'animate-pulse' : ''
                      }`}
                      style={{ backgroundColor: livingPresence.auraTint }}
                      aria-hidden="true"
                    />
                    <span className="text-[#F5F2EC] font-medium">{activeVoiceLabel}</span>
                    <span aria-hidden="true"> · </span>
                    <span style={{ color: activeMeta.accentHex }}>{activeStyleLabel}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="transition-all duration-500">{livingPresence.feeling}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleTogglePinPersonality}
                    aria-label={
                      isCurrentPersonalityPinned
                        ? 'Unpin this personality'
                        : 'Pin this personality to favorites'
                    }
                    title={
                      isCurrentPersonalityPinned
                        ? 'Pinned favorite (tap to unpin)'
                        : 'Pin favorite personality'
                    }
                    className={`p-1 rounded-full transition-colors cursor-pointer ${
                      isCurrentPersonalityPinned
                        ? 'text-[#E8A054] hover:text-[#F5F2EC]'
                        : 'text-[#7C766C] hover:text-[#F5F2EC]'
                    }`}
                  >
                    {isCurrentPersonalityPinned ? (
                      <BookmarkCheck className="w-3.5 h-3.5" />
                    ) : (
                      <Bookmark className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <VoiceOrb
                  accentHex={activeMeta.accentHex}
                  toneTint={livingPresence.auraTint}
                  tonePulseKey={tonePulseKey}
                  orbProfile={livingPresence.orbProfile}
                  reduceMotion={reduceMotion}
                  state={voiceState}
                  getEnergy={getOrbEnergy}
                  label={orbLabel}
                  sublabel={orbSublabel}
                  onClick={() => {
                    if (
                      voiceState === 'listening' ||
                      voiceState === 'speaking' ||
                      voiceState === 'connecting'
                    ) {
                      stopLiveConversation();
                    } else {
                      startLiveConversation();
                    }
                  }}
                />

                {toneSenseEnabled && (toneReading || liveProsodyHint) && (() => {
                  const activeToneLabel =
                    voiceState === 'listening' && liveProsodyHint
                      ? liveProsodyHint
                      : toneReading?.label || '';
                  if (!activeToneLabel) return null;
                  const dotColor =
                    toneReading?.needsCare || toneReading?.authenticity === 'distressed'
                      ? '#D96B52'
                      : toneReading?.authenticity === 'masked' || toneReading?.authenticity === 'mixed'
                        ? '#CFC4F7'
                        : toneReading?.authenticity === 'playful' ||
                            toneReading?.nuance === 'exaggerating' ||
                            toneReading?.nuance === 'playful' ||
                            toneReading?.nuance === 'sarcastic'
                          ? '#E8A054'
                          : toneReading?.nuance === 'vigorous' ||
                              toneReading?.nuance === 'proud' ||
                              toneReading?.nuance === 'happy'
                            ? '#79B89B'
                            : toneReading?.nuance === 'broken' ||
                                toneReading?.nuance === 'grieving' ||
                                toneReading?.nuance === 'lonely' ||
                                toneReading?.nuance === 'numb' ||
                                toneReading?.nuance === 'hurt'
                              ? '#D98A7A'
                              : toneReading?.nuance === 'angry' ||
                                  toneReading?.nuance === 'anxious' ||
                                  toneReading?.nuance === 'overwhelmed'
                                ? '#D96B52'
                                : '#9E978B';
                  return (
                    <div className="mt-2.5 flex flex-col items-center gap-1.5 animate-plaus-in">
                      <button
                        type="button"
                        onClick={() => {
                          setToneReading(null);
                          setLiveProsodyHint('');
                        }}
                        title={
                          voiceState === 'listening' && liveProsodyHint
                            ? 'Tap to hide live voice sense'
                            : toneReading?.vocalCues || 'Tap to dismiss'
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.07] text-[11px] text-[#C8C1B5] transition-colors cursor-pointer"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: dotColor }}
                        />
                        <span>{activeToneLabel}</span>
                      </button>
                      {toneReading?.needsCare && (
                        <p className="text-[11px] text-[#C8C1B5] text-center max-w-md leading-relaxed">
                          If things feel really heavy right now, you don’t have to carry it alone — call or text{' '}
                          <span className="text-[#F5F2EC] font-medium">988</span> (US/CA) or visit{' '}
                          <a
                            href="https://findahelpline.com"
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#F5F2EC] underline underline-offset-2"
                          >
                            findahelpline.com
                          </a>{' '}
                          anytime.
                        </p>
                      )}
                    </div>
                  );
                })()}

                {voiceError && (
                  <p className="mt-3 text-xs text-[#D96B52] text-center max-w-md">{voiceError}</p>
                )}

                {voiceState === 'idle' && lastTwoLines.length === 0 && (
                  <div className="mt-4 flex flex-col items-center gap-3 w-full max-w-xl px-2">
                    {gentleFollowUp && (
                      <div className="inline-flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-full bg-white/[0.035] border border-white/[0.09] text-[11px] text-[#C8C1B5] max-w-full animate-plaus-in">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: activeMeta.accentHex }}
                          aria-hidden="true"
                        />
                        <span className="text-[#9E978B] shrink-0">{gentleFollowUp.hintLabel}:</span>
                        <span className="text-[#F5F2EC] truncate max-w-[190px] sm:max-w-[260px]">
                          {gentleFollowUp.memory.text}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const memText = gentleFollowUp.memory.text;
                            handleMarkMemoryCheckedIn(gentleFollowUp.memory.id);
                            sendTurnMessage(`Check in with me naturally about: ${memText}`);
                          }}
                          className="px-2 py-0.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[#F5F2EC] font-medium shrink-0 cursor-pointer transition-colors"
                        >
                          Check in
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMarkMemoryCheckedIn(gentleFollowUp.memory.id)}
                          aria-label="Dismiss follow-up"
                          className="p-0.5 text-[#7C766C] hover:text-[#F5F2EC] shrink-0 cursor-pointer transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                    {pinnedPersonalities.length > 0 && (
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {pinnedPersonalities.map((pp) => {
                          const meta = MODE_META[pp.mode];
                          const isCurrent = pp.id === activePersonalityPinId;
                          return (
                            <button
                              key={pp.id}
                              type="button"
                              onClick={() => handleJumpToPinnedPersonality(pp)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] border transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'bg-white/[0.1] border-white/25 text-[#F5F2EC]'
                                  : 'bg-white/[0.025] hover:bg-white/[0.06] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
                              }`}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: meta?.accentHex || '#E8A054' }}
                              />
                              <span>
                                {meta?.companionName || pp.mode} · {pp.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      {starterPrompts.slice(0, 3).map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => sendTurnMessage(prompt)}
                          className="px-3 py-1.5 min-h-[34px] rounded-xl text-[11px] text-[#C8C1B5] hover:text-[#F5F2EC] bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] transition-colors cursor-pointer active:scale-[0.98]"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openPhotoReader('plain')}
                        className="px-3 py-1.5 rounded-full text-[11px] text-[#9E978B] hover:text-[#8AB4D8] hover:bg-white/[0.04] flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Camera className="w-3 h-3" /> Read a photo
                      </button>
                      <button
                        type="button"
                        onClick={() => openWhisper('Salary / raise talk')}
                        className="px-3 py-1.5 rounded-full text-[11px] text-[#9E978B] hover:text-[#79B89B] hover:bg-white/[0.04] flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Ear className="w-3 h-3" /> Call whisper
                      </button>
                      <button
                        type="button"
                        onClick={() => setBedtimeOpen(true)}
                        className="px-3 py-1.5 rounded-full text-[11px] text-[#9E978B] hover:text-[#CFC4F7] hover:bg-white/[0.04] flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Moon className="w-3 h-3" /> Bedtime radio
                      </button>
                      <button
                        type="button"
                        onClick={() => setCalmResetOpen(true)}
                        className="px-3 py-1.5 rounded-full text-[11px] text-[#9E978B] hover:text-[#79B89B] hover:bg-white/[0.04] flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Wind className="w-3 h-3" /> Steady minute
                      </button>
                    </div>
                  </div>
                )}

                {/* Whisper-quiet live transcript + Thread Drawer & Save chat */}
                {lastTwoLines.length > 0 && (
                  <div className="mt-6 w-full max-w-xl space-y-2.5 animate-plaus-in">
                    {lastTwoLines.map((line) => (
                      <div key={line.id} className="text-center">
                        <span className="text-[11px] text-[#7C766C]">{line.voiceLabel}</span>
                        <p
                          className={`text-sm leading-relaxed mt-0.5 plaus-selectable ${
                            line.role === 'companion' || line.role === 'assistant'
                              ? 'font-display text-[#F5F2EC]'
                              : 'text-[#B4ADA1]'
                          }`}
                        >
                          {line.text}
                        </p>
                      </div>
                    ))}
                    <div className="flex items-center justify-center gap-4 pt-1">
                      <button
                        type="button"
                        onClick={() => setThreadOpen(true)}
                        className="text-[11px] text-[#7C766C] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <MessageSquareText className="w-3 h-3" /> View thread ({liveTranscript.length})
                      </button>
                      {liveTranscript.length >= 2 && (
                        <button
                          type="button"
                          onClick={handleSaveCurrentChat}
                          className="text-[11px] text-[#7C766C] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <BookmarkPlus className="w-3 h-3" /> Save chat
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setCalmResetOpen(true)}
                        className="text-[11px] text-[#7C766C] hover:text-[#79B89B] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Wind className="w-3 h-3" /> Steady moment
                      </button>
                    </div>
                    <div ref={transcriptEndRef} />
                  </div>
                )}

                {/* Ambient Now Playing mini-bar */}
                {playingVibe && (
                  <div className="mt-5 px-4 py-2 rounded-full bg-[#141418]/90 border border-white/10 flex items-center gap-3">
                    <Music className="w-3.5 h-3.5 text-[#E8A054]" />
                    <span className="text-xs text-[#F5F2EC] whitespace-nowrap">
                      {currentVibeTitle}
                    </span>
                    <button
                      type="button"
                      onClick={handleToggleMusic}
                      aria-label={isMusicPlaying ? 'Pause music' : 'Play music'}
                      className="text-[#F5F2EC] hover:text-[#E8A054] cursor-pointer"
                    >
                      {isMusicPlaying ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        musicEngine.stop();
                        setPlayingVibe(null);
                        setIsMusicPlaying(false);
                      }}
                      aria-label="Stop music"
                      className="text-[#7C766C] hover:text-[#F5F2EC] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Quiet bottom message input for when you can't speak out loud */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendTurnMessage(draftText);
                }}
                className="w-full max-w-xl mx-auto flex items-center gap-2 pt-2"
              >
                <input
                  type="text"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder={
                    dictating
                      ? 'Listening — tap the red button to send…'
                      : `Message ${activeVoiceLabel} or ask for music, reminders, news…`
                  }
                  className="flex-1 min-h-[46px] px-4 rounded-full bg-[#141418]/90 border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-white/30"
                />
                <button
                  type="button"
                  disabled={voiceState === 'thinking'}
                  onClick={handleToggleDictation}
                  aria-label={dictating ? 'Stop recording and send' : 'Record quick voice message'}
                  title={dictating ? 'Stop & send voice message' : 'Quick voice message'}
                  className={`min-w-[46px] min-h-[46px] rounded-full flex items-center justify-center active:scale-[0.95] disabled:opacity-35 cursor-pointer shrink-0 transition-all border ${
                    dictating
                      ? 'bg-[#D96B52] border-[#D96B52] text-white animate-pulse'
                      : 'bg-[#141418]/90 border-white/12 text-[#B4ADA1] hover:text-[#F5F2EC] hover:bg-white/[0.09]'
                  }`}
                >
                  {dictating ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
                </button>
                <button
                  type="submit"
                  disabled={!draftText.trim() || voiceState === 'thinking'}
                  aria-label="Send message"
                  className="min-w-[46px] min-h-[46px] rounded-full flex items-center justify-center text-[#0C0C0E] hover:opacity-90 active:scale-[0.95] disabled:opacity-35 cursor-pointer shrink-0 transition-all shadow-md"
                  style={{ backgroundColor: activeMeta.accentHex }}
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Desktop Right-Side Mode Toolkit Dock */}
            {toolkitOpenDesktop && (
              <aside className="hidden lg:flex w-[390px] xl:w-[420px] shrink-0 flex-col border-l border-white/[0.08] bg-[#0F0F13]/92 backdrop-blur-md overflow-hidden">
                <div className="px-5 py-4 border-b border-white/[0.07] shrink-0 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-[#9E978B]">
                      {getModeGroup(mode).label}
                      <span aria-hidden="true"> · </span>
                      <span style={{ color: activeMeta.accentHex }}>{activeStyleLabel}</span>
                    </p>
                    <h2 className="font-display text-lg text-[#F5F2EC] mt-0.5">
                      {activeMeta.label} space
                    </h2>
                    <p className="text-[11px] text-[#9E978B] mt-0.5">{activeMeta.tagline}</p>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto plaus-scroll p-5">
                  {renderActiveSuite()}
                </div>
              </aside>
            )}
          </div>
        )}

        {navTab === 'bridge' && (
          <BridgeView
            turns={bridgeTurns}
            savedPhrases={bridgeSavedPhrases}
            onAddTurn={(t) => setBridgeTurns((prev) => [...prev.slice(-40), t])}
            onReplaceTurn={(updated) =>
              setBridgeTurns((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
            }
            onClearTurns={() => {
              setBridgeTurns([]);
              showToast('Cleared bridge conversation.');
            }}
            onToggleSavePhrase={(phrase) => {
              setBridgeSavedPhrases((prev) => {
                const exists = prev.find(
                  (p) =>
                    p.originalText === phrase.originalText &&
                    p.targetLang === phrase.targetLang
                );
                if (exists) {
                  showToast('Removed phrase from saved.');
                  return prev.filter((p) => p.id !== exists.id);
                }
                showToast('Saved phrase to Bridge phrasebook.');
                return [
                  {
                    ...phrase,
                    id: `bp_${Date.now()}`,
                    createdAt: new Date().toISOString(),
                  },
                  ...prev,
                ].slice(0, 60);
              });
            }}
            onRemoveSavedPhrase={(id) => {
              setBridgeSavedPhrases((prev) => prev.filter((p) => p.id !== id));
              showToast('Removed saved phrase.');
            }}
            onSpeakText={(text, lang, rate) =>
              speakTextAloud(text, 'friend', undefined, lang, rate ?? 1, true)
            }
            onNotify={showToast}
            onOpenPhotoReader={() => openPhotoReader('translate')}
          />
        )}

        {navTab === 'mirror' && (
          <MirrorView
            entries={mirrorEntries}
            memories={memories}
            moodHistory={moodHistory}
            nickname={nickname}
            onAddEntry={(entry) => setMirrorEntries((prev) => [entry, ...prev].slice(0, 60))}
            onDeleteEntry={(id) => setMirrorEntries((prev) => prev.filter((e) => e.id !== id))}
            onSaveMemory={(text) => {
              setMemories((prev) => [
                {
                  id: `mem_${Date.now()}`,
                  text,
                  category: 'goal',
                  source: 'manual',
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ]);
              showToast('Saved takeaway to memory.');
            }}
            onSpeakText={(t) => speakTextAloud(t, 'haven')}
            onSealLetterBack={(title, text) => {
              const unlock = new Date();
              unlock.setMonth(unlock.getMonth() + 6);
              const unlockDate = unlock.toISOString().slice(0, 10);
              setLetters((prev) => [
                {
                  id: `let_${Date.now()}`,
                  title,
                  recipient: nickname || 'Future Me',
                  unlockType: 'date',
                  unlockDate,
                  messageText: text,
                  sealed: true,
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ]);
              showToast(`Sealed in Day → Letters until ${unlockDate}.`);
            }}
          />
        )}

        {navTab === 'circles' && (
          <CirclesView
            circles={circles}
            userName={nickname || 'You'}
            onSendMessage={handleSendCircleMessage}
            onSendPulse={handleSendPulse}
            onCreateCircle={handleCreateCircle}
            onJoinByCode={handleJoinByCode}
            onSchedulePostcardReminder={(title, audioUrl, time) => {
              setReminders((prev) => [
                {
                  id: `rem_${Date.now()}`,
                  title,
                  time,
                  recurring: 'daily',
                  mode: 'friend',
                  voiceProfileId: 'mode-default',
                  postcardAudioUrl: audioUrl,
                  enabled: true,
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ]);
              showToast(`Scheduled voice postcard for ${time}`);
            }}
            onNotify={showToast}
          />
        )}

        {navTab === 'voices' && (
          <VoiceVaultView
            studioVoices={studioVoices}
            customVoices={customVoices}
            activeVoicesByMode={activeVoicesByMode}
            onSelectVoiceForMode={(m, voiceId) => {
              setActiveVoicesByMode((prev) => ({ ...prev, [m]: voiceId }));
              showToast(`Updated voice for ${MODE_META[m].label} mode.`);
            }}
            onVoiceCreated={(profile) => {
              setCustomVoices((prev) => [profile, ...prev]);
              setActiveVoicesByMode((prev) => ({ ...prev, friend: profile.id }));
            }}
            onVoiceDeleted={async (id) => {
              try {
                const res = await fetch(`/api/voices/${id}`, { method: 'DELETE' });
                if (!res.ok) {
                  showToast('Could not remove voice profile.');
                  return;
                }
                setCustomVoices((prev) => prev.filter((v) => v.id !== id));
                setActiveVoicesByMode((prev) => ({
                  friend: prev.friend === id ? 'mode-default' : prev.friend,
                  work: prev.work === id ? 'mode-default' : prev.work,
                  news: prev.news === id ? 'mode-default' : prev.news,
                  coach: prev.coach === id ? 'mode-default' : prev.coach,
                  heart: prev.heart === id ? 'mode-default' : prev.heart,
                  haven: prev.haven === id ? 'mode-default' : prev.haven,
                  craft: prev.craft === id ? 'mode-default' : prev.craft,
                  roots: prev.roots === id ? 'mode-default' : prev.roots,
                  steward: prev.steward === id ? 'mode-default' : prev.steward,
                  ground: prev.ground === id ? 'mode-default' : prev.ground,
                  human: prev.human === id ? 'mode-default' : prev.human,
                }));
              } catch {
                showToast('Connection interrupted. Could not remove voice profile.');
              }
            }}
            onPreviewSpeech={(text, m, voiceId) => speakTextAloud(text, m, voiceId)}
            onOpenCustomPersonas={() => setPersonaCreatorOpen(true)}
            customPersonasCount={customPersonas.length}
          />
        )}

        {navTab === 'day' && (
          <DayRhythmView
            currentTime={currentTime}
            notificationPermission={notifPerm}
            onRequestTimeAlerts={handleRequestTimeAlerts}
            reminders={reminders}
            customVoices={customVoices}
            onAddReminder={(r) => {
              setReminders((prev) => [
                { ...r, id: `rem_${Date.now()}`, createdAt: new Date().toISOString() },
                ...prev,
              ]);
              showToast(`Scheduled for ${r.time}`);
            }}
            onToggleReminder={(id) =>
              setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)))
            }
            onDeleteReminder={(id) => setReminders((prev) => prev.filter((r) => r.id !== id))}
            onTestReminder={triggerReminder}
            gratitudeList={gratitudeList}
            capsules={capsules}
            notes={notes}
            memories={memories}
            autoMemory={autoMemory}
            onToggleAutoMemory={() => setAutoMemory((v) => !v)}
            onAddMemory={(text, category, followUpDate) => {
              setMemories((prev) => [
                {
                  id: `mem_${Date.now()}`,
                  text,
                  category,
                  followUpDate,
                  source: 'manual',
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ]);
              showToast('Saved to memory.');
            }}
            onDeleteMemory={(id) => setMemories((prev) => prev.filter((m) => m.id !== id))}
            onMarkMemoryCheckedIn={handleMarkMemoryCheckedIn}
            moodHistory={moodHistory}
            onLogMood={(e) => {
              setEmotion(e);
              setMoodHistory((prev) => [
                {
                  id: `mood_${Date.now()}`,
                  emotion: e,
                  dateKey: todayDateKey(),
                  timestamp: new Date().toISOString(),
                },
                ...prev,
              ].slice(0, 120));
              showToast(`Logged today as ${EMOTION_LABELS[e]}.`);
            }}
            archive={archive}
            onDeleteArchive={(id) => setArchive((prev) => prev.filter((a) => a.id !== id))}
            onAskCompanion={(prompt) => {
              setNavTab('talk');
              sendTurnMessage(prompt);
            }}
            nickname={nickname}
            pronouns={pronouns}
            city={city}
            language={language}
            practiceLanguage={practiceLanguage}
            onUpdateProfile={(patch) => {
              if (patch.nickname !== undefined) setNickname(patch.nickname);
              if (patch.pronouns !== undefined) setPronouns(patch.pronouns);
              if (patch.city !== undefined) setCity(patch.city);
              if (patch.language !== undefined) {
                setLanguage(patch.language);
                languageRef.current = patch.language;
                pushLiveContext(modeRef.current, friendStyleRef.current, workStyleRef.current);
                showToast(`Language set to ${LANGUAGE_OPTIONS.find((l) => l.code === patch.language)?.label || patch.language}`);
              }
              if (patch.practiceLanguage !== undefined) {
                setPracticeLanguage(patch.practiceLanguage);
                practiceRef.current = patch.practiceLanguage;
                pushLiveContext(modeRef.current, friendStyleRef.current, workStyleRef.current);
              }
            }}
            adaptive={adaptive}
            onUpdateAdaptive={(patch) => {
              setAdaptive((prev) => {
                const next = { ...prev, ...patch };
                adaptiveRef.current = next;
                return next;
              });
              pushLiveContext(modeRef.current, friendStyleRef.current, workStyleRef.current);
            }}
            savedPlacesCount={savedPlaces.length}
            runsCount={runs.length}
            letters={letters}
            onAddLetter={(letter) => setLetters((prev) => [letter, ...prev])}
            onUnlockLetter={(id) =>
              setLetters((prev) =>
                prev.map((l) =>
                  l.id === id ? { ...l, sealed: false, openedAt: new Date().toISOString() } : l
                )
              )
            }
            onDeleteLetter={(id) => setLetters((prev) => prev.filter((l) => l.id !== id))}
            chapters={chapters}
            onAddChapter={(chapter) => setChapters((prev) => [chapter, ...prev])}
            onDeleteChapter={(id) => setChapters((prev) => prev.filter((c) => c.id !== id))}
            onSpeakText={(t) => speakTextAloud(t, 'haven')}
            onNotify={showToast}
            people={lovedPeople}
            onAddPerson={(person) => setLovedPeople((prev) => [person, ...prev])}
            onUpdatePerson={(id, patch) =>
              setLovedPeople((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)))
            }
            onDeletePerson={(id) => setLovedPeople((prev) => prev.filter((p) => p.id !== id))}
            dumps={voiceDumps}
            onAddDump={(entry) => setVoiceDumps((prev) => [entry, ...prev].slice(0, 40))}
            onApplyDump={(entry) => {
              if (entry.tasks.length > 0) {
                setPriorities((prev) => [
                  ...entry.tasks.map((text, idx) => ({
                    id: `p_${Date.now()}_${idx}`,
                    text,
                    done: false,
                    createdAt: new Date().toISOString(),
                  })),
                  ...prev,
                ]);
              }
              if (entry.memories.length > 0) {
                setMemories((prev) => [
                  ...entry.memories.map((text, idx) => ({
                    id: `mem_${Date.now()}_${idx}`,
                    text,
                    category: 'care' as MemoryCategory,
                    source: 'auto' as const,
                    createdAt: new Date().toISOString(),
                  })),
                  ...prev,
                ]);
              }
              if (entry.gratitude) {
                setGratitudeList((prev) => [
                  {
                    id: `g_${Date.now()}`,
                    text: entry.gratitude as string,
                    emotion: entry.mood,
                    createdAt: new Date().toISOString(),
                  },
                  ...prev,
                ]);
              }
              setMoodHistory((prev) => [
                {
                  id: `mood_${Date.now()}`,
                  emotion: entry.mood,
                  dateKey: todayDateKey(),
                  timestamp: new Date().toISOString(),
                },
                ...prev,
              ].slice(0, 120));
              showToast('Sorted into your tasks, memories, gratitude, and mood.');
            }}
            habits={habits}
            runs={runs}
            priorities={priorities}
            onAddPriority={(text) => {
              setPriorities((prev) => [
                {
                  id: `p_${Date.now()}`,
                  text,
                  done: false,
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ]);
              showToast('Task added.');
            }}
            onTogglePriority={(id) =>
              setPriorities((prev) =>
                prev.map((p) => (p.id === id ? { ...p, done: !p.done } : p))
              )
            }
            onDeletePriority={(id) =>
              setPriorities((prev) => prev.filter((p) => p.id !== id))
            }
            textSize={textSize}
            onChangeTextSize={(sz) => {
              setTextSize(sz);
              showToast(sz === 'large' ? 'Larger reading text on.' : 'Standard text size.');
            }}
            voiceSpeed={voiceSpeed}
            onChangeVoiceSpeed={setVoiceSpeed}
            reduceMotion={reduceMotion}
            onToggleReduceMotion={() => {
              setReduceMotion((v) => {
                showToast(!v ? 'Reduced motion on.' : 'Standard motion on.');
                return !v;
              });
            }}
            toneSenseEnabled={toneSenseEnabled}
            onToggleToneSense={() => {
              setToneSenseEnabled((v) => {
                if (v) {
                  setToneReading(null);
                  setLiveProsodyHint('');
                }
                showToast(!v ? 'Voice tone sense on.' : 'Voice tone sense quieted.');
                return !v;
              });
            }}
            onOpenWelcome={() => setWelcomeOpen(true)}
            onExportJournal={handleExportJournal}
            onResetAllData={handleResetAllData}
            savedPlaces={savedPlaces}
            onDraftHeartMessage={(person, reason) => {
              setNavTab('talk');
              handleSelectMode('heart');
              sendTurnMessage(
                `Help me write a warm, genuine short message to ${person.name} (${person.relation}). Context: ${reason}.${
                  person.favoriteThing ? ` Something they love: ${person.favoriteThing}.` : ''
                }`
              );
            }}
            onOpenBedtimeRadio={() => setBedtimeOpen(true)}
            onOpenWhisper={(sc) => openWhisper(sc)}
            onOpenPhotoReader={(lens) => openPhotoReader(lens)}
            syncCode={syncCode}
            lastSyncedAt={lastSyncedAt}
            onCreateSyncSpace={async () => {
              try {
                const res = await fetch('/api/sync/create', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ payload: buildPersistedPayload() }),
                });
                const data = await res.json();
                if (res.ok && data.code) {
                  setSyncCode(data.code);
                  setLastSyncedAt(data.updatedAt);
                  showToast(`Created Sync Code ${data.code}`);
                } else {
                  showToast(data.error || 'Could not create sync code.');
                }
              } catch {
                showToast('Connection interrupted. Could not create sync code.');
              }
            }}
            onPushSync={async () => {
              if (!syncCode) return;
              try {
                const res = await fetch(`/api/sync/${encodeURIComponent(syncCode)}/push`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ payload: buildPersistedPayload() }),
                });
                const data = await res.json();
                if (res.ok) {
                  setLastSyncedAt(data.updatedAt);
                  showToast('Synced across devices.');
                } else {
                  showToast(data.error || 'Could not push updates.');
                }
              } catch {
                showToast('Connection interrupted. Could not sync right now.');
              }
            }}
            onPullSync={async (code) => {
              try {
                const res = await fetch(`/api/sync/${encodeURIComponent(code)}`);
                const data = await res.json();
                if (!res.ok) {
                  showToast(data.error || 'Sync code not found.');
                  return;
                }
                applyRestoredPayload(data.payload || {});
                setSyncCode(data.code);
                setLastSyncedAt(data.updatedAt);
                showToast(`Pulled latest data from ${data.code}`);
              } catch {
                showToast('Connection interrupted. Could not pull sync data.');
              }
            }}
            onExportBackup={() => {
              const blob = new Blob([JSON.stringify(buildPersistedPayload(), null, 2)], {
                type: 'application/json',
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `plaus-backup-${todayDateKey()}.json`;
              a.click();
              URL.revokeObjectURL(url);
              showToast('Backup exported.');
            }}
            onImportBackup={(file) => {
              file
                .text()
                .then((text) => {
                  const parsed = JSON.parse(text) as Partial<LocalPersisted>;
                  applyRestoredPayload(parsed);
                  showToast('Backup restored.');
                })
                .catch(() => showToast('Invalid backup file.'));
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Navigation (grows safely above iPhone home indicator bar) */}
      <nav className="md:hidden relative z-30 border-t border-white/[0.08] bg-[#0C0C0E]/92 backdrop-blur-md grid grid-cols-6 items-center min-h-[60px] plaus-bottom-safe shrink-0">
        {(
          [
            { id: 'talk', label: 'Talk', Icon: Mic },
            { id: 'bridge', label: 'Bridge', Icon: Globe2 },
            { id: 'mirror', label: 'Mirror', Icon: Sparkles },
            { id: 'circles', label: 'Circles', Icon: Users },
            { id: 'voices', label: 'Voices', Icon: MessageCircle },
            { id: 'day', label: 'Day', Icon: CalendarClock },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = navTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setNavTab(id)}
              className="relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-[0.94] transition-transform"
              style={{ color: active ? activeMeta.accentHex : '#7C766C' }}
            >
              {active && (
                <span
                  className="absolute top-1.5 w-5 h-0.5 rounded-full"
                  style={{ backgroundColor: activeMeta.accentHex }}
                />
              )}
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[10px] font-medium truncate max-w-full">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Mode Toolkit Bottom Drawer */}
      {toolkitDrawerMobile && navTab === 'talk' && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end pt-safe"
          onClick={() => setToolkitDrawerMobile(false)}
        >
          <div
            className="w-full max-h-[85dvh] rounded-t-3xl bg-[#121216] border-t border-white/10 flex flex-col overflow-hidden animate-plaus-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.07] shrink-0">
              <div>
                <p className="text-[11px] text-[#9E978B]">
                  {getModeGroup(mode).label}
                  <span aria-hidden="true"> · </span>
                  <span style={{ color: activeMeta.accentHex }}>{activeStyleLabel}</span>
                </p>
                <h2 className="font-display text-lg text-[#F5F2EC] mt-0.5">{activeMeta.label} space</h2>
              </div>
              <button
                type="button"
                onClick={() => setToolkitDrawerMobile(false)}
                aria-label="Close tools"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-white/[0.05] hover:bg-white/[0.1] active:scale-[0.95] text-[#B4ADA1] cursor-pointer transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto plaus-scroll pt-5 plaus-sheet-safe">
              {renderActiveSuite(() => setToolkitDrawerMobile(false))}
            </div>
          </div>
        </div>
      )}

      {/* Bluetooth / Audio Devices Panel */}
      <DeviceSheet
        open={deviceSheetOpen}
        onClose={() => setDeviceSheetOpen(false)}
        micPermission={micPermission}
        onRequestMic={handleRequestMicOnly}
        selectedSinkId={selectedSinkId}
        onSelectSink={(id, label) => {
          setSelectedSinkId(id);
          setGlobalAudioSinkId(id);
          musicEngine.setOutputDevice(id).catch(() => {});
          pcmQueueRef.current?.setOutputDevice(id).catch(() => {});
          showToast(`Audio routed to ${label}`);
        }}
        connectedBluetoothName={connectedBtName}
        onBluetoothConnected={(name) => {
          setConnectedBtName(name);
          showToast(`Paired with ${name}`);
        }}
      />

      {/* Spoken Reminder Alert Overlay (e.g. 15:00 — Drink your pills) */}
      {firingReminder && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 pt-safe pb-safe">
          <div className="w-full max-w-md rounded-3xl bg-[#16161B] border border-[#E8A054]/40 p-7 text-center space-y-4 animate-plaus-in">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#E8A054]/20 flex items-center justify-center text-[#E8A054]">
              <Volume2 className="w-7 h-7" />
            </div>
            <p className="font-mono tabular-nums text-3xl text-[#F5F2EC]">{firingReminder.time}</p>
            <h2 className="font-display text-2xl text-[#F5F2EC]">{firingReminder.title}</h2>
            <p className="text-xs text-[#B4ADA1]">
              Speaking softly with your selected voice.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const soon = new Date(Date.now() + 10 * 60 * 1000);
                  const hhmm = `${String(soon.getHours()).padStart(2, '0')}:${String(soon.getMinutes()).padStart(2, '0')}`;
                  setReminders((prev) => [
                    ...prev,
                    {
                      ...firingReminder,
                      id: `snooze_${Date.now()}`,
                      time: hhmm,
                      recurring: 'once',
                      enabled: true,
                      lastTriggeredDate: undefined,
                    },
                  ]);
                  stopWavPlayback();
                  postcardAudioRef.current?.pause();
                  setFiringReminder(null);
                  showToast(`Snoozed until ${hhmm}`);
                }}
                className="px-5 py-2.5 min-h-[44px] rounded-full text-xs font-medium border border-white/15 text-[#F5F2EC] hover:bg-white/10 cursor-pointer"
              >
                Snooze 10m
              </button>
              <button
                type="button"
                onClick={() => {
                  stopWavPlayback();
                  postcardAudioRef.current?.pause();
                  setFiringReminder(null);
                }}
                className="px-6 py-2.5 min-h-[44px] rounded-full text-xs font-medium bg-[#E8A054] text-[#0C0C0E] hover:opacity-90 active:scale-[0.97] transition-all cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Morning & Evening Ritual Overlay */}
      <RitualOverlay
        kind={ritualKind}
        onClose={() => setRitualKind(null)}
        nickname={nickname}
        city={city}
        language={language}
        emotion={emotion}
        reminders={reminders}
        priorities={priorities}
        memories={memories}
        onSpeakText={(t, m) => speakTextAloud(t, m)}
        onStartAmbientMusic={(vibe, mins) => {
          unlockAudioEngine();
          musicEngine.play(vibe);
          setPlayingVibe(vibe);
          setIsMusicPlaying(true);
          if (mins) {
            setSleepMinutes(mins);
            musicEngine.setSleepTimer(mins);
          }
        }}
        onSaveGratitude={(text) => {
          setGratitudeList((prev) => [
            { id: `g_${Date.now()}`, text, emotion, createdAt: new Date().toISOString() },
            ...prev,
          ]);
          showToast('Saved reflection.');
        }}
        onAddTomorrowPriority={(text) => {
          setPriorities((prev) => [
            { id: `p_${Date.now()}`, text, done: false, createdAt: new Date().toISOString() },
            ...prev,
          ]);
          showToast('Queued for tomorrow.');
        }}
      />

      {/* Quick Actions Command Palette (Cmd/Ctrl + K) */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelectMode={handleSelectMode}
        onSelectNav={setNavTab}
        onSelectFriendStyle={handleSelectFriendStyle}
        onSelectWorkStyle={handleSelectWorkStyle}
        onSelectCoachStyle={handleSelectCoachStyle}
        onSelectNewsStyle={handleSelectNewsStyle}
        onSelectHeartStyle={handleSelectHeartStyle}
        onSelectHavenStyle={handleSelectHavenStyle}
        onSelectCraftStyle={handleSelectCraftStyle}
        onSelectRootsStyle={handleSelectRootsStyle}
        onSelectStewardStyle={handleSelectStewardStyle}
        onSelectGroundStyle={handleSelectGroundStyle}
        onSelectHumanStyle={handleSelectHumanStyle}
        onSelectLanguage={(code) => {
          setLanguage(code);
          languageRef.current = code;
          pushLiveContext(modeRef.current, friendStyleRef.current, workStyleRef.current);
          showToast(`Language: ${LANGUAGE_OPTIONS.find((l) => l.code === code)?.label || code}`);
        }}
        onStartRitual={(k) => setRitualKind(k)}
        onPlayMusic={handlePlayVibe}
        onOpenDevices={() => setDeviceSheetOpen(true)}
        onOpenBreath={() => setBreathOpen(true)}
        onOpenCalmReset={() => setCalmResetOpen(true)}
        onOpenCarWalk={() => setCarWalkOpen(true)}
        onOpenModeDirectory={() => setModeDirOpen(true)}
        onOpenPhotoReader={(lens) => openPhotoReader(lens)}
        onOpenWhisper={(sc) => openWhisper(sc)}
        onOpenBedtimeRadio={() => setBedtimeOpen(true)}
        onOpenCustomPersonas={() => setPersonaCreatorOpen(true)}
        memories={memories}
        notes={notes}
        people={lovedPeople}
        letters={letters}
        savedPhrases={bridgeSavedPhrases}
        archive={archive}
        pinnedPersonalities={pinnedPersonalities}
        onSelectPinnedPersonality={handleJumpToPinnedPersonality}
        onAskPrompt={(prompt) => {
          setNavTab('talk');
          sendTurnMessage(prompt);
        }}
      />

      {/* Organized All Modes Directory (4 Chapters + Pinned Favorites + Search) */}
      <ModeDirectoryModal
        open={modeDirOpen}
        activeMode={mode}
        pinnedModes={pinnedModes}
        onTogglePinMode={handleTogglePinMode}
        onSelectMode={(nextMode) => {
          setNavTab('talk');
          handleSelectMode(nextMode);
        }}
        onClose={() => setModeDirOpen(false)}
      />

      {/* One-time Calm Welcome Setup (also re-openable from Day -> Sync & You) */}
      <WelcomeModal
        open={welcomeOpen}
        initialNickname={nickname}
        initialCity={city}
        initialLanguage={language}
        onComplete={(profile) => {
          setNickname(profile.nickname);
          setCity(profile.city);
          setLanguage(profile.language);
          languageRef.current = profile.language;
          setOnboarded(true);
          setWelcomeOpen(false);
          pushLiveContext(modeRef.current, friendStyleRef.current, workStyleRef.current);
          showToast(profile.nickname ? `Welcome, ${profile.nickname}.` : 'Welcome to PLAUS.');
        }}
        onSkip={() => {
          setOnboarded(true);
          setWelcomeOpen(false);
        }}
      />

      {/* Steady Moment: 5-4-3-2-1 Grounding + Trusted Check-In */}
      <CalmResetModal
        open={calmResetOpen}
        onClose={() => setCalmResetOpen(false)}
        onSendCheckInPulse={(circleId) => {
          playPulseChime();
          handleSendCircleMessage(circleId, 'Checking in — taking a steady minute right now.', 'pulse');
          showToast(
            circleId === 'family-hearth' ? 'Sent a check-in pulse to Family.' : 'Sent a check-in pulse to Friends.'
          );
        }}
        onTalkSoftly={() => {
          setCalmResetOpen(false);
          setNavTab('talk');
          setMode('friend');
          setFriendStyle('latenight');
          friendStyleRef.current = 'latenight';
          setEmotion('calm');
          playModeShiftChime('friend');
          pushLiveContext('friend', 'latenight', workStyleRef.current);
          window.setTimeout(() => {
            startLiveConversation();
          }, 120);
        }}
      />

      {/* Full Conversation Thread Drawer */}
      <ThreadDrawer
        open={threadOpen}
        onClose={() => setThreadOpen(false)}
        lines={liveTranscript}
        onSpeak={(text, m) => speakTextAloud(text, m)}
        onSaveArchive={handleSaveCurrentChat}
        onClear={() => {
          setLiveTranscript([]);
          setToneReading(null);
          setLiveProsodyHint('');
          setThreadOpen(false);
          showToast('Cleared current session.');
        }}
        onNotify={showToast}
      />

      {/* Standalone Guided Breathing Modal */}
      {breathOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/78 backdrop-blur-md flex items-center justify-center p-4 pt-safe pb-safe"
          onClick={() => setBreathOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[#131318] border border-white/12 p-6 space-y-2 animate-plaus-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-[#F5F2EC]">Breathe</h2>
              <button
                type="button"
                onClick={() => setBreathOpen(false)}
                aria-label="Close breathing pacer"
                className="min-w-[40px] min-h-[40px] rounded-full bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-[#B4ADA1] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#9E978B]">Drop your shoulders and follow the circle.</p>
            <BreathingPacer accentHex={activeMeta.accentHex} />
          </div>
        </div>
      )}

      {/* Hands-Free Eyes-Free Drive & Walk Mode */}
      <CarWalkModal
        open={carWalkOpen}
        onClose={() => setCarWalkOpen(false)}
        mode={mode}
        onSelectMode={handleSelectMode}
        voiceState={voiceState}
        onToggleTalk={() => {
          if (voiceState === 'idle') {
            startLiveConversation();
          } else {
            stopLiveConversation();
          }
        }}
        lastLine={
          liveTranscript
            .slice()
            .reverse()
            .find((l) => l.role === 'companion')?.text || ''
        }
      />

      {/* Camera / Photo Reader */}
      <PhotoReaderModal
        open={photoReaderOpen}
        initialLens={photoReaderLens}
        onClose={() => setPhotoReaderOpen(false)}
        onSpeakText={(text, m) => speakTextAloud(text, m || 'work')}
        onSaveNote={(title, body, m) => {
          setNotes((prev) => [
            { id: `n_${Date.now()}`, title, body, mode: m || 'work', createdAt: new Date().toISOString() },
            ...prev,
          ]);
          showToast('Saved reading to Day notes.');
        }}
      />

      {/* Quiet Call Whisper Mode */}
      <CallWhisperModal
        open={whisperOpen}
        initialScenario={whisperScenario}
        onClose={() => setWhisperOpen(false)}
        onSpeakText={(text, m) => speakTextAloud(text, m || 'work')}
      />

      {/* Bedtime Story Radio */}
      <BedtimeRadioModal
        open={bedtimeOpen}
        defaultName={nickname}
        onClose={() => setBedtimeOpen(false)}
        onSpeakText={(text, m) => speakTextAloud(text, m || 'haven')}
        onStopSpeaking={() => stopWavPlayback()}
        onSaveNote={(title, body, m) => {
          setNotes((prev) => [
            { id: `n_${Date.now()}`, title, body, mode: m || 'haven', createdAt: new Date().toISOString() },
            ...prev,
          ]);
          showToast('Saved bedtime story to Day notes.');
        }}
      />

      {/* Custom Personality Creator */}
      <CustomPersonaModal
        open={personaCreatorOpen}
        personas={customPersonas}
        onClose={() => setPersonaCreatorOpen(false)}
        onSavePersona={(persona) => {
          setCustomPersonas((prev) => {
            const exists = prev.some((p) => p.id === persona.id);
            return exists
              ? prev.map((p) => (p.id === persona.id ? persona : p))
              : [persona, ...prev];
          });
          showToast(`Saved ${persona.name} — ready for Human+ roundtables.`);
        }}
        onDeletePersona={(id) => {
          setCustomPersonas((prev) => prev.filter((p) => p.id !== id));
          showToast('Removed custom personality.');
        }}
        onSpeakText={(text, m) => speakTextAloud(text, m || 'friend')}
      />

      {/* Quiet Toast Feedback */}
      {toastMsg && (
        <div
          className="fixed md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-[#1C1C22] border border-white/15 text-xs text-[#F5F2EC] shadow-xl animate-plaus-in max-w-[90vw] text-center"
          style={{ bottom: 'calc(4.75rem + env(safe-area-inset-bottom, 0px))' }}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
