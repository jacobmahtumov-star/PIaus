import { useState } from 'react';
import { Pencil, Plus, Trash2, UserPlus, Volume2, X } from 'lucide-react';
import { MODE_META, type CustomPersona, type ModeId } from '../types/plaus';

interface CustomPersonaModalProps {
  open: boolean;
  personas: CustomPersona[];
  onClose: () => void;
  onSavePersona: (persona: CustomPersona) => void;
  onDeletePersona: (id: string) => void;
  onSpeakText: (text: string, mode?: ModeId) => Promise<void>;
}

const BASE_MODES: ModeId[] = ['friend', 'work', 'coach', 'heart', 'haven', 'craft', 'roots', 'steward'];

const ACCENT_SWATCHES = ['#E8A054', '#8AB4D8', '#79B89B', '#D98A9E', '#9D8FD8', '#D8B86A', '#C99A72', '#6FB09C'];

export function CustomPersonaModal({
  open,
  personas,
  onClose,
  onSavePersona,
  onDeletePersona,
  onSpeakText,
}: CustomPersonaModalProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [baseMode, setBaseMode] = useState<ModeId>('friend');
  const [tone, setTone] = useState('');
  const [honesty, setHonesty] = useState<'gentle' | 'balanced' | 'radical'>('balanced');
  const [focusRules, setFocusRules] = useState('');
  const [accentHex, setAccentHex] = useState('#E8A054');
  const [error, setError] = useState('');

  if (!open) return null;

  function resetForm() {
    setEditingId(null);
    setName('');
    setRole('');
    setBaseMode('friend');
    setTone('');
    setHonesty('balanced');
    setFocusRules('');
    setAccentHex('#E8A054');
    setError('');
  }

  function startEdit(p: CustomPersona) {
    setEditingId(p.id);
    setName(p.name);
    setRole(p.role);
    setBaseMode(p.baseMode);
    setTone(p.tone);
    setHonesty(p.honesty);
    setFocusRules(p.focusRules);
    setAccentHex(p.accentHex);
    setError('');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Give your personality a memorable name.');
      return;
    }
    const cleanRole = role.trim() || 'Personal Voice';
    const next: CustomPersona = {
      id: editingId || `cp_${Date.now()}`,
      name: name.trim().slice(0, 32),
      role: cleanRole.slice(0, 40),
      baseMode,
      tone: tone.trim().slice(0, 120) || 'Grounded, perceptive, warmly direct',
      honesty,
      focusRules:
        focusRules.trim().slice(0, 420) ||
        'Give honest human perspective without clichés or filler.',
      accentHex,
      createdAt:
        personas.find((p) => p.id === editingId)?.createdAt || new Date().toISOString(),
    };
    onSavePersona(next);
    resetForm();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Custom Personality Creator"
    >
      <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#101014] border border-white/10 shadow-2xl overflow-hidden plaus-sheet-safe">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.08] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#E3C37A]/15 border border-[#E3C37A]/35 flex items-center justify-center text-[#E3C37A] shrink-0">
              <UserPlus className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-medium text-[#F5F2EC] truncate">Custom Personalities</h2>
              <p className="text-[11px] text-[#9E978B] truncate">
                Build voices that sit right at your Human+ table
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close creator"
            className="w-9 h-9 rounded-full bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-[#B4ADA1] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Creator Form */}
          <form
            onSubmit={handleSubmit}
            className="p-4 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-medium text-[#F5F2EC]">
                {editingId ? 'Edit personality' : 'Create a new personality'}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-[11px] text-[#9E978B] hover:text-[#F5F2EC] cursor-pointer"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name (e.g. Aunt Clara, Sharp Editor)"
                className="min-h-[40px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC] placeholder:text-[#7C766C]"
              />
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Short role (e.g. Tough Mentor)"
                className="min-h-[40px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC] placeholder:text-[#7C766C]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={baseMode}
                onChange={(e) => setBaseMode(e.target.value as ModeId)}
                aria-label="Voice timbre"
                className="min-h-[40px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
              >
                {BASE_MODES.map((m) => (
                  <option key={m} value={m} className="bg-[#141418]">
                    Voice style: {MODE_META[m].companionName} ({MODE_META[m].label})
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.08]">
                {(['gentle', 'balanced', 'radical'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setHonesty(lvl)}
                    className={`flex-1 py-1.5 rounded-lg text-[11px] capitalize cursor-pointer transition-colors ${
                      honesty === lvl
                        ? 'bg-[#E3C37A] text-[#0C0C0E] font-medium'
                        : 'text-[#9E978B] hover:text-[#F5F2EC]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              placeholder="Tone (e.g. Dry humor, calm Nigerian elder warmth, concise executive)"
              className="w-full min-h-[40px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC] placeholder:text-[#7C766C]"
            />

            <textarea
              value={focusRules}
              onChange={(e) => setFocusRules(e.target.value)}
              rows={2}
              placeholder="How do they think? (e.g. Always challenges assumptions first, cares about sleep and long-term peace)"
              className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC] placeholder:text-[#7C766C] resize-none"
            />

            <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
              <div className="flex items-center gap-1.5">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Accent ${hex}`}
                    onClick={() => setAccentHex(hex)}
                    className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                      accentHex === hex ? 'scale-110 ring-2 ring-white/70' : 'opacity-70 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>

              <button
                type="submit"
                className="px-4 py-2 min-h-[40px] rounded-xl bg-[#E3C37A] text-[#0C0C0E] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {editingId ? 'Save changes' : 'Add personality'}
              </button>
            </div>
            {error && <p className="text-xs text-[#D96B52]">{error}</p>}
          </form>

          {/* Saved list */}
          <div className="space-y-2.5">
            <h3 className="text-xs text-[#9E978B]">
              Saved personalities ({personas.length})
            </h3>
            {personas.length === 0 ? (
              <p className="text-xs text-[#7C766C] p-4 rounded-2xl bg-white/[0.02] border border-dashed border-white/10 text-center">
                No custom personalities yet. Build one above and invite them straight into Human+ roundtables.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {personas.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: p.accentHex }}
                          />
                          <p className="text-sm font-medium text-[#F5F2EC] truncate">{p.name}</p>
                        </div>
                        <p className="text-[11px] text-[#9E978B] truncate">
                          {p.role} · {p.honesty} honesty
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onSpeakText(
                              `Hey, I'm ${p.name}, your ${p.role}. Bring me the real question and I'll shoot straight with you.`,
                              p.baseMode
                            )
                          }
                          title="Test voice"
                          className="p-1.5 rounded-lg bg-white/[0.05] text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          title="Edit"
                          className="p-1.5 rounded-lg bg-white/[0.05] text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePersona(p.id)}
                          title="Delete"
                          className="p-1.5 rounded-lg bg-white/[0.05] text-[#7C766C] hover:text-[#D96B52] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#B4ADA1] line-clamp-2">{p.tone}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
