import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  Modality,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';
import {
  buildModeSystemInstruction,
  buildSpeechStyle,
  addHumanTextureForTts,
  getSubPersonaPrompt,
  stripMarkdownPlain,
  getTtsLanguageCode,
  CURATED_STUDIO_VOICES,
  type ModeKey,
  type FriendStyleKey,
  type WorkStyleKey,
  type NewsStyleKey,
  type CoachStyleKey,
  type HeartStyleKey,
  type HavenStyleKey,
  type CraftStyleKey,
  type RootsStyleKey,
  type StewardStyleKey,
  type GroundStyleKey,
  type HumanStyleKey,
  type MemoryFactInput,
  type PersonContextInput,
  type AdaptiveProfileInput,
} from './server/personas.ts';
import { fetchLiveWeather, fetchVerifiedNews, lookupLiveWorldInfo } from './server/liveFeeds.ts';
import {
  listVoiceProfiles,
  getVoiceProfile,
  addVoiceProfile,
  deleteVoiceProfile,
  getVoiceSamplePath,
  listCircles,
  createCircle,
  addCircleMessage,
  getPostcardAudioPath,
  findCircleByInviteCode,
  createSyncSpace,
  getSyncSpace,
  upsertSyncSpace,
} from './server/store.ts';
import { evaluateArithmetic } from './server/math.ts';
import {
  CORE_EMOTIONS,
  TONE_AUTHENTICITIES,
  TONE_ENERGIES,
  TONE_NUANCES,
  fallbackToneFromText,
  normalizeToneReading,
  type ToneReading,
} from './server/toneEngine.ts';

const PORT = Number(process.env.PORT) || 3000;
const apiKey = process.env.GEMINI_API_KEY;

// Shared module-scope SDK clients
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const audioAi = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const liveAi = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/ogg',
  'audio/wav',
  'audio/x-m4a',
  'audio/aac',
]);
function sanitizeAudioMime(raw?: string): string {
  const clean = (raw || '').split(';')[0].trim().toLowerCase();
  return ALLOWED_AUDIO_MIMES.has(clean) ? clean : 'audio/webm';
}

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)');
  next();
});

// Lightweight per-IP rate limiter for API routes (memory-bounded)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateBuckets) {
    if (v.resetAt <= now) rateBuckets.delete(k);
  }
}, 60_000).unref();

app.use('/api', (req, res, next) => {
  if (req.path === '/health') {
    next();
    return;
  }
  const ip = req.ip || req.socket.remoteAddress || 'anon';
  const now = Date.now();
  const limit = req.method === 'GET' ? 240 : 120;
  let bucket = rateBuckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    if (rateBuckets.size >= 10_000) rateBuckets.clear();
    bucket = { count: 0, resetAt: now + 60_000 };
    rateBuckets.set(ip, bucket);
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    res.status(429).json({ error: 'Too many requests right now. Please pause a moment and retry.' });
    return;
  }
  next();
});

app.use(express.json({ limit: '18mb' }));
app.use(
  (
    err: Error & { status?: number; type?: string },
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (err && (err.type === 'entity.parse.failed' || err.type === 'entity.too.large' || err.status === 400)) {
      res.status(err.type === 'entity.too.large' ? 413 : 400).json({
        error: err.type === 'entity.too.large' ? 'That upload is too large.' : 'Invalid request payload.',
      });
      return;
    }
    next(err);
  }
);

const server = http.createServer(app);

// WebSocket servers routed cleanly via HTTP upgrade
const liveWss = new WebSocketServer({ noServer: true });
const circleWss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  try {
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (url.pathname === '/ws/live') {
      liveWss.handleUpgrade(request, socket, head, (ws) => {
        liveWss.emit('connection', ws, request);
      });
    } else if (url.pathname === '/ws/circles') {
      circleWss.handleUpgrade(request, socket, head, (ws) => {
        circleWss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  } catch {
    socket.destroy();
  }
});

// Broadcast helper for real-time Family / Friends / Open Table rooms
function broadcastCircleEvent(event: Record<string, unknown>) {
  const payload = JSON.stringify(event);
  for (const client of circleWss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

circleWss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'snapshot', circles: listCircles() }));

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as {
        type?: string;
        circleId?: string;
        author?: string;
        text?: string;
      };
      if (msg.type === 'pulse' && msg.circleId) {
        const saved = addCircleMessage(msg.circleId, {
          author: (msg.author || 'Someone close').slice(0, 40),
          kind: 'pulse',
          text: msg.text?.slice(0, 120) || 'Sent a quiet thinking-of-you pulse.',
        });
        if (saved) {
          broadcastCircleEvent({ type: 'message', circleId: msg.circleId, message: saved });
        }
      }
    } catch {
      // Ignore malformed socket frames
    }
  });
});

// Shared helper to map mode -> default voice
function defaultVoiceForMode(mode: ModeKey): string {
  if (mode === 'work') return 'Charon';
  if (mode === 'steward') return 'Algieba';
  if (mode === 'news') return 'Kore';
  if (mode === 'coach') return 'Aoede';
  if (mode === 'human') return 'Achird';
  if (mode === 'heart') return 'Zephyr';
  if (mode === 'ground') return 'Achernar';
  if (mode === 'haven') return 'Fenrir';
  if (mode === 'craft') return 'Orus';
  if (mode === 'roots') return 'Leda';
  return 'Puck';
}

function resolveVoiceConfig(mode: ModeKey, voiceProfileId?: string) {
  if (voiceProfileId && voiceProfileId !== 'mode-default') {
    const custom = getVoiceProfile(voiceProfileId);
    if (custom) {
      return {
        voiceName: custom.baseVoiceId || defaultVoiceForMode(mode),
        customVoice: custom,
        label: custom.name,
      };
    }
    const preset = CURATED_STUDIO_VOICES.find((v) => v.id === voiceProfileId);
    if (preset) {
      return {
        voiceName: preset.id,
        customVoice: null,
        label: preset.displayName,
      };
    }
    return {
      voiceName: voiceProfileId,
      customVoice: null,
      label: voiceProfileId,
    };
  }
  const fallback = CURATED_STUDIO_VOICES.find((v) => v.bestFor === mode);
  return {
    voiceName: defaultVoiceForMode(mode),
    customVoice: null,
    label: fallback?.displayName || 'Plaus',
  };
}

function extractCitations(interaction: {
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      annotations?: Array<{ type?: string; url?: string; title?: string }>;
    }>;
  }>;
}): Array<{ url: string; title?: string; domain?: string }> {
  const seen = new Set<string>();
  const out: Array<{ url: string; title?: string; domain?: string }> = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
              seen.add(ann.url);
              let domain: string | undefined;
              try {
                domain = new URL(ann.url).hostname.replace(/^www\./, '');
              } catch {
                domain = undefined;
              }
              out.push({ url: ann.url, title: ann.title, domain });
            }
          }
        }
      }
    }
  }
  return out;
}

const TONE_ANALYSIS_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    transcript: { type: 'string' },
    emotion: { type: 'string', enum: CORE_EMOTIONS },
    nuance: { type: 'string', enum: TONE_NUANCES },
    authenticity: { type: 'string', enum: TONE_AUTHENTICITIES },
    energy: { type: 'string', enum: TONE_ENERGIES },
    vocalCues: { type: 'string' },
    label: { type: 'string' },
    guidance: { type: 'string' },
    needsCare: { type: 'boolean' },
  },
  required: ['emotion', 'nuance', 'authenticity', 'energy', 'vocalCues', 'label', 'guidance', 'needsCare'],
};

const TONE_LISTENER_SYSTEM = `
You are a deeply perceptive human listener trained to read emotion, subtext, and authenticity — NOT just literal words.
Your job is to distinguish:
- playful / exaggerating / sarcastic banter (making drama up for fun, laughing genuinely, teasing, saying "I literally died" over a spilled coffee) -> authenticity: "playful", needsCare: false
- masked pain (saying "I'm fine / lol whatever / all good" while describing exhaustion, emptiness, insomnia, hurt, or sounding flat/forced/tight/sighing) -> authenticity: "masked"
- mixed (genuine pain wrapped inside humor or casual deflection) -> authenticity: "mixed"
- genuine deep emotion (broken, grieving, lonely, numb, hurt, angry, anxious, overwhelmed, tired, vigorous, proud, happy, warm, hopeful, steady) -> authenticity: "genuine"
- distressed (acute hopelessness, feeling unable to go on, crisis or imminent self-harm) -> authenticity: "distressed", needsCare: true

Write:
- vocalCues: short plain phrase describing what you actually heard or sensed (e.g. "Quick playful laughter and exaggerated phrasing", "Flat lightness hiding real exhaustion", "Slow trembling voice with quiet pauses", "Strong lively momentum and bright energy"). Never use numbers or percentages.
- label: concise warm human label (2–4 words, e.g. "Playful banter", "Heavy beneath the words", "Deeply hurting", "Fired up & vigorous", "Carrying grief", "Frustrated & heated").
- guidance: 1 short human sentence telling a close friend how to respond right now without ever sounding clinical or robotic.
`.trim();

async function analyzeToneFromText(
  text: string,
  history?: Array<{ role: string; text: string }>
): Promise<ToneReading> {
  const clean = text.trim();
  const fb = fallbackToneFromText(clean);
  if (!clean || clean.length < 3) return fb;

  const recent = (history ?? [])
    .slice(-4)
    .map((h) => `${h.role === 'user' ? 'Speaker' : 'Listener'}: ${h.text}`)
    .join('\n');

  try {
    const rawJson = await runPlausText({
      systemInstruction: TONE_LISTENER_SYSTEM,
      input: `${recent ? `Recent context:\n${recent}\n\n` : ''}Speaker just said:\n"${clean.slice(0, 1400)}"`,
      schema: TONE_ANALYSIS_SCHEMA,
      thinkingLevel: 'minimal',
      timeoutMs: 4500,
    });
    const parsed = safeParseJson<Partial<ToneReading>>(rawJson, {});
    return normalizeToneReading(parsed, 'text', clean);
  } catch {
    return fb;
  }
}

async function analyzeToneFromAudio(
  audioBase64: string,
  audioMimeType?: string,
  hintText?: string
): Promise<{ transcript: string; tone: ToneReading }> {
  const cleanMime = audioMimeType?.split(';')[0]?.trim() || 'audio/webm';
  try {
    const callPromise = audioAi.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction: `${TONE_LISTENER_SYSTEM}
You are listening directly to RAW HUMAN AUDIO. Pay close attention to:
- breathing, sighs, pauses, trembling, voice cracks, swallowed words
- pitch flatness vs warmth vs lively spark
- genuine laughter vs forced/nervous/hollow laughter
- speaking pace (rushed/anxious, slow/exhausted, crisp/vigorous)
- sarcasm, deadpan humor, playful exaggeration vs genuine heartbreak or anger
Also transcribe exactly what was spoken into "transcript".`,
      input: [
        {
          type: 'audio',
          data: audioBase64,
          mime_type: cleanMime,
        },
        {
          type: 'text',
          text: hintText?.trim()
            ? `Listen to how this sounds (speaker may have said: "${hintText.trim()}"). Transcribe accurately and read the true emotional tone and authenticity.`
            : 'Listen carefully to the voice itself — pace, breath, tremor, laughter, flatness, energy. Transcribe accurately and read the true emotional tone and authenticity.',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: TONE_ANALYSIS_SCHEMA,
      },
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });
    const timeoutPromise = new Promise<never>((_, reject) => {
      const t = setTimeout(() => reject(new Error('timeout')), 9000);
      (t as { unref?: () => void }).unref?.();
    });
    const res = await Promise.race([callPromise, timeoutPromise]);
    const parsed = safeParseJson<Partial<ToneReading> & { transcript?: string }>(
      res.output_text || '',
      {}
    );
    const transcript = (parsed.transcript || hintText || '').trim();
    return {
      transcript,
      tone: normalizeToneReading(parsed, 'audio', transcript),
    };
  } catch {
    // Graceful fallback: transcribe first, then read phrasing tone
    let transcript = hintText?.trim() || '';
    if (!transcript) {
      try {
        const tx = await audioAi.interactions.create({
          model: 'gemini-3.5-transcribe',
          input: [
            { type: 'audio', data: audioBase64, mime_type: cleanMime },
            { type: 'text', text: 'Transcribe this spoken message accurately.' },
          ],
          store: false,
        });
        transcript = tx.output_text?.trim() || '';
      } catch {
        transcript = '';
      }
    }
    return {
      transcript,
      tone: fallbackToneFromText(transcript),
    };
  }
}

function getApiErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();
  if (
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('resource_exhausted') ||
    lower.includes('free tier')
  ) {
    return 'Plaus.Production is handling heavy traffic right now. Give it a quick moment and try again.';
  }
  if (
    lower.includes('api_key') ||
    lower.includes('permission_denied') ||
    lower.includes('unauthorized') ||
    lower.includes('401') ||
    lower.includes('403')
  ) {
    return 'Plaus.Production voice line is temporarily offline. Please try again shortly.';
  }
  if (
    lower.includes('timeout') ||
    lower.includes('aborted') ||
    lower.includes('503') ||
    lower.includes('high demand')
  ) {
    return 'Plaus.Production took a brief breath — please tap again.';
  }
  // Never expose upstream vendor URLs, model names, or internal stack traces
  if (
    lower.includes('google') ||
    lower.includes('aistudio') ||
    lower.includes('gemini') ||
    lower.includes('http://') ||
    lower.includes('https://') ||
    lower.includes('model ')
  ) {
    return 'Plaus.Production hit a brief snag. Please try again in a second.';
  }
  return raw && raw.length < 120
    ? raw
    : 'Plaus.Production is momentarily busy. Please try again.';
}

function safeParseJson<T>(raw: string | undefined | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    const cleaned = raw
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(raw.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

async function runPlausText(opts: {
  input: string;
  systemInstruction?: string;
  schema?: Record<string, unknown>;
  thinkingLevel?: 'minimal' | 'low' | 'medium';
  timeoutMs?: number;
}): Promise<string> {
  const timeoutMs = opts.timeoutMs ?? 7000;
  const callPromise = ai.interactions.create({
    model: 'gemini-3.5-flash-lite',
    input: opts.input,
    system_instruction: opts.systemInstruction,
    response_format: opts.schema
      ? {
          type: 'text',
          mime_type: 'application/json',
          schema: opts.schema,
        }
      : undefined,
    generation_config: {
      thinking_level: opts.thinkingLevel || 'minimal',
    },
    store: false,
  });

  const timeoutPromise = new Promise<never>((_, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), timeoutMs);
    (t as { unref?: () => void }).unref?.();
  });

  const interaction = await Promise.race([callPromise, timeoutPromise]);
  return interaction.output_text?.trim() || '';
}

// Live API function declarations (shared across modes)
const LIVE_TOOLS: FunctionDeclaration[] = [
  {
    name: 'set_reminder',
    description:
      'Schedule a spoken reminder at a specific 24-hour time (HH:MM), for example taking pills at 15:00.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'What to remind them about, e.g. Drink your pills' },
        time: { type: Type.STRING, description: '24-hour time formatted HH:MM, e.g. 15:00' },
        recurring: {
          type: Type.STRING,
          description: 'Frequency: daily, weekdays, or once',
        },
        spokenScript: {
          type: Type.STRING,
          description: 'A warm, natural spoken line to read aloud when the time hits.',
        },
      },
      required: ['title', 'time'],
    },
  },
  {
    name: 'play_music',
    description:
      'Start playing relaxing ambient or chill music directly inside Plaus when the listener asks for music or background sounds.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        vibe: {
          type: Type.STRING,
          description:
            'One of: midnight-vinyl, rainy-window, sunday-coffee, focus-lofi, golden-walk, warm-hearth',
        },
      },
      required: ['vibe'],
    },
  },
  {
    name: 'stop_music',
    description: 'Stop or pause the currently playing ambient music inside Plaus.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'switch_mode',
    description:
      'Switch Plaus conversation mode across all 11 spaces: friend, human, work, coach, steward, news, heart, roots, haven, craft, ground.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        mode: {
          type: Type.STRING,
          description:
            'One of: friend, human, work, coach, steward, news, heart, roots, haven, craft, ground',
        },
      },
      required: ['mode'],
    },
  },
  {
    name: 'add_task',
    description:
      'Add a clear, concrete action item straight into Today’s Tasks inside Day -> Rhythm when the listener mentions something they need to do.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: 'Short concrete task sentence' },
      },
      required: ['text'],
    },
  },
  {
    name: 'log_mood',
    description:
      'Record the listener’s current emotional check-in quietly when they clearly express how they are feeling today.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        emotion: {
          type: Type.STRING,
          description:
            'One of: calm, warm, joyful, reflective, anxious, tired, focused, curious, hopeful',
        },
      },
      required: ['emotion'],
    },
  },
  {
    name: 'calculate_expression',
    description: 'Calculate a mathematical arithmetic expression precisely.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        expression: {
          type: Type.STRING,
          description: 'Standard arithmetic expression, e.g. (1250 * 0.15) + 42',
        },
      },
      required: ['expression'],
    },
  },
  {
    name: 'save_note',
    description: 'Save a quick note, idea, or action item into the listener’s workspace.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Short note title' },
        body: { type: Type.STRING, description: 'Full note text' },
      },
      required: ['title', 'body'],
    },
  },
  {
    name: 'post_circle_spark',
    description: 'Send a warm short message to the Family Hearth, Inner Friends, or Open Table circle.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        circleId: {
          type: Type.STRING,
          description: 'family-hearth, inner-friends, or open-table',
        },
        text: { type: Type.STRING, description: 'Warm message text to post' },
      },
      required: ['circleId', 'text'],
    },
  },
  {
    name: 'remember_fact',
    description:
      'Save an important personal memory about the listener (birthday, goal, exam, loved one, favorite thing, health habit, inside joke) so you remember it in future conversations.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: 'Concise clear memory sentence' },
        category: {
          type: Type.STRING,
          description: 'One of: person, goal, date, preference, joke, care',
        },
        followUpDate: {
          type: Type.STRING,
          description: 'Optional YYYY-MM-DD date to check back in about this',
        },
      },
      required: ['text', 'category'],
    },
  },
  {
    name: 'lookup_live_info',
    description:
      'Fetch real-time verified news, breaking updates, live currency/FX exchange rates, live crypto spot prices, mortgage/economy reporting, weather, or reference facts right now BEFORE answering any current or verifiable question.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Specific search query (e.g. "US mortgage rates today", "100 GBP to USD", "latest news Nigeria", "Bitcoin price")',
        },
      },
      required: ['query'],
    },
  },
];

