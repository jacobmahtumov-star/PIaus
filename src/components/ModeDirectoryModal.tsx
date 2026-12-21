import { useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGrid, Search, ShieldAlert, Star, X } from 'lucide-react';
import {
  ALL_MODE_IDS,
  MODE_GROUPS,
  MODE_META,
  type ModeId,
} from '../types/plaus';

interface ModeDirectoryModalProps {
  open: boolean;
  activeMode: ModeId;
  pinnedModes?: ModeId[];
  onTogglePinMode?: (mode: ModeId) => void;
  onSelectMode: (mode: ModeId) => void;
  onClose: () => void;
}

const MODE_SHORTCUT_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-'];

// Extra everyday search keywords so people find the exact room even by feeling or need
const MODE_KEYWORDS: Record<ModeId, string> = {
  friend: 'talk chat vent laugh funny warm buddy company lonely',
  human: 'circle roundtable council multiple voices debate perspectives',
  work: 'job career boss email pitch strategy meeting negotiate',
  coach: 'run map route walk focus habit workout recovery stretch',
  steward: 'money budget paycheck bill rent debt afford salary save',
  news: 'headlines world briefing politics economy live today yesterday',
  heart: 'love dating partner marriage family boundary repair parents',
  roots: 'kids child bedtime story homework elder grandma grandpa lore',
  haven: 'sleep 3am grief sad quiet still forgive peace anxious',
  craft: 'write lyric poem song book trip travel idea devil advocate',
  ground: 'emergency panic help safety first aid choking breathing medical card offline',
};

