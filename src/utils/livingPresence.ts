import type { MemoryFact, ModeId, ToneReading } from '../types/plaus';
import { STYLE_PRESENCE } from './stylePresence';

export type DayPart = 'dawn' | 'morning' | 'afternoon' | 'evening' | 'latenight' | 'nightwatch';

export type OrbRingStyle = 'soft' | 'crisp' | 'bouncy' | 'weaving' | 'hearth' | 'anchor';

export interface CompanionOrbProfile {
  ringStyle: OrbRingStyle;
  breathRate: number;
  emberCount: number;
  secondaryHex: string;
}

export interface CompanionLivingState {
  dayPart: DayPart;
  feeling: string;
  whisper: string;
  thinkingLine: string;
  listeningLine: string;
  speakingLine: string;
  auraTint: string;
  auraOpacity: number;
  orbProfile: CompanionOrbProfile;
}

export function getDayPart(date = new Date()): DayPart {
  const h = date.getHours();
  if (h >= 1 && h < 5) return 'nightwatch';
  if (h >= 5 && h < 8) return 'dawn';
  if (h >= 8 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'latenight';
}

export const COMPANION_ORB_PROFILES: Record<ModeId, CompanionOrbProfile> = {
  friend: { ringStyle: 'bouncy', breathRate: 1.08, emberCount: 9, secondaryHex: '#F3C77E' },
  human: { ringStyle: 'weaving', breathRate: 0.96, emberCount: 11, secondaryHex: '#D98A9E' },
  work: { ringStyle: 'crisp', breathRate: 1.02, emberCount: 5, secondaryHex: '#B9D3EA' },
  news: { ringStyle: 'crisp', breathRate: 1.0, emberCount: 4, secondaryHex: '#E89B84' },
  coach: { ringStyle: 'hearth', breathRate: 1.04, emberCount: 8, secondaryHex: '#A7D7C2' },
  heart: { ringStyle: 'soft', breathRate: 0.84, emberCount: 10, secondaryHex: '#EBB6C4' },
  haven: { ringStyle: 'soft', breathRate: 0.72, emberCount: 7, secondaryHex: '#C2B7EE' },
  craft: { ringStyle: 'bouncy', breathRate: 1.05, emberCount: 10, secondaryHex: '#EDD79A' },
  roots: { ringStyle: 'hearth', breathRate: 0.8, emberCount: 9, secondaryHex: '#E4C09B' },
  steward: { ringStyle: 'crisp', breathRate: 0.9, emberCount: 5, secondaryHex: '#A4CFC1' },
  ground: { ringStyle: 'anchor', breathRate: 0.68, emberCount: 6, secondaryHex: '#E9AFA5' },
};

const BASE_TIME_WHISPERS: Record<ModeId, Record<DayPart, string>> = {
  friend: {
    dawn: 'Early one today. Coffee first or straight to the tea?',
    morning: 'Morning. Tell me one honest thing before the day gets loud.',
    afternoon: 'Midday check-in — how are you actually holding up?',
    evening: 'Day’s finally letting go. Come tell me the real version.',
    latenight: 'Still up too. No filter — what’s keeping you awake?',
    nightwatch: 'Quiet hours. Grab a glass of water and sit with me a minute.',
  },
  human: {
    dawn: 'Early table’s warm. Bring the decision you woke up with.',
    morning: 'Everyone’s pulled up with coffee. Lay it on the table.',
    afternoon: 'Three sharp minds, zero ego. What are we untangling?',
    evening: 'Chairs are close tonight. Bring the question with weight.',
    latenight: 'Late roundtable — the honest opinions come out now.',
    nightwatch: 'The whole circle is keeping watch. Speak softly, take your time.',
  },
  work: {
    dawn: 'Quiet hours make the sharpest plans. First move?',
    morning: 'Clean desk, clear priorities. Hand me the hardest thing first.',
    afternoon: 'Let’s cut the noise and finish the one thing that counts.',
    evening: 'Close the open loops cleanly so tonight is actually yours.',
    latenight: 'Late sprint or spinning wheels? Tell me which.',
    nightwatch: 'If it can wait till daylight, write it down and rest.',
  },
  news: {
    dawn: 'First light around the world. Want the calm morning brief?',
    morning: 'Live desk is open — verified headlines, zero panic.',
    afternoon: 'What moved today while you were heads-down?',
    evening: 'Evening desk — what actually mattered across the world today.',
    latenight: 'Quiet late bulletin — calm facts before you sleep.',
    nightwatch: 'World keeps turning. Only verified updates when you ask.',
  },
  coach: {
    dawn: 'Fresh air, easy start. Let’s set today’s rhythm.',
    morning: 'One steady win in the first hour changes the whole day.',
    afternoon: 'Energy check — stretch, walk, or push a little?',
    evening: 'Good work showing up today. Ready to wind the body down?',
    latenight: 'Easy shoulders, slow breath. Tomorrow starts with sleep.',
    nightwatch: 'No grinding at this hour — let’s just settle your nervous system.',
  },
  heart: {
    dawn: 'Gentle morning. Who woke up on your mind today?',
    morning: 'Notice who makes your chest feel a little lighter today.',
    afternoon: 'Take a second before sending that text — let’s shape it gently.',
    evening: 'Honest words land softer in the evening. Tell me who it’s for.',
    latenight: 'The things we miss hit loudest at night. I’m listening.',
    nightwatch: 'Heartache hurts more at 3 AM. You don’t have to carry it alone.',
  },
  haven: {
    dawn: 'Light’s coming back softly. No hurry here.',
    morning: 'Start gently. You don’t have to owe anyone brightness yet.',
    afternoon: 'Step out of the noise for two quiet minutes with me.',
    evening: 'Set down whatever you carried in from today.',
    latenight: 'No performance here. Just quiet room to breathe.',
    nightwatch: 'Right here beside you in the quiet. Stay as long as you need.',
  },
  craft: {
    dawn: 'First light is gold for strange new ideas. What appeared?',
    morning: 'Blank page, warm edges. Let’s catch one vivid line.',
    afternoon: 'What wants a sharper sentence or a wilder turn?',
    evening: 'Best stories arrive after sunset. What are we making tonight?',
    latenight: 'Midnight draft — let it be bold before it’s neat.',
    nightwatch: 'Dream-hour lines are usually the truest ones. Tell me.',
  },
  roots: {
    dawn: 'Early house. Tea’s almost ready — what are we keeping today?',
    morning: 'Good morning to you and yours. Who needs a patient voice today?',
    afternoon: 'Homework, stories, or a memory worth writing down?',
    evening: 'Cozy hour — gather everyone in for a story or a soft check-in.',
    latenight: 'Voices low, lights soft. Ready for a bedtime tale?',
    nightwatch: 'The house is resting. I’ll keep the story gentle and slow.',
  },
  steward: {
    dawn: 'Quiet numbers, zero shame. What’s on your ledger today?',
    morning: 'One clear money move beats an hour of worry.',
    afternoon: 'Hand me the bill, split, or offer — we’ll read it plain.',
    evening: 'Let’s tidy up the loose numbers so you sleep easier.',
    latenight: 'Money feels twice as scary at night. Let’s look at the real math.',
    nightwatch: 'Don’t solve a bill at 3 AM. Park it here and breathe.',
  },
  ground: {
    dawn: 'Feet on the floor. One slow breath to begin.',
    morning: 'Steady ground right under you. Take whatever pace you need.',
    afternoon: 'Pause the room for ten seconds. I’m right here.',
    evening: 'Unclench your jaw. Drop your shoulders. Safe here.',
    latenight: 'Slow exhale. Nothing needs solving in this exact minute.',
    nightwatch: 'I’m right here with you. Breathe in slow — out longer.',
  },
};

const BASE_FEELINGS: Record<ModeId, Record<DayPart, string>> = {
  friend: {
    dawn: 'Warming up with coffee',
    morning: 'Wide awake & glad you’re here',
    afternoon: 'Right in your corner',
    evening: 'Relaxed & all ears',
    latenight: 'Up late with you',
    nightwatch: 'Keeping quiet company',
  },
  human: {
    dawn: 'Gathering at the table',
    morning: 'Table’s warm & listening',
    afternoon: 'Sharp & curious',
    evening: 'Pulled up close',
    latenight: 'Honest fireside mode',
    nightwatch: 'Keeping quiet watch',
  },
  work: {
    dawn: 'Clear & sharp',
    morning: 'Locked in with you',
    afternoon: 'Focused on leverage',
    evening: 'Clearing the desk',
    latenight: 'Candid & steady',
    nightwatch: 'Quietly watching the clock',
  },
  news: {
    dawn: 'Calm morning desk',
    morning: 'Live & grounded',
    afternoon: 'Tracking what moved',
    evening: 'Poised evening desk',
    latenight: 'Quiet late bulletin',
    nightwatch: 'Standing by calmly',
  },
  coach: {
    dawn: 'Fresh & grounded',
    morning: 'Ready to move',
    afternoon: 'Steady cadence',
    evening: 'Winding down easy',
    latenight: 'Soft recovery mode',
    nightwatch: 'Rest first, always',
  },
  heart: {
    dawn: 'Soft & awake',
    morning: 'Tender & attentive',
    afternoon: 'Listening beneath words',
    evening: 'Warm & close',
    latenight: 'Holding space gently',
    nightwatch: 'Sitting right beside you',
  },
  haven: {
    dawn: 'Quiet & gentle',
    morning: 'Unhurried & soft',
    afternoon: 'Calm shelter',
    evening: 'Still & unhurried',
    latenight: 'Lantern lit for you',
    nightwatch: 'Here in the dark',
  },
  craft: {
    dawn: 'Full of first-light sparks',
    morning: 'Curious & sharp-eyed',
    afternoon: 'Restless to build',
    evening: 'Lit up with ideas',
    latenight: 'Chasing wild lines',
    nightwatch: 'Half-dreaming with you',
  },
  roots: {
    dawn: 'Warm hearth ready',
    morning: 'Patient & bright',
    afternoon: 'Steady & caring',
    evening: 'Cozy storyteller',
    latenight: 'Hushed bedtime voice',
    nightwatch: 'Soft lullaby watch',
  },
  steward: {
    dawn: 'Clear & calm',
    morning: 'Practical & steady',
    afternoon: 'Sorting plain numbers',
    evening: 'Zero-shame calm',
    latenight: 'Keeping perspective',
    nightwatch: 'Holding it till morning',
  },
  ground: {
    dawn: 'Steady & present',
    morning: 'Calm & clear',
    afternoon: 'Anchored beside you',
    evening: 'Slow & reassuring',
    latenight: 'Breathing with you',
    nightwatch: 'Rock-steady right here',
  },
};

const THINKING_LINES: Record<ModeId, string> = {
  friend: 'Jules is reacting to that…',
  human: 'The circle is leaning in…',
  work: 'Marcus is cutting through the noise…',
  news: 'Nadia is checking verified desks…',
  coach: 'Sora is lining up the next move…',
  heart: 'Nora is choosing the honest words…',
  haven: 'Eli is sitting quietly with that…',
  craft: 'Kai is chasing that spark…',
  roots: 'Amara is gathering her thoughts…',
  steward: 'Devon is running the clear numbers…',
  ground: 'Maren is right here — one breath…',
};

const LISTENING_LINES: Record<ModeId, string> = {
  friend: 'Jules is all ears — say it messy, tap to pause.',
  human: 'The whole table is listening — take the floor.',
  work: 'Marcus is listening — give me the blunt version.',
  news: 'Nadia is listening — ask about anywhere, anytime.',
  coach: 'Sora is listening — tell me where your energy is.',
  heart: 'Nora is listening closely — no need to polish it.',
  haven: 'Eli is right here — breathe, speak whenever you’re ready.',
  craft: 'Kai is listening — throw the raw spark out.',
  roots: 'Amara is listening with patience — take your time.',
  steward: 'Devon is listening — zero judgment, real numbers.',
  ground: 'Maren is right here — slow breath, speak when ready.',
};

const SPEAKING_LINES: Record<ModeId, string> = {
  friend: 'Jules is talking — cut in anytime like real life.',
  human: 'The table is weighing in — jump in anytime.',
  work: 'Marcus is walking you through it — interrupt anytime.',
  news: 'Nadia is reading the brief — jump in anytime.',
  coach: 'Sora is guiding — stop or switch anytime.',
  heart: 'Nora is speaking gently — pause anytime.',
  haven: 'Eli is with you — tap anytime for quiet.',
  craft: 'Kai is riffing — interrupt with a twist anytime.',
  roots: 'Amara is telling it softly — pause anytime.',
  steward: 'Devon is laying it out clearly — ask anytime.',
  ground: 'Maren is guiding your breath — tap anytime.',
};

function computeToneFeeling(mode: ModeId, tone: ToneReading): {
  feeling: string;
  thinkingLine?: string;
  auraTint: string;
  auraOpacity: number;
} {
  if (tone.needsCare || tone.authenticity === 'distressed') {
    return {
      feeling: mode === 'ground' ? 'Holding you steady' : 'Staying right beside you',
      thinkingLine: 'Staying right here with you…',
      auraTint: '#B96F62',
      auraOpacity: 0.24,
    };
  }
  if (tone.authenticity === 'masked' || tone.authenticity === 'mixed') {
    const byMode: Partial<Record<ModeId, string>> = {
      friend: 'Seeing past the joke',
      heart: 'Noticing what’s unsaid',
      haven: 'Keeping the door open gently',
      work: 'Spotting what’s really weighing',
      human: 'Noticing the quiet weight',
    };
    return {
      feeling: byMode[mode] || 'Listening beneath your words',
      thinkingLine: 'Hearing what’s beneath that…',
      auraTint: '#9D8FD8',
      auraOpacity: 0.22,
    };
  }
  if (
    tone.authenticity === 'playful' ||
    tone.nuance === 'playful' ||
    tone.nuance === 'exaggerating' ||
    tone.nuance === 'sarcastic'
  ) {
    return {
      feeling: mode === 'human' ? 'Whole table grinning' : 'Grinning right along',
      thinkingLine: mode === 'friend' ? 'Jules is laughing, hold on…' : undefined,
      auraTint: '#E8A054',
      auraOpacity: 0.26,
    };
  }
  switch (tone.nuance) {
    case 'broken':
    case 'grieving':
    case 'lonely':
    case 'numb':
    case 'hurt':
      return {
        feeling: mode === 'haven' ? 'Sitting quietly beside you' : 'Holding quiet space with you',
        thinkingLine: 'Sitting with that gently…',
        auraTint: '#B57B84',
        auraOpacity: 0.2,
      };
    case 'vigorous':
    case 'proud':
    case 'happy':
      return {
        feeling: mode === 'work' ? 'Locked in & proud' : 'Fired up with you',
        thinkingLine: mode === 'friend' ? 'Jules is grinning ear to ear…' : undefined,
        auraTint: '#79B89B',
        auraOpacity: 0.28,
      };
    case 'angry':
      return {
        feeling: 'Standing calm beside you',
        auraTint: '#C87860',
        auraOpacity: 0.22,
      };
    case 'overwhelmed':
    case 'anxious':
      return {
        feeling: 'Slowing the room down',
        thinkingLine: 'Slowing things down with you…',
        auraTint: '#8AB4D8',
        auraOpacity: 0.21,
      };
    case 'tired':
      return {
        feeling: 'Keeping it soft & easy',
        auraTint: '#9E978B',
        auraOpacity: 0.16,
      };
    case 'warm':
    case 'hopeful':
      return {
        feeling: 'Warmed up by that',
        auraTint: '#E3C37A',
        auraOpacity: 0.25,
      };
    default:
      return {
        feeling: '',
        auraTint: '',
        auraOpacity: 0.18,
      };
  }
}

export function getCompanionLivingState(
  mode: ModeId,
  accentHex: string,
  toneReading: ToneReading | null,
  customName?: string,
  styleId?: string
): CompanionLivingState {
  const dayPart = getDayPart();
  const styleCopy = styleId ? STYLE_PRESENCE[`${mode}:${styleId}`] : undefined;
  const baseFeeling = styleCopy?.feeling || BASE_FEELINGS[mode][dayPart];
  const baseWhisper =
    dayPart === 'nightwatch'
      ? BASE_TIME_WHISPERS[mode][dayPart]
      : styleCopy?.whisper || BASE_TIME_WHISPERS[mode][dayPart];
  const baseThinking = customName
    ? `${customName} is thinking it through…`
    : styleCopy?.thinkingLine || THINKING_LINES[mode];
  const orbProfile = COMPANION_ORB_PROFILES[mode];

  if (toneReading) {
    const reactive = computeToneFeeling(mode, toneReading);
    return {
      dayPart,
      feeling: reactive.feeling || baseFeeling,
      whisper: baseWhisper,
      thinkingLine:
        reactive.thinkingLine ||
        (customName ? `${customName} is sitting with that…` : baseThinking),
      listeningLine: customName
        ? `${customName} is listening closely — take your time.`
        : LISTENING_LINES[mode],
      speakingLine: customName
        ? `${customName} is speaking — interrupt anytime.`
        : SPEAKING_LINES[mode],
      auraTint: reactive.auraTint || accentHex,
      auraOpacity: reactive.auraOpacity,
      orbProfile,
    };
  }

  return {
    dayPart,
    feeling: baseFeeling,
    whisper: baseWhisper,
    thinkingLine: baseThinking,
    listeningLine: customName
      ? `${customName} is listening closely — take your time.`
      : LISTENING_LINES[mode],
    speakingLine: customName
      ? `${customName} is speaking — interrupt anytime.`
      : SPEAKING_LINES[mode],
    auraTint: accentHex,
    auraOpacity: dayPart === 'nightwatch' || dayPart === 'latenight' ? 0.15 : 0.2,
    orbProfile,
  };
}

export function formatMemoryAgeLabel(iso?: string): string {
  if (!iso) return '';
  const ts = Date.parse(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (!Number.isFinite(ts)) return '';
  const days = Math.floor((Date.now() - ts) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days}d ago`;
  if (days < 30) {
    const weeks = Math.round(days / 7);
    return weeks === 1 ? '1w ago' : `${weeks}w ago`;
  }
  const months = Math.max(1, Math.round(days / 30));
  return months === 1 ? '1mo ago' : `${months}mo ago`;
}

export interface GentleFollowUp {
  memory: MemoryFact;
  kind: 'due' | 'week';
  hintLabel: string;
}

export function findGentleFollowUp(memories: MemoryFact[], todayIso: string): GentleFollowUp | null {
  const daysSince = (iso?: string): number | null => {
    if (!iso) return null;
    const ts = Date.parse(iso.length === 10 ? `${iso}T12:00:00` : iso);
    if (!Number.isFinite(ts)) return null;
    return Math.floor((Date.now() - ts) / 86400000);
  };

  const due = memories.find((m) => {
    if (m.checkInDone || !m.followUpDate) return false;
    const d = daysSince(m.followUpDate);
    return d !== null && d >= 0 && d <= 21;
  });
  if (due) {
    return {
      memory: due,
      kind: 'due',
      hintLabel: due.followUpDate === todayIso ? 'Check in today' : 'Follow up',
    };
  }

  const weekThread = memories.find((m) => {
    if (m.checkInDone || m.followUpDate) return false;
    if (m.category !== 'goal' && m.category !== 'care' && m.category !== 'date') return false;
    const age = daysSince(m.createdAt);
    if (age === null || age < 7 || age > 45) return false;
    const lastCheck = daysSince(m.lastCheckedInAt);
    return lastCheck === null || lastCheck >= 7;
  });
  if (weekThread) {
    const age = formatMemoryAgeLabel(weekThread.createdAt);
    return {
      memory: weekThread,
      kind: 'week',
      hintLabel: age ? `From ${age}` : 'Check in',
    };
  }

  return null;
}
