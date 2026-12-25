import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  CalendarClock,
  Camera,
  Ear,
  Globe2,
  Headphones,
  Heart,
  LayoutGrid,
  MessageCircle,
  Mic,
  Moon,
  Music,
  Search,
  Sun,
  UserPlus,
  Users,
  Wind,
  X,
} from 'lucide-react';
import {
  ALL_MODE_IDS,
  COACH_STYLES,
  CRAFT_STYLES,
  FRIEND_STYLES,
  GROUND_STYLES,
  HAVEN_STYLES,
  HEART_STYLES,
  HUMAN_STYLES,
  LANGUAGE_OPTIONS,
  MODE_GROUPS,
  MODE_META,
  NEWS_STYLES,
  ROOTS_STYLES,
  STEWARD_STYLES,
  WORK_STYLES,
  type ActionNote,
  type CoachStyleId,
  type ConversationArchiveItem,
  type CraftStyleId,
  type FriendStyleId,
  type FutureVoiceLetter,
  type GroundStyleId,
  type HavenStyleId,
  type HeartStyleId,
  type HumanStyleId,
  type LanguageCode,
  type LovedPerson,
  type MemoryFact,
  type ModeId,
  type MusicVibeId,
  type NavTab,
  type NewsStyleId,
  type PinnedPersonality,
  type RootsStyleId,
  type SavedBridgePhrase,
  type StewardStyleId,
  type WorkStyleId,
} from '../types/plaus';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelectMode: (m: ModeId) => void;
  onSelectNav: (tab: NavTab) => void;
  onSelectFriendStyle: (s: FriendStyleId) => void;
  onSelectWorkStyle: (s: WorkStyleId) => void;
  onSelectCoachStyle: (s: CoachStyleId) => void;
  onSelectNewsStyle?: (s: NewsStyleId) => void;
  onSelectHeartStyle?: (s: HeartStyleId) => void;
  onSelectHavenStyle?: (s: HavenStyleId) => void;
  onSelectCraftStyle?: (s: CraftStyleId) => void;
  onSelectRootsStyle?: (s: RootsStyleId) => void;
  onSelectStewardStyle?: (s: StewardStyleId) => void;
  onSelectGroundStyle?: (s: GroundStyleId) => void;
  onSelectHumanStyle?: (s: HumanStyleId) => void;
  onSelectLanguage: (code: LanguageCode) => void;
  onStartRitual: (kind: 'morning' | 'evening') => void;
  onPlayMusic: (vibe: MusicVibeId) => void;
  onOpenDevices: () => void;
  onOpenBreath: () => void;
  onOpenCalmReset: () => void;
  onOpenCarWalk?: () => void;
  onOpenModeDirectory?: () => void;
  onOpenPhotoReader?: (lens?: 'plain' | 'translate' | 'bill' | 'medicine' | 'read') => void;
  onOpenWhisper?: (scenario?: string) => void;
  onOpenBedtimeRadio?: () => void;
  onOpenCustomPersonas?: () => void;
  // Universal personal life search data
  memories?: MemoryFact[];
  notes?: ActionNote[];
  people?: LovedPerson[];
  letters?: FutureVoiceLetter[];
  savedPhrases?: SavedBridgePhrase[];
  archive?: ConversationArchiveItem[];
  pinnedPersonalities?: PinnedPersonality[];
  onSelectPinnedPersonality?: (p: PinnedPersonality) => void;
  onAskPrompt?: (prompt: string) => void;
}

