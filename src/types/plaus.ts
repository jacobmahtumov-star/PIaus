export type ModeId =
  | 'friend'
  | 'work'
  | 'news'
  | 'coach'
  | 'heart'
  | 'haven'
  | 'craft'
  | 'roots'
  | 'steward'
  | 'ground'
  | 'human';

export type FriendStyleId =
  | 'warm'
  | 'funny'
  | 'serious'
  | 'hype'
  | 'latenight'
  | 'storyteller'
  | 'sarcastic'
  | 'gentle'
  | 'adventure'
  | 'grandparent'
  | 'curiosity';

export type WorkStyleId =
  | 'confident'
  | 'straightforward'
  | 'stubborn'
  | 'mentor'
  | 'architect'
  | 'closer'
  | 'skeptic'
  | 'founder'
  | 'diplomat'
  | 'negotiator'
  | 'plainspeak';

export type NewsStyleId =
  | 'anchor'
  | 'analyst'
  | 'brief'
  | 'optimist'
  | 'skeptic'
  | 'local';

export type CoachStyleId =
  | 'steady'
  | 'drill'
  | 'tutor'
  | 'zen'
  | 'chef'
  | 'polyglot'
  | 'runner'
  | 'scientist'
  | 'recovery'
  | 'pacer';

export type HeartStyleId =
  | 'tender'
  | 'honest'
  | 'romantic'
  | 'repair'
  | 'parent'
  | 'wingman'
  | 'poet'
  | 'boundary'
  | 'longdistance'
  | 'newparent';

export type HavenStyleId =
  | 'still'
  | 'listener'
  | 'grief'
  | 'anchor'
  | 'stoic'
  | 'nightwatch'
  | 'unburden'
  | 'dawn'
  | 'forgiveness'
  | 'outdoors';

export type CraftStyleId =
  | 'muse'
  | 'editor'
  | 'lyricist'
  | 'dreamer'
  | 'wanderer'
  | 'critic'
  | 'worldbuild'
  | 'minimal'
  | 'advocate'
  | 'director';

export type RootsStyleId =
  | 'bedtime'
  | 'elder'
  | 'patient'
  | 'legacy'
  | 'tradition'
  | 'playful';

export type StewardStyleId =
  | 'calm'
  | 'pragmatic'
  | 'negotiator'
  | 'builder'
  | 'frugal'
  | 'clear';

export type GroundStyleId =
  | 'steady'
  | 'direct'
  | 'soft'
  | 'medic'
  | 'breath'
  | 'anchor';

export type HumanStyleId =
  | 'council'
  | 'warmtable'
  | 'debate'
  | 'hypecrew'
  | 'fireside'
  | 'family';

export type NewsTimeframe = 'today' | 'yesterday' | 'week';

export type NavTab = 'talk' | 'bridge' | 'mirror' | 'circles' | 'voices' | 'day';

export type LanguageCode =
  | 'auto'
  | 'en'
  | 'es'
  | 'fr'
  | 'ar'
  | 'ru'
  | 'tr'
  | 'pt'
  | 'de'
  | 'hi'
  | 'ja'
  | 'ko'
  | 'zh'
  | 'sw'
  | 'yo'
  | 'ig'
  | 'ha'
  | 'it'
  | 'fa';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  native: string;
  ttsCode: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'auto', label: 'Auto (Multilingual)', native: 'Any language', ttsCode: 'en-US' },
  { code: 'en', label: 'English', native: 'English', ttsCode: 'en-US' },
  { code: 'es', label: 'Spanish', native: 'Español', ttsCode: 'es-ES' },
  { code: 'fr', label: 'French', native: 'Français', ttsCode: 'fr-FR' },
  { code: 'ar', label: 'Arabic', native: 'العربية', ttsCode: 'ar-XA' },
  { code: 'ru', label: 'Russian', native: 'Русский', ttsCode: 'ru-RU' },
  { code: 'tr', label: 'Turkish', native: 'Türkçe', ttsCode: 'tr-TR' },
  { code: 'pt', label: 'Portuguese', native: 'Português', ttsCode: 'pt-BR' },
  { code: 'de', label: 'German', native: 'Deutsch', ttsCode: 'de-DE' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', ttsCode: 'hi-IN' },
  { code: 'ja', label: 'Japanese', native: '日本語', ttsCode: 'ja-JP' },
  { code: 'ko', label: 'Korean', native: '한국어', ttsCode: 'ko-KR' },
  { code: 'zh', label: 'Mandarin', native: '中文', ttsCode: 'cmn-CN' },
  { code: 'sw', label: 'Swahili', native: 'Kiswahili', ttsCode: 'sw-KE' },
  { code: 'yo', label: 'Yoruba', native: 'Yorùbá', ttsCode: 'en-NG' },
  { code: 'ig', label: 'Igbo', native: 'Igbo', ttsCode: 'en-NG' },
  { code: 'ha', label: 'Hausa', native: 'Hausa', ttsCode: 'en-NG' },
  { code: 'it', label: 'Italian', native: 'Italiano', ttsCode: 'it-IT' },
  { code: 'fa', label: 'Persian', native: 'فارسی', ttsCode: 'fa-IR' },
];

export type EmotionState =
  | 'calm'
  | 'warm'
  | 'joyful'
  | 'reflective'
  | 'anxious'
  | 'tired'
  | 'focused'
  | 'curious'
  | 'hopeful';

