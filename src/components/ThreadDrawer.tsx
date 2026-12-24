import { useState } from 'react';
import { BookmarkPlus, Check, Copy, Trash2, Volume2, X } from 'lucide-react';
import type { ConversationLine, ModeId } from '../types/plaus';

interface ThreadDrawerProps {
  open: boolean;
  onClose: () => void;
  lines: ConversationLine[];
  onSpeak: (text: string, mode: ModeId) => void;
  onSaveArchive: () => void;
  onClear: () => void;
  onNotify: (msg: string) => void;
}

export function ThreadDrawer({
  open,
  onClose,
  lines,
  onSpeak,
  onSaveArchive,
  onClear,
  onNotify,
}: ThreadDrawerProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  if (!open) return null;

  function copyFullThread() {
    const formatted = lines.map((l) => `${l.voiceLabel}: ${l.text}`).join('\n\n');
    navigator.clipboard?.writeText(formatted).catch(() => {});
    setCopiedAll(true);
    onNotify('Copied full conversation.');
    window.setTimeout(() => setCopiedAll(false), 1800);
  }

  function copyText(id: string, text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    onNotify('Copied message.');
    window.setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1600);
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/78 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-6 pt-safe"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[86dvh] rounded-t-3xl sm:rounded-3xl bg-[#121217] border border-white/10 overflow-hidden flex flex-col animate-plaus-in shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-display text-xl text-[#F5F2EC]">Conversation</h2>
            <p className="text-[11px] text-[#9E978B]">{lines.length} messages in this session</p>
          </div>
          <div className="flex items-center gap-1.5">
            {lines.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={copyFullThread}
                  title="Copy full conversation"
                  aria-label="Copy full conversation"
                  className="min-w-[38px] min-h-[38px] rounded-full bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-[#B4ADA1] hover:text-[#79B89B] cursor-pointer"
                >
                  {copiedAll ? <Check className="w-4 h-4 text-[#79B89B]" /> : <Copy className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={onSaveArchive}
                  title="Save to History"
                  className="min-w-[38px] min-h-[38px] rounded-full bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-[#B4ADA1] hover:text-[#E8A054] cursor-pointer"
                >
                  <BookmarkPlus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClear}
                  title="Clear thread"
                  className="min-w-[38px] min-h-[38px] rounded-full bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-[#B4ADA1] hover:text-[#D96B52] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close conversation thread"
              className="min-w-[38px] min-h-[38px] rounded-full bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-[#B4ADA1] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto plaus-scroll p-5 space-y-4">
          {lines.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#7C766C]">
              Your conversation lines will appear here cleanly.
            </p>
          ) : (
            lines.map((line) => {
              const isUser = line.role === 'user';
              return (
                <div
                  key={line.id}
                  className={`flex flex-col gap-1 ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[10px] text-[#7C766C] px-1">{line.voiceLabel}</span>
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-white/[0.08] text-[#F5F2EC]'
                        : 'bg-[#191920] border border-white/[0.07] font-display text-[#F5F2EC]'
                    }`}
                  >
                    {line.text}
                  </div>
                  <div className="flex items-center gap-3 px-1 text-[11px] text-[#7C766C]">
                    <button
                      type="button"
                      onClick={() => copyText(line.id, line.text)}
                      className="hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === line.id ? (
                        <Check className="w-3 h-3 text-[#79B89B]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      {copiedId === line.id ? 'Copied' : 'Copy'}
                    </button>
                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => onSpeak(line.text, line.mode)}
                        className="hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" /> Listen
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
