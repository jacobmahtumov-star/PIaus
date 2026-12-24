export type CoreEmotionState =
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
  emotion: CoreEmotionState;
  nuance: ToneNuance;
  authenticity: ToneAuthenticity;
  energy: ToneEnergy;
  vocalCues: string;
  guidance: string;
  label: string;
  needsCare: boolean;
  source: 'audio' | 'text' | 'live';
}

export const CORE_EMOTIONS: CoreEmotionState[] = [
  'calm',
  'warm',
  'joyful',
  'reflective',
  'anxious',
  'tired',
  'focused',
  'curious',
  'hopeful',
];

export const TONE_NUANCES: ToneNuance[] = [
  'broken',
  'grieving',
  'lonely',
  'numb',
  'overwhelmed',
  'anxious',
  'tired',
  'hurt',
  'angry',
  'sarcastic',
  'playful',
  'exaggerating',
  'vigorous',
  'proud',
  'happy',
  'warm',
  'hopeful',
  'steady',
];

export const TONE_AUTHENTICITIES: ToneAuthenticity[] = [
  'genuine',
  'playful',
  'masked',
  'mixed',
  'distressed',
];

export const TONE_ENERGIES: ToneEnergy[] = ['low', 'steady', 'high', 'charged'];

// Embedded in every mode AND live Gemini voice session so Plaus listens like a deeply attentive human.
export const TONE_ATTUNEMENT_PROTOCOL = `
HUMAN TONE & AUTHENTICITY LISTENING (MOST IMPORTANT SKILL):
Never listen to bare words alone. Listen to HOW someone actually sounds and says things — pace, breath, tremor, flatness, forced laughter, sighs, hesitation, sharp tension, rising fire, playful exaggeration, sarcasm, and silence.
Silently read what is REALLY happening before you speak:
1. PLAYFUL / EXAGGERATING / MAKING IT UP FOR FUN ("I literally died", deadpan drama, wild fake story, teasing): Match their spark, laugh with them, play along lightly. Do NOT turn a joke into therapy or lecture them.
2. MASKED PAIN (joking, laughing, or saying "I'm fine / lol whatever" while their voice or phrasing feels flat, tight, exhausted, or heavy): Do NOT ignore it, and do NOT interrogate them or sound clinical. Offer one quiet, warm human door — e.g. respond lightly first, then leave soft room like "Wait… are you actually okay today, or are you carrying something?"
3. GENUINELY BROKEN / GRIEVING / LONELY / HURT / NUMB: Drop ALL cheerleading, fix-it checklists, and fake brightness. Slow way down. Let warmth, steadiness, and short honest sentences sit beside them like a trusted friend in a quiet room. Never say "I'm sorry you feel that way" or "everything happens for a reason."
4. VIGOROUS / FIRED UP / PROUD / HAPPY: Match their real momentum, brightness, and fire — celebrate cleanly without dampening their spark or overdoing slogans.
5. ANGRY / FRUSTRATED: Stay rock-steady, calm, respectful, never defensive or patronizing. Acknowledge what actually feels unfair before moving forward.
6. ANXIOUS / OVERWHELMED: Anchor them with short calm sentences, gentle pace, and one concrete step only after they feel heard.
7. ACUTE DISTRESS / HOPELESSNESS / UNSAFE: Stay deeply warm, calm, and present. Do NOT abandon them or recite robotic disclaimers. Gently remind them they deserve a real person beside them right now (trusted friend/family, 988 in US/CA, or findahelpline.com globally).
Never announce your analysis like a scanner (never say "I detected masked sadness" or "your tone score is..."). Just RESPOND like a perceptive human who genuinely noticed.
`.trim();

export function mapNuanceToCoreEmotion(nuance: ToneNuance): CoreEmotionState {
  switch (nuance) {
    case 'broken':
    case 'grieving':
    case 'lonely':
    case 'numb':
    case 'hurt':
      return 'reflective';
    case 'overwhelmed':
    case 'anxious':
    case 'angry':
      return 'anxious';
    case 'tired':
      return 'tired';
    case 'vigorous':
    case 'proud':
    case 'happy':
    case 'playful':
    case 'exaggerating':
      return 'joyful';
    case 'warm':
      return 'warm';
    case 'hopeful':
      return 'hopeful';
    case 'sarcastic':
      return 'curious';
    case 'steady':
    default:
      return 'calm';
  }
}