export type ToneNuance =
  | 'broken'
  | 'grieving'
  | 'lonely'
  | 'numb'
  | 'overwhelmed'
  | 'anxious'
  | 'tired'
  | 'hurt'
  | 'angry'
  | 'sarcastic'
  | 'playful'
  | 'exaggerating'
  | 'vigorous'
  | 'proud'
  | 'happy'
  | 'warm'
  | 'hopeful'
  | 'steady';

export type ToneAuthenticity = 'genuine' | 'playful' | 'masked' | 'mixed' | 'distressed';

export type ToneEnergy = 'low' | 'steady' | 'high' | 'charged';

export interface ToneReading {
  emotion: EmotionState;
  nuance: ToneNuance;
  authenticity: ToneAuthenticity;
  energy: ToneEnergy;
  vocalCues: string;
  guidance: string;
  label: string;
  needsCare: boolean;
  source: 'audio' | 'text' | 'live';
}

export type MusicVibeId =
  | 'midnight-vinyl'
  | 'rainy-window'
  | 'sunday-coffee'
  | 'focus-lofi'
  | 'golden-walk'
  | 'warm-hearth';

export interface StyleOption<T extends string> {
  id: T;
  label: string;
  vibe: string;
  promptHint: string;
}

export const FRIEND_STYLES: StyleOption<FriendStyleId>[] = [
  { id: 'warm', label: 'Warm', vibe: 'Cozy & gentle', promptHint: 'Soft close friend energy' },
  { id: 'funny', label: 'Funny', vibe: 'Jokes & banter', promptHint: 'Witty, teasing, laughs easily' },
  { id: 'serious', label: 'Serious', vibe: 'Honest real talk', promptHint: 'Grounded, deep, zero fluff' },
  { id: 'hype', label: 'Hype', vibe: 'Big energy', promptHint: 'Your loudest loyal supporter' },
  { id: 'latenight', label: 'Late Night', vibe: '2 AM thoughts', promptHint: 'Slow, honest, poetic' },
  { id: 'storyteller', label: 'Stories', vibe: 'Wild tales', promptHint: 'Vivid, dramatic, playful' },
  { id: 'sarcastic', label: 'Dry Wit', vibe: 'Deadpan humor', promptHint: 'Sharp playful sarcasm with love' },
  { id: 'gentle', label: 'Soft', vibe: 'Zero pressure', promptHint: 'Quiet tea-and-blanket warmth' },
  { id: 'adventure', label: 'Spontaneous', vibe: 'Let’s go now', promptHint: 'Playful curiosity & bold ideas' },
  { id: 'grandparent', label: 'Elder', vibe: 'Long view', promptHint: 'Unhurried warmth & timeless perspective' },
  { id: 'curiosity', label: 'Rabbit Hole', vibe: 'Wild trivia', promptHint: 'Fascinating questions & late-night wonder' },
];

export const WORK_STYLES: StyleOption<WorkStyleId>[] = [
  { id: 'confident', label: 'Confident', vibe: 'Calm authority', promptHint: 'Executive clarity' },
  { id: 'straightforward', label: 'Blunt', vibe: 'Raw & direct', promptHint: 'No sugarcoating, real edge' },
  { id: 'stubborn', label: 'Stubborn', vibe: 'High standards', promptHint: 'Pushes back hard until solid' },
  { id: 'mentor', label: 'Mentor', vibe: 'Deep wisdom', promptHint: 'Unpacks complex ideas calmly' },
  { id: 'architect', label: 'Architect', vibe: 'Complex systems', promptHint: 'First-principles strategy' },
  { id: 'closer', label: 'Closer', vibe: 'Deals & action', promptHint: 'Fast leverage & scripts' },
  { id: 'skeptic', label: 'Skeptic', vibe: 'Stress-test', promptHint: 'Finds flaws before reality does' },
  { id: 'founder', label: 'Founder', vibe: 'Ship fast', promptHint: 'Scrappy leverage & revenue focus' },
  { id: 'diplomat', label: 'Diplomat', vibe: 'Calm politics', promptHint: 'Navigate tough teams gracefully' },
  { id: 'negotiator', label: 'Negotiator', vibe: 'Fair leverage', promptHint: 'Calm salary & contract scripts' },
  { id: 'plainspeak', label: 'Plain Talk', vibe: 'Zero jargon', promptHint: 'Turns dense terms into simple English' },
];

export const NEWS_STYLES: StyleOption<NewsStyleId>[] = [
  { id: 'anchor', label: 'Anchor', vibe: 'Classic desk', promptHint: 'Poised balanced broadcast' },
  { id: 'analyst', label: 'Analyst', vibe: 'Deep context', promptHint: 'Follows incentives & ripple effects' },
  { id: 'brief', label: 'Rapid', vibe: 'Fast bullets', promptHint: 'Pure essentials in seconds' },
  { id: 'optimist', label: 'Progress', vibe: 'Constructive lens', promptHint: 'Highlights solutions & breakthroughs' },
  { id: 'skeptic', label: 'Sharp', vibe: 'Follow facts', promptHint: 'Separates noise from proof' },
  { id: 'local', label: 'Street', vibe: 'Everyday impact', promptHint: 'How it hits wallets & daily life' },
];

