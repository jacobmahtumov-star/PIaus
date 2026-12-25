import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface StoredVoiceProfile {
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

export interface StoredCircleMessage {
  id: string;
  author: string;
  kind: 'text' | 'voice-spark' | 'pulse' | 'reminder' | 'postcard' | 'game';
  text: string;
  mood?: string;
  timestamp: string;
  reminderTime?: string;
  durationSec?: number;
  hasAudio?: boolean;
  audioMimeType?: string;
  gameKind?: 'trivia' | 'story' | 'whoknows' | 'twotruths' | 'wyr';
  gameAnswer?: string;
}

export interface StoredCircle {
  id: string;
  name: string;
  kind: 'family' | 'friends' | 'open';
  description: string;
  inviteCode: string;
  prompt?: string;
  members: string[];
  messages: StoredCircleMessage[];
  createdAt: string;
}

export interface SyncSpace {
  code: string;
  payload: Record<string, unknown>;
  updatedAt: string;
}

interface PersistedState {
  voices: StoredVoiceProfile[];
  circles: StoredCircle[];
  syncSpaces: Record<string, SyncSpace>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'plaus-state.json');
const SAMPLES_DIR = path.join(DATA_DIR, 'voice-samples');
const POSTCARDS_DIR = path.join(DATA_DIR, 'postcards');

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(SAMPLES_DIR)) {
    fs.mkdirSync(SAMPLES_DIR, { recursive: true });
  }
  if (!fs.existsSync(POSTCARDS_DIR)) {
    fs.mkdirSync(POSTCARDS_DIR, { recursive: true });
  }
}

function safeFileInDir(baseDir: string, id: string): string | null {
  const cleanId = path.basename(id).replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId || cleanId !== id) return null;
  const resolvedBase = path.resolve(baseDir);
  const resolved = path.resolve(resolvedBase, `${cleanId}.bin`);
  if (!resolved.startsWith(resolvedBase + path.sep)) return null;
  return resolved;
}

const MAX_SYNC_SPACES = 2000;
const MAX_SYNC_CODE_RE = /^[A-Z0-9-]{4,14}$/;

const OPEN_TABLE_PROMPTS = [
  'What small moment made today feel lighter?',
  'What song instantly feels like home to you?',
  'If you could send one quiet sentence to your younger self, what would it be?',
  'Who are you thinking of right now, and why?',
];