export function ModeDirectoryModal({
  open,
  activeMode,
  pinnedModes = [],
  onTogglePinMode,
  onSelectMode,
  onClose,
}: ModeDirectoryModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [open]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MODE_GROUPS.map((group) => {
      const matched = group.modes.filter((m) => {
        if (!q) return true;
        const meta = MODE_META[m];
        return (
          meta.label.toLowerCase().includes(q) ||
          meta.companionName.toLowerCase().includes(q) ||
          meta.tagline.toLowerCase().includes(q) ||
          group.label.toLowerCase().includes(q) ||
          MODE_KEYWORDS[m].includes(q)
        );
      });
      return { ...group, modes: matched };
    }).filter((g) => g.modes.length > 0);
  }, [query]);

  if (!open) return null;

  const showPinned = !query.trim() && pinnedModes.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="All conversation modes"
      className="fixed inset-0 z-50 bg-black/78 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[88dvh] sm:max-h-[82dvh] rounded-t-3xl sm:rounded-3xl bg-[#111115] border border-white/12 shadow-2xl flex flex-col overflow-hidden animate-plaus-in plaus-sheet-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-white/[0.08] space-y-4 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#9E978B]">
                <LayoutGrid className="w-3.5 h-3.5 text-[#E8A054]" />
                <span>{ALL_MODE_IDS.length} spaces organized into {MODE_GROUPS.length} chapters</span>
              </div>
              <h2 className="font-display text-2xl text-[#F5F2EC] mt-1">All modes</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close mode directory"
              className="min-w-[40px] min-h-[40px] rounded-full bg-white/[0.05] hover:bg-white/[0.12] flex items-center justify-center text-[#B4ADA1] hover:text-[#F5F2EC] cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#7C766C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by mood or topic — money, love, bedtime, panic, run…"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#E8A054]/50"
            />
          </div>
        </div>

        {/* Organized Chapter Grid */}
        <div className="flex-1 overflow-y-auto plaus-scroll px-5 sm:px-6 py-5 space-y-6">
          {showPinned && (
            <section className="space-y-2.5 pb-5 border-b border-white/[0.07]">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-medium text-[#F5F2EC]">Pinned favorites</h3>
                <span className="text-xs text-[#7C766C]">Tap star to update (up to 4)</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {pinnedModes.map((m) => {
                  const meta = MODE_META[m];
                  const active = activeMode === m;
                  return (
                    <button
                      key={`pin-${m}`}
                      type="button"
                      onClick={() => {
                        onSelectMode(m);
                        onClose();
                      }}
                      className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-medium flex items-center gap-2 border cursor-pointer transition-all active:scale-[0.97] ${
                        active
                          ? 'bg-white/[0.1] border-white/25 text-[#F5F2EC]'
                          : 'bg-white/[0.03] border-white/[0.08] text-[#B4ADA1] hover:text-[#F5F2EC] hover:bg-white/[0.07]'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: meta.accentHex }}
                        aria-hidden="true"
                      />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {filteredGroups.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#7C766C]">
              No matching mode for “{query}”. Try words like talk, money, sleep, or help.
            </p>
          ) : (
            filteredGroups.map((group, idx) => (
              <section
                key={group.id}
                className={idx > 0 ? 'pt-5 border-t border-white/[0.07]' : ''}
              >
                <div className="flex items-baseline justify-between gap-3 mb-3 flex-wrap">
                  <h3 className="text-sm font-medium text-[#F5F2EC]">{group.label}</h3>
                  <span className="text-xs text-[#7C766C]">{group.subtitle}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {group.modes.map((m) => {
                    const meta = MODE_META[m];
                    const active = activeMode === m;
                    const pinned = pinnedModes.includes(m);
                    const keyIndex = ALL_MODE_IDS.indexOf(m);
                    const shortcut = MODE_SHORTCUT_KEYS[keyIndex] || '';

                    return (
                      <div
                        key={m}
                        className={`relative rounded-2xl border transition-all flex flex-col ${
                          active
                            ? 'bg-white/[0.08] border-white/25'
                            : 'bg-white/[0.025] border-white/[0.07] hover:bg-white/[0.06] hover:border-white/15'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectMode(m);
                            onClose();
                          }}
                          className="text-left p-3.5 pr-9 flex flex-col gap-1.5 flex-1 cursor-pointer active:scale-[0.98]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: meta.accentHex }}
                                aria-hidden="true"
                              />
                              <span className="text-sm font-medium text-[#F5F2EC] truncate">
                                {meta.label}
                              </span>
                            </span>
                            <span className="text-[11px] font-mono tabular-nums text-[#7C766C] shrink-0">
                              {active ? (
                                <span style={{ color: meta.accentHex }}>Now</span>
                              ) : (
                                shortcut
                              )}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#9E978B]">
                            {meta.companionName}
                            {m === 'ground' ? (
                              <span className="inline-flex items-center gap-1 ml-1.5 text-[#D97B6C]">
                                · <ShieldAlert className="w-3 h-3 inline" /> Offline ready
                              </span>
                            ) : null}
                          </p>
                          <p className="text-xs text-[#B4ADA1] leading-snug line-clamp-2">
                            {meta.tagline}
                          </p>
                        </button>

                        {onTogglePinMode && (
                          <button
                            type="button"
                            onClick={() => onTogglePinMode(m)}
                            aria-label={pinned ? `Unpin ${meta.label}` : `Pin ${meta.label}`}
                            title={pinned ? 'Unpin favorite' : 'Pin to favorites'}
                            className={`absolute top-2.5 right-2 p-1.5 rounded-lg cursor-pointer transition-colors ${
                              pinned
                                ? 'text-[#E8A054]'
                                : 'text-[#7C766C]/70 hover:text-[#F5F2EC]'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${pinned ? 'fill-current' : ''}`} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Footer tip */}
        <div className="px-5 sm:px-6 py-3 border-t border-white/[0.07] flex items-center justify-between gap-3 text-[11px] text-[#7C766C] shrink-0">
          <span>Press G anytime to browse · 1–9, 0, - to jump</span>
          <span className="hidden sm:inline">Esc to close</span>
        </div>
      </div>
    </div>
  );
}