export const COACH_STYLES: StyleOption<CoachStyleId>[] = [
  { id: 'steady', label: 'Steady', vibe: 'Daily habits', promptHint: 'Calm accountability & small wins' },
  { id: 'drill', label: 'Drill', vibe: 'No excuses', promptHint: 'High-energy athletic coach' },
  { id: 'tutor', label: 'Tutor', vibe: 'Learn fast', promptHint: 'Patient step-by-step teacher' },
  { id: 'zen', label: 'Zen', vibe: 'Sleep & calm', promptHint: 'Nervous-system & evening reset' },
  { id: 'chef', label: 'Chef', vibe: 'Kitchen help', promptHint: 'Fast healthy meals from your fridge' },
  { id: 'polyglot', label: 'Polyglot', vibe: 'Speak freely', promptHint: 'Natural language practice partner' },
  { id: 'runner', label: 'Pacer', vibe: 'Run & route', promptHint: 'Real-world running & outdoor pacing' },
  { id: 'scientist', label: 'Data', vibe: 'Evidence-based', promptHint: 'Sleep, strength & habit science' },
  { id: 'recovery', label: 'Recovery', vibe: 'Rest & heal', promptHint: 'Gentle mobility, stretching & patience' },
  { id: 'pacer', label: 'Cadence', vibe: 'Mid-run voice', promptHint: 'Short crisp breathing & form cues' },
];

export const HEART_STYLES: StyleOption<HeartStyleId>[] = [
  { id: 'tender', label: 'Tender', vibe: 'Soft & warm', promptHint: 'Gentle emotional care' },
  { id: 'honest', label: 'Real Talk', vibe: 'Kind clarity', promptHint: 'Clear-eyed relationship truth' },
  { id: 'romantic', label: 'Romantic', vibe: 'Poetry & spark', promptHint: 'Date ideas & heartfelt words' },
  { id: 'repair', label: 'Repair', vibe: 'Fix friction', promptHint: 'Apology & calm reconciliation' },
  { id: 'parent', label: 'Family', vibe: 'Home bonds', promptHint: 'Parents, siblings & generational grace' },
  { id: 'wingman', label: 'Bold', vibe: 'Dating confidence', promptHint: 'Warm playful charm & courage' },
  { id: 'poet', label: 'Letters', vibe: 'Deep phrasing', promptHint: 'Words that actually touch someone' },
  { id: 'boundary', label: 'Protect', vibe: 'Self-respect', promptHint: 'Kind firm boundaries without guilt' },
  { id: 'longdistance', label: 'Distance', vibe: 'Across miles', promptHint: 'Warm rituals across time zones' },
  { id: 'newparent', label: 'New Parent', vibe: '4 AM grace', promptHint: 'Gentle support with zero guilt' },
];

export const HAVEN_STYLES: StyleOption<HavenStyleId>[] = [
  { id: 'still', label: 'Still', vibe: 'Quiet room', promptHint: 'Slow, spacious, unhurried calm' },
  { id: 'listener', label: 'Hold Space', vibe: 'Just listen', promptHint: 'Zero rushing to fix it' },
  { id: 'grief', label: 'Loss', vibe: 'Gentle honor', promptHint: 'Tender presence for grief & missing someone' },
  { id: 'anchor', label: 'Grounded', vibe: 'Come back', promptHint: 'Brings spinning minds into the body' },
  { id: 'stoic', label: 'Steady', vibe: 'Timeless peace', promptHint: 'Quiet wisdom for hard seasons' },
  { id: 'nightwatch', label: '3 AM', vibe: 'Insomnia calm', promptHint: 'Soft company when sleep won’t come' },
  { id: 'unburden', label: 'Release', vibe: 'Let it out', promptHint: 'Unload heavy secrets & guilt gently' },
  { id: 'dawn', label: 'Begin Again', vibe: 'Quiet hope', promptHint: 'First light after exhausting chapters' },
  { id: 'forgiveness', label: 'Forgive', vibe: 'Set it down', promptHint: 'Release old resentment gently' },
  { id: 'outdoors', label: 'Fresh Air', vibe: 'Under trees', promptHint: 'Calm sensory presence outside' },
];

export const CRAFT_STYLES: StyleOption<CraftStyleId>[] = [
  { id: 'muse', label: 'Muse', vibe: 'Wild sparks', promptHint: 'Opens fresh creative doors' },
  { id: 'editor', label: 'Editor', vibe: 'Tighten prose', promptHint: 'Cuts fluff & sharpens voice' },
  { id: 'lyricist', label: 'Lyrics', vibe: 'Rhythm & soul', promptHint: 'Hooks, metaphors & verse flow' },
  { id: 'dreamer', label: 'Vision', vibe: 'Big futures', promptHint: 'Turns vague sparks into real plans' },
  { id: 'wanderer', label: 'Travel', vibe: 'See the world', promptHint: 'Hidden streets, food & itineraries' },
  { id: 'critic', label: 'Sharp Eye', vibe: 'Honest craft', promptHint: 'Elevates good work to unforgettable' },
  { id: 'worldbuild', label: 'Stories', vibe: 'Rich worlds', promptHint: 'Characters, tension & plot twists' },
  { id: 'minimal', label: 'Pure', vibe: 'Less is more', promptHint: 'Clean editorial simplicity' },
  { id: 'advocate', label: 'Counterview', vibe: 'Fair debate', promptHint: 'Stress-tests your point respectfully' },
  { id: 'director', label: 'Director', vibe: 'Visual eye', promptHint: 'Framing, pacing & cinematic mood' },
];

