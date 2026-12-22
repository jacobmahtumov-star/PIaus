import { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { PlausLogo } from './PlausLogo';
import {
  LANGUAGE_OPTIONS,
  MODE_GROUPS,
  type LanguageCode,
} from '../types/plaus';

interface WelcomeModalProps {
  open: boolean;
  initialNickname: string;
  initialCity: string;
  initialLanguage: LanguageCode;
  onComplete: (profile: {
    nickname: string;
    city: string;
    language: LanguageCode;
  }) => void;
  onSkip: () => void;
}

export function WelcomeModal({
  open,
  initialNickname,
  initialCity,
  initialLanguage,
  onComplete,
  onSkip,
}: WelcomeModalProps) {
  const [nickname, setNickname] = useState(initialNickname);
  const [city, setCity] = useState(initialCity);
  const [language, setLanguage] = useState<LanguageCode>(initialLanguage);

  useEffect(() => {
    if (open) {
      setNickname(initialNickname);
      setCity(initialCity);
      setLanguage(initialLanguage);
    }
  }, [open, initialNickname, initialCity, initialLanguage]);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onComplete({
      nickname: nickname.trim(),
      city: city.trim(),
      language,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to PLAUS"
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-md flex items-center justify-center p-4 pt-safe pb-safe"
    >
      <div className="w-full max-w-lg rounded-3xl bg-[#111115] border border-white/12 shadow-2xl overflow-hidden animate-plaus-in">
        <div className="p-6 sm:p-7 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <PlausLogo size={34} accentColor="#E8A054" />
              <div>
                <h2 className="font-display text-2xl text-[#F5F2EC] leading-tight">
                  Welcome to PLAUS
                </h2>
                <p className="text-xs text-[#9E978B] mt-0.5">
                  A calm, private voice companion for everyday life
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSkip}
              aria-label="Skip welcome setup"
              className="min-w-[38px] min-h-[38px] rounded-full bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-[#9E978B] hover:text-[#F5F2EC] cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Calm 4-chapter overview */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 py-3.5 border-y border-white/[0.08]">
            {MODE_GROUPS.map((g) => (
              <div key={g.id}>
                <p className="text-xs font-medium text-[#F5F2EC]">{g.label}</p>
                <p className="text-[11px] text-[#9E978B] leading-snug">{g.subtitle}</p>
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-[#9E978B] mb-1.5">
                What should I call you?
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Your first name or nickname"
                autoFocus
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#E8A054]/60"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#9E978B] mb-1.5">
                  Your city (optional)
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="For local weather & news"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#E8A054]/60"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9E978B] mb-1.5">
                  Preferred language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F2EC]"
                >
                  {LANGUAGE_OPTIONS.map((l) => (
                    <option key={l.code} value={l.code} className="bg-[#141418]">
                      {l.label} — {l.native}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <p className="text-[11px] text-[#7C766C] leading-relaxed">
              Your notes, reminders, memories, and safety card stay on your device unless you choose to sync across devices.
            </p>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={onSkip}
                className="px-4 py-2.5 min-h-[44px] rounded-full text-xs text-[#9E978B] hover:text-[#F5F2EC] cursor-pointer transition-colors"
              >
                Skip for now
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 min-h-[44px] rounded-full bg-[#E8A054] text-[#0C0C0E] text-sm font-medium hover:opacity-90 active:scale-[0.97] transition-all flex items-center gap-2 cursor-pointer"
              >
                <span>Begin</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
