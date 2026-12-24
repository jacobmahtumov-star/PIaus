import {
  MUSIC_VIBES,
  type MusicVibeId,
  type SoundLayerId,
  type SoundLayerMix,
} from '../types/plaus';

// Warm generative ambient & lo-fi music engine built purely with Web Audio API.
// Supports smooth volume ducking during speech, sleep timer fade-out, independent
// layered soundscape channels (rain, hearth, vinyl, breeze), and Media Session controls.

const DEFAULT_LAYER_MIX: SoundLayerMix = {
  rain: 0,
  hearth: 0,
  vinyl: 0,
  breeze: 0,
};

interface LayerChannelNodes {
  gain: GainNode;
  sources: Array<{ stop?: () => void; disconnect: () => void }>;
}

class AmbientMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private layerMasterGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private activeNodes: Array<{ stop?: () => void; disconnect: () => void }> = [];
  private layerChannels: Partial<Record<SoundLayerId, LayerChannelNodes>> = {};
  private layerMix: SoundLayerMix = { ...DEFAULT_LAYER_MIX };
  private layerActive = false;
  private chordTimer: number | null = null;
  private sleepTimer: number | null = null;
  private sleepFadeInterval: number | null = null;
  private volume = 0.45;
  private currentVibe: MusicVibeId | null = null;
  private playing = false;
  private ducked = false;
  private analyserData = new Uint8Array(32);

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtor();
      this.masterGain = this.ctx.createGain();
      this.layerMasterGain = this.ctx.createGain();
      this.duckGain = this.ctx.createGain();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.86;
      this.analyserData = new Uint8Array(this.analyser.frequencyBinCount);

      this.masterGain.gain.value = 0.0001;
      this.layerMasterGain.gain.value = this.volume;
      this.duckGain.gain.value = 1;

      this.masterGain.connect(this.duckGain);
      this.layerMasterGain.connect(this.duckGain);
      this.duckGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown' | 'vinyl', seconds = 3) {
    const bufferSize = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const out = buffer.getChannelData(ch);
      let lastOut = 0;
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (type === 'brown') {
          out[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = out[i];
          out[i] *= 2.4;
        } else if (type === 'pink') {
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
          b6 = white * 0.115926;
        } else {
          // Subtle warm vinyl crackle
          const pop = Math.random() > 0.9994 ? (Math.random() * 2 - 1) * 0.35 : 0;
          out[i] = (lastOut + 0.01 * white) / 1.01 * 0.28 + pop;
          lastOut = (lastOut + 0.01 * white) / 1.01;
        }
      }
    }
    return buffer;
  }

  private scheduleWarmChord(ctx: AudioContext, freqs: number[], durationSec: number, filterHz: number, wave: OscillatorType, level: number) {
    if (!this.masterGain) return;
    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterHz, now);
    filter.Q.value = 0.8;

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(level, now + Math.min(1.4, durationSec * 0.25));
    chordGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    filter.connect(chordGain);
    chordGain.connect(this.masterGain);

    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(f, now);
      // Slight gentle detune creates analog tape warmth
      osc.detune.setValueAtTime((Math.random() - 0.5) * 6, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + durationSec + 0.15);
    }
  }

  private schedulePluck(ctx: AudioContext, freq: number, delaySec: number, level: number) {
    if (!this.masterGain) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(level, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.9);
  }

  private clearActiveSources() {
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    for (const node of this.activeNodes) {
      try {
        node.stop?.();
      } catch {
        // Ignore stop errors
      }
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }
    this.activeNodes = [];
  }

  public play(vibe: MusicVibeId) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.clearActiveSources();
    this.currentVibe = vibe;
    this.playing = true;

    const addTexture = (kind: 'pink' | 'brown' | 'vinyl', filterHz: number, level: number) => {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, kind, 4);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = kind === 'vinyl' ? 'highpass' : 'lowpass';
      filter.frequency.value = filterHz;
      const g = ctx.createGain();
      g.gain.value = level;
      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain!);
      src.start();
      this.activeNodes.push(src, filter, g);
    };

    const progressions: Record<MusicVibeId, number[][]> = {
      'midnight-vinyl': [
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [146.83, 220.0, 261.63, 349.23], // Dm7
        [196.0, 246.94, 293.66, 349.23], // G7
        [130.81, 196.0, 246.94, 329.63], // Cmaj7
      ],
      'rainy-window': [
        [164.81, 196.0, 246.94, 329.63], // Em7
        [130.81, 196.0, 246.94, 329.63], // Cmaj7
        [146.83, 220.0, 261.63, 329.63], // Dm9
        [123.47, 185.0, 246.94, 293.66], // Bm7
      ],
      'sunday-coffee': [
        [196.0, 246.94, 293.66, 369.99], // Gmaj7
        [164.81, 246.94, 293.66, 392.0], // Em7
        [130.81, 196.0, 246.94, 329.63], // Cmaj7
        [146.83, 220.0, 293.66, 369.99], // D6
      ],
      'focus-lofi': [
        [146.83, 220.0, 261.63, 329.63], // Dm9
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [130.81, 196.0, 246.94, 293.66], // Cmaj9
        [110.0, 164.81, 196.0, 261.63], // Am7
      ],
      'golden-walk': [
        [220.0, 277.18, 329.63, 415.3], // Amaj7
        [185.0, 220.0, 277.18, 329.63], // F#m7
        [146.83, 220.0, 277.18, 329.63], // Dmaj7
        [164.81, 207.65, 246.94, 329.63], // E6
      ],
      'warm-hearth': [
        [130.81, 164.81, 196.0, 246.94], // Cmaj7
        [110.0, 164.81, 196.0, 246.94], // Am9
        [87.31, 130.81, 164.81, 220.0], // Fmaj7
        [98.0, 146.83, 196.0, 246.94], // G6
      ],
    };

    const chords = progressions[vibe];
    let step = 0;

    if (vibe === 'midnight-vinyl') {
      addTexture('vinyl', 1800, 0.22);
      addTexture('brown', 260, 0.14);
    } else if (vibe === 'rainy-window') {
      addTexture('pink', 1100, 0.42);
      addTexture('brown', 320, 0.18);
    } else if (vibe === 'sunday-coffee') {
      addTexture('pink', 2400, 0.08);
    } else if (vibe === 'focus-lofi') {
      addTexture('brown', 290, 0.2);
      addTexture('vinyl', 2200, 0.08);
    } else if (vibe === 'golden-walk') {
      addTexture('pink', 900, 0.16);
    } else {
      addTexture('brown', 240, 0.26);
      addTexture('vinyl', 950, 0.26);
    }

    const playStep = () => {
      const chord = chords[step % chords.length];
      step++;
      if (vibe === 'rainy-window') {
        this.scheduleWarmChord(ctx, chord, 5.8, 720, 'sine', 0.14);
        this.schedulePluck(ctx, chord[chord.length - 1] * 2, 1.4, 0.05);
        this.schedulePluck(ctx, chord[1] * 2, 3.1, 0.04);
      } else if (vibe === 'sunday-coffee') {
        this.scheduleWarmChord(ctx, chord, 4.6, 1200, 'triangle', 0.075);
        chord.forEach((f, idx) => this.schedulePluck(ctx, f * 2, idx * 0.48, 0.045));
      } else if (vibe === 'golden-walk') {
        this.scheduleWarmChord(ctx, chord, 6.2, 1050, 'sine', 0.12);
        this.schedulePluck(ctx, chord[2] * 2, 2.2, 0.04);
      } else if (vibe === 'warm-hearth') {
        this.scheduleWarmChord(ctx, chord, 6.8, 520, 'triangle', 0.11);
      } else {
        this.scheduleWarmChord(ctx, chord, 5.0, 820, 'triangle', 0.095);
        this.schedulePluck(ctx, chord[2] * 2, 1.8, 0.035);
      }
    };

    playStep();
    const intervalMs = vibe === 'sunday-coffee' ? 3800 : vibe === 'warm-hearth' ? 5600 : 4400;
    this.chordTimer = window.setInterval(playStep, intervalMs);

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.9);

    this.syncMediaSession(vibe);
  }

  public pause() {
    if (!this.ctx || !this.masterGain) return;
    this.playing = false;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    window.setTimeout(() => {
      if (!this.playing) this.clearActiveSources();
    }, 620);
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = 'paused';
    }
  }

  public stop() {
    this.clearSleepTimer();
    this.pause();
    this.currentVibe = null;
  }

  public setVolume(next: number) {
    this.volume = Math.max(0, Math.min(1, next));
    if (this.ctx && this.masterGain && this.playing) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.volume, now, 0.08);
    }
    if (this.ctx && this.layerMasterGain) {
      const now = this.ctx.currentTime;
      this.layerMasterGain.gain.cancelScheduledValues(now);
      this.layerMasterGain.gain.setTargetAtTime(this.volume, now, 0.08);
    }
  }

  public setDucked(ducked: boolean) {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    if (this.ctx && this.duckGain) {
      const now = this.ctx.currentTime;
      this.duckGain.gain.cancelScheduledValues(now);
      this.duckGain.gain.setTargetAtTime(ducked ? 0.28 : 1, now, 0.22);
    }
  }

  public setSleepTimer(minutes: number | null) {
    this.clearSleepTimer();
    if (!minutes || minutes <= 0) return;
    const ms = minutes * 60 * 1000;
    this.sleepTimer = window.setTimeout(() => {
      this.pause();
      this.stopLayers();
    }, ms);
  }

  private ensureLayerChannel(id: SoundLayerId): LayerChannelNodes | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.layerMasterGain) return null;
    if (this.layerChannels[id]) return this.layerChannels[id]!;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.connect(this.layerMasterGain);
    const sources: Array<{ stop?: () => void; disconnect: () => void }> = [gain];

    if (id === 'rain') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink', 4.5);
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1150;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 180;
      const scale = ctx.createGain();
      scale.gain.value = 0.82;
      src.connect(lp);
      lp.connect(hp);
      hp.connect(scale);
      scale.connect(gain);
      src.start();
      sources.push(src, lp, hp, scale);
    } else if (id === 'hearth') {
      const rumble = ctx.createBufferSource();
      rumble.buffer = this.createNoiseBuffer(ctx, 'brown', 4);
      rumble.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 260;
      const rGain = ctx.createGain();
      rGain.gain.value = 0.55;
      rumble.connect(lp);
      lp.connect(rGain);
      rGain.connect(gain);
      rumble.start();

      const crackle = ctx.createBufferSource();
      crackle.buffer = this.createNoiseBuffer(ctx, 'vinyl', 3.5);
      crackle.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1350;
      bp.Q.value = 0.7;
      const cGain = ctx.createGain();
      cGain.gain.value = 0.65;
      crackle.connect(bp);
      bp.connect(cGain);
      cGain.connect(gain);
      crackle.start();
      sources.push(rumble, lp, rGain, crackle, bp, cGain);
    } else if (id === 'vinyl') {
      const pop = ctx.createBufferSource();
      pop.buffer = this.createNoiseBuffer(ctx, 'vinyl', 4);
      pop.loop = true;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1750;
      const pGain = ctx.createGain();
      pGain.gain.value = 0.42;
      pop.connect(hp);
      hp.connect(pGain);
      pGain.connect(gain);
      pop.start();

      const hum = ctx.createOscillator();
      hum.type = 'sine';
      hum.frequency.value = 65.41; // Warm C2 room hum
      const hGain = ctx.createGain();
      hGain.gain.value = 0.055;
      hum.connect(hGain);
      hGain.connect(gain);
      hum.start();
      sources.push(pop, hp, pGain, hum, hGain);
    } else if (id === 'breeze') {
      const wind = ctx.createBufferSource();
      wind.buffer = this.createNoiseBuffer(ctx, 'pink', 5);
      wind.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 460;
      bp.Q.value = 1.4;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.09; // Gentle slow swells
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 210;
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);
      const wGain = ctx.createGain();
      wGain.gain.value = 0.72;
      wind.connect(bp);
      bp.connect(wGain);
      wGain.connect(gain);
      wind.start();
      lfo.start();
      sources.push(wind, bp, lfo, lfoGain, wGain);
    }

    const entry: LayerChannelNodes = { gain, sources };
    this.layerChannels[id] = entry;
    return entry;
  }

  public setLayerLevel(layer: SoundLayerId, level: number) {
    const clamped = Math.max(0, Math.min(1, level));
    this.layerMix = { ...this.layerMix, [layer]: clamped };
    const anyOn = Object.values(this.layerMix).some((v) => v > 0.01);
    this.layerActive = anyOn;

    if (!anyOn) {
      this.stopLayers();
      return;
    }

    const channel = this.ensureLayerChannel(layer);
    if (!channel || !this.ctx || !this.layerMasterGain) return;
    const now = this.ctx.currentTime;
    this.layerMasterGain.gain.setTargetAtTime(this.volume, now, 0.08);
    channel.gain.gain.cancelScheduledValues(now);
    channel.gain.gain.setTargetAtTime(Math.max(0.0001, clamped), now, 0.14);
  }

  public setLayerMix(mix: SoundLayerMix) {
    (['rain', 'hearth', 'vinyl', 'breeze'] as SoundLayerId[]).forEach((layer) => {
      const val = Math.max(0, Math.min(1, mix[layer] ?? 0));
      this.layerMix[layer] = val;
      if (val > 0.01 || this.layerChannels[layer]) {
        const channel = this.ensureLayerChannel(layer);
        if (channel && this.ctx) {
          const now = this.ctx.currentTime;
          channel.gain.gain.cancelScheduledValues(now);
          channel.gain.gain.setTargetAtTime(Math.max(0.0001, val), now, 0.18);
        }
      }
    });
    this.layerActive = Object.values(this.layerMix).some((v) => v > 0.01);
    if (this.ctx && this.layerMasterGain) {
      this.layerMasterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.1);
    }
    if (!this.layerActive) {
      this.stopLayers();
    }
  }

  public getLayerMix(): SoundLayerMix {
    return { ...this.layerMix };
  }

  public isLayerModeActive(): boolean {
    return this.layerActive;
  }

  public stopLayers() {
    this.layerActive = false;
    this.layerMix = { ...DEFAULT_LAYER_MIX };
    const channels = { ...this.layerChannels };
    this.layerChannels = {};
    if (this.ctx) {
      const now = this.ctx.currentTime;
      Object.values(channels).forEach((ch) => {
        if (!ch) return;
        ch.gain.gain.cancelScheduledValues(now);
        ch.gain.gain.setTargetAtTime(0.0001, now, 0.12);
      });
    }
    window.setTimeout(() => {
      Object.values(channels).forEach((ch) => {
        if (!ch) return;
        ch.sources.forEach((n) => {
          try {
            n.stop?.();
          } catch {
            // Ignore already-stopped nodes
          }
          try {
            n.disconnect();
          } catch {
            // Ignore already-disconnected nodes
          }
        });
      });
    }, 450);
  }

  public clearSleepTimer() {
    if (this.sleepTimer !== null) {
      window.clearTimeout(this.sleepTimer);
      this.sleepTimer = null;
    }
    if (this.sleepFadeInterval !== null) {
      window.clearInterval(this.sleepFadeInterval);
      this.sleepFadeInterval = null;
    }
  }

  public async setOutputDevice(deviceId: string): Promise<boolean> {
    if (!this.ctx) return false;
    const sinkable = this.ctx as unknown as { setSinkId?: (id: string) => Promise<void> };
    if (typeof sinkable.setSinkId === 'function') {
      await sinkable.setSinkId(deviceId);
      return true;
    }
    return false;
  }

  public getEnergy(): number {
    if (!this.analyser || (!this.playing && !this.layerActive)) return 0;
    this.analyser.getByteFrequencyData(this.analyserData);
    let sum = 0;
    for (let i = 0; i < this.analyserData.length; i++) {
      sum += this.analyserData[i];
    }
    return Math.min(1, sum / (this.analyserData.length * 180));
  }

  public isPlaying() {
    return this.playing;
  }

  public getVibe() {
    return this.currentVibe;
  }

  public getVolume() {
    return this.volume;
  }

  private syncMediaSession(vibe: MusicVibeId) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const info = MUSIC_VIBES.find((v) => v.id === vibe);
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: info?.title || 'Ambient Mix',
        artist: 'Plaus Soundscapes',
        album: info?.subtitle || 'Calm Listening',
        artwork: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
      navigator.mediaSession.playbackState = 'playing';
      navigator.mediaSession.setActionHandler('play', () => {
        if (this.currentVibe) this.play(this.currentVibe);
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        this.pause();
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        this.stop();
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        const idx = MUSIC_VIBES.findIndex((v) => v.id === this.currentVibe);
        const next = MUSIC_VIBES[(idx + 1) % MUSIC_VIBES.length];
        this.play(next.id);
      });
    } catch {
      // Browser may restrict certain handlers
    }
  }
}

export const musicEngine = new AmbientMusicEngine();