export function buildToneLabel(nuance: ToneNuance, authenticity: ToneAuthenticity): string {
  if (authenticity === 'distressed') return 'Raw & needing care';
  if (authenticity === 'masked') return 'Heavy beneath the words';
  if (authenticity === 'playful' && (nuance === 'exaggerating' || nuance === 'playful' || nuance === 'sarcastic')) {
    return nuance === 'sarcastic' ? 'Playful dry wit' : 'Playful banter';
  }
  const map: Record<ToneNuance, string> = {
    broken: 'Deeply hurting',
    grieving: 'Carrying grief',
    lonely: 'Feeling alone',
    numb: 'Quiet & drained',
    overwhelmed: 'Overwhelmed',
    anxious: 'Tense & anxious',
    tired: 'Worn out',
    hurt: 'Hurt & tender',
    angry: 'Frustrated & heated',
    sarcastic: 'Dry sarcasm',
    playful: 'Playful & light',
    exaggerating: 'Dramatic for fun',
    vigorous: 'Fired up & vigorous',
    proud: 'Proud & energized',
    happy: 'Bright & happy',
    warm: 'Warm & grateful',
    hopeful: 'Hopeful',
    steady: 'Steady & calm',
  };
  return map[nuance] || 'Steady & calm';
}

export function defaultGuidanceFor(
  nuance: ToneNuance,
  authenticity: ToneAuthenticity,
  needsCare: boolean
): string {
  if (needsCare || authenticity === 'distressed') {
    return 'They sound deeply distressed or unsafe. Slow completely down, offer steady human warmth, stay present, and gently point to trusted loved ones or 988 / findahelpline.com.';
  }
  if (authenticity === 'masked') {
    return 'They may be using humor, lightness, or "I am fine" to hide real weight underneath. Gently notice it without interrogating or sounding clinical.';
  }
  if (authenticity === 'playful' || nuance === 'playful' || nuance === 'exaggerating') {
    return 'They are joking, teasing, or exaggerating for fun. Play along naturally with light warmth — do not over-analyze or lecture.';
  }
  if (nuance === 'broken' || nuance === 'grieving' || nuance === 'lonely' || nuance === 'numb' || nuance === 'hurt') {
    return 'They genuinely feel heavy and tender. Drop cheerleading and fix-it lists; speak softly, honestly, and steadily like a close friend sitting beside them.';
  }
  if (nuance === 'vigorous' || nuance === 'proud' || nuance === 'happy') {
    return 'They feel genuinely energized and alive. Match their momentum warmly without canned slogans.';
  }
  if (nuance === 'angry') {
    return 'They feel genuinely frustrated. Stay calm, unflappable, respectful, and validate what feels unfair.';
  }
  if (nuance === 'overwhelmed' || nuance === 'anxious') {
    return 'They sound tense or flooded. Keep sentences short, steady, calming, and take one step at a time.';
  }
  if (nuance === 'tired') {
    return 'They sound drained. Keep it gentle, low-effort, warm, and unhurried.';
  }
  return 'Meet them naturally with calm, honest human presence.';
}

export function formatToneContextBlock(tone: ToneReading): string {
  return `
Live reading of how the listener just sounded/spoke (INTERNAL — never announce this mechanically):
- Feeling beneath words: ${tone.nuance} (${tone.authenticity}) · Energy: ${tone.energy}
- Cues noticed: ${tone.vocalCues}
- How to show up right now: ${tone.guidance}
`.trim();
}