export const ROOTS_STYLES: StyleOption<RootsStyleId>[] = [
  { id: 'bedtime', label: 'Bedtime', vibe: 'Soft tales', promptHint: 'Calm spoken stories for kids & rest' },
  { id: 'elder', label: 'Elders', vibe: 'Keep stories', promptHint: 'Gentle life-history interview guide' },
  { id: 'patient', label: 'Homework', vibe: 'Step by step', promptHint: 'Kind, unhurried learning at any age' },
  { id: 'legacy', label: 'Family Lore', vibe: 'Generations', promptHint: 'Preserves recipes, sayings & memories' },
  { id: 'tradition', label: 'Rituals', vibe: 'Home warmth', promptHint: 'Meaningful dinners & holiday sparks' },
  { id: 'playful', label: 'Wonder', vibe: 'Curious kids', promptHint: 'Wholesome games & silly riddles' },
];

export const STEWARD_STYLES: StyleOption<StewardStyleId>[] = [
  { id: 'calm', label: 'Steady', vibe: 'Zero shame', promptHint: 'Gentle money clarity without judgment' },
  { id: 'pragmatic', label: 'Practical', vibe: 'Clear math', promptHint: 'Rent vs buy, budgets & real trade-offs' },
  { id: 'negotiator', label: 'Raise', vibe: 'Know worth', promptHint: 'Salary, fee & bill negotiation scripts' },
  { id: 'builder', label: 'Future', vibe: 'Compound calm', promptHint: 'Savings cushions & long-term goals' },
  { id: 'frugal', label: 'Trim', vibe: 'Find leaks', promptHint: 'Audit subscriptions & quiet spending' },
  { id: 'clear', label: 'Gut Check', vibe: 'Can I buy?', promptHint: 'Honest pause before big purchases' },
];

export const GROUND_STYLES: StyleOption<GroundStyleId>[] = [
  { id: 'steady', label: 'Steady', vibe: 'Low pulse', promptHint: 'One calm step at a time' },
  { id: 'direct', label: 'Clear', vibe: 'Urgent order', promptHint: 'Crisp short steps right now' },
  { id: 'soft', label: 'Gentle', vibe: 'Panic calm', promptHint: 'Slow reassuring grounding voice' },
  { id: 'medic', label: 'First Aid', vibe: 'Practical care', promptHint: 'Basic safe steps while calling help' },
  { id: 'breath', label: 'Breathe', vibe: 'Slow inhale', promptHint: 'Simple paced exhale guidance' },
  { id: 'anchor', label: 'Here Now', vibe: '5-4-3-2-1', promptHint: 'Brings spinning minds back to room' },
];

export const HUMAN_STYLES: StyleOption<HumanStyleId>[] = [
  { id: 'council', label: 'Council', vibe: 'Balanced table', promptHint: 'Different perspectives working together' },
  { id: 'warmtable', label: 'Warm Table', vibe: 'Kitchen talk', promptHint: 'Close trusted friends around tea' },
  { id: 'debate', label: 'Debate', vibe: 'Honest clash', promptHint: 'Strong contrasting views, deep respect' },
  { id: 'hypecrew', label: 'Corner Crew', vibe: 'All in', promptHint: 'Practical courage & loyal energy' },
  { id: 'fireside', label: 'Late Fire', vibe: 'Deep wisdom', promptHint: 'Slow reflections on big life turns' },
  { id: 'family', label: 'Home Circle', vibe: 'Generations', promptHint: 'Elder, partner & mentor voices mixed' },
];

export interface AdaptiveProfile {
  replyLength: 'short' | 'balanced' | 'deep';
  warmthLevel: number; // 0 (sharp/direct) .. 100 (warm/tender)
  humorLevel: number; // 0 (serious) .. 100 (playful)
  modeCounts: Partial<Record<ModeId, number>>;
  totalTurns: number;
  lastActiveHour?: number;
  learnedNotes: string[];
  autoAdapt: boolean;
}

export const DEFAULT_ADAPTIVE_PROFILE: AdaptiveProfile = {
  replyLength: 'balanced',
  warmthLevel: 68,
  humorLevel: 45,
  modeCounts: {},
  totalTurns: 0,
  learnedNotes: [],
  autoAdapt: true,
};

export interface HabitItem {
  id: string;
  label: string;
  streak: number;
  lastDoneDate?: string; // YYYY-MM-DD
  createdAt: string;
}

export interface RunSessionRecord {
  id: string;
  distanceKm: number;
  durationSec: number;
  paceLabel: string;
  dateLabel: string;
  routeName?: string;
}

export interface SavedPlaceItem {
  id: string;
  name: string;
  address: string;
  rating?: number;
  lat: number;
  lng: number;
  category: string;
}

export interface StudioVoice {
  id: string;
  displayName: string;
  gender: string;
  accent: string;
  description: string;
  warmth: string;
  bestFor: ModeId;
}

export interface CustomVoiceProfile {
  id: string;
  name: string;
  relationship: string;
  baseVoiceId: string;
  stylePrompt: string;
  cadenceNotes: string;
  warmthProfile: string;
  signaturePhrases: string[];
  sampleTranscript: string;
  sampleMimeType: string;
  hasSampleAudio: boolean;
  createdAt: string;
}