interface PaletteItem {
  id: string;
  label: string;
  group: string;
  hint?: string;
  icon: typeof Sun;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onSelectMode,
  onSelectNav,
  onSelectFriendStyle,
  onSelectWorkStyle,
  onSelectCoachStyle,
  onSelectNewsStyle,
  onSelectHeartStyle,
  onSelectHavenStyle,
  onSelectCraftStyle,
  onSelectRootsStyle,
  onSelectStewardStyle,
  onSelectGroundStyle,
  onSelectHumanStyle,
  onSelectLanguage,
  onStartRitual,
  onPlayMusic,
  onOpenDevices,
  onOpenBreath,
  onOpenCalmReset,
  onOpenCarWalk,
  onOpenModeDirectory,
  onOpenPhotoReader,
  onOpenWhisper,
  onOpenBedtimeRadio,
  onOpenCustomPersonas,
  memories = [],
  notes = [],
  people = [],
  letters = [],
  savedPhrases = [],
  archive = [],
  pinnedPersonalities = [],
  onSelectPinnedPersonality,
  onAskPrompt,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const closeAnd = (fn: () => void) => () => {
      onClose();
      fn();
    };
    return [
      ...(onSelectPinnedPersonality
        ? pinnedPersonalities.map((pp) => ({
            id: `pin-${pp.id}`,
            label: `${MODE_META[pp.mode]?.companionName || pp.mode} · ${pp.label}`,
            group: 'Pinned Favorites',
            hint: MODE_META[pp.mode]?.label || pp.mode,
            icon: Bookmark,
            run: closeAnd(() => {
              onSelectNav('talk');
              onSelectPinnedPersonality(pp);
            }),
          }))
        : []),
      { id: 'rit-am', label: 'Start Morning Ritual', group: 'Rituals', hint: 'Weather · news · day', icon: Sun, run: closeAnd(() => onStartRitual('morning')) },
      { id: 'rit-pm', label: 'Start Evening Wind-Down', group: 'Rituals', hint: 'Breathe · rain · close day', icon: Moon, run: closeAnd(() => onStartRitual('evening')) },
      { id: 'breath', label: 'Guided Breathing Pacer', group: 'Rituals', hint: '4-7-8 · Box · Reset', icon: Wind, run: closeAnd(onOpenBreath) },
      { id: 'calm-reset', label: 'Steady Moment (5-4-3-2-1 Grounding)', group: 'Rituals', hint: 'Ground · ping family', icon: Heart, run: closeAnd(onOpenCalmReset) },
      ...(onOpenPhotoReader
        ? [
            { id: 'photo-reader', label: 'Camera & Photo Reader', group: 'Tools', hint: 'Bills · menus · labels', icon: Camera, run: closeAnd(() => onOpenPhotoReader('plain')) },
            { id: 'bill-scan', label: 'Scan Bill or Lease Photo', group: 'Tools', hint: 'Spot hidden fees', icon: Camera, run: closeAnd(() => onOpenPhotoReader('bill')) },
          ]
        : []),
      ...(onOpenWhisper
        ? [{ id: 'call-whisper', label: 'Quiet Call Whisper Mode', group: 'Tools', hint: 'Silent live replies', icon: Ear, run: closeAnd(() => onOpenWhisper('Salary / raise talk')) }]
        : []),
      ...(onOpenBedtimeRadio
        ? [{ id: 'bedtime-radio', label: 'Bedtime Story Radio', group: 'Rituals', hint: 'Soft stories & rain', icon: Moon, run: closeAnd(onOpenBedtimeRadio) }]
        : []),
      ...(onOpenCustomPersonas
        ? [{ id: 'custom-personas', label: 'Build Custom Personality', group: 'Tools', hint: 'Use in Human+', icon: UserPlus, run: closeAnd(onOpenCustomPersonas) }]
        : []),
      ...(onOpenModeDirectory
        ? [{ id: 'all-modes', label: 'Browse All Modes (4 Chapters)', group: 'Navigate', hint: 'Key G', icon: LayoutGrid, run: closeAnd(onOpenModeDirectory) }]
        : []),
      ...MODE_GROUPS.flatMap((group) =>
        group.modes.map((m) => {
          const meta = MODE_META[m];
          const shortcutKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-'];
          const k = shortcutKeys[ALL_MODE_IDS.indexOf(m)] || '';
          const Icon =
            m === 'human'
              ? Users
              : m === 'heart' || m === 'roots' || m === 'ground'
                ? Heart
                : m === 'haven'
                  ? Moon
                  : Mic;
          return {
            id: `m-${m}`,
            label: `${meta.label} — ${meta.companionName}`,
            group: `Modes · ${group.label}`,
            hint: `${group.label} · ${k}`,
            icon: Icon,
            run: closeAnd(() => {
              onSelectNav('talk');
              onSelectMode(m);
            }),
          };
        })
      ),
      ...(onOpenCarWalk
        ? [{ id: 'car-walk', label: 'Hands-Free Car & Walk Mode', group: 'Rituals', hint: 'Eyes-free', icon: Headphones, run: closeAnd(onOpenCarWalk) }]
        : []),
      { id: 'nav-bridge', label: 'Open Bridge (Live Translation)', group: 'Navigate', hint: 'Two-way voice', icon: Globe2, run: closeAnd(() => onSelectNav('bridge')) },
      { id: 'nav-mirror', label: 'Open Mirror (5-Year You & Rehearse)', group: 'Navigate', hint: 'Life choices', icon: Heart, run: closeAnd(() => onSelectNav('mirror')) },
      { id: 'nav-circles', label: 'Open Circles & Voice Postcards', group: 'Navigate', icon: Users, run: closeAnd(() => onSelectNav('circles')) },
      { id: 'nav-voices', label: 'Open Voice Vault', group: 'Navigate', icon: MessageCircle, run: closeAnd(() => onSelectNav('voices')) },
      { id: 'nav-day', label: 'Open Day, People, Dump, Letters & Insights', group: 'Navigate', icon: CalendarClock, run: closeAnd(() => onSelectNav('day')) },
      { id: 'dev', label: 'Audio & Bluetooth Devices', group: 'Navigate', icon: Headphones, run: closeAnd(onOpenDevices) },
      { id: 'mus-rain', label: 'Play Rainy Window music', group: 'Sound', icon: Music, run: closeAnd(() => onPlayMusic('rainy-window')) },
      { id: 'mus-vinyl', label: 'Play Midnight Vinyl music', group: 'Sound', icon: Music, run: closeAnd(() => onPlayMusic('midnight-vinyl')) },
      { id: 'mus-focus', label: 'Play Quiet Desk focus music', group: 'Sound', icon: Music, run: closeAnd(() => onPlayMusic('focus-lofi')) },
      ...FRIEND_STYLES.map((s) => ({
        id: `fs-${s.id}`,
        label: `Friend vibe: ${s.label}`,
        group: 'Friend Personality',
        hint: s.vibe,
        icon: Mic,
        run: closeAnd(() => { onSelectNav('talk'); onSelectMode('friend'); onSelectFriendStyle(s.id); }),
      })),
      ...WORK_STYLES.map((s) => ({
        id: `ws-${s.id}`,
        label: `Work tone: ${s.label}`,
        group: 'Work Personality',
        hint: s.vibe,
        icon: Mic,
        run: closeAnd(() => { onSelectNav('talk'); onSelectMode('work'); onSelectWorkStyle(s.id); }),
      })),
      ...COACH_STYLES.map((s) => ({
        id: `cs-${s.id}`,
        label: `Coach style: ${s.label}`,
        group: 'Coach Personality',
        hint: s.vibe,
        icon: Mic,
        run: closeAnd(() => { onSelectNav('talk'); onSelectMode('coach'); onSelectCoachStyle(s.id); }),
      })),
      ...(onSelectNewsStyle
        ? NEWS_STYLES.map((s) => ({
            id: `ns-${s.id}`,
            label: `News style: ${s.label}`,
            group: 'News Personality',
            hint: s.vibe,
            icon: Mic,
            run: closeAnd(() => { onSelectNav('talk'); onSelectMode('news'); onSelectNewsStyle(s.id); }),
          }))
        : []),
      ...(onSelectHeartStyle
        ? HEART_STYLES.map((s) => ({
            id: `hs-${s.id}`,
            label: `Heart tone: ${s.label}`,
            group: 'Heart Personality',
            hint: s.vibe,
            icon: Heart,
            run: closeAnd(() => { onSelectNav('talk'); onSelectMode('heart'); onSelectHeartStyle(s.id); }),
          }))
        : []),
      ...(onSelectHavenStyle
        ? HAVEN_STYLES.map((s) => ({
            id: `hvs-${s.id}`,
            label: `Haven tone: ${s.label}`,
            group: 'Haven Personality',
            hint: s.vibe,
            icon: Moon,
            run: closeAnd(() => { onSelectNav('talk'); onSelectMode('haven'); onSelectHavenStyle(s.id); }),
          }))
        : []),
      ...(onSelectCraftStyle
        ? CRAFT_STYLES.map((s) => ({
            id: `crs-${s.id}`,
            label: `Craft tone: ${s.label}`,
            group: 'Craft Personality',
            hint: s.vibe,
            icon: Mic,
            run: closeAnd(() => { onSelectNav('talk'); onSelectMode('craft'); onSelectCraftStyle(s.id); }),
          }))
        : []),
      ...(onSelectRootsStyle
        ? ROOTS_STYLES.map((s) => ({
            id: `rts-${s.id}`,
            label: `Roots tone: ${s.label}`,
            group: 'Roots Personality',
            hint: s.vibe,
            icon: Heart,
            run: closeAnd(() => { onSelectNav('talk'); onSelectMode('roots'); onSelectRootsStyle(s.id); }),
          }))
        : []),
      ...(onSelectStewardStyle
        ? STEWARD_STYLES.map((s) => ({
            id: `sts-${s.id}`,
            label: `Steward tone: ${s.label}`,
            group: 'Steward Personality',
            hint: s.vibe,
            icon: Mic,
            run: closeAnd(() => { onSelectNav('talk'); onSelectMode('steward'); onSelectStewardStyle(s.id); }),
          }))
        : []),
      ...(onSelectGroundStyle
        ? GROUND_STYLES.map((s) => ({
            id: `grs-${s.id}`,
            label: `Ground tone: ${s.label}`,
            group: 'Ground Personality',
            hint: s.vibe,
            icon: Heart,
            run: closeAnd(() => { onSelectNav('talk'); onSelectMode('ground'); onSelectGroundStyle(s.id); }),
          }))
        : []),
      ...(onSelectHumanStyle
        ? HUMAN_STYLES.map((s) => ({
            id: `hms-${s.id}`,
            label: `Human+ vibe: ${s.label}`,
            group: 'Human+ Personality',
            hint: s.vibe,
            icon: Users,
            run: closeAnd(() => { onSelectNav('talk'); onSelectMode('human'); onSelectHumanStyle(s.id); }),
          }))
        : []),
      // Personal life items (people, memories, notes, letters, saved phrases, archive)
      ...people.map((p) => ({
        id: `ppl-${p.id}`,
        label: p.name,
        group: 'People',
        hint: p.relation + (p.birthday ? ` · ${p.birthday}` : ''),
        icon: Users,
        run: closeAnd(() => onSelectNav('day')),
      })),
      ...memories.map((m) => ({
        id: `mem-${m.id}`,
        label: m.text,
        group: 'Memories',
        hint: m.category,
        icon: Heart,
        run: closeAnd(() => {
          if (onAskPrompt) {
            onSelectNav('talk');
            onAskPrompt(`Let's talk about: ${m.text}`);
          } else {
            onSelectNav('day');
          }
        }),
      })),
      ...notes.map((n) => ({
        id: `note-${n.id}`,
        label: n.title,
        group: 'Notes',
        hint: n.body.slice(0, 48),
        icon: MessageCircle,
        run: closeAnd(() => onSelectNav('day')),
      })),
      ...letters.map((l) => ({
        id: `let-${l.id}`,
        label: l.title,
        group: 'Letters',
        hint: l.sealed && l.unlockDate ? `Opens ${l.unlockDate}` : `For ${l.recipient}`,
        icon: Heart,
        run: closeAnd(() => onSelectNav('day')),
      })),
      ...savedPhrases.map((sp) => ({
        id: `sp-${sp.id}`,
        label: `${sp.originalText} → ${sp.translatedText}`,
        group: 'Bridge Phrases',
        hint: sp.targetLang,
        icon: Globe2,
        run: closeAnd(() => onSelectNav('bridge')),
      })),
      ...archive.map((a) => ({
        id: `arc-${a.id}`,
        label: a.title,
        group: 'History',
        hint: MODE_META[a.mode]?.label || a.mode,
        icon: MessageCircle,
        run: closeAnd(() => onSelectNav('day')),
      })),
      ...LANGUAGE_OPTIONS.slice(0, 12).map((l) => ({
        id: `lang-${l.code}`,
        label: `Language: ${l.label}`,
        group: 'Languages',
        hint: l.native,
        icon: Globe2,
        run: closeAnd(() => onSelectLanguage(l.code)),
      })),
    ];
  }, [
    archive,
    letters,
    memories,
    notes,
    onAskPrompt,
    onClose,
    onOpenBreath,
    onOpenCalmReset,
    onOpenCarWalk,
    onOpenDevices,
    onOpenModeDirectory,
    onPlayMusic,
    onSelectCoachStyle,
    onSelectCraftStyle,
    onSelectFriendStyle,
    onSelectGroundStyle,
    onSelectHavenStyle,
    onSelectHeartStyle,
    onSelectHumanStyle,
    onSelectLanguage,
    onSelectMode,
    onSelectNav,
    onSelectNewsStyle,
    onSelectPinnedPersonality,
    onSelectRootsStyle,
    onSelectStewardStyle,
    onSelectWorkStyle,
    onStartRitual,
    people,
    pinnedPersonalities,
    savedPhrases,
  ]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filtered = q
    ? items.filter(
        (i) =>
          i.label.toLowerCase().includes(q) ||
          i.group.toLowerCase().includes(q) ||
          (i.hint || '').toLowerCase().includes(q)
      )
    : items.slice(0, 14);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center p-4 pt-[12vh]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#141419] border border-white/12 shadow-2xl overflow-hidden animate-plaus-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.08]">
          <Search className="w-4 h-4 text-[#9E978B] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search modes, vibes, people, notes, memories, or phrases…"
            className="flex-1 bg-transparent text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick menu"
            className="p-1.5 rounded-full text-[#9E978B] hover:text-[#F5F2EC] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60dvh] overflow-y-auto plaus-scroll p-2 space-y-0.5">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#7C766C]">No matching action.</p>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.run}
                  className="w-full px-3 py-2.5 min-h-[42px] rounded-xl flex items-center justify-between gap-3 text-left hover:bg-white/[0.07] active:scale-[0.99] transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-sm text-[#F5F2EC] min-w-0">
                    <Icon className="w-4 h-4 text-[#9E978B] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="text-[11px] text-[#7C766C] shrink-0">
                    {item.hint || item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-white/[0.07] flex items-center justify-between text-[11px] text-[#7C766C]">
          <span>Press G to browse · 1–9, 0, - to jump</span>
          <span>Plaus.Production · Esc to close</span>
        </div>
      </div>
    </div>
  );
}