// REST-format tools for Plaus.Production conversation turns
const INTERACTION_TOOLS = [
  {
    type: 'function' as const,
    name: 'set_reminder',
    description:
      'Schedule a spoken reminder at a 24-hour time (HH:MM), e.g., Drink your pills at 15:00.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Reminder title' },
        time: { type: 'string', description: 'HH:MM 24-hour time' },
        recurring: { type: 'string', description: 'daily, weekdays, or once' },
        spokenScript: { type: 'string', description: 'Warm spoken line when the reminder fires' },
      },
      required: ['title', 'time'],
    },
  },
  {
    type: 'function' as const,
    name: 'play_music',
    description: 'Play ambient chill music inside Plaus.',
    parameters: {
      type: 'object',
      properties: {
        vibe: {
          type: 'string',
          description:
            'midnight-vinyl, rainy-window, sunday-coffee, focus-lofi, golden-walk, or warm-hearth',
        },
      },
      required: ['vibe'],
    },
  },
  {
    type: 'function' as const,
    name: 'stop_music',
    description: 'Stop ambient music.',
    parameters: { type: 'object', properties: {} },
  },
  {
    type: 'function' as const,
    name: 'switch_mode',
    description:
      'Switch active mode across all 11 spaces: friend, human, work, coach, steward, news, heart, roots, haven, craft, or ground.',
    parameters: {
      type: 'object',
      properties: {
        mode: {
          type: 'string',
          description:
            'friend, human, work, coach, steward, news, heart, roots, haven, craft, or ground',
        },
      },
      required: ['mode'],
    },
  },
  {
    type: 'function' as const,
    name: 'add_task',
    description: 'Add a concrete action item to Today’s Tasks.',
    parameters: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Short concrete task' },
      },
      required: ['text'],
    },
  },
  {
    type: 'function' as const,
    name: 'log_mood',
    description: 'Log the listener’s current emotional state.',
    parameters: {
      type: 'object',
      properties: {
        emotion: {
          type: 'string',
          description: 'calm, warm, joyful, reflective, anxious, tired, focused, curious, or hopeful',
        },
      },
      required: ['emotion'],
    },
  },
  {
    type: 'function' as const,
    name: 'calculate_expression',
    description: 'Evaluate a mathematical expression precisely.',
    parameters: {
      type: 'object',
      properties: {
        expression: { type: 'string' },
      },
      required: ['expression'],
    },
  },
  {
    type: 'function' as const,
    name: 'save_note',
    description: 'Save a note or action item.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        body: { type: 'string' },
      },
      required: ['title', 'body'],
    },
  },
  {
    type: 'function' as const,
    name: 'remember_fact',
    description: 'Save a meaningful personal memory about the listener for future follow-ups.',
    parameters: {
      type: 'object',
      properties: {
        text: { type: 'string' },
        category: { type: 'string', description: 'person, goal, date, preference, joke, or care' },
        followUpDate: { type: 'string', description: 'Optional YYYY-MM-DD' },
      },
      required: ['text', 'category'],
    },
  },
  {
    type: 'function' as const,
    name: 'lookup_live_info',
    description:
      'Fetch real-time verified news, breaking updates, live currency/FX exchange rates, live crypto spot prices, mortgage/economy reporting, weather, or reference facts right now BEFORE answering any current or verifiable question.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description:
            'Specific search query (e.g. "US mortgage rates today", "100 GBP to USD", "latest news Nigeria", "Bitcoin price")',
        },
      },
      required: ['query'],
    },
  },
];

// Full-duplex real-time voice WebSocket bridge
liveWss.on('connection', (clientWs) => {
  let activeSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
  let currentMode: ModeKey = 'friend';
  let closing = false;

  const sendSafe = (obj: Record<string, unknown>) => {
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify(obj));
    }
  };

  async function startLiveSession(init: {
    mode: ModeKey;
    friendStyle?: FriendStyleKey;
    workStyle?: WorkStyleKey;
    newsStyle?: NewsStyleKey;
    coachStyle?: CoachStyleKey;
    heartStyle?: HeartStyleKey;
    havenStyle?: HavenStyleKey;
    craftStyle?: CraftStyleKey;
    rootsStyle?: RootsStyleKey;
    stewardStyle?: StewardStyleKey;
    groundStyle?: GroundStyleKey;
    humanStyle?: HumanStyleKey;
    voiceProfileId?: string;
    nickname?: string;
    pronouns?: string;
    city?: string;
    language?: string;
    practiceLanguage?: boolean;
    memories?: MemoryFactInput[];
    people?: PersonContextInput[];
    openTasks?: string[];
    recentMoods?: string[];
    adaptive?: AdaptiveProfileInput;
    localTime?: string;
    newsLength?: 'flash' | 'brief' | 'deep';
    calmMode?: boolean;
  }) {
    if (!apiKey) {
      sendSafe({
        type: 'error',
        message: 'Plaus.Production live voice channel is temporarily offline.',
      });
      return;
    }

    if (activeSession) {
      try {
        activeSession.close();
      } catch {
        // Ignore close error
      }
      activeSession = null;
    }

    currentMode = init.mode || 'friend';
    const resolved = resolveVoiceConfig(currentMode, init.voiceProfileId);
    const systemInstruction = buildModeSystemInstruction({
      mode: currentMode,
      friendStyle: init.friendStyle,
      workStyle: init.workStyle,
      newsStyle: init.newsStyle,
      coachStyle: init.coachStyle,
      heartStyle: init.heartStyle,
      havenStyle: init.havenStyle,
      craftStyle: init.craftStyle,
      rootsStyle: init.rootsStyle,
      stewardStyle: init.stewardStyle,
      groundStyle: init.groundStyle,
      humanStyle: init.humanStyle,
      nickname: init.nickname,
      pronouns: init.pronouns,
      city: init.city,
      language: init.language,
      practiceLanguage: init.practiceLanguage,
      memories: init.memories,
      people: init.people,
      openTasks: init.openTasks,
      recentMoods: init.recentMoods,
      adaptive: init.adaptive,
      localTime: init.localTime,
      customVoice: resolved.customVoice,
      newsLength: init.newsLength,
      calmMode: init.calmMode,
    });

    try {
      const session = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: resolved.voiceName },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: [{ functionDeclarations: LIVE_TOOLS }],
          systemInstruction,
        },
        callbacks: {
          onmessage: async (message: LiveServerMessage) => {
            const content = message.serverContent;

            if (content?.inputTranscription?.text) {
              const userText = content.inputTranscription.text;
              const liveTone = { ...fallbackToneFromText(userText), source: 'live' as const };
              sendSafe({
                type: 'input_transcript',
                text: userText,
                emotion: liveTone.emotion,
                toneReading: liveTone,
              });
            }

            if (content?.outputTranscription?.text) {
              sendSafe({
                type: 'output_transcript',
                text: content.outputTranscription.text,
              });
            }

            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendSafe({ type: 'audio', data: part.inlineData.data });
              }
            }

            if (content?.interrupted) {
              sendSafe({ type: 'interrupted' });
            }

            if (content?.turnComplete) {
              sendSafe({ type: 'turn_complete' });
            }

            for (const call of message.toolCall?.functionCalls ?? []) {
              const args = (call.args || {}) as Record<string, unknown>;
              let responsePayload: Record<string, unknown> = { ok: true };

              if (call.name === 'lookup_live_info') {
                const q = String(args.query || '').trim();
                try {
                  const live = await lookupLiveWorldInfo({
                    query: q,
                    mode: currentMode,
                    city: init.city,
                  });
                  responsePayload = {
                    ok: true,
                    found: Boolean(live.contextText),
                    data: live.contextText
                      ? live.contextText.trim().slice(0, 2600)
                      : 'No verified live update matched that exact query right now. Be honest and do not guess.',
                    sources: live.citations.map((c) => c.title || c.domain).filter(Boolean).slice(0, 4),
                  };
                } catch {
                  responsePayload = {
                    ok: false,
                    data: 'Live lookup timed out. Be honest that you do not have a verified update right now.',
                  };
                }
              } else if (call.name === 'calculate_expression') {
                const expr = String(args.expression || '');
                const calc = evaluateArithmetic(expr);
                responsePayload = calc.ok
                  ? { ok: true, result: calc.formatted, numeric: calc.value }
                  : { ok: false, error: calc.error };
                sendSafe({
                  type: 'action',
                  action: {
                    type: 'calculate_expression',
                    payload: { expression: expr, ...responsePayload },
                  },
                });
              } else if (call.name === 'post_circle_spark') {
                const circleId = String(args.circleId || 'family-hearth');
                const text = String(args.text || '').trim();
                const saved = text
                  ? addCircleMessage(circleId, {
                      author: init.nickname?.trim() || 'You',
                      kind: 'voice-spark',
                      text,
                    })
                  : null;
                if (saved) {
                  broadcastCircleEvent({ type: 'message', circleId, message: saved });
                  responsePayload = { ok: true, message: 'Sent to circle.' };
                } else {
                  responsePayload = { ok: false, error: 'Circle not found.' };
                }
                sendSafe({
                  type: 'action',
                  action: { type: 'post_circle_spark', payload: { circleId, text } },
                });
              } else if (call.name) {
                sendSafe({
                  type: 'action',
                  action: { type: call.name, payload: args },
                });
                responsePayload = { ok: true, applied: args };
              }

              try {
                session.sendToolResponse({
                  functionResponses: [
                    {
                      id: call.id,
                      name: call.name,
                      response: responsePayload,
                    },
                  ],
                });
              } catch (toolErr) {
                console.warn('Tool response failed:', toolErr);
              }
            }
          },
          onerror: (err: unknown) => {
            if (!closing) {
              sendSafe({ type: 'error', message: getApiErrorMessage(err) });
            }
          },
          onclose: () => {
            if (!closing) {
              sendSafe({ type: 'closed' });
            }
          },
        },
      });

      activeSession = session;
      sendSafe({
        type: 'ready',
        mode: currentMode,
        voiceName: resolved.voiceName,
        voiceLabel: resolved.label,
      });
    } catch (err) {
      sendSafe({
        type: 'error',
        message: getApiErrorMessage(err),
        fallbackAvailable: true,
      });
    }
  }

  clientWs.on('message', async (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as {
        type: string;
        data?: string;
        text?: string;
        mode?: ModeKey;
        friendStyle?: FriendStyleKey;
        workStyle?: WorkStyleKey;
        newsStyle?: NewsStyleKey;
        coachStyle?: CoachStyleKey;
        heartStyle?: HeartStyleKey;
        havenStyle?: HavenStyleKey;
        craftStyle?: CraftStyleKey;
        rootsStyle?: RootsStyleKey;
        stewardStyle?: StewardStyleKey;
        groundStyle?: GroundStyleKey;
        humanStyle?: HumanStyleKey;
        voiceProfileId?: string;
        nickname?: string;
        pronouns?: string;
        city?: string;
        language?: string;
        practiceLanguage?: boolean;
        memories?: MemoryFactInput[];
        people?: PersonContextInput[];
        openTasks?: string[];
        recentMoods?: string[];
        adaptive?: AdaptiveProfileInput;
        localTime?: string;
        newsLength?: 'flash' | 'brief' | 'deep';
        calmMode?: boolean;
      };

      if (msg.type === 'start') {
        await startLiveSession({
          mode: msg.mode || 'friend',
          friendStyle: msg.friendStyle,
          workStyle: msg.workStyle,
          newsStyle: msg.newsStyle,
          coachStyle: msg.coachStyle,
          heartStyle: msg.heartStyle,
          havenStyle: msg.havenStyle,
          craftStyle: msg.craftStyle,
          rootsStyle: msg.rootsStyle,
          stewardStyle: msg.stewardStyle,
          groundStyle: msg.groundStyle,
          humanStyle: msg.humanStyle,
          voiceProfileId: msg.voiceProfileId,
          nickname: msg.nickname,
          pronouns: msg.pronouns,
          city: msg.city,
          language: msg.language,
          practiceLanguage: msg.practiceLanguage,
          memories: msg.memories,
          people: msg.people,
          openTasks: msg.openTasks,
          recentMoods: msg.recentMoods,
          adaptive: msg.adaptive,
          localTime: msg.localTime,
          newsLength: msg.newsLength,
          calmMode: msg.calmMode,
        });
      } else if (msg.type === 'audio' && msg.data && activeSession) {
        activeSession.sendRealtimeInput({
          audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
        });
      } else if (msg.type === 'text' && msg.text && activeSession) {
        activeSession.sendRealtimeInput({ text: msg.text });
      } else if (msg.type === 'update_context' && activeSession) {
        currentMode = msg.mode || currentMode;
        const resolved = resolveVoiceConfig(currentMode, msg.voiceProfileId);
        const systemInstruction = buildModeSystemInstruction({
          mode: currentMode,
          friendStyle: msg.friendStyle,
          workStyle: msg.workStyle,
          newsStyle: msg.newsStyle,
          coachStyle: msg.coachStyle,
          heartStyle: msg.heartStyle,
          havenStyle: msg.havenStyle,
          craftStyle: msg.craftStyle,
          rootsStyle: msg.rootsStyle,
          stewardStyle: msg.stewardStyle,
          groundStyle: msg.groundStyle,
          humanStyle: msg.humanStyle,
          nickname: msg.nickname,
          pronouns: msg.pronouns,
          city: msg.city,
          language: msg.language,
          practiceLanguage: msg.practiceLanguage,
          memories: msg.memories,
          people: msg.people,
          openTasks: msg.openTasks,
          recentMoods: msg.recentMoods,
          adaptive: msg.adaptive,
          localTime: msg.localTime,
          customVoice: resolved.customVoice,
          newsLength: msg.newsLength,
          calmMode: msg.calmMode,
        });
        activeSession.sendContextUpdate({ systemInstruction });
        sendSafe({ type: 'context_updated', mode: currentMode, voiceLabel: resolved.label });
      } else if (msg.type === 'stop') {
        closing = true;
        if (activeSession) {
          activeSession.close();
          activeSession = null;
        }
      }
    } catch (err) {
      sendSafe({ type: 'error', message: getApiErrorMessage(err) });
    }
  });

  clientWs.on('close', () => {
    closing = true;
    if (activeSession) {
      try {
        activeSession.close();
      } catch {
        // Ignore close error
      }
      activeSession = null;
    }
  });
});

// Cached voice list fetched from liveAi.voices.list when available
let cachedCatalog: Array<{
  id: string;
  displayName: string;
  gender: string;
  accent: string;
  description: string;
  warmth: string;
  bestFor: ModeKey;
}> | null = null;
let catalogFetchedAt = 0;

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, hasKey: Boolean(apiKey) });
});