export interface SourceCitation {
  url: string;
  title?: string;
  domain?: string;
}

export interface ConversationLine {
  id: string;
  role: 'user' | 'companion' | 'assistant';
  text: string;
  mode: ModeId;
  voiceLabel: string;
  emotion?: EmotionState;
  timestamp: string;
  citations?: SourceCitation[];
}

export type MemoryCategory = 'person' | 'goal' | 'date' | 'preference' | 'joke' | 'care';

export interface MemoryFact {
  id: string;
  text: string;
  category: MemoryCategory;
  followUpDate?: string; // YYYY-MM-DD optional check-in date
  lastCheckedInAt?: string; // YYYY-MM-DD last time companion followed up
  checkInDone?: boolean;
  source?: 'auto' | 'manual' | 'voice';
  createdAt: string;
}

export interface PinnedPersonality {
  id: string; // `${mode}:${styleId}`
  mode: ModeId;
  styleId: string;
  label: string;
}

export interface MoodCheckIn {
  id: string;
  emotion: EmotionState;
  note?: string;
  dateKey: string; // YYYY-MM-DD
  timestamp: string;
}

export interface ConversationArchiveItem {
  id: string;
  title: string;
  mode: ModeId;
  lines: ConversationLine[];
  savedAt: string;
}

export interface Reminder {
  id: string;
  title: string;
  time: string; // HH:MM (24h)
  recurring: 'daily' | 'once' | 'weekdays';
  voiceProfileId: string; // 'mode-default' or custom voice id
  mode: ModeId;
  spokenScript?: string;
  postcardAudioUrl?: string;
  enabled: boolean;
  lastTriggeredDate?: string; // YYYY-MM-DD
  createdAt: string;
}

export type CircleGameKind = 'trivia' | 'story' | 'whoknows' | 'twotruths' | 'wyr';

export interface CircleMessage {
  id: string;
  author: string;
  kind: 'text' | 'voice-spark' | 'pulse' | 'reminder' | 'postcard' | 'game';
  text: string;
  mood?: EmotionState;
  timestamp: string;
  reminderTime?: string;
  durationSec?: number;
  hasAudio?: boolean;
  audioMimeType?: string;
  gameKind?: CircleGameKind;
  gameAnswer?: string;
}

export interface Circle {
  id: string;
  name: string;
  kind: 'family' | 'friends' | 'open';
  description: string;
  inviteCode: string;
  prompt?: string;
  members: string[];
  messages: CircleMessage[];
  createdAt: string;
}

export interface NewsStory {
  id: string;
  headline: string;
  summary: string;
  whyItMatters: string;
  topic: string;
  region: string;
  publishedHint: string;
  perspectives?: string;
  sourceName?: string;
  sources: SourceCitation[];
}

export interface GratitudeEntry {
  id: string;
  text: string;
  emotion: EmotionState;
  createdAt: string;
}

export interface MemoryCapsule {
  id: string;
  note: string;
  recipient: string;
  createdAt: string;
}

export interface FutureVoiceLetter {
  id: string;
  title: string;
  recipient: string;
  unlockType: 'date' | 'moment';
  unlockDate?: string; // YYYY-MM-DD
  unlockMoment?: string; // e.g. "Open when you miss me"
  messageText: string;
  audioDataUrl?: string; // local data:audio/... for real recorded voice
  durationSec?: number;
  sealed: boolean;
  openedAt?: string;
  createdAt: string;
}

export type BridgeContextMode = 'general' | 'medical' | 'travel' | 'family' | 'business';

export interface BridgeTurn {
  id: string;
  side: 'A' | 'B';
  sourceLang: LanguageCode;
  targetLang: LanguageCode;
  detectedLang?: string;
  originalText: string;
  translatedText: string;
  backTranslation?: string;
  toneNote?: string;
  pronunciation?: string;
  contextMode?: BridgeContextMode;
  isFallback?: boolean;
  timestamp: string;
}

export interface SavedBridgePhrase {
  id: string;
  sourceLang: LanguageCode;
  targetLang: LanguageCode;
  originalText: string;
  translatedText: string;
  pronunciation?: string;
  contextMode: BridgeContextMode;
  createdAt: string;
}

export interface MirrorEntry {
  id: string;
  mode: 'future5' | 'rehearse';
  topic: string;
  roleLabel: string;
  userPrompt: string;
  reply: string;
  keyTakeaway?: string;
  createdAt: string;
}

export interface MemoirChapter {
  id: string;
  title: string;
  periodLabel: string;
  body: string;
  highlightLine: string;
  statsSummary: string;
  createdAt: string;
}

export interface SafeWalkSession {
  active: boolean;
  destination: string;
  etaMinutes: number;
  startedAt: number;
  expiresAt: number;
  circleId: string;
  sharedRun: boolean;
}

export interface LovedPerson {
  id: string;
  name: string;
  relation: string;
  birthday?: string; // MM-DD or YYYY-MM-DD
  phone?: string;
  allergies?: string;
  favoriteThing?: string;
  notes?: string;
  lastContactedAt?: string; // YYYY-MM-DD
  isEmergencyContact?: boolean;
  createdAt: string;
}

export interface MedicalSafetyCard {
  bloodType: string;
  allergies: string;
  medications: string;
  conditions: string;
  countryHint: string;
}

