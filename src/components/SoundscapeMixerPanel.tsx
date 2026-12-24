import { useEffect, useState } from 'react';
import { CloudRain, Disc3, Flame, Moon, VolumeX, Wind } from 'lucide-react';
import { musicEngine } from '../audio/ambientMusicEngine';
import type { SoundLayerId, SoundLayerMix } from '../types/plaus';

interface SoundscapeMixerPanelProps {
  onOpenBedtimeRadio?: () => void;
  compact?: boolean;
}

const LAYERS: Array<{
  id: SoundLayerId;
  label: string;
  hint: string;
  accent: string;
  icon: typeof CloudRain;
}> = [
  { id: 'rain', label: 'Soft Rain', hint: 'Warm window hush', accent: '#8AB4D8', icon: CloudRain },
  { id: 'hearth', label: 'Warm Hearth', hint: 'Ember rumble & crackle', accent: '#E8A054', icon: Flame },
  { id: 'vinyl', label: 'Midnight Vinyl', hint: 'Soft pop & low hum', accent: '#D8B86A', icon: Disc3 },
  { id: 'breeze', label: 'Night Breeze', hint: 'Slow moving air', accent: '#79B89B', icon: Wind },
];

const MIX_PRESETS: Array<{ label: string; mix: SoundLayerMix }> = [
  { label: 'Rainy Fireplace', mix: { rain: 0.65, hearth: 0.52, vinyl: 0.08, breeze: 0 } },
  { label: 'Late Night Study', mix: { rain: 0.3, hearth: 0, vinyl: 0.58, breeze: 0.16 } },
  { label: 'Deep Sleep', mix: { rain: 0.72, hearth: 0.25, vinyl: 0, breeze: 0.42 } },
  { label: 'Quiet Morning', mix: { rain: 0, hearth: 0.18, vinyl: 0.22, breeze: 0.56 } },
];

export function SoundscapeMixerPanel({ onOpenBedtimeRadio, compact }: SoundscapeMixerPanelProps) {
  const [mix, setMix] = useState<SoundLayerMix>(() => musicEngine.getLayerMix());

  useEffect(() => {
    const sync = window.setInterval(() => {
      const current = musicEngine.getLayerMix();
      setMix((prev) =>
        prev.rain === current.rain &&
        prev.hearth === current.hearth &&
        prev.vinyl === current.vinyl &&
        prev.breeze === current.breeze
          ? prev
          : current
      );
    }, 1200);
    return () => window.clearInterval(sync);
  }, []);

  const anyActive = Object.values(mix).some((v) => v > 0.01);

  function updateLayer(id: SoundLayerId, val: number) {
    const next = { ...mix, [id]: val };
    setMix(next);
    musicEngine.setLayerLevel(id, val);
  }

  function applyPreset(presetMix: SoundLayerMix) {
    setMix({ ...presetMix });
    musicEngine.setLayerMix(presetMix);
  }

  function silenceAll() {
    setMix({ rain: 0, hearth: 0, vinyl: 0, breeze: 0 });
    musicEngine.stopLayers();
  }

  return (
    <div className="p-4 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-3.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h4 className="text-sm font-medium text-[#F5F2EC]">Layered ambience mixer</h4>
          <p className="text-[11px] text-[#9E978B]">
            Blend live textures behind any voice or sleep session
          </p>
        </div>
        <div className="flex items-center gap-2">
          {onOpenBedtimeRadio && (
            <button
              type="button"
              onClick={onOpenBedtimeRadio}
              className="px-2.5 py-1.5 min-h-[32px] rounded-xl bg-[#9D8FD8]/15 border border-[#9D8FD8]/35 text-[11px] font-medium text-[#D8D0F5] hover:bg-[#9D8FD8]/25 flex items-center gap-1.5 cursor-pointer"
            >
              <Moon className="w-3.5 h-3.5" />
              Bedtime Radio
            </button>
          )}
          {anyActive && (
            <button
              type="button"
              onClick={silenceAll}
              className="px-2.5 py-1.5 min-h-[32px] rounded-xl bg-white/[0.05] border border-white/10 text-[11px] text-[#B4ADA1] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
            >
              <VolumeX className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Instant presets */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {MIX_PRESETS.map((preset) => {
          const isMatch =
            Math.abs(mix.rain - preset.mix.rain) < 0.03 &&
            Math.abs(mix.hearth - preset.mix.hearth) < 0.03 &&
            Math.abs(mix.vinyl - preset.mix.vinyl) < 0.03 &&
            Math.abs(mix.breeze - preset.mix.breeze) < 0.03;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset.mix)}
              className={`px-2.5 py-2 min-h-[36px] rounded-xl text-[11px] font-medium truncate border transition-colors cursor-pointer ${
                isMatch
                  ? 'bg-[#E8A054]/18 border-[#E8A054]/50 text-[#F5F2EC]'
                  : 'bg-white/[0.03] border-white/[0.07] text-[#B4ADA1] hover:bg-white/[0.07] hover:text-[#F5F2EC]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Independent layer sliders */}
      <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {LAYERS.map((layer) => {
          const Icon = layer.icon;
          const pct = Math.round(mix[layer.id] * 100);
          return (
            <div
              key={layer.id}
              className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.06] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${layer.accent}1f`, color: layer.accent }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#F5F2EC] truncate">{layer.label}</p>
                    <p className="text-[10px] text-[#7C766C] truncate">{layer.hint}</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[#B4ADA1] w-9 text-right">
                  {pct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={mix[layer.id]}
                onChange={(e) => updateLayer(layer.id, Number(e.target.value))}
                aria-label={`${layer.label} level`}
                className="w-full cursor-pointer"
                style={{ accentColor: layer.accent }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