app.get('/api/voices', async (_req, res) => {
  const custom = listVoiceProfiles();
  if (!cachedCatalog || Date.now() - catalogFetchedAt > 1000 * 60 * 30) {
    try {
      const result = await liveAi.voices.list({ type: ['prebuilt'], page_size: 40 });
      const apiVoices = result.voices ?? [];
      if (apiVoices.length > 0) {
        const curatedLower = new Set(CURATED_STUDIO_VOICES.map((v) => v.id.toLowerCase()));
        const extras = apiVoices
          .filter((v) => v.id && !curatedLower.has(String(v.id).toLowerCase()))
          .slice(0, 12)
          .map((v, i) => ({
            id: v.id as string,
            displayName: (v.display_name || v.id) as string,
            gender: (v.gender || 'neutral') as string,
            accent: (v.accent || v.language_code || 'International') as string,
            description: (v.description || 'Expressive studio voice ready for live conversation.') as string,
            warmth: 'Natural studio tone',
            bestFor: (i % 3 === 0 ? 'friend' : i % 3 === 1 ? 'work' : 'news') as ModeKey,
          }));
        cachedCatalog = [...CURATED_STUDIO_VOICES, ...extras];
      } else {
        cachedCatalog = CURATED_STUDIO_VOICES;
      }
      catalogFetchedAt = Date.now();
    } catch {
      cachedCatalog = CURATED_STUDIO_VOICES;
      catalogFetchedAt = Date.now();
    }
  }
  res.json({ studio: cachedCatalog, custom });
});

app.get('/api/voices/:id/sample', (req, res) => {
  const found = getVoiceSamplePath(req.params.id);
  if (!found) {
    res.status(404).json({ error: 'Sample not found.' });
    return;
  }
  res.setHeader('Content-Type', sanitizeAudioMime(found.mimeType));
  const stream = fs.createReadStream(found.filePath);
  stream.on('error', () => {
    if (!res.headersSent) res.status(404).json({ error: 'Sample not found.' });
    else res.end();
  });
  stream.pipe(res);
});

app.delete('/api/voices/:id', (req, res) => {
  const ok = deleteVoiceProfile(req.params.id);
  if (!ok) {
    res.status(404).json({ error: 'Voice profile not found.' });
    return;
  }
  res.json({ ok: true });
});