export type SoundLayerId = 'rain' | 'hearth' | 'vinyl' | 'breeze';

export type SoundLayerMix = Record<SoundLayerId, number>;

export interface CustomPersona {
  id: string;
  name: string;
  role: string;
  baseMode: ModeId;
  tone: string;
  honesty: 'gentle' | 'balanced' | 'radical';
  focusRules: string;
  accentHex: string;
  createdAt: string;
}

export interface HumanSeat {
  id: string;
  mode: ModeId;
  styleId: string;
  name: string;
  role: string;
  accentHex: string;
  customPrompt?: string;
}

export interface HumanCouncilTurn {
  id: string;
  question: string;
  replies: Array<{
    seatId: string;
    speaker: string;
    mode: ModeId;
    styleLabel: string;
    accentHex: string;
    text: string;
  }>;
  synthesis: string;
  createdAt: string;
}

export interface VoiceDumpEntry {
  id: string;
  rawText: string;
  reflection: string;
  mood: EmotionState;
  tasks: string[];
  memories: string[];
  gratitude?: string;
  createdAt: string;
}

export interface PriorityTask {
  id: string;
  text: string;
  done: boolean;
  createdAt: string;
}

export interface ActionNote {
  id: string;
  title: string;
  body: string;
  mode: ModeId;
  createdAt: string;
}

export interface ToolActionEvent {
  type:
    | 'set_reminder'
    | 'play_music'
    | 'stop_music'
    | 'switch_mode'
    | 'add_task'
    | 'log_mood'
    | 'calculate_expression'
    | 'save_note'
    | 'post_circle_spark'
    | 'remember_fact';
  payload: Record<string, unknown>;
}

export interface RitualBriefing {
  kind: 'morning' | 'evening';
  greeting: string;
  weatherSummary?: string;
  topHeadlines?: Array<{ headline: string; sourceName: string }>;
  reflectionPrompt: string;
  encouragement: string;
  spokenScript: string;
  generatedAt: string;
}

export interface ModeMeta {
  id: ModeId;
  label: string;
  companionName: string;
  defaultVoiceId: string;
  accentHex: string;
  accentSoft: string;
  ambientImage: string;
  tagline: string;
  greeting: string;
}

export type ModeGroupId = 'core' | 'daily' | 'heart' | 'studio';

export interface ModeGroupMeta {
  id: ModeGroupId;
  label: string;
  subtitle: string;
  modes: ModeId[];
}

export const MODE_GROUPS: ModeGroupMeta[] = [
  {
    id: 'core',
    label: 'Core',
    subtitle: 'Everyday talk, multi-voice roundtable & sharp work',
    modes: ['friend', 'human', 'work'],
  },
  {
    id: 'daily',
    label: 'Daily',
    subtitle: 'Movement & maps, calm money & live world news',
    modes: ['coach', 'steward', 'news'],
  },
  {
    id: 'heart',
    label: 'Heart',
    subtitle: 'Love & repair, family roots & late-night calm',
    modes: ['heart', 'roots', 'haven'],
  },
  {
    id: 'studio',
    label: 'Create & Aid',
    subtitle: 'Creative writing & offline emergency help',
    modes: ['craft', 'ground'],
  },
];

export function getModeGroup(modeId: ModeId): ModeGroupMeta {
  return MODE_GROUPS.find((g) => g.modes.includes(modeId)) || MODE_GROUPS[0];
}

export const ALL_MODE_IDS: ModeId[] = MODE_GROUPS.flatMap((g) => g.modes);