function createInitialState(): PersistedState {
  const prompt = OPEN_TABLE_PROMPTS[new Date().getDay() % OPEN_TABLE_PROMPTS.length];
  return {
    voices: [],
    syncSpaces: {},
    circles: [
      {
        id: 'family-hearth',
        name: 'Family Hearth',
        kind: 'family',
        description:
          'A quiet private room for parents, siblings, and elders. Share voice postcards, gentle reminders, games, and thinking-of-you pulses.',
        inviteCode: 'HOME-24',
        members: ['You'],
        messages: [
          {
            id: 'welcome-family',
            author: 'Plaus Room',
            kind: 'text',
            text: 'Share invite code HOME-24 or send a voice postcard so your family hears your real voice anytime.',
            timestamp: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
      },
      {
        id: 'inner-friends',
        name: 'Inner Friends',
        kind: 'friends',
        description:
          'No feeds, no follower counts. Drop voice postcards, host trivia or story chains, and send warm check-ins.',
        inviteCode: 'SOUL-08',
        members: ['You'],
        messages: [
          {
            id: 'welcome-friends',
            author: 'Plaus Room',
            kind: 'text',
            text: 'Start a game round above or send a quiet pulse whenever you think of a friend.',
            timestamp: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
      },
      {
        id: 'open-table',
        name: 'Open Table',
        kind: 'open',
        description:
          'One daily human prompt shared with kind strangers around the world. Leave an honest sentence; zero algorithms or likes.',
        inviteCode: 'OPEN-01',
        prompt,
        members: ['You'],
        messages: [
          {
            id: 'welcome-open',
            author: 'Today’s Prompt',
            kind: 'text',
            text: prompt,
            timestamp: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

let cachedState: PersistedState | null = null;

function loadState(): PersistedState {
  if (cachedState) return cachedState;
  ensureDirs();
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.voices) && Array.isArray(parsed.circles)) {
        cachedState = {
          voices: parsed.voices,
          circles: parsed.circles,
          syncSpaces: parsed.syncSpaces || {},
        };
        return cachedState;
      }
    }
  } catch (err) {
    console.warn('Could not read saved state, initializing fresh:', err);
  }
  cachedState = createInitialState();
  saveState();
  return cachedState;
}

function saveState() {
  if (!cachedState) return;
  ensureDirs();
  const tmpFile = `${STATE_FILE}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(tmpFile, JSON.stringify(cachedState, null, 2), 'utf-8');
    fs.renameSync(tmpFile, STATE_FILE);
  } catch (err) {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
      // Ignore cleanup errors
    }
    console.error('Failed to persist state:', err);
  }
}

export function listVoiceProfiles(): StoredVoiceProfile[] {
  return loadState().voices;
}

export function getVoiceProfile(id: string): StoredVoiceProfile | undefined {
  return loadState().voices.find((v) => v.id === id);
}

export function addVoiceProfile(
  profile: Omit<StoredVoiceProfile, 'id' | 'createdAt' | 'hasSampleAudio'>,
  audioBuffer?: Buffer
): StoredVoiceProfile {
  const state = loadState();
  const id = `voice_${crypto.randomBytes(6).toString('hex')}`;
  let hasSampleAudio = false;

  if (audioBuffer && audioBuffer.length > 0) {
    ensureDirs();
    fs.writeFileSync(path.join(SAMPLES_DIR, `${id}.bin`), audioBuffer);
    hasSampleAudio = true;
  }

  const record: StoredVoiceProfile = {
    ...profile,
    id,
    hasSampleAudio,
    createdAt: new Date().toISOString(),
  };

  state.voices.unshift(record);
  saveState();
  return record;
}

export function deleteVoiceProfile(id: string): boolean {
  const state = loadState();
  const before = state.voices.length;
  state.voices = state.voices.filter((v) => v.id !== id);
  if (state.voices.length !== before) {
    saveState();
    const samplePath = safeFileInDir(SAMPLES_DIR, id);
    if (samplePath && fs.existsSync(samplePath)) {
      try {
        fs.unlinkSync(samplePath);
      } catch {
        // Ignore cleanup errors
      }
    }
    return true;
  }
  return false;
}

export function getVoiceSamplePath(id: string): { filePath: string; mimeType: string } | null {
  const voice = getVoiceProfile(id);
  if (!voice || !voice.hasSampleAudio) return null;
  const filePath = safeFileInDir(SAMPLES_DIR, id);
  if (!filePath || !fs.existsSync(filePath)) return null;
  return { filePath, mimeType: voice.sampleMimeType || 'audio/webm' };
}

export function listCircles(): StoredCircle[] {
  return loadState().circles;
}

export function createCircle(params: {
  name: string;
  kind: 'family' | 'friends' | 'open';
  description: string;
  creatorName: string;
}): StoredCircle {
  const state = loadState();
  const code = `${params.kind.slice(0, 3).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const circle: StoredCircle = {
    id: `circle_${crypto.randomBytes(5).toString('hex')}`,
    name: params.name.trim(),
    kind: params.kind,
    description: params.description.trim() || 'A warm space to check in and stay close.',
    inviteCode: code,
    members: [params.creatorName.trim() || 'You'],
    messages: [
      {
        id: `msg_${crypto.randomBytes(4).toString('hex')}`,
        author: params.creatorName.trim() || 'You',
        kind: 'text',
        text: `Opened this room. Share code ${code} with the people you want close.`,
        timestamp: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
  };
  state.circles.unshift(circle);
  saveState();
  return circle;
}

export function addCircleMessage(
  circleId: string,
  msg: Omit<StoredCircleMessage, 'id' | 'timestamp'>,
  audioBuffer?: Buffer
): StoredCircleMessage | null {
  const state = loadState();
  const circle = state.circles.find((c) => c.id === circleId);
  if (!circle) return null;

  if (msg.author && !circle.members.includes(msg.author)) {
    circle.members.push(msg.author);
  }

  const msgId = `msg_${crypto.randomBytes(5).toString('hex')}`;
  let hasAudio = false;

  if (audioBuffer && audioBuffer.length > 0) {
    ensureDirs();
    fs.writeFileSync(path.join(POSTCARDS_DIR, `${msgId}.bin`), audioBuffer);
    hasAudio = true;
  }

  const record: StoredCircleMessage = {
    ...msg,
    id: msgId,
    hasAudio,
    timestamp: new Date().toISOString(),
  };
  circle.messages.push(record);
  if (circle.messages.length > 180) {
    const removed = circle.messages.slice(0, circle.messages.length - 180);
    circle.messages = circle.messages.slice(-180);
    for (const old of removed) {
      if (old.hasAudio) {
        const oldPath = safeFileInDir(POSTCARDS_DIR, old.id);
        if (oldPath && fs.existsSync(oldPath)) {
          try {
            fs.unlinkSync(oldPath);
          } catch {
            // Ignore cleanup errors
          }
        }
      }
    }
  }
  saveState();
  return record;
}

export function getPostcardAudioPath(
  circleId: string,
  msgId: string
): { filePath: string; mimeType: string } | null {
  const circle = loadState().circles.find((c) => c.id === circleId);
  if (!circle) return null;
  const msg = circle.messages.find((m) => m.id === msgId);
  if (!msg || !msg.hasAudio) return null;
  const filePath = safeFileInDir(POSTCARDS_DIR, msgId);
  if (!filePath || !fs.existsSync(filePath)) return null;
  return { filePath, mimeType: msg.audioMimeType || 'audio/webm' };
}

export function findCircleByInviteCode(code: string): StoredCircle | undefined {
  const normalized = code.trim().toUpperCase();
  return loadState().circles.find((c) => c.inviteCode.toUpperCase() === normalized);
}

function pruneSyncSpaces(spaces: Record<string, SyncSpace>) {
  const keys = Object.keys(spaces);
  if (keys.length <= MAX_SYNC_SPACES) return;
  keys.sort((a, b) => (spaces[a]?.updatedAt || '').localeCompare(spaces[b]?.updatedAt || ''));
  for (let i = 0; i < keys.length - MAX_SYNC_SPACES; i++) {
    delete spaces[keys[i]];
  }
}

// Cross-device Sync Spaces (zero external accounts required)
export function createSyncSpace(payload: Record<string, unknown>): SyncSpace {
  const state = loadState();
  let code = `PLS-${crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5)}`;
  while (Object.prototype.hasOwnProperty.call(state.syncSpaces, code)) {
    code = `PLS-${crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5)}`;
  }
  const space: SyncSpace = {
    code,
    payload,
    updatedAt: new Date().toISOString(),
  };
  state.syncSpaces[code] = space;
  pruneSyncSpaces(state.syncSpaces);
  saveState();
  return space;
}

export function getSyncSpace(code: string): SyncSpace | null {
  const normalized = code.trim().toUpperCase();
  if (!MAX_SYNC_CODE_RE.test(normalized)) return null;
  const spaces = loadState().syncSpaces;
  return Object.prototype.hasOwnProperty.call(spaces, normalized) ? spaces[normalized] : null;
}

export function upsertSyncSpace(code: string, payload: Record<string, unknown>): SyncSpace | null {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 14);
  if (!MAX_SYNC_CODE_RE.test(normalized)) return null;
  const state = loadState();
  const space: SyncSpace = {
    code: normalized,
    payload,
    updatedAt: new Date().toISOString(),
  };
  state.syncSpaces[normalized] = space;
  pruneSyncSpaces(state.syncSpaces);
  saveState();
  return space;
}
