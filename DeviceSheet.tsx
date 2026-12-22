import { useEffect, useState } from 'react';
import { Bluetooth, Check, Headphones, Mic, Speaker, X } from 'lucide-react';

interface DeviceSheetProps {
  open: boolean;
  onClose: () => void;
  micPermission: 'prompt' | 'granted' | 'denied';
  onRequestMic: () => Promise<void>;
  selectedSinkId: string;
  onSelectSink: (deviceId: string, label: string) => void;
  connectedBluetoothName: string | null;
  onBluetoothConnected: (name: string) => void;
}

interface AudioOutputDevice {
  deviceId: string;
  label: string;
}

export function DeviceSheet({
  open,
  onClose,
  micPermission,
  onRequestMic,
  selectedSinkId,
  onSelectSink,
  connectedBluetoothName,
  onBluetoothConnected,
}: DeviceSheetProps) {
  const [outputs, setOutputs] = useState<AudioOutputDevice[]>([]);
  const [btStatus, setBtStatus] = useState<string>('');
  const [btLoading, setBtLoading] = useState(false);

  const hasWebBluetooth =
    typeof navigator !== 'undefined' &&
    'bluetooth' in navigator &&
    typeof (navigator as unknown as { bluetooth?: { requestDevice?: unknown } }).bluetooth
      ?.requestDevice === 'function';

  useEffect(() => {
    if (!open) return;
    if (!navigator.mediaDevices?.enumerateDevices) return;
    navigator.mediaDevices
      .enumerateDevices()
      .then((devices) => {
        const audioOut = devices
          .filter((d) => d.kind === 'audiooutput')
          .map((d, i) => ({
            deviceId: d.deviceId || 'default',
            label: d.label || (i === 0 ? 'System Default Speaker' : `Audio Output ${i + 1}`),
          }));
        setOutputs(audioOut);
      })
      .catch(() => {});
  }, [open, micPermission]);

  if (!open) return null;

  async function handlePairBluetooth() {
    if (!hasWebBluetooth) {
      setBtStatus(
        'Direct browser pairing works in Chrome or Edge on desktop and Android. On iPhone or iPad, pair your speaker in System Bluetooth and audio routes here automatically.'
      );
      return;
    }
    setBtLoading(true);
    setBtStatus('');
    try {
      const bt = (
        navigator as unknown as {
          bluetooth: {
            requestDevice: (opts: { acceptAllDevices: boolean; optionalServices: string[] }) => Promise<{ name?: string }>;
          };
        }
      ).bluetooth;
      const device = await bt.requestDevice({
        acceptAllDevices: true,
        optionalServices: ['battery_service', 'device_information'],
      });
      const label = device.name || 'Connected Audio Device';
      onBluetoothConnected(label);
      setBtStatus(`Paired with ${label}. Audio controls now respond to hardware media keys.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Pairing cancelled.';
      setBtStatus(msg.includes('cancelled') || msg.includes('canceled') ? '' : msg);
    } finally {
      setBtLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4 pt-safe"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#141418] border border-white/10 pt-6 plaus-sheet-safe animate-plaus-in max-h-[88dvh] overflow-y-auto plaus-scroll"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display text-2xl font-normal text-[#F5F2EC]">Audio & Devices</h2>
            <p className="text-xs text-[#9E978B] mt-1">
              Connect headphones, Bluetooth speakers, or verify microphone access.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close audio panel"
            className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[#B4ADA1] hover:text-[#F5F2EC] hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Microphone status */}
        <div className="pb-5 mb-5 border-b border-white/[0.08]">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/[0.05] flex items-center justify-center text-[#F5F2EC]">
                <Mic className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-[#F5F2EC]">Microphone access</p>
                <p className="text-xs text-[#9E978B]">
                  {micPermission === 'granted'
                    ? 'Ready for live hands-free conversation'
                    : micPermission === 'denied'
                      ? 'Blocked — enable in browser site settings'
                      : 'Asked once when you tap Talk'}
                </p>
              </div>
            </div>
            {micPermission !== 'granted' ? (
              <button
                type="button"
                onClick={onRequestMic}
                className="px-4 py-2 min-h-[42px] rounded-full text-xs font-medium bg-[#F5F2EC] text-[#0C0C0E] hover:opacity-90 active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer shadow-sm"
              >
                Allow Mic
              </button>
            ) : (
              <span className="flex items-center gap-1.5 text-xs text-[#E8A054]">
                <Check className="w-4 h-4" /> Ready
              </span>
            )}
          </div>
        </div>

        {/* Bluetooth device link */}
        <div className="pb-5 mb-5 border-b border-white/[0.08]">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/[0.05] flex items-center justify-center text-[#F5F2EC]">
                <Bluetooth className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-[#F5F2EC]">
                  {connectedBluetoothName || 'Bluetooth speakers & earbuds'}
                </p>
                <p className="text-xs text-[#9E978B]">
                  {connectedBluetoothName
                    ? 'Linked — media buttons control music & voice'
                    : 'Pair wireless audio or control from your car & headset'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handlePairBluetooth}
              disabled={btLoading}
              className="px-4 py-2 min-h-[42px] rounded-full text-xs font-medium bg-white/[0.04] border border-white/15 text-[#F5F2EC] hover:bg-white/10 active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {btLoading ? 'Pairing…' : 'Pair'}
            </button>
          </div>
          {btStatus && <p className="mt-3 text-xs text-[#B4ADA1] leading-relaxed">{btStatus}</p>}
        </div>

        {/* Audio Output Routing */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Headphones className="w-4 h-4 text-[#9E978B]" />
            <p className="text-sm font-medium text-[#F5F2EC]">Speaker output</p>
          </div>
          {outputs.length > 0 ? (
            <div className="divide-y divide-white/[0.06]">
              {outputs.map((out) => {
                const active = selectedSinkId === out.deviceId || (!selectedSinkId && out.deviceId === 'default');
                return (
                  <button
                    key={out.deviceId}
                    type="button"
                    onClick={() => onSelectSink(out.deviceId, out.label)}
                    className="w-full py-3 min-h-[48px] flex items-center justify-between text-left hover:bg-white/[0.03] px-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-3 text-sm text-[#F5F2EC] truncate">
                      <Speaker className="w-4 h-4 text-[#9E978B] shrink-0" />
                      <span className="truncate">{out.label}</span>
                    </span>
                    {active && <Check className="w-4 h-4 text-[#E8A054] shrink-0" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#9E978B] leading-relaxed">
              Audio routes automatically through whichever speaker or Bluetooth headset your phone, iPad, or computer is using.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