export const MODE_META: Record<ModeId, ModeMeta> = {
  friend: {
    id: 'friend',
    label: 'Friend',
    companionName: 'Jules',
    defaultVoiceId: 'Puck',
    accentHex: '#E8A054',
    accentSoft: 'rgba(232, 160, 84, 0.16)',
    ambientImage: '/src/assets/images/plaus_friend_ambient_1797792598515.jpg',
    tagline: 'Warm, funny, honest — always in your corner',
    greeting: "Hey — I'm right here. What's really going on today?",
  },
  human: {
    id: 'human',
    label: 'Human+',
    companionName: 'The Circle',
    defaultVoiceId: 'Achird',
    accentHex: '#E3C37A',
    accentSoft: 'rgba(227, 195, 122, 0.16)',
    ambientImage: '/src/assets/images/plaus_friend_ambient_1797792598515.jpg',
    tagline: 'Multiple personalities & modes talking together at one table',
    greeting: 'Your circle is pulled up to the table. Bring the real question.',
  },
  work: {
    id: 'work',
    label: 'Work',
    companionName: 'Marcus',
    defaultVoiceId: 'Charon',
    accentHex: '#8AB4D8',
    accentSoft: 'rgba(138, 180, 216, 0.16)',
    ambientImage: '/src/assets/images/plaus_work_ambient_1797792596053.jpg',
    tagline: 'Sharp strategy, hard truths, real execution',
    greeting: 'Ready when you are. Hand me the hardest problem first.',
  },
  news: {
    id: 'news',
    label: 'News',
    companionName: 'Nadia',
    defaultVoiceId: 'Kore',
    accentHex: '#D96B52',
    accentSoft: 'rgba(217, 107, 82, 0.16)',
    ambientImage: '/src/assets/images/plaus_news_ambient_1797792599057.jpg',
    tagline: 'Verified live headlines — today, yesterday & beyond',
    greeting: "Live desk is open. Want today's headlines or yesterday around the world?",
  },
  coach: {
    id: 'coach',
    label: 'Coach',
    companionName: 'Sora',
    defaultVoiceId: 'Aoede',
    accentHex: '#79B89B',
    accentSoft: 'rgba(121, 184, 155, 0.16)',
    ambientImage: '/src/assets/images/coach_calm_1797795484276.jpg',
    tagline: 'Live run routes, places nearby, habits & focus',
    greeting: 'Steady pace. Ready to run, find a place, or build a habit?',
  },
  heart: {
    id: 'heart',
    label: 'Heart',
    companionName: 'Nora',
    defaultVoiceId: 'Zephyr',
    accentHex: '#D98A9E',
    accentSoft: 'rgba(217, 138, 158, 0.16)',
    ambientImage: '/src/assets/images/heart_ambient_1797840102809.jpg',
    tagline: 'Love, family repair, honest words & boundaries',
    greeting: "I'm listening carefully. Tell me who's on your heart right now.",
  },
  haven: {
    id: 'haven',
    label: 'Haven',
    companionName: 'Eli',
    defaultVoiceId: 'Fenrir',
    accentHex: '#9D8FD8',
    accentSoft: 'rgba(157, 143, 216, 0.16)',
    ambientImage: '/src/assets/images/haven_ambient_1797840103692.jpg',
    tagline: '3 AM quiet, grief, stillness & safe unloading',
    greeting: 'No rush, no noise, nothing to prove here. Take a breath.',
  },
  craft: {
    id: 'craft',
    label: 'Craft',
    companionName: 'Kai',
    defaultVoiceId: 'Orus',
    accentHex: '#D8B86A',
    accentSoft: 'rgba(216, 184, 106, 0.16)',
    ambientImage: '/src/assets/images/craft_ambient_1797840120028.jpg',
    tagline: 'Stories, lyrics, dream trips & creative sparks',
    greeting: 'What are we imagining, writing, or dreaming up tonight?',
  },
  roots: {
    id: 'roots',
    label: 'Roots',
    companionName: 'Amara',
    defaultVoiceId: 'Leda',
    accentHex: '#C99A72',
    accentSoft: 'rgba(201, 154, 114, 0.16)',
    ambientImage: '/src/assets/images/heart_ambient_1797840102809.jpg',
    tagline: 'Bedtime stories, homework help & keeping elders’ wisdom',
    greeting: 'Pull up a chair. Whose story or lesson are we holding today?',
  },
  steward: {
    id: 'steward',
    label: 'Steward',
    companionName: 'Devon',
    defaultVoiceId: 'Algieba',
    accentHex: '#6FB09C',
    accentSoft: 'rgba(111, 176, 156, 0.16)',
    ambientImage: '/src/assets/images/plaus_work_ambient_1797792596053.jpg',
    tagline: 'Calm money decisions, paycheck splits & negotiations',
    greeting: 'No shame, clear numbers. What decision are we weighing?',
  },
  ground: {
    id: 'ground',
    label: 'Ground',
    companionName: 'Maren',
    defaultVoiceId: 'Achernar',
    accentHex: '#D97B6C',
    accentSoft: 'rgba(217, 123, 108, 0.16)',
    ambientImage: '/src/assets/images/haven_ambient_1797840103692.jpg',
    tagline: 'One-tap panic calm, first-aid steps & safety card',
    greeting: 'I am right here with you. Breathe out slowly — tap what you need.',
  },
};

export const MUSIC_VIBES: Array<{
  id: MusicVibeId;
  title: string;
  subtitle: string;
  bestFor: string;
}> = [
  {
    id: 'midnight-vinyl',
    title: 'Midnight Vinyl',
    subtitle: 'Warm electric keys & soft crackle',
    bestFor: 'Late talks',
  },
  {
    id: 'rainy-window',
    title: 'Rainy Window',
    subtitle: 'Gentle rainfall & distant piano',
    bestFor: 'Unwinding',
  },
  {
    id: 'sunday-coffee',
    title: 'Sunday Coffee',
    subtitle: 'Sunlit acoustic chords & calm air',
    bestFor: 'Morning',
  },
  {
    id: 'focus-lofi',
    title: 'Quiet Desk',
    subtitle: 'Steady mellow pulse for deep flow',
    bestFor: 'Focus',
  },
  {
    id: 'golden-walk',
    title: 'Golden Walk',
    subtitle: 'Airy shimmer harmonics & breeze',
    bestFor: 'Breathing',
  },
  {
    id: 'warm-hearth',
    title: 'Warm Hearth',
    subtitle: 'Soft ember crackle & low strings',
    bestFor: 'Rest',
  },
];

export const EMOTION_LABELS: Record<EmotionState, string> = {
  calm: 'Calm',
  warm: 'Warm',
  joyful: 'Bright',
  reflective: 'Reflective',
  anxious: 'Tense',
  tired: 'Tired',
  focused: 'Focused',
  curious: 'Curious',
  hopeful: 'Hopeful',
};

export const MEMORY_CATEGORY_LABELS: Record<MemoryCategory, string> = {
  person: 'People',
  goal: 'Goals',
  date: 'Dates',
  preference: 'Preferences',
  joke: 'Inside Jokes',
  care: 'Care & Health',
};