// Analyze an uploaded or recorded loved one's voice sample and build a personalized persona profile
app.post('/api/voices/analyze', async (req, res) => {
  try {
    const { name, relationship, audioBase64, mimeType, notes, consent } = req.body as {
      name?: string;
      relationship?: string;
      audioBase64?: string;
      mimeType?: string;
      notes?: string;
      consent?: boolean;
    };

    if (!consent) {
      res.status(400).json({ error: 'Please confirm permission to store this voice profile.' });
      return;
    }
    if (!name?.trim() || !relationship?.trim()) {
      res.status(400).json({ error: 'Please enter a name and relationship.' });
      return;
    }
    if (!audioBase64) {
      res.status(400).json({ error: 'Please upload or record a short voice sample.' });
      return;
    }

    const cleanMime = sanitizeAudioMime(mimeType);
    const audioBuffer = Buffer.from(audioBase64, 'base64');
    if (audioBuffer.length > 12 * 1024 * 1024) {
      res.status(400).json({ error: 'Audio clip is too large. Please keep it under 12 MB.' });
      return;
    }

    let transcript = '';
    try {
      const tx = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          { type: 'audio', data: audioBase64, mime_type: cleanMime },
          { type: 'text', text: 'Transcribe this voice clip accurately.' },
        ],
        store: false,
      });
      transcript = tx.output_text?.trim() || '';
    } catch {
      transcript = '';
    }

    let rawAnalysis = '';
    try {
      rawAnalysis = await runPlausText({
        input: `Listen profile request for ${name.trim()} (${relationship.trim()}).
Notes: ${notes?.trim() || 'none'}.
Transcript snippet: ${transcript || '(warm natural everyday speech)'}.
Choose the closest matching base voice ID from: Puck, Zephyr, Leda, Charon, Orus, Kore, Aoede, Fenrir.
Return JSON describing warmthProfile, cadenceNotes, stylePrompt, and 2-4 signaturePhrases.`,
        schema: {
          type: 'object',
          properties: {
            baseVoiceId: { type: 'string' },
            warmthProfile: { type: 'string' },
            cadenceNotes: { type: 'string' },
            stylePrompt: { type: 'string' },
            signaturePhrases: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['baseVoiceId', 'warmthProfile', 'cadenceNotes', 'stylePrompt', 'signaturePhrases'],
        },
        thinkingLevel: 'minimal',
        timeoutMs: 6500,
      });
    } catch {
      rawAnalysis = '';
    }

    const parsed = safeParseJson<{
      baseVoiceId?: string;
      warmthProfile?: string;
      cadenceNotes?: string;
      stylePrompt?: string;
      signaturePhrases?: string[];
    }>(rawAnalysis, {});

    const allowedVoices = new Set(CURATED_STUDIO_VOICES.map((v) => v.id));
    const chosenVoice =
      parsed.baseVoiceId && allowedVoices.has(parsed.baseVoiceId) ? parsed.baseVoiceId : 'Zephyr';

    const profile = addVoiceProfile(
      {
        name: name.trim(),
        relationship: relationship.trim(),
        baseVoiceId: chosenVoice,
        warmthProfile: parsed.warmthProfile || 'Warm, caring, and familiar',
        cadenceNotes: parsed.cadenceNotes || 'Unhurried, reassuring pace with gentle pauses',
        stylePrompt:
          parsed.stylePrompt ||
          `Speak warmly like ${name.trim()}, a loving ${relationship.trim()}, gentle pacing and sincere human care`,
        signaturePhrases: Array.isArray(parsed.signaturePhrases)
          ? parsed.signaturePhrases.slice(0, 4)
          : [],
        sampleTranscript: transcript,
        sampleMimeType: cleanMime,
      },
      audioBuffer
    );

    res.json({ profile });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Synthesize expressive human WAV audio for reminders, news digests, greetings, and fallback replies
app.post('/api/speak', async (req, res) => {
  try {
    const {
      text,
      mode,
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
      voiceProfileId,
      emotion,
      language,
      fast,
    } = req.body as {
      text?: string;
      mode?: ModeKey;
      friendStyle?: FriendStyleKey;
      workStyle?: WorkStyleKey;
      newsStyle?: NewsStyleKey;
      coachStyle?: CoachStyleKey;
      heartStyle?: HeartStyleKey;
      havenStyle?: HavenStyleKey;
      craftStyle?: CraftStyleKey;
      rootsStyle?: RootsStyleKey;
      stewardStyle?: StewardStyleKey;
      groundStyle?: GroundStyleKey;
      humanStyle?: HumanStyleKey;
      voiceProfileId?: string;
      emotion?: string;
      language?: string;
      fast?: boolean;
    };

    if (!text?.trim()) {
      res.status(400).json({ error: 'Nothing to speak yet.' });
      return;
    }

    const activeMode: ModeKey = mode || 'friend';
    const resolved = resolveVoiceConfig(activeMode, voiceProfileId);
    const style = buildSpeechStyle(
      activeMode,
      emotion,
      resolved.customVoice?.stylePrompt,
      friendStyle,
      workStyle,
      coachStyle,
      heartStyle,
      havenStyle,
      craftStyle,
      newsStyle,
      rootsStyle,
      stewardStyle,
      groundStyle,
      humanStyle
    );
    const spokenText = addHumanTextureForTts(
      text.slice(0, 3200),
      activeMode,
      emotion,
      friendStyle,
      rootsStyle,
      groundStyle,
      undefined,
      coachStyle,
      humanStyle
    );

    const synth = async (modelId: string) => {
      const interaction = await audioAi.interactions.create({
        model: modelId,
        input: [
          {
            type: 'text',
            text: spokenText,
            annotations: [
              {
                type: 'speech_metadata',
                style,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: getTtsLanguageCode(language),
              voice: resolved.voiceName,
            },
          ],
        },
        store: false,
      });
      return interaction.output_audio;
    };

    let audio = await synth(fast ? 'gemini-3.8-flash-lite-tts' : 'gemini-3.8-flash-tts').catch(() =>
      synth('gemini-3.8-flash-lite-tts')
    );
    if (!audio?.data) {
      res.status(502).json({ error: 'Plaus.Production voice line returned empty audio. Please retry.' });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      voiceLabel: resolved.label,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Full-featured turn-based voice/text conversation (supports grounded search, tool actions, and studio WAV voice reply)
app.post('/api/converse', async (req, res) => {
  try {
    const {
      message,
      audioBase64,
      audioMimeType,
      mode,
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
      voiceProfileId,
      nickname,
      pronouns,
      city,
      language,
      practiceLanguage,
      memories,
      people,
      openTasks,
      recentMoods,
      adaptive,
      localTime,
      newsLength,
      calmMode,
      history,
      speakReply,
    } = req.body as {
      message?: string;
      audioBase64?: string;
      audioMimeType?: string;
      mode?: ModeKey;
      friendStyle?: FriendStyleKey;
      workStyle?: WorkStyleKey;
      newsStyle?: NewsStyleKey;
      coachStyle?: CoachStyleKey;
      heartStyle?: HeartStyleKey;
      havenStyle?: HavenStyleKey;
      craftStyle?: CraftStyleKey;
      rootsStyle?: RootsStyleKey;
      stewardStyle?: StewardStyleKey;
      groundStyle?: GroundStyleKey;
      humanStyle?: HumanStyleKey;
      voiceProfileId?: string;
      nickname?: string;
      pronouns?: string;
      city?: string;
      language?: string;
      practiceLanguage?: boolean;
      memories?: MemoryFactInput[];
      people?: PersonContextInput[];
      openTasks?: string[];
      recentMoods?: string[];
      adaptive?: AdaptiveProfileInput;
      localTime?: string;
      newsLength?: 'flash' | 'brief' | 'deep';
      calmMode?: boolean;
      history?: Array<{ role: 'user' | 'companion' | 'assistant'; text: string }>;
      speakReply?: boolean;
    };

    const activeMode: ModeKey = mode || 'friend';
    let userText = message?.trim() || '';
    let precomputedTone: ToneReading | null = null;

    if (!userText && audioBase64) {
      const audioAnalysis = await analyzeToneFromAudio(audioBase64, audioMimeType);
      userText = audioAnalysis.transcript;
      precomputedTone = audioAnalysis.tone;
    }

    if (!userText) {
      res.status(400).json({ error: 'I didn’t catch anything. Please try speaking or typing again.' });
      return;
    }

    const resolved = resolveVoiceConfig(activeMode, voiceProfileId);

    const [toneReading, liveInfo] = await Promise.all([
      precomputedTone
        ? Promise.resolve(precomputedTone)
        : analyzeToneFromText(userText, history),
      lookupLiveWorldInfo({
        query: userText,
        mode: activeMode,
        city: city || '',
      }),
    ]);

    const systemInstruction = buildModeSystemInstruction({
      mode: activeMode,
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
      nickname,
      pronouns,
      city,
      language,
      practiceLanguage,
      memories,
      people,
      openTasks,
      recentMoods,
      adaptive,
      localTime,
      customVoice: resolved.customVoice,
      newsLength,
      calmMode,
      toneReading,
    });

    const liveContext = liveInfo.contextText;
    const liveCitations = liveInfo.citations;

    const recentHistory = (history ?? []).slice(-8);
    const historyBlock =
      recentHistory.length > 0
        ? `Recent conversation:\n${recentHistory
            .map((h) => `${h.role === 'user' ? 'Listener' : resolved.label}: ${h.text}`)
            .join('\n')}\n\n`
        : '';

    const fullInput = `${historyBlock}Listener: ${userText}${liveContext}`;
    const actions: Array<{ type: string; payload: Record<string, unknown> }> = [];
    let replyText = '';
    let citations: Array<{ url: string; title?: string; domain?: string }> = liveCitations;

    try {
      const deeperMode =
        activeMode === 'work' ||
        activeMode === 'human' ||
        activeMode === 'heart' ||
        activeMode === 'haven' ||
        activeMode === 'steward' ||
        activeMode === 'craft';
      const turn1 = await Promise.race([
        ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          input: fullInput,
          system_instruction: systemInstruction,
          tools: INTERACTION_TOOLS,
          generation_config: { thinking_level: deeperMode ? 'low' : 'minimal' },
          store: false,
        }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 10500)),
      ]);

      let finalInteraction = turn1;
      const calls = (turn1.steps ?? []).filter(
        (s): s is Extract<typeof s, { type: 'function_call' }> => s.type === 'function_call'
      );

      if (calls.length > 0) {
        const resultSteps = await Promise.all(
          calls.map(async (call) => {
            const args = (call.arguments || {}) as Record<string, unknown>;
            let resultObj: Record<string, unknown> = { ok: true, applied: args };

            if (call.name === 'lookup_live_info') {
              const q = String(args.query || '').trim();
              try {
                const fetched = await lookupLiveWorldInfo({
                  query: q,
                  mode: activeMode,
                  city: city || '',
                });
                if (fetched.citations.length > 0) {
                  const seenUrls = new Set(citations.map((c) => c.url));
                  for (const c of fetched.citations) {
                    if (c.url && !seenUrls.has(c.url)) {
                      seenUrls.add(c.url);
                      citations.push(c);
                    }
                  }
                  citations = citations.slice(0, 6);
                }
                resultObj = {
                  ok: true,
                  found: Boolean(fetched.contextText),
                  data: fetched.contextText
                    ? fetched.contextText.trim().slice(0, 2600)
                    : 'No verified live update matched that exact query right now. Be honest and do not guess.',
                  sources: fetched.citations.map((c) => c.title || c.domain).filter(Boolean).slice(0, 4),
                };
              } catch {
                resultObj = {
                  ok: false,
                  data: 'Live lookup timed out. Be honest that you do not have a verified update right now.',
                };
              }
            } else if (call.name === 'calculate_expression') {
              const expr = String(args.expression || '');
              const calc = evaluateArithmetic(expr);
              resultObj = calc.ok
                ? { ok: true, result: calc.formatted, numeric: calc.value }
                : { ok: false, error: calc.error };
              actions.push({
                type: 'calculate_expression',
                payload: { expression: expr, ...resultObj },
              });
            } else if (call.name) {
              actions.push({ type: call.name, payload: args });
            }

            return {
              type: 'function_result' as const,
              call_id: call.id,
              name: call.name,
              result: JSON.stringify(resultObj),
            };
          })
        );

        finalInteraction = await Promise.race([
          ai.interactions.create({
            model: 'gemini-3.5-flash-lite',
            input: [
              { type: 'user_input', content: [{ type: 'text', text: fullInput }] },
              ...(turn1.steps ?? []),
              ...resultSteps,
            ],
            system_instruction: systemInstruction,
            tools: INTERACTION_TOOLS,
            generation_config: { thinking_level: 'minimal' },
            store: false,
          }),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 6500)),
        ]);
      }

      replyText = finalInteraction.output_text?.trim() || '';
      const modelCites = extractCitations(finalInteraction);
      if (modelCites.length > 0) {
        const seenUrls = new Set<string>();
        citations = [...modelCites, ...citations]
          .filter((c) => {
            if (!c.url || seenUrls.has(c.url)) return false;
            seenUrls.add(c.url);
            return true;
          })
          .slice(0, 6);
      }
    } catch {
      if (liveInfo.citations.length > 0) {
        replyText = `Here is what verified live sources are reporting right now: ${liveInfo.citations
          .slice(0, 3)
          .map((c) => c.title || c.domain)
          .filter(Boolean)
          .join('; ')}.`;
      } else if (liveInfo.contextText.trim()) {
        const firstLines = liveInfo.contextText
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line && !line.startsWith('[') && !line.startsWith('('))
          .slice(0, 3)
          .join(' ');
        replyText =
          firstLines ||
          "I couldn't confirm a live update right this second, so I won't guess. Ask again in a moment and I'll recheck.";
      } else {
        replyText =
          activeMode === 'work'
            ? "Let's cut straight to it: tell me the single biggest blocker on this right now, and we'll break down the first two moves."
            : activeMode === 'coach'
              ? "I'm right here with you. Start with one small win you can finish in 10 minutes — tell me what you're tackling first."
              : "I'm right here listening. Tell me a little more about what's on your mind right now.";
      }
    }

    if (!replyText) replyText = "I'm right here with you. Tell me a bit more.";
    replyText = stripMarkdownPlain(replyText);
    const emotion = toneReading.emotion;

    let audioBase64Out: string | undefined;
    let audioMimeOut = 'audio/wav';

    if (speakReply !== false) {
      try {
        const style = buildSpeechStyle(
          activeMode,
          emotion,
          resolved.customVoice?.stylePrompt,
          friendStyle,
          workStyle,
          coachStyle,
          heartStyle,
          havenStyle,
          craftStyle,
          newsStyle,
          rootsStyle,
          stewardStyle,
          groundStyle,
          humanStyle,
          toneReading
        );
        const spokenText = addHumanTextureForTts(
          replyText.slice(0, 1800),
          activeMode,
          emotion,
          friendStyle,
          rootsStyle,
          groundStyle,
          toneReading,
          coachStyle,
          humanStyle
        );
        const tts = await audioAi.interactions.create({
          model: 'gemini-3.8-flash-lite-tts',
          input: [
            {
              type: 'text',
              text: spokenText,
              annotations: [{ type: 'speech_metadata', style }],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [{ language: getTtsLanguageCode(language), voice: resolved.voiceName }],
          },
          store: false,
        });
        if (tts.output_audio?.data) {
          audioBase64Out = tts.output_audio.data;
          audioMimeOut = tts.output_audio.mime_type || 'audio/wav';
        }
      } catch {
        // Voice synthesis is optional if briefly busy
      }
    }

    res.json({
      userText,
      replyText,
      emotion,
      toneReading,
      voiceLabel: resolved.label,
      citations,
      actions,
      audioBase64: audioBase64Out,
      audioMimeType: audioMimeOut,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Dedicated vocal tone & emotional authenticity endpoint (raw audio or text)
app.post('/api/tone/analyze', async (req, res) => {
  try {
    const { text, audioBase64, audioMimeType, history } = req.body as {
      text?: string;
      audioBase64?: string;
      audioMimeType?: string;
      history?: Array<{ role: string; text: string }>;
    };

    if (audioBase64) {
      const result = await analyzeToneFromAudio(audioBase64, audioMimeType, text);
      res.json(result);
      return;
    }

    const clean = (text || '').trim();
    if (!clean) {
      res.status(400).json({ error: 'Share a voice clip or a few words first.' });
      return;
    }

    const tone = await analyzeToneFromText(clean, history);
    res.json({ transcript: clean, tone });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Live Google Search grounded News briefing — strictly latest / yesterday / verified credible outlets
app.post('/api/news', async (req, res) => {
  try {
    const { region, topic, length, calmMode, query, timeframe, newsStyle } = req.body as {
      region?: string;
      topic?: string;
      length?: 'flash' | 'brief' | 'deep';
      calmMode?: boolean;
      query?: string;
      timeframe?: 'today' | 'yesterday' | 'week';
      newsStyle?: string;
    };

    const feed = await fetchVerifiedNews({
      region: region || 'World',
      topic: topic || 'Top Stories',
      timeframe: timeframe || 'today',
      query: query?.trim() || undefined,
      limit: length === 'deep' ? 8 : 6,
    });

    const scopeLabel = query?.trim() || region || 'World';
    const styleIntros: Record<string, string> = {
      anchor: `${calmMode ? 'Calm' : 'Live'} desk briefing for ${scopeLabel} — ${feed.timeframeLabel}.`,
      analyst: `Connecting the moves and ripple effects across ${scopeLabel} — ${feed.timeframeLabel}.`,
      brief: `Rapid headline sweep for ${scopeLabel} — ${feed.timeframeLabel}.`,
      optimist: `Constructive developments and solutions leading ${scopeLabel} — ${feed.timeframeLabel}.`,
      skeptic: `Verified facts separated from noise for ${scopeLabel} — ${feed.timeframeLabel}.`,
      local: `What actually hits daily life and wallets in ${scopeLabel} — ${feed.timeframeLabel}.`,
    };

    const intro =
      feed.stories.length > 0
        ? styleIntros[newsStyle || 'anchor'] || styleIntros.anchor
        : `No fresh verified dispatches matched right now for ${scopeLabel}.`;

    res.json({
      digestIntro: intro,
      stories: feed.stories,
      sources: feed.stories.flatMap((s) => s.sources).slice(0, 6),
      fetchedAt: feed.fetchedAt,
      timeframeLabel: feed.timeframeLabel,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

const FRIEND_FUN_FALLBACKS: Record<string, string[]> = {
  joke: [
    'My friend asked why I never check my bank app after Friday night. I told him I prefer mysteries over horror.',
    'Adulting is just saying “after this week things will calm down” until you’re 74.',
    'I opened my fridge three times expecting new food to spawn. Turns out lowering my standards is the real update.',
  ],
  roast: [
    'You open the same three apps in a loop like a side quest is suddenly going to appear inside the calculator.',
    'You say “I’m five minutes away” with the confidence of someone who hasn’t found their left shoe yet.',
  ],
  riddle: [
    'Riddle: I speak without a mouth and hear without ears. I have no body, yet I come alive with wind. What am I?\nAnswer: An echo.',
    'Riddle: The more you take away from me, the bigger I get. What am I?\nAnswer: A hole.',
  ],
  wyr: [
    'Would you rather always know when someone is telling a tiny white lie, or always know the exact best thing to say five seconds earlier?',
    'Would you rather have free flights anywhere for life, or never wait in a single line ever again?',
  ],
  story: [
    'A baker left a single warm croissant outside a grumpy neighbor’s door every Sunday without a note. By winter, the neighbor had secretly repainted the baker’s faded sign in gold leaf. Neither ever admitted a thing. They just started leaving two coffees on the step.',
  ],
  hype: [
    'Listen to me: you’ve survived days you swore would break you, and you’re still standing sharper than ever. Walk in there like you earned your seat, because you did. Let’s go make today remember your name.',
  ],
  showerthought: [
    'Your stomach thinks every single potato you eat is mashed.',
    'A library is basically just a neighborhood lending out portals for free.',
  ],
};

// Friend mode fun engine: fresh jokes, roasts, riddles, hot takes, shower thoughts, mini-stories, hype
app.post('/api/friend/fun', async (req, res) => {
  const { kind, friendStyle, topic } = req.body as {
    kind?: 'joke' | 'roast' | 'riddle' | 'wyr' | 'story' | 'hype' | 'showerthought';
    friendStyle?: FriendStyleKey;
    topic?: string;
  };
  const activeKind = kind || 'joke';
  const styleNote =
    friendStyle === 'funny'
      ? 'Extra sharp comedic timing, playful teasing, genuinely laugh-out-loud.'
      : friendStyle === 'serious'
        ? 'Smart, dry, witty rather than goofy.'
        : 'Warm, relatable, feels like a best friend texting or talking.';

  const prompts: Record<string, string> = {
    joke: `Tell one genuinely funny, original, human-sounding joke (NOT a tired cliché about skeletons or atoms)${topic ? ` about ${topic}` : ''}. Short punchy setup + killer punchline.`,
    roast: `Give a hilarious, affectionate best-friend mini-roast (playful, never mean or cruel)${topic ? ` about ${topic}` : ' about someone who checks their phone 100 times a day and opens the fridge expecting new food'}.`,
    riddle: `Give one clever brain-teaser riddle formatted as two clearly separated lines: "Riddle: ..." and "Answer: ...".`,
    wyr: `Give one hilarious or deeply intriguing "Would You Rather" debate question that friends will argue about for 10 minutes.`,
    story: `Tell a wildly entertaining 4-sentence mini-story with a sharp unexpected twist at the end.`,
    hype: `Deliver an unforgettable, fiercely loyal 3-sentence hype speech to fire someone up before a big day.`,
    showerthought: `Share one mind-bending, funny, weirdly true shower thought in 1–2 sentences.`,
  };

  try {
    const text = await runPlausText({
      input: prompts[activeKind] || prompts.joke,
      systemInstruction: `You are Jules, a hilarious, charismatic real human best friend. ${styleNote} No hashtags, no robotic intros.`,
      thinkingLevel: 'minimal',
      timeoutMs: 6000,
    });
    if (text) {
      res.json({ text: stripMarkdownPlain(text) });
      return;
    }
  } catch {
    // Fast curated fallback below
  }
  const pool = FRIEND_FUN_FALLBACKS[activeKind] || FRIEND_FUN_FALLBACKS.joke;
  res.json({ text: pool[Math.floor(Math.random() * pool.length)] });
});

// Work mode utility engine (warroom, breakdown, tone refiner, research, fact-check, meeting prep)
app.post('/api/work/execute', async (req, res) => {
  try {
    const { task, input, tone, workStyle } = req.body as {
      task?: 'warroom' | 'breakdown' | 'rewrite' | 'research' | 'factcheck' | 'meeting' | 'calc';
      input?: string;
      tone?: string;
      workStyle?: WorkStyleKey;
    };

    if (!input?.trim()) {
      res.status(400).json({ error: 'Please enter a prompt or expression first.' });
      return;
    }

    if (task === 'calc') {
      const calc = evaluateArithmetic(input);
      if (!calc.ok) {
        res.status(400).json({ error: calc.error });
        return;
      }
      res.json({ result: calc.formatted, numeric: calc.value });
      return;
    }

    const todayStr = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date());

    const styleInstruction = buildModeSystemInstruction({
      mode: 'work',
      workStyle: workStyle || 'confident',
    });

    const useSearch =
      task === 'research' ||
      task === 'factcheck' ||
      (task === 'warroom' && /(market|rate|price|law|news|2025|2026|competitor|trend|current|latest)/i.test(input));
    let liveSourcesText = '';
    let citations: Array<{ url: string; title?: string; domain?: string }> = [];

    if (useSearch) {
      const liveInfo = await lookupLiveWorldInfo({
        query: input.trim(),
        mode: 'work',
        forceNews: task === 'research' || task === 'factcheck',
      });
      if (liveInfo.contextText) {
        liveSourcesText = liveInfo.contextText;
        citations = liveInfo.citations;
      }
    }

    const prompts: Record<string, string> = {
      warroom: `Treat this as a genuinely complicated, high-stakes task. Tear it apart ruthlessly and practically with:
1. The Real Bottleneck (what actually matters underneath the noise)
2. Hidden Traps (what usually kills this plan)
3. The Smartest Strategy (sharpest asymmetric move)
4. First 48 Hours (exact concrete actions in order)
5. Hard Challenge (one tough question they need to answer before committing)

Problem:
${input}`,
      breakdown: `Break this goal or problem into 5–6 razor-sharp, ordered steps someone can execute immediately:\n\n${input}`,
      rewrite: `Rewrite the following message to sound ${tone || 'direct, calm, and confident'} while preserving exact meaning:\n\n${input}`,
      research: `Today is ${todayStr}. Give a crisp, up-to-date verified briefing with current facts, dates, credible sources, and immediate takeaways about:\n\n${input}${liveSourcesText}`,
      factcheck: `Today is ${todayStr}. Fact-check this claim carefully against the verified reporting below and general known facts. State clearly: SUPPORTED, PARTIALLY TRUE, UNVERIFIED, or UNSUPPORTED, and explain succinctly:\n\n${input}${liveSourcesText}`,
      meeting: `Create a razor-sharp 1-page preparation brief (Goal, 3 High-Leverage Questions, Likely Pushback & Counter, Ideal Close) for:\n\n${input}`,
    };

    try {
      const text = await runPlausText({
        input: prompts[task || 'breakdown'] || prompts.breakdown,
        systemInstruction: styleInstruction,
        thinkingLevel: task === 'warroom' || task === 'meeting' ? 'low' : 'minimal',
        timeoutMs: task === 'warroom' || task === 'meeting' ? 16000 : 11000,
      });
      if (text) {
        res.json({ text: stripMarkdownPlain(text), citations });
        return;
      }
    } catch {
      // Crisp fallback below
    }

    res.json({
      text: liveSourcesText
        ? `Closest verified reporting found right now:${liveSourcesText}`
        : `1. Clarify the exact single outcome you need for "${input.slice(0, 80)}".\n2. Cut every non-essential step until only 3 concrete actions remain.\n3. Time-box the first move to 45 minutes today and review what actually changed.`,
      citations,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Coach mode instant plan builder (workouts, fridge meals, study plans, sleep resets)
app.post('/api/coach/plan', async (req, res) => {
  try {
    const { input, coachStyle } = req.body as {
      input?: string;
      coachStyle?: CoachStyleKey;
    };
    if (!input?.trim()) {
      res.status(400).json({ error: 'Tell Sora what you want to plan first.' });
      return;
    }
    const styleInstruction = buildModeSystemInstruction({
      mode: 'coach',
      coachStyle: coachStyle || 'steady',
    });
    try {
      const text = await runPlausText({
        input: `Build a practical, crisp, step-by-step plan the listener can start right now for: ${input.trim()}. Keep it compact, realistic, and motivating (under 180 words). Plain text only, no markdown.`,
        systemInstruction: styleInstruction,
        thinkingLevel: 'minimal',
        timeoutMs: 12500,
      });
      if (text) {
        res.json({ text: stripMarkdownPlain(text) });
        return;
      }
    } catch {
      // Clean fallback
    }
    res.json({
      text: `Here’s a steady starting plan for "${input.trim()}":\n1. Take 2 minutes to set up your space and grab water.\n2. Run one focused 15-minute round without checking your phone.\n3. Wrap up with a 1-minute note on what felt easiest so tomorrow starts faster.`,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Heart mode: human letters, apologies, boundaries, date nights & repair scripts
app.post('/api/heart/craft', async (req, res) => {
  try {
    const { kind, input, heartStyle, recipient } = req.body as {
      kind?: 'apology' | 'love_note' | 'boundary' | 'date_idea' | 'repair' | 'checkin';
      input?: string;
      heartStyle?: HeartStyleKey;
      recipient?: string;
    };
    const context = input?.trim() || 'someone I genuinely care about';
    const who = recipient?.trim() || 'them';
    const styleInstruction = buildModeSystemInstruction({
      mode: 'heart',
      heartStyle: heartStyle || 'tender',
    });
    const promptMap: Record<string, string> = {
      apology: `Write a short, deeply sincere, zero-defensive apology message to ${who}. Situation: ${context}. Sound completely human and ready to send.`,
      love_note: `Write a warm, unforgettable, grounded note of love or appreciation to ${who} (no cheesy greeting-card clichés). Context: ${context}.`,
      boundary: `Write a calm, firm, loving boundary message to ${who} that protects self-respect without guilt or anger. Context: ${context}.`,
      date_idea: `Give 3 vivid, memorable, realistic date or quality-time ideas tailored to: ${context}. Keep each punchy (2 sentences).`,
      repair: `Help repair tension with ${who}. Give: (1) what likely hurt underneath, (2) one exact calm opening sentence, (3) one listening question. Context: ${context}.`,
      checkin: `Write 2 short, deeply caring check-in messages I can send ${who} right now. Context: ${context}.`,
    };
    try {
      const text = await runPlausText({
        input: `${promptMap[kind || 'love_note'] || promptMap.love_note} Plain text only, no markdown.`,
        systemInstruction: styleInstruction,
        thinkingLevel: kind === 'repair' || kind === 'apology' ? 'low' : 'minimal',
        timeoutMs: 14000,
      });
      if (text) {
        res.json({ text: stripMarkdownPlain(text) });
        return;
      }
    } catch {
      // Warm fallback below
    }
    res.json({
      text: `Hey — I’ve been thinking about you and I just wanted to say clearly how much you matter to me. Whenever you have a quiet minute, I’d love to talk honestly and really hear where your head is at.`,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Haven mode: quiet sanctuary reflections, unsent letters, 3 AM untangling & gentle presence
app.post('/api/haven/hold', async (req, res) => {
  try {
    const { kind, input, havenStyle } = req.body as {
      kind?: 'unsent' | 'untangle' | 'grief' | 'crossroads' | 'night' | 'release';
      input?: string;
      havenStyle?: HavenStyleKey;
    };
    const body = input?.trim() || 'I feel weighed down and just need a quiet minute.';
    const styleInstruction = buildModeSystemInstruction({
      mode: 'haven',
      havenStyle: havenStyle || 'still',
    });
    const promptMap: Record<string, string> = {
      unsent: `The listener just wrote an unsent letter they never plan to send. Respond tenderly, witnessing what it took to write it, without rushing to fix anything:\n\n${body}`,
      untangle: `Gently separate what is genuinely in their control right now from what is heavy noise, in 3 calm short paragraphs:\n\n${body}`,
      grief: `Respond with profound warmth and zero clichés to someone carrying loss or longing:\n\n${body}`,
      crossroads: `Act as a calm mirror for someone at a hard life crossroads. Name the quiet tension on both sides and offer one gentle question that reveals truth:\n\n${body}`,
      night: `It is late and sleep won't come. Offer a slow, comforting, peaceful note that invites the shoulders to drop:\n\n${body}`,
      release: `Acknowledge something heavy the listener is finally setting down tonight. Respond with grace and warmth:\n\n${body}`,
    };
    try {
      const text = await runPlausText({
        input: `${promptMap[kind || 'untangle'] || promptMap.untangle}\nPlain text only, no markdown.`,
        systemInstruction: styleInstruction,
        thinkingLevel: 'low',
        timeoutMs: 14000,
      });
      if (text) {
        res.json({ text: stripMarkdownPlain(text) });
        return;
      }
    } catch {
      // Gentle fallback below
    }
    res.json({
      text: `You don’t have to solve all of this tonight. What you’re carrying makes sense, and it’s okay to let it rest beside you for the next few hours while you catch your breath.`,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Craft mode: creative sparks, lyrics, story openings, dream travel & sharp editing
app.post('/api/craft/spark', async (req, res) => {
  try {
    const { kind, input, craftStyle, vibeTone } = req.body as {
      kind?: 'lyrics' | 'story' | 'travel' | 'edit' | 'names' | 'twist';
      input?: string;
      craftStyle?: CraftStyleKey;
      vibeTone?: 'punchy' | 'lyrical' | 'raw';
    };
    const promptInput = input?.trim() || 'late-night rain in a new city';
    const toneLine =
      vibeTone === 'punchy'
        ? 'Keep rhythm razor-tight, crisp, and high-impact.'
        : vibeTone === 'lyrical'
          ? 'Lean into evocative sensory rhythm and musical phrasing.'
          : vibeTone === 'raw'
            ? 'Keep it stripped-back, candid, unvarnished, and brutally honest.'
            : '';
    const styleInstruction = buildModeSystemInstruction({
      mode: 'craft',
      craftStyle: craftStyle || 'muse',
    });
    const promptMap: Record<string, string> = {
      lyrics: `Write a fresh, emotionally honest 8-line chorus + verse hook (zero clichés) inspired by: ${promptInput}`,
      story: `Write a gripping 1-paragraph opening scene with sharp sensory detail and real human tension for: ${promptInput}`,
      travel: `Sketch a vivid, slow, soulful 24-hour itinerary with neighborhood vibes, local food ideas, and quiet golden-hour moments for: ${promptInput} (remind user to verify live opening hours in Coach Map).`,
      edit: `Tighten and elevate the writing below so every line hits harder while keeping its human voice:\n\n${promptInput}`,
      names: `Generate 8 original, memorable, tasteful names (no generic buzzwords) with a 4-word vibe note each for: ${promptInput}`,
      twist: `Give 3 surprising, brave creative angles or plot twists nobody expects for: ${promptInput}`,
    };
    try {
      const text = await runPlausText({
        input: `${promptMap[kind || 'story'] || promptMap.story} ${toneLine} Plain text only, no markdown.`,
        systemInstruction: styleInstruction,
        thinkingLevel: kind === 'edit' || kind === 'lyrics' || kind === 'story' ? 'low' : 'minimal',
        timeoutMs: 14000,
      });
      if (text) {
        res.json({ text: stripMarkdownPlain(text) });
        return;
      }
    } catch {
      // Creative fallback below
    }
    res.json({
      text: `Three fresh angles for "${promptInput}":\n1. Start right after the mistake instead of before it.\n2. Tell it through one quiet object left on the table.\n3. Strip half the words away and keep only the line that makes you pause.`,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Bridge Mode: real-time warm human translation preserving emotional tone, respect & meaning clarity
app.post('/api/bridge/translate', async (req, res) => {
  try {
    const { text, audioBase64, audioMimeType, fromLang, toLang, tone, contextMode } = req.body as {
      text?: string;
      audioBase64?: string;
      audioMimeType?: string;
      fromLang?: string;
      toLang?: string;
      tone?: 'warm' | 'casual' | 'respectful' | 'clear';
      contextMode?: 'general' | 'medical' | 'travel' | 'family' | 'business';
    };
    const src = (fromLang || 'auto').trim();
    const dst = (toLang || 'es').trim();
    const warmth = tone || 'warm';
    const ctx = contextMode || 'general';
    const rawText = (text || '').trim();

    if (!rawText && !audioBase64) {
      res.status(400).json({ error: 'Speak or type a sentence to translate.' });
      return;
    }

    let sourceText = rawText;
    if (!sourceText && audioBase64) {
      try {
        const mime = (audioMimeType || 'audio/webm').split(';')[0];
        const tx = await audioAi.interactions.create({
          model: 'gemini-3.5-transcribe',
          input: [
            { type: 'audio', data: audioBase64, mime_type: mime },
            {
              type: 'text',
              text: `Transcribe this spoken clip word for word in its original language (${src === 'auto' ? 'detect automatically' : src}). Return only the spoken words.`,
            },
          ],
          store: false,
        });
        sourceText = (tx.output_text || '').trim();
      } catch {
        sourceText = '';
      }
    }

    if (!sourceText) {
      res.status(400).json({ error: 'Could not catch those words clearly — try speaking closer or typing.' });
      return;
    }

    if (src !== 'auto' && src === dst) {
      res.json({
        originalText: sourceText,
        translatedText: sourceText,
        backTranslation: '',
        detectedLang: src,
        toneNote: 'Both sides are set to the same language — pick another language to translate.',
        pronunciation: '',
        contextMode: ctx,
        isFallback: false,
      });
      return;
    }

    const contextGuidance: Record<string, string> = {
      medical:
        'MEDICAL & SAFETY setting: prioritize crystal-clear, unambiguous accuracy for symptoms, allergies, dosages, and urgent help while staying calm and reassuring.',
      travel:
        'TRAVEL & DIRECTIONS setting: make phrasing effortless for locals to understand immediately at airports, transit stops, hotels, or restaurants.',
      family:
        'FAMILY & HEART setting: preserve affection, tenderness, and proper elder respect (use polite/respectful honorific forms when appropriate).',
      business:
        'WORK & FORMAL setting: sound poised, respectful, diplomatic, and professionally natural.',
      general:
        'EVERYDAY HUMAN setting: sound warm, natural, and idiomatic — like a thoughtful human speaking directly to another person.',
    };

    try {
      const jsonText = await runPlausText({
        input: `Translate this spoken message from "${src}" into "${dst}" with a "${warmth}" human tone.
Setting: ${contextGuidance[ctx] || contextGuidance.general}
Message: """${sourceText}"""
Return JSON only with keys:
- translatedText: natural phrasing ready to speak aloud in "${dst}"
- backTranslation: brief plain meaning-check back into ${src === 'auto' ? 'English' : `"${src}"`} so the speaker can confirm exact intent (1 short sentence)
- detectedLang: language name detected in the original message (e.g. "Spanish", "English", "Japanese")
- toneNote: max 12 words explaining formality/nuance/respect (e.g. "Uses respectful 'usted' form suitable for elders or strangers.")
- pronunciation: clear phonetic reading guide using simple English-friendly syllables if the script or rhythm benefits from it, otherwise empty string.`,
        systemInstruction:
          'You are Plaus Bridge, a deeply empathetic, ultra-accurate human interpreter sitting between two people who want to understand each other clearly. Never invent details, never soften critical medical facts, preserve emotional truth and cultural respect, and keep phrasing natural to speak aloud.',
        schema: {
          type: 'object',
          properties: {
            translatedText: { type: 'string' },
            backTranslation: { type: 'string' },
            detectedLang: { type: 'string' },
            toneNote: { type: 'string' },
            pronunciation: { type: 'string' },
          },
          required: ['translatedText'],
        },
        thinkingLevel: 'minimal',
        timeoutMs: 9000,
      });
      const parsed = safeParseJson<{
        translatedText?: string;
        backTranslation?: string;
        detectedLang?: string;
        toneNote?: string;
        pronunciation?: string;
      }>(jsonText, {});
      if (parsed.translatedText) {
        res.json({
          originalText: sourceText,
          translatedText: parsed.translatedText.trim(),
          backTranslation: (parsed.backTranslation || '').trim(),
          detectedLang: (parsed.detectedLang || '').trim(),
          toneNote: (parsed.toneNote || '').trim(),
          pronunciation: (parsed.pronunciation || '').trim(),
          contextMode: ctx,
          isFallback: false,
        });
        return;
      }
    } catch {
      // Clear fallback below so UI shows Retry instead of faking success
    }
    res.json({
      originalText: sourceText,
      translatedText: sourceText,
      backTranslation: '',
      detectedLang: '',
      toneNote: 'Connection paused while translating — tap Retry in a moment.',
      pronunciation: '',
      contextMode: ctx,
      isFallback: true,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// The 5-Year Mirror & Live Conversation Rehearsal
app.post('/api/mirror/reflect', async (req, res) => {
  try {
    const { mode, topic, roleLabel, message, memories, moodSummary, nickname } = req.body as {
      mode?: 'future5' | 'rehearse';
      topic?: string;
      roleLabel?: string;
      message?: string;
      memories?: string[];
      moodSummary?: string;
      nickname?: string;
    };
    const promptMsg = (message || '').trim();
    if (!promptMsg) {
      res.status(400).json({ error: 'Share what you want to reflect on or rehearse.' });
      return;
    }
    const kind = mode === 'rehearse' ? 'rehearse' : 'future5';
    const memoryBlock =
      Array.isArray(memories) && memories.length > 0
        ? `What matters in their real life:\n- ${memories.slice(0, 8).join('\n- ')}`
        : '';
    const who = nickname?.trim() ? `Address them warmly as ${nickname.trim()} when natural.` : '';
    const systemInstruction =
      kind === 'future5'
        ? `You are the listener's own grounded, wiser, compassionate self speaking from five years in the future. You made it through this exact season. You are honest, calm, never preachy, zero clichés, and speak as "I remember when we were standing where you are right now." ${who} ${memoryBlock} ${moodSummary ? `Recent emotional rhythm: ${moodSummary}.` : ''}`
        : `You are playing "${roleLabel || 'the other person'}" in a realistic, respectful conversation rehearsal about: "${topic || 'an important honest talk'}". Respond like a believable real human (with natural nuance, slight defensiveness only when realistic, never cartoon cruelty). Then add one short coaching takeaway at the end.`;

    try {
      const jsonText = await runPlausText({
        input: promptMsg,
        systemInstruction: `${systemInstruction}\nReturn JSON only with keys: reply (2-4 crisp natural spoken sentences), keyTakeaway (one sharp, honest sentence to remember).`,
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            keyTakeaway: { type: 'string' },
          },
          required: ['reply', 'keyTakeaway'],
        },
        thinkingLevel: 'minimal',
        timeoutMs: 10000,
      });
      const parsed = safeParseJson<{ reply?: string; keyTakeaway?: string }>(jsonText, {});
      if (parsed.reply) {
        res.json({
          reply: stripMarkdownPlain(parsed.reply.trim()),
          keyTakeaway: stripMarkdownPlain((parsed.keyTakeaway || '').trim()),
        });
        return;
      }
    } catch {
      // Grounded fallback
    }
    res.json({
      reply:
        kind === 'future5'
          ? `Five years from now, I promise you won't remember the small panic of this week nearly as much as the quiet courage you showed by pausing to think clearly. Take the step that lets you respect yourself tomorrow morning.`
          : `I hear that this matters to you. Give me a second to take it in — what's the one thing you most need me to understand right now so we can actually move forward?`,
      keyTakeaway:
        kind === 'future5'
          ? 'Clarity comes from choosing the path your older self will thank you for, not the loudest fear tonight.'
          : 'Lead with one honest sentence about what you need, then pause and let them answer.',
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Living Memoir ("Your Chapters"): weave real memories, moods, gratitude, runs & talks into a spoken life chapter
app.post('/api/memoir/compose', async (req, res) => {
  try {
    const { nickname, periodLabel, memories, gratitude, moods, runsCount, placesCount, archiveTitles } =
      req.body as {
        nickname?: string;
        periodLabel?: string;
        memories?: string[];
        gratitude?: string[];
        moods?: string[];
        runsCount?: number;
        placesCount?: number;
        archiveTitles?: string[];
      };
    const period = periodLabel?.trim() || new Intl.DateTimeFormat([], { month: 'long', year: 'numeric' }).format(new Date());
    const context = [
      nickname ? `Name: ${nickname}` : '',
      `Chapter period: ${period}`,
      memories?.length ? `Key memories & milestones: ${memories.slice(0, 8).join('; ')}` : '',
      gratitude?.length ? `Gratitude moments: ${gratitude.slice(0, 6).join('; ')}` : '',
      moods?.length ? `Mood arc: ${moods.slice(0, 10).join(', ')}` : '',
      `Runs logged: ${runsCount || 0}, Places saved: ${placesCount || 0}`,
      archiveTitles?.length ? `Notable conversations: ${archiveTitles.slice(0, 5).join('; ')}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const jsonText = await runPlausText({
        input: `Write an intimate, warm, literary yet grounded spoken life-memoir chapter based ONLY on these real fragments (do not invent fake events):\n${context}\nReturn JSON with: title (poetic 3-6 words), highlightLine (one unforgettable sentence), body (3 short warm paragraphs ready to read aloud).`,
        systemInstruction:
          'You are Plaus Memoir Editor. Craft deeply personal, dignified, restrained literary prose — warm like a handwritten journal kept by a lifelong friend, zero clichés or exaggeration.',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            highlightLine: { type: 'string' },
            body: { type: 'string' },
          },
          required: ['title', 'highlightLine', 'body'],
        },
        thinkingLevel: 'minimal',
        timeoutMs: 12000,
      });
      const parsed = safeParseJson<{ title?: string; highlightLine?: string; body?: string }>(jsonText, {});
      const memCount = memories?.length || 0;
      const gratCount = gratitude?.length || 0;
      const runTotal = runsCount || 0;
      const summaryLine = `${memCount} ${memCount === 1 ? 'memory' : 'memories'} · ${gratCount} ${gratCount === 1 ? 'gratitude note' : 'gratitude notes'} · ${runTotal} ${runTotal === 1 ? 'run' : 'runs'}`;
      if (parsed.body) {
        res.json({
          title: stripMarkdownPlain((parsed.title || `${period} — Quiet Momentum`).trim()),
          highlightLine: stripMarkdownPlain((parsed.highlightLine || 'Even ordinary weeks leave traces worth keeping.').trim()),
          body: stripMarkdownPlain(parsed.body.trim()),
          statsSummary: summaryLine,
        });
        return;
      }
    } catch {
      // Gentle fallback
    }
    const memCountFallback = memories?.length || 0;
    const gratCountFallback = gratitude?.length || 0;
    const runTotalFallback = runsCount || 0;
    res.json({
      title: `${period} — Finding Steady Ground`,
      highlightLine: 'You kept showing up, one quiet day at a time.',
      body: `This chapter of ${period} was built out of real, unglamorous moments — the thoughts you chose to write down, the days you paused to check in with yourself, and the small promises you kept.\n\nKeep saving the little things that matter: a joke, a run, a name, a sentence worth remembering. Over time they become the truest record of how far you've come.`,
      statsSummary: `${memCountFallback} ${memCountFallback === 1 ? 'memory' : 'memories'} · ${gratCountFallback} ${gratCountFallback === 1 ? 'gratitude note' : 'gratitude notes'} · ${runTotalFallback} ${runTotalFallback === 1 ? 'run' : 'runs'}`,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Future Voice Letter drafter: help put words to love, pride, or comfort for someone in the future
app.post('/api/letters/craft', async (req, res) => {
  try {
    const { recipient, occasion, feeling } = req.body as {
      recipient?: string;
      occasion?: string;
      feeling?: string;
    };
    const to = recipient?.trim() || 'someone I love';
    const when = occasion?.trim() || 'a future day when you need my voice';
    const note = feeling?.trim() || 'I am proud of you and always cheering for you';
    try {
      const text = await runPlausText({
        input: `Write a deeply moving, completely natural spoken Future Voice Letter to ${to} to be opened on/during "${when}". Heart of what I want to say: "${note}". Keep it 120-180 words, timeless, warm, ready to read aloud into a microphone.`,
        systemInstruction:
          'Write with complete sincerity, specificity, and quiet emotional grace — zero greeting-card clichés, sounding unmistakably like a real human leaving their voice for someone they cherish.',
        thinkingLevel: 'minimal',
        timeoutMs: 10000,
      });
      if (text) {
        res.json({ text: stripMarkdownPlain(text) });
        return;
      }
    } catch {
      // Timeless fallback
    }
    res.json({
      text: `Hey ${to} — if you’re listening to this during ${when}, take a slow breath and know that I meant every word when I sealed this for you. ${note}. You don’t have to have it all figured out today; just trust who you are and keep going gently.`,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Human+ Roundtable: 2–4 distinct personalities across ANY mode respond together & react to each other
app.post('/api/human/council', async (req, res) => {
  try {
    const { question, seats, humanStyle, memories, people, previousTurns, nickname } = req.body as {
      question?: string;
      seats?: Array<{
        id: string;
        mode: string;
        styleId: string;
        name?: string;
        speaker?: string;
        role?: string;
        customPrompt?: string;
      }>;
      humanStyle?: string;
      memories?: string[];
      people?: PersonContextInput[];
      previousTurns?: Array<{ question: string; synthesis: string }>;
      nickname?: string;
    };
    const prompt = (question || '').trim();
    if (!prompt) {
      res.status(400).json({ error: 'Bring a real question or situation to the table first.' });
      return;
    }
    const rawSeats =
      Array.isArray(seats) && seats.length > 0
        ? seats.slice(0, 4)
        : [
            { id: 's1', mode: 'friend', styleId: 'warm', name: 'Jules', role: 'Close Friend' },
            { id: 's2', mode: 'work', styleId: 'straightforward', name: 'Marcus', role: 'Blunt Strategist' },
            { id: 's3', mode: 'heart', styleId: 'tender', name: 'Nora', role: 'Heart & Bonds' },
          ];
    const tableSeats = rawSeats.map((s, idx) => ({
      id: s.id || `s${idx + 1}`,
      mode: s.mode || 'friend',
      styleId: s.styleId || 'warm',
      name: (s.name || s.speaker || `Speaker ${idx + 1}`).trim(),
      role: (s.role || s.mode || 'Perspective').trim(),
      customPrompt: typeof s.customPrompt === 'string' ? s.customPrompt.trim().slice(0, 600) : '',
    }));
    const memNote =
      Array.isArray(memories) && memories.length > 0
        ? `Real context about the listener:\n- ${memories.slice(0, 6).join('\n- ')}`
        : '';
    const peopleNote =
      Array.isArray(people) && people.length > 0
        ? `People who matter to them: ${people
            .slice(0, 6)
            .map((p) => `${p.name} (${p.relation})`)
            .join(', ')}`
        : '';
    const priorNote =
      Array.isArray(previousTurns) && previousTurns.length > 0
        ? `Previous roundtable round(s):\n${previousTurns
            .slice(-2)
            .map((t, i) => `Round ${i + 1}: "${t.question}" -> Takeaway: "${t.synthesis}"`)
            .join('\n')}`
        : '';
    const who = nickname?.trim() ? `Address them naturally as ${nickname.trim()} when fitting.` : '';
    const seatProfiles = tableSeats
      .map((s) => {
        const persona = s.customPrompt
          ? s.customPrompt.replace(/\n/g, ' ').slice(0, 600)
          : getSubPersonaPrompt(s.mode, s.styleId).replace(/\n/g, ' ').slice(0, 420);
        return `- seatId="${s.id}" speaker="${s.name}" (${s.role}): ${persona}`;
      })
      .join('\n');

    try {
      const jsonText = await runPlausText({
        input: `Hold a deeply vivid, sharp, unmistakably human roundtable (${humanStyle || 'council'} vibe) for this question:
"${prompt}"

${priorNote}

Voices seated at the table (honor each speaker's exact voice fingerprint):
${seatProfiles}

Rules:
- Each speaker speaks 2-3 punchy natural spoken sentences ONLY — zero markdown, zero clichés, zero identical phrasing.
- Later speakers should genuinely react to, agree with, or respectfully push back on an earlier speaker BY NAME (so it feels like a real conversation around one table, not separate essays).
- Then write a razor-clear 1-2 sentence "synthesis" distilling the tension into one concrete next step.
Return JSON only with keys: replies (array of { seatId, speaker, text }), synthesis.`,
        systemInstruction: `You are Human+ inside Plaus — a living roundtable where unmistakable human voices sit across from someone who needs honesty, heart, and clarity. ${who} ${memNote} ${peopleNote} Never mention models, prompts, or tools.`,
        schema: {
          type: 'object',
          properties: {
            replies: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  seatId: { type: 'string' },
                  speaker: { type: 'string' },
                  text: { type: 'string' },
                },
                required: ['seatId', 'speaker', 'text'],
              },
            },
            synthesis: { type: 'string' },
          },
          required: ['replies', 'synthesis'],
        },
        thinkingLevel: 'minimal',
        timeoutMs: 22000,
      });
      const parsed = safeParseJson<{
        replies?: Array<{ seatId?: string; speaker?: string; text?: string }>;
        synthesis?: string;
      }>(jsonText, {});
      if (Array.isArray(parsed.replies) && parsed.replies.length > 0) {
        const merged = tableSeats.map((s) => {
          const hit = parsed.replies?.find((r) => r.seatId === s.id || r.speaker === s.name);
          return {
            seatId: s.id,
            speaker: s.name,
            mode: s.mode,
            text: stripMarkdownPlain(
              (hit?.text || `I hear how much weight this carries — take one honest step forward without losing yourself.`).trim()
            ),
          };
        });
        res.json({
          replies: merged,
          synthesis: stripMarkdownPlain(
            (parsed.synthesis || 'Listen closely to what gave you relief to read, then take one calm step today.').trim()
          ),
        });
        return;
      }
    } catch (err) {
      console.warn('Human+ council fallback:', err instanceof Error ? err.message : err);
    }
    res.json({
      replies: tableSeats.map((s, idx) => ({
        seatId: s.id,
        speaker: s.name,
        mode: s.mode,
        text:
          idx === 0
            ? `First, breathe — you don’t have to solve the entire year tonight. What part of this is actually draining you most right now?`
            : idx === 1
              ? `Look at the concrete trade-off: what happens if you do nothing for 30 days versus taking one small reversible step this week?`
              : `Protect your peace and the people you genuinely love. Choose the option you can still respect in the quiet morning after.`,
      })),
      synthesis: 'Pick the smallest honest move that respects both your heart and your future self.',
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Roots Mode: bedtime stories, elder life-story interviews, patient homework & family lore
app.post('/api/roots/craft', async (req, res) => {
  try {
    const { kind, input, rootsStyle } = req.body as {
      kind?: 'bedtime' | 'elder' | 'homework' | 'tradition';
      input?: string;
      rootsStyle?: string;
    };
    const prompt = (input || '').trim();
    if (!prompt) {
      res.status(400).json({ error: 'Share a child’s name, topic, or family moment first.' });
      return;
    }
    const modePrompt: Record<string, string> = {
      bedtime: `Write a gentle, soothing, original bedtime story ready to read aloud slowly (220-320 words) based on: "${prompt}". End with a calm sleepy closing line. Plain prose only, no markdown.`,
      elder: `Create 6 deeply warm, respectful, memory-sparking interview questions to ask an elder about: "${prompt}". Include one short tip for recording their story softly. Plain text only, no markdown.`,
      homework: `Explain "${prompt}" patiently and clearly in simple everyday steps with one playful analogy and one gentle check-in question at the end. Plain text only, no markdown.`,
      tradition: `Suggest 3 meaningful, warm, low-cost family traditions or dinner conversation rituals around: "${prompt}". Plain text only, no markdown.`,
    };
    try {
      const text = await runPlausText({
        input: modePrompt[kind || 'bedtime'] || modePrompt.bedtime,
        systemInstruction: buildModeSystemInstruction({
          mode: 'roots',
          rootsStyle: (rootsStyle as 'bedtime') || 'bedtime',
        }),
        thinkingLevel: 'minimal',
        timeoutMs: 13000,
      });
      if (text) {
        res.json({ text: stripMarkdownPlain(text) });
        return;
      }
    } catch {
      // Gentle fallback
    }
    res.json({
      text:
        kind === 'elder'
          ? `Here are three warm questions to begin: 1. What did the kitchen smell like on mornings when you were young? 2. Who taught you how to stay brave when things felt uncertain? 3. What family recipe or saying do you hope we never forget?`
          : `Once, as evening settled softly over the rooftops, the quiet wind carried a promise of rest. Every busy thought tucked itself in, one small lantern at a time, until everything felt safe, warm, and ready for tomorrow.`,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Steward Mode: calm, shame-free money & life-decision guidance
app.post('/api/steward/advise', async (req, res) => {
  try {
    const { kind, input, stewardStyle } = req.body as {
      kind?: 'afford' | 'negotiate' | 'debt' | 'rentbuy' | 'subscriptions';
      input?: string;
      stewardStyle?: string;
    };
    const prompt = (input || '').trim();
    if (!prompt) {
      res.status(400).json({ error: 'Describe the money question or number first.' });
      return;
    }
    const liveInfo = await lookupLiveWorldInfo({
      query: prompt,
      mode: 'steward',
      forceFinance: /(rate|fx|usd|eur|gbp|try|ngn|currency|mortgage|inflation|apr|rent|house|home|buy|tax|crypto|btc)/i.test(
        `${kind || ''} ${prompt}`
      ),
    });
    const liveBlock = liveInfo.contextText
      ? `\n\nVerified live financial & economic context (use ONLY numbers shown here — never invent current rates):\n${liveInfo.contextText.trim()}`
      : '';

    const labels: Record<string, string> = {
      afford: `Give a calm, honest "Can I actually afford this?" breakdown with clear trade-offs and buffer check for: "${prompt}".${liveBlock}\nPlain text only, no markdown.`,
      negotiate: `Write a crisp, polite, confident word-for-word negotiation script (plus 2 quick follow-up lines if they push back) for: "${prompt}".${liveBlock}\nPlain text only, no markdown.`,
      debt: `Outline a shame-free, realistic step-by-step payoff order and breathing room plan for: "${prompt}".${liveBlock}\nPlain text only, no markdown.`,
      rentbuy: `Compare the honest practical trade-offs (flexibility, hidden costs, peace of mind, break-even questions) for: "${prompt}".${liveBlock}\nPlain text only, no markdown.`,
      subscriptions: `Help trim quiet spending leaks without making life miserable based on: "${prompt}".${liveBlock}\nPlain text only, no markdown.`,
    };
    try {
      const text = await runPlausText({
        input: labels[kind || 'afford'] || labels.afford,
        systemInstruction: buildModeSystemInstruction({
          mode: 'steward',
          stewardStyle: (stewardStyle as 'calm') || 'calm',
        }),
        thinkingLevel: 'minimal',
        timeoutMs: 13500,
      });
      if (text) {
        res.json({ text: stripMarkdownPlain(text), citations: liveInfo.citations });
        return;
      }
    } catch {
      // Calm fallback
    }
    res.json({
      text: `Pause before deciding: check whether this purchase leaves at least 3 months of essential living buffer untouched, whether you would still choose it 48 hours from now, and what ongoing cost comes after day one.`,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Ground Mode: zero-panic step-by-step calm & safety guidance
app.post('/api/ground/guide', async (req, res) => {
  try {
    const { situation, groundStyle } = req.body as {
      situation?: string;
      groundStyle?: string;
    };
    const topic = (situation || '').trim() || 'Feeling overwhelmed and panicking';
    try {
      const text = await runPlausText({
        input: `Someone needs calm, ultra-clear immediate guidance for: "${topic}".
Give 4 short, numbered, plain-English steps they can read easily right now while stressed. Start with safety / emergency-services reminder ONLY if it is a medical/physical emergency. Keep tone steady, kind, zero fluff. Plain text only, no markdown.`,
        systemInstruction: buildModeSystemInstruction({
          mode: 'ground',
          groundStyle: (groundStyle as 'steady') || 'steady',
        }),
        thinkingLevel: 'minimal',
        timeoutMs: 12000,
      });
      if (text) {
        res.json({ text: stripMarkdownPlain(text) });
        return;
      }
    } catch {
      // Safety fallback
    }
    res.json({
      text: `1. Stop and plant both feet flat on the floor.\n2. Breathe in through your nose for 4 seconds, then exhale slowly for 6 seconds.\n3. Name 3 solid things you can see right now.\n4. If this is a physical emergency, call your local emergency number immediately or tap one of your emergency contacts below.`,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Camera / Photo Reader: translate menus, simplify bills, read medicine labels or letters in plain English
app.post('/api/vision/read', async (req, res) => {
  try {
    const { imageBase64, mimeType, lens, targetLang, note } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      lens?: 'translate' | 'plain' | 'bill' | 'medicine' | 'read';
      targetLang?: string;
      note?: string;
    };
    const rawData = (imageBase64 || '').replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
    if (!rawData) {
      res.status(400).json({ error: 'Please capture or upload a clear photo first.' });
      return;
    }
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const safeMime = allowedMimes.includes((mimeType || '').toLowerCase())
      ? (mimeType as string).toLowerCase()
      : 'image/jpeg';
    const activeLens = lens || 'plain';
    const langLabel = (targetLang || 'English').trim().slice(0, 40);
    const lensInstructions: Record<string, string> = {
      translate: `Translate all meaningful text in this image naturally into ${langLabel}, preserving context (e.g. menu items, signs, prices, warnings).`,
      plain: 'Read the document or sign carefully and explain what it actually says in warm, crystal-clear everyday plain English.',
      bill: 'Inspect this bill, invoice, receipt, or contract page. Highlight amounts due, due dates, recurring charges, hidden fees, auto-renewals, or surprising clauses.',
      medicine: 'Read this medicine label, prescription, or care sheet carefully. List exact visible dosage instructions, timing, and warnings verbatim, and add a calm note to double-check with a pharmacist or doctor if anything is unclear or hard to read.',
      read: 'Transcribe the key text cleanly in readable order and summarize what matters most at a glance.',
    };
    const extraNote = note?.trim() ? `\nThe user specifically asks: "${note.trim().slice(0, 300)}"` : '';

    const interaction = await Promise.race([
      ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: [
          { type: 'image', mime_type: safeMime, data: rawData },
          {
            type: 'text',
            text: `${lensInstructions[activeLens] || lensInstructions.plain}${extraNote}

Rules:
- Read ONLY what is visibly present in the image; if a word or number is blurry or cut off, say so plainly instead of guessing.
- Plain everyday words only, zero markdown symbols (*, #, **).
- Keep spokenText to 2-4 crisp natural sentences someone can listen to comfortably while holding their phone.
Return JSON with keys: title, plainSummary, keyPoints (array of short strings), redFlags (array of warnings/gotchas, empty if none), questionsToAsk (array of 0-3 smart follow-up questions), spokenText.`,
          },
        ],
        system_instruction:
          'You are Plaus Vision Reader by Plaus.Production — calm, accurate, fiercely helpful with real-world photos, bills, menus, letters, and labels. Never mention models, prompts, or automated systems.',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              plainSummary: { type: 'string' },
              keyPoints: { type: 'array', items: { type: 'string' } },
              redFlags: { type: 'array', items: { type: 'string' } },
              questionsToAsk: { type: 'array', items: { type: 'string' } },
              spokenText: { type: 'string' },
            },
            required: ['title', 'plainSummary', 'keyPoints', 'redFlags', 'questionsToAsk', 'spokenText'],
          },
        },
        generation_config: { thinking_level: 'minimal' },
        store: false,
      }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 20000)),
    ]);

    const parsed = safeParseJson<{
      title?: string;
      plainSummary?: string;
      keyPoints?: string[];
      redFlags?: string[];
      questionsToAsk?: string[];
      spokenText?: string;
    }>(interaction.output_text || '', {});

    if (!parsed.plainSummary) {
      res.status(502).json({
        error: 'I could not read that image clearly. Try brighter light and a closer, steadier frame.',
      });
      return;
    }

    res.json({
      title: stripMarkdownPlain((parsed.title || 'Photo reading').trim()),
      plainSummary: stripMarkdownPlain(parsed.plainSummary.trim()),
      keyPoints: (parsed.keyPoints || []).slice(0, 8).map((s) => stripMarkdownPlain(String(s).trim())).filter(Boolean),
      redFlags: (parsed.redFlags || []).slice(0, 6).map((s) => stripMarkdownPlain(String(s).trim())).filter(Boolean),
      questionsToAsk: (parsed.questionsToAsk || []).slice(0, 4).map((s) => stripMarkdownPlain(String(s).trim())).filter(Boolean),
      spokenText: stripMarkdownPlain((parsed.spokenText || parsed.plainSummary).trim()),
    });
  } catch (err) {
    console.warn('Vision read error:', err instanceof Error ? err.message : err);
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Quiet Call Whisper Mode: instant calm reply phrases during live tense calls or meetings
app.post('/api/whisper/coach', async (req, res) => {
  try {
    const { scenario, lastSaid, goal, context } = req.body as {
      scenario?: string;
      lastSaid?: string;
      goal?: string;
      context?: string;
    };
    const heard = (lastSaid || '').trim();
    if (!heard) {
      res.status(400).json({ error: 'Type or paste what they just said.' });
      return;
    }
    const cleanScenario = (scenario || 'Tough call').trim().slice(0, 80);
    const cleanGoal = (goal || 'Stay calm, clear, and protect my peace').trim().slice(0, 180);
    const cleanContext = (context || '').trim().slice(0, 300);

    try {
      const jsonText = await runPlausText({
        input: `Someone is on a live ${cleanScenario} right now and just heard:
"${heard.slice(0, 500)}"
Their goal: ${cleanGoal}
${cleanContext ? `Extra context: ${cleanContext}` : ''}

Give EXACTLY 3 natural spoken replies they can say aloud right now without sounding scripted or stiff:
1. tone: "Calm & Firm"
2. tone: "Warm & Diplomatic"
3. tone: "Short & Direct"
Keep each phrase 1-2 crisp, speakable sentences (max 32 words each). Plain text only, no quotes wrapping them, no markdown.
Also include a 1-sentence "tip" on voice pace, pause, or posture.
Return JSON only with keys: options (array of { tone, phrase }), tip.`,
        systemInstruction:
          'You are Plaus Whisper by Plaus.Production — a quiet, poised human ear helping someone navigate a hard live conversation with grace, leverage, and calm nerve.',
        schema: {
          type: 'object',
          properties: {
            options: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  tone: { type: 'string' },
                  phrase: { type: 'string' },
                },
                required: ['tone', 'phrase'],
              },
            },
            tip: { type: 'string' },
          },
          required: ['options', 'tip'],
        },
        thinkingLevel: 'minimal',
        timeoutMs: 14000,
      });
      const parsed = safeParseJson<{
        options?: Array<{ tone?: string; phrase?: string }>;
        tip?: string;
      }>(jsonText, {});
      if (Array.isArray(parsed.options) && parsed.options.length > 0) {
        res.json({
          options: parsed.options.slice(0, 3).map((o, i) => ({
            tone: stripMarkdownPlain((o.tone || ['Calm & Firm', 'Warm & Diplomatic', 'Short & Direct'][i] || 'Calm').trim()),
            phrase: stripMarkdownPlain((o.phrase || '').trim()),
          })),
          tip: stripMarkdownPlain((parsed.tip || 'Pause two full seconds before speaking — calm silence gives you the room.').trim()),
        });
        return;
      }
    } catch (err) {
      console.warn('Whisper coach fallback:', err instanceof Error ? err.message : err);
    }

    res.json({
      options: [
        {
          tone: 'Calm & Firm',
          phrase: 'I hear your point, and I need to take a day to look at the full details before I commit to that.',
        },
        {
          tone: 'Warm & Diplomatic',
          phrase: 'Thank you for bringing that up — let us both pause for a moment so we can find a fair path that works.',
        },
        {
          tone: 'Short & Direct',
          phrase: 'I cannot say yes right now. Can we confirm the exact numbers in writing first?',
        },
      ],
      tip: 'Pause two full seconds and exhale slowly before you answer — unhurried silence holds your power.',
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Bedtime Story Radio: slow, soothing spoken prose crafted for quiet listening & sleep
app.post('/api/bedtime/story', async (req, res) => {
  try {
    const { audience, name, theme, tone } = req.body as {
      audience?: 'adult' | 'child' | 'nature' | 'memoir';
      name?: string;
      theme?: string;
      tone?: string;
    };
    const kind = audience || 'adult';
    const listener = (name || '').trim().slice(0, 40);
    const motif = (theme || 'a quiet train gliding past lantern-lit hills in gentle rain').trim().slice(0, 200);
    const mood = (tone || 'hushed, warm, unhurried').trim().slice(0, 80);

    const audienceNotes: Record<string, string> = {
      adult: 'A serene, atmospheric, grounded sleep story for an adult whose mind needs to let go of the day. Zero sudden drama or loud conflict.',
      child: 'A tender, cozy, gentle bedtime story for a child filled with soft sensory wonders, kind creatures, and a reassuring sleepy ending.',
      nature: 'A slow, richly sensory nature walk at twilight — soft wind, cool pine, distant shoreline, settling birds, and fading dusk light.',
      memoir: 'A warm, nostalgic fictional vignette of a peaceful evening kitchen, old songs, warm tea, family laughter drifting quiet as lamps dim.',
    };

    try {
      const jsonText = await runPlausText({
        input: `Write a deeply soothing bedtime story designed to be read aloud slowly right before sleep.
Audience: ${audienceNotes[kind] || audienceNotes.adult}
${listener ? `Gently weave in the name "${listener}" softly if natural.` : ''}
Theme/setting: ${motif}
Tone: ${mood}

Rules:
- Length: roughly 360 to 460 words.
- Pacing: calm flowing paragraphs with gentle rhythm and sensory warmth (sounds, warmth, breath, dim golden light).
- Ending: gradually slow down, soften, and leave the listener resting peacefully.
- Plain prose ONLY: zero markdown, zero bullets, zero asterisks, zero stage directions.
Return JSON with keys: title, story.`,
        systemInstruction:
          'You are Plaus Bedtime Radio by Plaus.Production — a late-night storyteller with the unhurried warmth of a calm radio voice in a softly lit room.',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            story: { type: 'string' },
          },
          required: ['title', 'story'],
        },
        thinkingLevel: 'low',
        timeoutMs: 22000,
      });
      const parsed = safeParseJson<{ title?: string; story?: string }>(jsonText, {});
      if (parsed.story && parsed.story.trim().length > 80) {
        res.json({
          title: stripMarkdownPlain((parsed.title || 'A Quiet Evening').trim()),
          story: stripMarkdownPlain(parsed.story.trim()),
        });
        return;
      }
    } catch (err) {
      console.warn('Bedtime story fallback:', err instanceof Error ? err.message : err);
    }

    res.json({
      title: 'Lanterns by the Quiet Harbor',
      story: `Somewhere beyond the last busy street, evening settles over a small harbor like a wool blanket. The water barely speaks, only brushing the wooden posts with a soft, patient rhythm. One by one, the windows above the bakery glow warm amber, then turn low, keeping just enough light for the street to rest.

Down along the pier, a lantern swings slowly in the cool night breeze. The scent of rain lingers faintly on the stone steps, mixed with the gentle cedar smell of moored boats resting side by side. Nothing is asked of them until morning. Nothing is rushing.

High above the harbor, thin clouds drift past a pale crescent moon, unveiling quiet clusters of stars. Far in the distance, a ferry horn lets out a low, soft sigh that dissolves quickly into the mist, leaving the silence even warmer than before.

Back inside a small upstairs room, a kettle has cooled, curtains stir gently by the cracked window, and the day’s unfinished thoughts fold themselves away neatly like letters tied with twine. Each breath enters easily, cool and unhurried, and leaves just a little slower than the one before.

Let your shoulders soften against the pillow. Let the lantern keep watch over the quiet water. Tomorrow will wait patiently outside the door until the first soft grey of dawn, and tonight there is nowhere else you need to be.`,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Plain-English Bill & Contract Checker: spot hidden fees, traps, obligations & draft calm pushback
app.post('/api/doc/check', async (req, res) => {
  try {
    const { text, docKind } = req.body as {
      text?: string;
      docKind?: 'bill' | 'lease' | 'medical' | 'contract' | 'general';
    };
    const raw = (text || '').trim().slice(0, 8000);
    if (raw.length < 15) {
      res.status(400).json({ error: 'Paste at least a sentence or two of the bill, lease, or contract.' });
      return;
    }
    const kind = docKind || 'general';
    const focusNote: Record<string, string> = {
      bill: 'Focus on total due, due dates, late fees, duplicate or vague line items, and auto-pay terms.',
      lease: 'Focus on rent increases, deposit return traps, repair duties, guest/pet limits, notice periods, and early exit penalties.',
      medical: 'Focus on patient responsibility, billing codes/out-of-network notes, itemized errors to check, and financial assistance rights.',
      contract: 'Focus on automatic renewals, exclusivity, IP ownership, termination penalties, payment delays, and liability imbalance.',
      general: 'Focus on plain-English meaning, hidden obligations, deadlines, and unfair surprises.',
    };

    try {
      const jsonText = await runPlausText({
        input: `Inspect this ${kind} text carefully in plain, grounded everyday English (${focusNote[kind] || focusNote.general}).
Do not invent numbers or legal facts that aren't in the text. Mention calmly that this is a plain-English reading aid, not formal legal or medical advice.

Text:
"""${raw}"""

Return JSON with keys:
- title (short clear label)
- summary (2-3 plain sentences explaining what this really means)
- whatYouOweOrCommit (array of short bullet strings listing exact numbers, dates, or duties mentioned)
- redFlags (array of short strings highlighting traps, vague charges, unfair clauses, or missing info)
- questionsToAsk (array of 2-4 crisp questions to ask the sender/landlord/provider)
- suggestedReply (a short, calm, firm message you can copy and send asking for clarification or fairness)
Plain text only inside every field — zero markdown.`,
        systemInstruction:
          'You are Plaus Plain Check by Plaus.Production — sharp, protective, calm, translating dense paperwork into clear everyday language.',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            summary: { type: 'string' },
            whatYouOweOrCommit: { type: 'array', items: { type: 'string' } },
            redFlags: { type: 'array', items: { type: 'string' } },
            questionsToAsk: { type: 'array', items: { type: 'string' } },
            suggestedReply: { type: 'string' },
          },
          required: ['title', 'summary', 'whatYouOweOrCommit', 'redFlags', 'questionsToAsk', 'suggestedReply'],
        },
        thinkingLevel: 'low',
        timeoutMs: 20000,
      });
      const parsed = safeParseJson<{
        title?: string;
        summary?: string;
        whatYouOweOrCommit?: string[];
        redFlags?: string[];
        questionsToAsk?: string[];
        suggestedReply?: string;
      }>(jsonText, {});
      if (parsed.summary) {
        res.json({
          title: stripMarkdownPlain((parsed.title || 'Plain-English check').trim()),
          summary: stripMarkdownPlain(parsed.summary.trim()),
          whatYouOweOrCommit: (parsed.whatYouOweOrCommit || []).slice(0, 8).map((s) => stripMarkdownPlain(String(s).trim())).filter(Boolean),
          redFlags: (parsed.redFlags || []).slice(0, 8).map((s) => stripMarkdownPlain(String(s).trim())).filter(Boolean),
          questionsToAsk: (parsed.questionsToAsk || []).slice(0, 5).map((s) => stripMarkdownPlain(String(s).trim())).filter(Boolean),
          suggestedReply: stripMarkdownPlain((parsed.suggestedReply || '').trim()),
        });
        return;
      }
    } catch (err) {
      console.warn('Doc check fallback:', err instanceof Error ? err.message : err);
    }

    res.json({
      title: 'Quick plain-English review',
      summary: 'I could not complete the full deep scan right now. Before agreeing or paying, verify the exact total, renewal window, and any vague line items in writing.',
      whatYouOweOrCommit: ['Double-check total amount, due date, and automatic renewal clauses before signing or paying.'],
      redFlags: ['Watch for open-ended fees, short cancellation notice windows, or unclear repair/refund responsibility.'],
      questionsToAsk: [
        'Can you send an itemized breakdown of every fee included in this total?',
        'What is the exact notice window and cost to cancel or exit early?',
      ],
      suggestedReply:
        'Thank you for sending this over. Before I confirm, could you please share an itemized breakdown and confirm the cancellation or renewal terms in writing?',
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Voice Dump -> Sorted Life: turn messy voice ramble or typed thoughts into tasks, memories, gratitude & mood
app.post('/api/dump/sort', async (req, res) => {
  try {
    const { text, audioBase64, audioMimeType } = req.body as {
      text?: string;
      audioBase64?: string;
      audioMimeType?: string;
    };
    let rawText = (text || '').trim();
    if (!rawText && audioBase64) {
      try {
        const mime = (audioMimeType || 'audio/webm').split(';')[0];
        const tx = await audioAi.interactions.create({
          model: 'gemini-3.5-transcribe',
          input: [
            { type: 'audio', data: audioBase64, mime_type: mime },
            { type: 'text', text: 'Transcribe this spoken ramble verbatim. Return only the spoken words.' },
          ],
          store: false,
        });
        rawText = (tx.output_text || '').trim();
      } catch {
        rawText = '';
      }
    }
    if (!rawText) {
      res.status(400).json({ error: 'Speak or type a few messy thoughts to sort.' });
      return;
    }
    try {
      const jsonText = await runPlausText({
        input: `Sort this honest brain-dump into calm, practical structure (never invent facts that weren't said):\n"""${rawText}"""\nReturn JSON only with keys:
- reflection (2 calm warm sentences summarizing what matters most here)
- mood (one of: calm, warm, joyful, reflective, anxious, tired, focused, curious, hopeful)
- tasks (array of 0-5 short concrete next actions)
- memories (array of 0-3 meaningful life facts or feelings worth keeping)
- gratitude (short string if a blessing/bright spot was mentioned, otherwise empty string)`,
        systemInstruction: 'You are Plaus Sort. Calmly untangle human thoughts into clear, gentle next steps and memories worth keeping.',
        schema: {
          type: 'object',
          properties: {
            reflection: { type: 'string' },
            mood: { type: 'string' },
            tasks: { type: 'array', items: { type: 'string' } },
            memories: { type: 'array', items: { type: 'string' } },
            gratitude: { type: 'string' },
          },
          required: ['reflection', 'mood', 'tasks', 'memories'],
        },
        thinkingLevel: 'minimal',
        timeoutMs: 9000,
      });
      const parsed = safeParseJson<{
        reflection?: string;
        mood?: string;
        tasks?: string[];
        memories?: string[];
        gratitude?: string;
      }>(jsonText, {});
      if (parsed.reflection) {
        res.json({
          rawText,
          reflection: parsed.reflection.trim(),
          mood: parsed.mood || fallbackToneFromText(rawText).emotion,
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks.slice(0, 5) : [],
          memories: Array.isArray(parsed.memories) ? parsed.memories.slice(0, 3) : [],
          gratitude: (parsed.gratitude || '').trim(),
        });
        return;
      }
    } catch {
      // Clean fallback
    }
    res.json({
      rawText,
      reflection: 'Everything you poured out makes sense. Pick just the single lightest next step below and let the rest wait until tomorrow.',
      mood: fallbackToneFromText(rawText).emotion,
      tasks: [rawText.slice(0, 90)],
      memories: [],
      gratitude: '',
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Bridge Slang & Idiom Decoder: "What does that phrase really mean culturally?"
app.post('/api/bridge/idiom', async (req, res) => {
  try {
    const { phrase, translatedText, sourceLang, targetLang } = req.body as {
      phrase?: string;
      translatedText?: string;
      sourceLang?: string;
      targetLang?: string;
    };
    const text = (translatedText || phrase || '').trim();
    if (!text) {
      res.status(400).json({ error: 'Provide a phrase to unpack.' });
      return;
    }
    try {
      const explanation = await runPlausText({
        input: `Unpack the real-life human meaning, warmth, formality, and any idiom/slang nuance of this phrase (source "${sourceLang || 'auto'}" -> target "${targetLang || 'target'}"):\nOriginal: "${phrase || ''}"\nTranslated: "${text}"\nKeep it super clear in 2-3 short plain sentences.`,
        systemInstruction: 'You are Plaus Bridge Cultural Decoder. Explain subtle tone, elder respect, slang, or idioms so two people genuinely understand each other.',
        thinkingLevel: 'minimal',
        timeoutMs: 9000,
      });
      if (explanation) {
        res.json({ explanation: stripMarkdownPlain(explanation) });
        return;
      }
    } catch {
      // Fallback
    }
    res.json({
      explanation: `This phrase carries natural everyday politeness in "${targetLang || 'the target language'}". Speak it gently and match the other person’s pace.`,
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Circles REST endpoints backed by live WebSocket broadcasts
app.get('/api/circles', (_req, res) => {
  res.json({ circles: listCircles() });
});

app.post('/api/circles', (req, res) => {
  const { name, kind, description, creatorName } = req.body as {
    name?: string;
    kind?: 'family' | 'friends' | 'open';
    description?: string;
    creatorName?: string;
  };
  if (!name?.trim()) {
    res.status(400).json({ error: 'Please give your circle a name.' });
    return;
  }
  const circle = createCircle({
    name,
    kind: kind || 'family',
    description: description || '',
    creatorName: creatorName || 'You',
  });
  broadcastCircleEvent({ type: 'circle_created', circle });
  res.json({ circle });
});

app.post('/api/circles/join', (req, res) => {
  const { code } = req.body as { code?: string };
  if (!code?.trim()) {
    res.status(400).json({ error: 'Enter an invite code.' });
    return;
  }
  const found = findCircleByInviteCode(code);
  if (!found) {
    res.status(404).json({ error: 'No circle matches that invite code yet.' });
    return;
  }
  res.json({ circle: found });
});

app.post('/api/circles/:id/messages', (req, res) => {
  const { author, kind, text, mood, reminderTime } = req.body as {
    author?: string;
    kind?: 'text' | 'voice-spark' | 'pulse' | 'reminder';
    text?: string;
    mood?: string;
    reminderTime?: string;
  };
  if (!text?.trim()) {
    res.status(400).json({ error: 'Write a short message first.' });
    return;
  }
  const saved = addCircleMessage(req.params.id, {
    author: author?.trim() || 'You',
    kind: kind || 'text',
    text: text.trim().slice(0, 500),
    mood,
    reminderTime,
  });
  if (!saved) {
    res.status(404).json({ error: 'Circle not found.' });
    return;
  }
  broadcastCircleEvent({ type: 'message', circleId: req.params.id, message: saved });
  res.json({ message: saved });
});

// Upload & stream real Voice Postcards inside a Circle
app.post('/api/circles/:id/postcards', (req, res) => {
  const { author, caption, audioBase64, mimeType, durationSec, reminderTime } = req.body as {
    author?: string;
    caption?: string;
    audioBase64?: string;
    mimeType?: string;
    durationSec?: number;
    reminderTime?: string;
  };
  if (!audioBase64) {
    res.status(400).json({ error: 'Record a short voice postcard first.' });
    return;
  }
  const cleanMime = sanitizeAudioMime(mimeType);
  const buf = Buffer.from(audioBase64, 'base64');
  if (buf.length > 8 * 1024 * 1024) {
    res.status(400).json({ error: 'Voice postcard is too large. Keep it under 60 seconds.' });
    return;
  }
  const saved = addCircleMessage(
    req.params.id,
    {
      author: author?.trim() || 'You',
      kind: 'postcard',
      text: caption?.trim() || 'Sent a voice postcard.',
      durationSec: Math.min(Math.max(Math.round(durationSec || 1), 1), 180),
      audioMimeType: cleanMime,
      reminderTime: reminderTime?.trim() || undefined,
    },
    buf
  );
  if (!saved) {
    res.status(404).json({ error: 'Circle not found.' });
    return;
  }
  broadcastCircleEvent({ type: 'message', circleId: req.params.id, message: saved });
  res.json({ message: saved });
});

app.get('/api/circles/:id/postcards/:msgId/audio', (req, res) => {
  const found = getPostcardAudioPath(req.params.id, req.params.msgId);
  if (!found) {
    res.status(404).json({ error: 'Voice postcard audio not found.' });
    return;
  }
  res.setHeader('Content-Type', sanitizeAudioMime(found.mimeType));
  const stream = fs.createReadStream(found.filePath);
  stream.on('error', () => {
    if (!res.headersSent) res.status(404).json({ error: 'Voice postcard audio not found.' });
    else res.end();
  });
  stream.pipe(res);
});

// Hosted Group Games right inside Circles
app.post('/api/circles/:id/game', async (req, res) => {
  try {
    const { gameKind, hostName } = req.body as {
      gameKind?: 'trivia' | 'story' | 'whoknows' | 'twotruths' | 'wyr';
      hostName?: string;
    };
    const kind = gameKind || 'trivia';
    const prompts: Record<string, string> = {
      trivia: 'Write one fun, genuinely interesting general-knowledge trivia question everyone in a family or friend group can guess. Format as JSON: { "prompt": "question text", "answer": "short answer + 1 fun fact" }.',
      story: 'Start a hilarious, imaginative collaborative group story with 2 vivid opening sentences ending on a cliffhanger inviting the next person to add a line. Format as JSON: { "prompt": "...", "answer": "" }.',
      whoknows: 'Write one warm, funny "Who in this room is most likely to..." or "Who knows me best?" prompt that gets a family/friend circle laughing. Format as JSON: { "prompt": "...", "answer": "" }.',
      twotruths: 'Give a playful prompt reminding someone to post 2 truths and 1 believable lie in the room right now, plus give a hilarious sample starter topic. Format as JSON: { "prompt": "...", "answer": "" }.',
      wyr: 'Write one wild, hilarious, impossible-to-agree-on "Would You Rather" debate question for a family/friend group. Format as JSON: { "prompt": "...", "answer": "" }.',
    };

    const fallbacks: Record<string, { prompt: string; answer?: string }> = {
      trivia: {
        prompt: 'Which animal has three hearts and blue blood?',
        answer: 'An octopus — two hearts pump blood to the gills, and one pumps it to the rest of the body.',
      },
      story: {
        prompt:
          'At 2:14 AM, every porch light on Maple Street blinked twice except for one house that wasn’t on the map yesterday. When the door creaked open, someone left a warm thermos and a note with your name on it…',
      },
      whoknows: {
        prompt: 'Who in this room would accidentally adopt a stray raccoon on a 10-minute grocery run?',
      },
      twotruths: {
        prompt: 'Your turn: drop 2 truths and 1 believable lie about your most unforgettable trip or meal!',
      },
      wyr: {
        prompt: 'Would you rather only ever speak in whispers or only ever laugh like a cartoon villain?',
      },
    };

    let parsed: { prompt?: string; answer?: string } = {};
    try {
      const raw = await runPlausText({
        input: prompts[kind] || prompts.trivia,
        systemInstruction:
          'You are Jules, a charismatic, warm game host inside a family & friends voice room. Keep prompts sharp, joyful, and natural.',
        schema: {
          type: 'object',
          properties: {
            prompt: { type: 'string' },
            answer: { type: 'string' },
          },
          required: ['prompt'],
        },
        thinkingLevel: 'minimal',
        timeoutMs: 8500,
      });
      parsed = safeParseJson(raw, {});
    } catch {
      parsed = fallbacks[kind] || fallbacks.trivia;
    }

    const fb = fallbacks[kind] || fallbacks.trivia;
    const saved = addCircleMessage(req.params.id, {
      author: hostName ? `Game Host (${hostName})` : 'Game Host',
      kind: 'game',
      gameKind: kind,
      text: stripMarkdownPlain(parsed.prompt || fb.prompt),
      gameAnswer: parsed.answer || fb.answer ? stripMarkdownPlain(parsed.answer || fb.answer || '') : undefined,
    });
    if (!saved) {
      res.status(404).json({ error: 'Circle not found.' });
      return;
    }
    broadcastCircleEvent({ type: 'message', circleId: req.params.id, message: saved });
    res.json({ message: saved });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Quiet Auto-Memory extraction from recent conversation lines
app.post('/api/memories/extract', async (req, res) => {
  try {
    const { lines, existing } = req.body as {
      lines?: Array<{ role: string; text: string }>;
      existing?: string[];
    };
    if (!Array.isArray(lines) || lines.length < 2) {
      res.json({ memories: [] });
      return;
    }
    const transcript = lines
      .slice(-10)
      .map((l) => `${l.role === 'user' ? 'User' : 'Companion'}: ${l.text}`)
      .join('\n');
    const todayIso = new Date().toISOString().slice(0, 10);

    const raw = await runPlausText({
      input: `Today is ${todayIso}. Extract ONLY genuinely meaningful, durable personal facts the user shared (loved ones, birthdays, big upcoming events/exams/meetings, goals, health routines, preferences, inside jokes). Do NOT extract generic small talk or duplicates.
Already known: ${(existing || []).slice(0, 20).join(' | ') || 'none'}.

Conversation:
${transcript}

Return up to 2 crisp new memories.`,
      schema: {
        type: 'object',
        properties: {
          memories: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                text: { type: 'string' },
                category: { type: 'string' },
                followUpDate: { type: 'string' },
              },
              required: ['text', 'category'],
            },
          },
        },
        required: ['memories'],
      },
      thinkingLevel: 'minimal',
      timeoutMs: 5500,
    });

    const parsed = safeParseJson<{
      memories?: Array<{ text: string; category: string; followUpDate?: string }>;
    }>(raw, { memories: [] });
    const allowed = new Set(['person', 'goal', 'date', 'preference', 'joke', 'care']);
    const cleaned = (parsed.memories || [])
      .filter((m) => m.text && m.text.trim().length > 6)
      .slice(0, 2)
      .map((m) => ({
        text: m.text.trim().slice(0, 180),
        category: allowed.has(m.category) ? m.category : 'preference',
        followUpDate:
          m.followUpDate && /^\d{4}-\d{2}-\d{2}$/.test(m.followUpDate) ? m.followUpDate : undefined,
      }));
    res.json({ memories: cleaned });
  } catch {
    res.json({ memories: [] });
  }
});

// Morning Brief & Evening Wind-Down Rituals — blazingly fast with real weather + verified headlines
app.post('/api/ritual', async (req, res) => {
  try {
    const { kind, nickname, city, language, reminders, priorities, memories, emotion } = req.body as {
      kind?: 'morning' | 'evening';
      nickname?: string;
      city?: string;
      language?: string;
      reminders?: Array<{ title: string; time: string }>;
      priorities?: Array<{ text: string; done: boolean }>;
      memories?: Array<{ text: string; followUpDate?: string }>;
      emotion?: string;
    };

    const isMorning = (kind || 'morning') === 'morning';
    const now = new Date();
    const name = nickname?.trim() || 'friend';
    const todayIso = now.toISOString().slice(0, 10);
    const dueMemories = (memories || []).filter((m) => m.followUpDate === todayIso).map((m) => m.text);
    const langHint =
      language && language !== 'auto'
        ? `Write in language code "${language}" naturally.`
        : 'Write in warm natural English.';

    if (isMorning) {
      const [weather, newsFeed] = await Promise.all([
        fetchLiveWeather(city),
        fetchVerifiedNews({ timeframe: 'today', limit: 3 }),
      ]);

      const topHeadlines = newsFeed.stories.map((s) => ({
        headline: s.headline,
        sourceName: s.sourceName,
      }));
      const remList =
        (reminders || [])
          .slice(0, 4)
          .map((r) => `${r.time} ${r.title}`)
          .join(', ') || '';
      const prioList =
        (priorities || [])
          .filter((p) => !p.done)
          .slice(0, 3)
          .map((p) => p.text)
          .join(', ') || '';

      const fallbackGreeting = `Good morning, ${name}. Take a slow breath — today is yours to shape gently.`;
      const fallbackEncouragement = dueMemories[0]
        ? `Thinking of you today regarding: ${dueMemories[0]}.`
        : 'Start with the single thing that matters most, and leave the rest quieter until later.';
      const fallbackReflection = 'What one small win would make tonight feel genuinely peaceful?';
      const fallbackScript = [
        fallbackGreeting,
        weather ? weather.summary : '',
        remList ? `Your reminders today include: ${remList}.` : '',
        topHeadlines.length > 0
          ? `Here are three calm verified headlines: ${topHeadlines
              .map((h) => `${h.sourceName} reports ${h.headline}.`)
              .join(' ')}`
          : '',
        fallbackEncouragement,
      ]
        .filter(Boolean)
        .join(' ');

      let parsed: {
        greeting?: string;
        reflectionPrompt?: string;
        encouragement?: string;
        spokenScript?: string;
      } = {};

      try {
        const raw = await runPlausText({
          input: `${langHint}
Write a warm, grounded Morning Ritual note for ${name}${city ? ` in ${city}` : ''}.
Weather: ${weather?.summary || 'not specified'}.
Reminders: ${remList || 'none'}.
Open priorities: ${prioList || 'none'}.
Top headlines: ${topHeadlines.map((h) => `${h.sourceName}: ${h.headline}`).join(' | ') || 'none'}.
Memory follow-ups due today: ${dueMemories.join('; ') || 'none'}.
Return JSON with: greeting (1 warm sentence), reflectionPrompt (1 grounded question), encouragement (1 uplifting human sentence), spokenScript (natural 35-second spoken morning brief weaving weather, reminders, and top headlines cleanly with zero markdown).`,
          schema: {
            type: 'object',
            properties: {
              greeting: { type: 'string' },
              reflectionPrompt: { type: 'string' },
              encouragement: { type: 'string' },
              spokenScript: { type: 'string' },
            },
            required: ['greeting', 'reflectionPrompt', 'encouragement', 'spokenScript'],
          },
          thinkingLevel: 'minimal',
          timeoutMs: 8500,
        });
        parsed = safeParseJson(raw, {});
      } catch {
        parsed = {};
      }

      res.json({
        kind: 'morning',
        greeting: stripMarkdownPlain(parsed.greeting || fallbackGreeting),
        weatherSummary: weather?.summary || (city ? `${city}: Clear skies ahead — open Day settings anytime to update your city.` : undefined),
        topHeadlines,
        reflectionPrompt: stripMarkdownPlain(parsed.reflectionPrompt || fallbackReflection),
        encouragement: stripMarkdownPlain(parsed.encouragement || fallbackEncouragement),
        spokenScript: stripMarkdownPlain(parsed.spokenScript || fallbackScript),
        generatedAt: now.toISOString(),
      });
      return;
    }

    const doneCount = (priorities || []).filter((p) => p.done).length;
    const fallbackEvening = {
      greeting: `Soft evening, ${name}. You made it through today.`,
      reflectionPrompt: 'What is one heavy thought you can quietly set down until morning?',
      encouragement:
        doneCount > 0
          ? `You moved ${doneCount} priority task${doneCount > 1 ? 's' : ''} forward today — that truly counts.`
          : 'Rest is not earned by exhaustion. Let your shoulders drop and breathe slowly.',
      spokenScript: `Good evening, ${name}. Let the noise of today fade out behind you. Unclench your jaw, drop your shoulders, and take a slow breath in for four seconds. Whatever didn’t finish can wait safely until morning. You did enough today. Rest deeply.`,
    };

    let parsed: {
      greeting?: string;
      reflectionPrompt?: string;
      encouragement?: string;
      spokenScript?: string;
    } = {};

    try {
      const raw = await runPlausText({
        input: `${langHint}
Prepare a deeply calming Evening Wind-Down for ${name} feeling ${emotion || 'reflective'}. Finished ${doneCount} priority task(s) today.
Return JSON: greeting, reflectionPrompt, encouragement, spokenScript (gentle 30-second wind-down script, zero markdown).`,
        schema: {
          type: 'object',
          properties: {
            greeting: { type: 'string' },
            reflectionPrompt: { type: 'string' },
            encouragement: { type: 'string' },
            spokenScript: { type: 'string' },
          },
          required: ['greeting', 'reflectionPrompt', 'encouragement', 'spokenScript'],
        },
        thinkingLevel: 'minimal',
        timeoutMs: 8000,
      });
      parsed = safeParseJson(raw, {});
    } catch {
      parsed = {};
    }

    res.json({
      kind: 'evening',
      greeting: stripMarkdownPlain(parsed.greeting || fallbackEvening.greeting),
      reflectionPrompt: stripMarkdownPlain(parsed.reflectionPrompt || fallbackEvening.reflectionPrompt),
      encouragement: stripMarkdownPlain(parsed.encouragement || fallbackEvening.encouragement),
      spokenScript: stripMarkdownPlain(parsed.spokenScript || fallbackEvening.spokenScript),
      generatedAt: now.toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: getApiErrorMessage(err) });
  }
});

// Cross-Device Sync Spaces (instant sync between iPhone, iPad, and desktop without external logins)
const MAX_SYNC_BYTES = 512 * 1024;
function parseSyncPayload(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  try {
    if (JSON.stringify(raw).length > MAX_SYNC_BYTES) return null;
    return raw as Record<string, unknown>;
  } catch {
    return null;
  }
}

app.post('/api/sync/create', (req, res) => {
  const payload = parseSyncPayload(req.body?.payload ?? {});
  if (!payload) {
    res.status(400).json({ error: 'Sync data is invalid or too large.' });
    return;
  }
  const space = createSyncSpace(payload);
  res.json({ code: space.code, updatedAt: space.updatedAt });
});

app.get('/api/sync/:code', (req, res) => {
  const space = getSyncSpace(req.params.code);
  if (!space) {
    res.status(404).json({ error: 'No sync space found for that code.' });
    return;
  }
  res.json({ code: space.code, payload: space.payload, updatedAt: space.updatedAt });
});

app.post('/api/sync/:code/push', (req, res) => {
  const payload = parseSyncPayload(req.body?.payload);
  if (!payload) {
    res.status(400).json({ error: 'Sync data is invalid or too large.' });
    return;
  }
  const space = upsertSyncSpace(req.params.code, payload);
  if (!space) {
    res.status(400).json({ error: 'Invalid sync code.' });
    return;
  }
  res.json({ code: space.code, updatedAt: space.updatedAt });
});

// Return clean JSON 404 for unknown /api/* routes instead of SPA HTML
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

// Final JSON error guard so internal errors never emit HTML stack traces
app.use(
  (
    err: Error,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (req.path.startsWith('/api/')) {
      res.status(500).json({ error: getApiErrorMessage(err) });
      return;
    }
    res.status(500).send('Something went wrong. Please refresh.');
  }
);

// Mount Vite in dev or static dist in production
async function bootstrap() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Plaus.Production server ready on http://localhost:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled async rejection:', reason instanceof Error ? reason.message : reason);
  });
}

bootstrap().catch(() => {
  console.error('Plaus.Production server failed to start.');
  process.exit(1);
});
