import { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Copy,
  HeartPulse,
  Loader2,
  Phone,
  Radio,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import {
  GROUND_STYLES,
  type GroundStyleId,
  type LovedPerson,
  type MedicalSafetyCard,
} from '../../types/plaus';

interface GroundSuiteProps {
  groundStyle: GroundStyleId;
  onChangeStyle: (s: GroundStyleId) => void;
  medicalCard: MedicalSafetyCard;
  onUpdateMedicalCard: (card: MedicalSafetyCard) => void;
  emergencyContacts: LovedPerson[];
  onSpeakText: (text: string) => Promise<void>;
  onSendEmergencyPulse?: () => void;
  onOpenPhotoReader?: (lens?: 'medicine' | 'plain') => void;
}

const EMERGENCY_NUMBERS: Array<{ region: string; number: string; note: string }> = [
  { region: 'US / Canada', number: '911', note: '988 for crisis support' },
  { region: 'UK', number: '999', note: '111 non-urgent medical' },
  { region: 'EU / Europe', number: '112', note: 'Works across all EU nations' },
  { region: 'Nigeria', number: '112', note: 'National emergency line' },
  { region: 'Australia', number: '000', note: '13 11 14 Lifeline' },
  { region: 'India', number: '112', note: '108 ambulance' },
];

// Always works 100% offline with zero network required
const OFFLINE_CARDS: Array<{ id: string; title: string; steps: string[] }> = [
  {
    id: 'panic',
    title: 'Panic attack / can’t breathe',
    steps: [
      'Sit down and press both feet flat against the ground.',
      'Breathe in softly for 4 seconds, exhale longer for 6 seconds.',
      'Look around: name 5 things you see, 4 you can touch, 3 you hear.',
      'You are safe right now. This wave peaks within minutes and passes.',
    ],
  },
  {
    id: 'choking',
    title: 'Someone is choking',
    steps: [
      'Call local emergency services immediately if they cannot speak or cough.',
      'Stand behind them, lean them forward, give 5 firm back blows between the shoulder blades.',
      'Give 5 firm inward-and-upward abdominal thrusts just above the navel.',
      'Alternate 5 back blows and 5 thrusts until the airway clears or help arrives.',
    ],
  },
  {
    id: 'burn',
    title: 'Minor burn',
    steps: [
      'Hold under cool (never ice-cold) running water for 15–20 minutes.',
      'Remove rings or tight watches gently before swelling starts.',
      'Cover loosely with clean non-fluffy cloth or sterile dressing.',
      'Seek urgent care for large, deep, facial, or blistering burns.',
    ],
  },
  {
    id: 'bleeding',
    title: 'Heavy bleeding',
    steps: [
      'Call local emergency services right away.',
      'Press firmly and steadily straight on the wound using a clean cloth.',
      'Do NOT remove soaked cloth — add more layers directly on top.',
      'Keep the person warm and lying flat until paramedics take over.',
    ],
  },
  {
    id: 'allergy',
    title: 'Severe allergic reaction',
    steps: [
      'Call emergency services immediately if lips/throat swell or breathing tightens.',
      'If they carry an epinephrine auto-injector, help use it on the outer thigh.',
      'Keep them sitting up if breathing is hard, or lying flat with legs raised if dizzy.',
      'Stay beside them and note the exact time symptoms started.',
    ],
  },
];

export function GroundSuite({
  groundStyle,
  onChangeStyle,
  medicalCard,
  onUpdateMedicalCard,
  emergencyContacts,
  onSpeakText,
  onSendEmergencyPulse,
  onOpenPhotoReader,
}: GroundSuiteProps) {
  const [activeCardId, setActiveCardId] = useState<string>('panic');
  const [regionIdx, setRegionIdx] = useState(0);
  const [editingCard, setEditingCard] = useState(false);
  const [customTopic, setCustomTopic] = useState('');
  const [guidedReply, setGuidedReply] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pulseSent, setPulseSent] = useState(false);

  const activeCard = OFFLINE_CARDS.find((c) => c.id === activeCardId) || OFFLINE_CARDS[0];
  const emergencyInfo = EMERGENCY_NUMBERS[regionIdx] || EMERGENCY_NUMBERS[0];
  const activeStyle = GROUND_STYLES.find((s) => s.id === groundStyle) || GROUND_STYLES[0];

  async function askGround(topic: string) {
    setLoading(true);
    try {
      const res = await fetch('/api/ground/guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ situation: topic, groundStyle }),
      });
      const data = await res.json();
      if (data.text) setGuidedReply(data.text);
    } catch {
      setGuidedReply(activeCard.steps.map((s, i) => `${i + 1}. ${s}`).join('\n'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#F5F2EC]">Calm voice</span>
          <span className="text-[#D97B6C] truncate">{activeStyle.vibe}</span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto plaus-hscroll pb-0.5">
          {GROUND_STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              title={s.promptHint}
              onClick={() => onChangeStyle(s.id)}
              className={`px-3 py-1.5 min-h-[34px] rounded-xl text-xs whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                groundStyle === s.id
                  ? 'bg-[#D97B6C] border-[#D97B6C] text-[#0C0C0E] font-medium'
                  : 'bg-white/[0.03] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-[#9E978B]">{activeStyle.promptHint}</p>
      </div>

      {/* Emergency Number + Quick Call Bar */}
      <div className="p-4 rounded-2xl bg-[#D96B52]/[0.11] border border-[#D96B52]/32 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-[#D97B6C] shrink-0" />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={regionIdx}
                onChange={(e) => setRegionIdx(Number(e.target.value))}
                className="bg-transparent text-xs font-medium text-[#F5F2EC] border-b border-white/20 pb-0.5 focus:outline-none"
              >
                {EMERGENCY_NUMBERS.map((n, i) => (
                  <option key={n.region} value={i} className="bg-[#141418]">
                    {n.region}
                  </option>
                ))}
              </select>
              <span className="text-xs text-[#F5C7BA] tabular-nums">· {emergencyInfo.note}</span>
            </div>
            <p className="text-[11px] text-[#E5DFD5]/75 mt-0.5">
              Offline-ready safety cards below never need internet.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {onSendEmergencyPulse && (
            <button
              type="button"
              onClick={() => {
                onSendEmergencyPulse();
                setPulseSent(true);
                window.setTimeout(() => setPulseSent(false), 3500);
              }}
              className="px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white/[0.1] hover:bg-white/[0.16] border border-white/15 text-[#F5F2EC] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5 text-[#D97B6C]" />
              {pulseSent ? 'Pulse sent' : 'Alert Circle'}
            </button>
          )}
          <a
            href={`tel:${emergencyInfo.number}`}
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#D96B52] text-white text-xs font-semibold flex items-center justify-center gap-2 shrink-0 tabular-nums"
          >
            <Phone className="w-4 h-4" /> Call {emergencyInfo.number}
          </a>
        </div>
      </div>

      {/* Instant Offline Checklists */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {OFFLINE_CARDS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveCardId(c.id)}
              className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs cursor-pointer transition-colors ${
                activeCardId === c.id
                  ? 'bg-white/[0.13] text-[#F5F2EC] font-medium'
                  : 'text-[#9E978B] hover:text-[#F5F2EC]'
              }`}
            >
              {c.title}
            </button>
          ))}
        </div>

        <ol className="space-y-2 pt-1">
          {activeCard.steps.map((step, i) => (
            <li
              key={step}
              className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] text-sm text-[#F5F2EC]"
            >
              <span className="text-xs font-semibold text-[#D97B6C] tabular-nums mt-0.5 shrink-0">
                {i + 1}.
              </span>
              <span className="leading-snug plaus-selectable">{step}</span>
            </li>
          ))}
        </ol>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={() =>
              onSpeakText(`${activeCard.title}. ${activeCard.steps.map((s, i) => `Step ${i + 1}. ${s}`).join(' ')}`)
            }
            className="px-4 py-2 min-h-[40px] rounded-xl bg-[#D97B6C] text-[#0C0C0E] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" /> Guide me aloud
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (customTopic.trim()) askGround(customTopic.trim());
            }}
            className="flex-1 flex gap-2 min-w-[200px]"
          >
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="Other urgent moment…"
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC] placeholder:text-[#7C766C]"
            />
            <button
              type="submit"
              disabled={loading || !customTopic.trim()}
              className="px-3 min-h-[40px] rounded-xl bg-white/[0.08] text-xs text-[#F5F2EC] cursor-pointer disabled:opacity-40 flex items-center gap-1"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Steps
            </button>
          </form>
        </div>

        {guidedReply && (
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-2.5 animate-plaus-in">
            <p className="text-sm text-[#E5DFD5] whitespace-pre-wrap leading-relaxed plaus-selectable">
              {guidedReply}
            </p>
            <div className="flex items-center gap-3.5 text-xs">
              <button
                type="button"
                onClick={() => onSpeakText(guidedReply)}
                className="text-[#D97B6C] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" /> Read aloud
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(guidedReply).catch(() => {});
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1600);
                }}
                className="text-[#B4ADA1] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#D97B6C]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Personal Medical Safety Card + Emergency Contacts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-4 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#F5F2EC] flex items-center gap-1.5">
              <HeartPulse className="w-4 h-4 text-[#D97B6C]" /> Medical Safety Card
            </span>
            <button
              type="button"
              onClick={() => setEditingCard((v) => !v)}
              className="text-xs text-[#E8A054] cursor-pointer"
            >
              {editingCard ? 'Done' : 'Edit'}
            </button>
          </div>
          {editingCard ? (
            <div className="space-y-2">
              <input
                type="text"
                value={medicalCard.bloodType}
                onChange={(e) => onUpdateMedicalCard({ ...medicalCard, bloodType: e.target.value })}
                placeholder="Blood type (e.g. O+)"
                className="w-full min-h-[38px] px-3 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
              />
              <input
                type="text"
                value={medicalCard.allergies}
                onChange={(e) => onUpdateMedicalCard({ ...medicalCard, allergies: e.target.value })}
                placeholder="Allergies (e.g. Penicillin, Peanuts)"
                className="w-full min-h-[38px] px-3 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
              />
              <input
                type="text"
                value={medicalCard.medications}
                onChange={(e) => onUpdateMedicalCard({ ...medicalCard, medications: e.target.value })}
                placeholder="Daily medications"
                className="w-full min-h-[38px] px-3 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
              />
            </div>
          ) : (
            <div className="space-y-1 text-xs text-[#B4ADA1] plaus-selectable">
              <p>Blood type: <span className="text-[#F5F2EC]">{medicalCard.bloodType || 'Not set'}</span></p>
              <p>Allergies: <span className="text-[#F5F2EC]">{medicalCard.allergies || 'None listed'}</span></p>
              <p>Meds: <span className="text-[#F5F2EC]">{medicalCard.medications || 'None listed'}</span></p>
            </div>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-2">
          <p className="text-xs font-medium text-[#F5F2EC] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#79B89B]" /> Emergency Contacts
          </p>
          {emergencyContacts.length === 0 ? (
            <p className="text-xs text-[#7C766C] leading-relaxed">
              Mark someone as an emergency contact in Day → People so their call button appears right here offline.
            </p>
          ) : (
            <div className="space-y-1.5">
              {emergencyContacts.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#E5DFD5] truncate">
                    {p.name} <span className="text-[#7C766C]">· {p.relation}</span>
                  </span>
                  {p.phone && (
                    <a
                      href={`tel:${p.phone.replace(/[^0-9+*#]/g, '')}`}
                      className="px-2.5 py-1 rounded-lg bg-[#79B89B]/20 text-[#79B89B] font-medium shrink-0 tabular-nums"
                    >
                      Call
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {onOpenPhotoReader && (
        <button
          type="button"
          onClick={() => onOpenPhotoReader('medicine')}
          className="w-full py-2.5 px-4 min-h-[42px] rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] text-xs text-[#F5F2EC] flex items-center justify-center gap-2 cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5 text-[#D97B6C]" /> Snap & read a medicine label or prescription
        </button>
      )}
    </div>
  );
}