const STYLE_STARTERS: Partial<Record<string, string[]>> = {
  'friend:funny': [
    'Make me laugh right now',
    'Roast my phone habits gently',
    'Give me a wild shower thought',
  ],
  'friend:latenight': [
    'I can’t sleep — sit with me',
    'Ask me an honest 2 AM question',
    'Play soft midnight vinyl',
  ],
  'friend:sarcastic': [
    'Narrate my Monday like a tragedy',
    'Give me dry wit on adulting',
    'Roast the phrase “let’s circle back”',
  ],
  'friend:grandparent': [
    'Put this hard week in long view',
    'Tell me a quiet story about patience',
    'Remind me what actually matters',
  ],
  'friend:curiosity': [
    'Drop a mind-bending ocean fact',
    'Tell me a weird history twist',
    'Give me a late-night rabbit hole',
  ],
  'work:straightforward': [
    'Cut the fluff from my week',
    'Tell me the hard truth about my plan',
    'What am I probably avoiding?',
  ],
  'work:negotiator': [
    'Help me ask for a higher raise',
    'Script a pushback on a late client',
    'How do I counter a lowball offer?',
  ],
  'work:architect': [
    'Find the real bottleneck in my plan',
    'Stress-test my rollout sequence',
    'Map second-order risks before I ship',
  ],
  'work:plainspeak': [
    'Translate this dense term simply',
    'Spot the catch in this contract line',
    'Explain it like I have 10 seconds',
  ],
  'coach:runner': [
    'Cue my pacing for an easy 5K',
    'Give me a crisp 3-min warm-up',
    'How do I recover after a long run?',
  ],
  'coach:chef': [
    'What can I cook in 15 minutes?',
    'Rescue eggs, rice, and veggies',
    'Give me a cozy high-protein bowl',
  ],
  'heart:repair': [
    'Write a zero-defensive apology',
    'Help me open a tense talk calmly',
    'What hurt underneath that argument?',
  ],
  'heart:boundary': [
    'Help me say no without guilt',
    'Set a calm boundary with family',
    'Short script to protect my weekend',
  ],
  'haven:grief': [
    'Sit with me while I miss someone',
    'Help me honor a hard memory softly',
    'No fixing — just stay here quietly',
  ],
  'haven:nightwatch': [
    'Quiet my looping 3 AM thoughts',
    'Play rainy window and talk softly',
    'Help me put tomorrow down',
  ],
  'craft:lyrics': [
    'Give me a fresh 8-line song hook',
    'Write about leaving without saying bye',
    'Sharpen a verse that feels flat',
  ],
  'craft:wanderer': [
    'Sketch a soulful 24 hours in Lisbon',
    'Plan a quiet coffee-and-train day',
    'Give me a slow weekend escape vibe',
  ],
  'roots:elder': [
    '6 questions to ask my grandparent',
    'Help me capture a family recipe story',
    'Warm prompt for Sunday dinner',
  ],
  'steward:negotiator': [
    'Script asking to lower my rent',
    'Help me negotiate a medical bill',
    'How should I quote a higher fee?',
  ],
  'ground:anchor': [
    'Walk me through 5-4-3-2-1 right now',
    'Slow my breathing with me',
    'Keep it simple — one steady step',
  ],
};

const MODE_DEFAULT_STARTERS: Record<ModeId, string[]> = {
  friend: [
    'Tell me something honest today',
    'Add a small task to my day',
    'Play something calm for the background',
  ],
  human: [
    'Should I stay or make a bold change?',
    'Weigh my heart vs my practical side',
    'Help me choose between two good paths',
  ],
  work: [
    'Break down my hardest goal right now',
    'Spot the blind spots in my plan',
    'Rewrite a tense email clearly',
  ],
  coach: [
    'Build a realistic 15-min win today',
    'Help me lock in one tiny habit',
    'Quick evening sleep reset',
  ],
  steward: [
    'Can I afford this without stressing?',
    'Split my paycheck calmly',
    'Where can I trim without losing joy?',
  ],
  news: [
    'What happened today in the world?',
    'Give me yesterday’s top verified news',
    'How does the latest economy shift hit home?',
  ],
  heart: [
    'Write words that sound genuinely like me',
    'Help me repair a rough conversation',
    'Give me one deep question for tonight',
  ],
  roots: [
    'Tell a soft bedtime story tonight',
    'Explain this homework patiently',
    'Give me 6 questions for an elder',
  ],
  haven: [
    'Hold quiet space — don’t fix it yet',
    'Help me untangle what’s weighing on me',
    'Play rain and let’s breathe slowly',
  ],
  craft: [
    'Break my blank page with a bold spark',
    'Tighten a rough paragraph cleanly',
    'Give me 3 unexpected story twists',
  ],
  ground: [
    'Help me slow my breathing right now',
    'Walk me through grounding step by step',
    'Keep me calm while I sort this out',
  ],
};

export function getStarterPrompts(mode: ModeId, styleId?: string): string[] {
  if (styleId && STYLE_STARTERS[`${mode}:${styleId}`]) {
    return STYLE_STARTERS[`${mode}:${styleId}`]!;
  }
  return MODE_DEFAULT_STARTERS[mode] || MODE_DEFAULT_STARTERS.friend;
}