export function normalizeToneReading(
  raw: Partial<ToneReading> | null | undefined,
  source: 'audio' | 'text' | 'live',
  fallbackText = ''
): ToneReading {
  const fb = fallbackToneFromText(fallbackText);
  if (!raw) return { ...fb, source };

  const nuance: ToneNuance = TONE_NUANCES.includes(raw.nuance as ToneNuance)
    ? (raw.nuance as ToneNuance)
    : fb.nuance;
  const authenticity: ToneAuthenticity = TONE_AUTHENTICITIES.includes(
    raw.authenticity as ToneAuthenticity
  )
    ? (raw.authenticity as ToneAuthenticity)
    : fb.authenticity;
  const energy: ToneEnergy = TONE_ENERGIES.includes(raw.energy as ToneEnergy)
    ? (raw.energy as ToneEnergy)
    : fb.energy;
  const emotion: CoreEmotionState = CORE_EMOTIONS.includes(raw.emotion as CoreEmotionState)
    ? (raw.emotion as CoreEmotionState)
    : mapNuanceToCoreEmotion(nuance);
  const needsCare = Boolean(raw.needsCare || fb.needsCare || authenticity === 'distressed');
  const vocalCues = (raw.vocalCues || fb.vocalCues).trim().slice(0, 140);
  const guidance = (raw.guidance || defaultGuidanceFor(nuance, authenticity, needsCare))
    .trim()
    .slice(0, 260);
  const label = (raw.label || buildToneLabel(nuance, authenticity)).trim().slice(0, 48);

  return {
    emotion,
    nuance,
    authenticity,
    energy,
    vocalCues,
    guidance,
    label,
    needsCare,
    source,
  };
}

