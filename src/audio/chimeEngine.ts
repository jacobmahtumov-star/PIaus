// Gentle harmonic chimes synthesized via Web Audio so alerts feel human, never jarring.

let chimeCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!chimeCtx) {
    chimeCtx = new AudioCtor();
  }
  if (chimeCtx.state === 'suspended') {
    chimeCtx.resume().catch(() => {});
  }
  return chimeCtx;
}

function playBell(ctx: AudioContext, freq: number, delay: number, duration: number, gainPeak: number) {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(freq * 2, now);

  const hGain = ctx.createGain();
  hGain.gain.setValueAtTime(0.18, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  harmonic.connect(hGain);
  hGain.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  harmonic.start(now);
  osc.stop(now + duration + 0.05);
  harmonic.stop(now + duration + 0.05);
}

export function playReminderChime() {
  const ctx = getCtx();
  if (!ctx) return;
  playBell(ctx, 523.25, 0, 1.4, 0.14); // C5
  playBell(ctx, 659.25, 0.22, 1.6, 0.12); // E5
  playBell(ctx, 783.99, 0.48, 2.0, 0.11); // G5
}

export function playPulseChime() {
  const ctx = getCtx();
  if (!ctx) return;
  playBell(ctx, 392.0, 0, 1.6, 0.09); // G4
  playBell(ctx, 587.33, 0.25, 1.9, 0.08); // D5
}

export function playModeShiftChime(mode: 'friend' | 'work' | 'news') {
  const ctx = getCtx();
  if (!ctx) return;
  if (mode === 'friend') {
    playBell(ctx, 440, 0, 0.85, 0.05);
  } else if (mode === 'work') {
    playBell(ctx, 523.25, 0, 0.65, 0.045);
  } else {
    playBell(ctx, 349.23, 0, 0.75, 0.05);
  }
}

export function unlockAudioEngine() {
  getCtx();
}