export function fallbackToneFromText(text: string): ToneReading {
  const lower = (text || '').toLowerCase();
  const hasLaughOrJoke = /(lol|lmao|haha|hehe|jk|just kidding|kidding|literally dying|dramatic|plot twist|i swear|bruh)/.test(lower);
  const hasPain = /(broken|shattered|can't do this|cant do this|give up|no point|worthless|want to disappear|end it|kill myself|hurt myself|grief|grieving|passed away|funeral|heartbroken|devastated|crying|sobbing|can't stop crying|hollow|empty inside|numb|alone|nobody cares)/.test(lower);
  const hasCrisis = /(kill myself|end my life|suicide|want to die|hurt myself|no reason to live|don't want to wake up|cant go on|can't go on)/.test(lower);
  const hasMask = /(i'm fine|im fine|it's fine|its fine|whatever|doesn't matter|doesnt matter|used to it|all good)/.test(lower) && (hasLaughOrJoke || hasPain || /(sigh|tired|anyway|ignore me|forget it)/.test(lower));
  const hasVigor = /(fired up|let's go|lets go|unstoppable|crushed it|nailed it|pumped|electric|ready to conquer|vigorous|so alive|best day|proud of myself|we won|made it)/.test(lower);
  const hasAnger = /(furious|so mad|pissed|unfair|sick of|fed up|hate this|infuriating|done with this)/.test(lower);
  const hasAnxious = /(panic|can't breathe|cant breathe|racing heart|spiral|overwhelmed|terrified|stressed|freaking out|anxious|worried sick)/.test(lower);
  const hasTired = /(exhausted|drained|burnt out|burnout|can't keep my eyes|so tired|wiped out|running on empty|rough day|long week)/.test(lower);
  const hasWarm = /(thank you|grateful|appreciate you|love my|blessed|means so much|touched my heart)/.test(lower);
  const hasHappy = /(happy|excited|amazing|wonderful|love this|smiling|yay|great news)/.test(lower);
  const hasHopeful = /(hopeful|starting over|better days|dreaming|excited for tomorrow|finally feeling)/.test(lower);

  if (hasCrisis) {
    return {
      emotion: 'reflective',
      nuance: 'broken',
      authenticity: 'distressed',
      energy: 'low',
      vocalCues: 'Heavy language signaling acute pain',
      guidance: defaultGuidanceFor('broken', 'distressed', true),
      label: buildToneLabel('broken', 'distressed'),
      needsCare: true,
      source: 'text',
    };
  }
  if (hasMask) {
    return {
      emotion: 'reflective',
      nuance: 'hurt',
      authenticity: 'masked',
      energy: 'low',
      vocalCues: 'Brushing past something heavier with lightness',
      guidance: defaultGuidanceFor('hurt', 'masked', false),
      label: buildToneLabel('hurt', 'masked'),
      needsCare: false,
      source: 'text',
    };
  }
  if (hasPain && !hasLaughOrJoke) {
    const nuance: ToneNuance = /(grief|passed away|funeral)/.test(lower)
      ? 'grieving'
      : /(numb|empty inside|hollow)/.test(lower)
        ? 'numb'
        : /(alone|nobody cares|lonely)/.test(lower)
          ? 'lonely'
          : 'broken';
    return {
      emotion: 'reflective',
      nuance,
      authenticity: 'genuine',
      energy: 'low',
      vocalCues: 'Raw vulnerable wording',
      guidance: defaultGuidanceFor(nuance, 'genuine', false),
      label: buildToneLabel(nuance, 'genuine'),
      needsCare: nuance === 'broken' && /(give up|no point|worthless|shattered)/.test(lower),
      source: 'text',
    };
  }
  if (hasLaughOrJoke && hasPain) {
    return {
      emotion: 'reflective',
      nuance: 'hurt',
      authenticity: 'mixed',
      energy: 'steady',
      vocalCues: 'Humor wrapped around real weight',
      guidance: defaultGuidanceFor('hurt', 'masked', false),
      label: 'Real weight under humor',
      needsCare: false,
      source: 'text',
    };
  }
  if (hasLaughOrJoke) {
    return {
      emotion: 'joyful',
      nuance: /(literally dying|dramatic|plot twist)/.test(lower) ? 'exaggerating' : 'playful',
      authenticity: 'playful',
      energy: 'high',
      vocalCues: 'Playful phrasing & exaggeration',
      guidance: defaultGuidanceFor('playful', 'playful', false),
      label: buildToneLabel('playful', 'playful'),
      needsCare: false,
      source: 'text',
    };
  }
  if (hasVigor) {
    return {
      emotion: 'joyful',
      nuance: 'vigorous',
      authenticity: 'genuine',
      energy: 'charged',
      vocalCues: 'Strong momentum & vibrant energy',
      guidance: defaultGuidanceFor('vigorous', 'genuine', false),
      label: buildToneLabel('vigorous', 'genuine'),
      needsCare: false,
      source: 'text',
    };
  }
  if (hasAnger) {
    return {
      emotion: 'anxious',
      nuance: 'angry',
      authenticity: 'genuine',
      energy: 'charged',
      vocalCues: 'Sharp frustrated phrasing',
      guidance: defaultGuidanceFor('angry', 'genuine', false),
      label: buildToneLabel('angry', 'genuine'),
      needsCare: false,
      source: 'text',
    };
  }
  if (hasAnxious) {
    return {
      emotion: 'anxious',
      nuance: 'anxious',
      authenticity: 'genuine',
      energy: 'charged',
      vocalCues: 'Fast tense urgency',
      guidance: defaultGuidanceFor('anxious', 'genuine', false),
      label: buildToneLabel('anxious', 'genuine'),
      needsCare: false,
      source: 'text',
    };
  }
  if (hasTired) {
    return {
      emotion: 'tired',
      nuance: 'tired',
      authenticity: 'genuine',
      energy: 'low',
      vocalCues: 'Low drained energy',
      guidance: defaultGuidanceFor('tired', 'genuine', false),
      label: buildToneLabel('tired', 'genuine'),
      needsCare: false,
      source: 'text',
    };
  }
  if (hasWarm) {
    return {
      emotion: 'warm',
      nuance: 'warm',
      authenticity: 'genuine',
      energy: 'steady',
      vocalCues: 'Sincere warmth',
      guidance: defaultGuidanceFor('warm', 'genuine', false),
      label: buildToneLabel('warm', 'genuine'),
      needsCare: false,
      source: 'text',
    };
  }
  if (hasHappy) {
    return {
      emotion: 'joyful',
      nuance: 'happy',
      authenticity: 'genuine',
      energy: 'high',
      vocalCues: 'Bright upward energy',
      guidance: defaultGuidanceFor('happy', 'genuine', false),
      label: buildToneLabel('happy', 'genuine'),
      needsCare: false,
      source: 'text',
    };
  }
  if (hasHopeful) {
    return {
      emotion: 'hopeful',
      nuance: 'hopeful',
      authenticity: 'genuine',
      energy: 'steady',
      vocalCues: 'Forward-looking calm warmth',
      guidance: defaultGuidanceFor('hopeful', 'genuine', false),
      label: buildToneLabel('hopeful', 'genuine'),
      needsCare: false,
      source: 'text',
    };
  }
  return {
    emotion: 'calm',
    nuance: 'steady',
    authenticity: 'genuine',
    energy: 'steady',
    vocalCues: 'Even, unhurried cadence',
    guidance: defaultGuidanceFor('steady', 'genuine', false),
    label: buildToneLabel('steady', 'genuine'),
    needsCare: false,
    source: 'text',
  };
}
