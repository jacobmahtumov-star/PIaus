// Unified voice capture & gapless playback helpers for Plaus.

function floatTo16BitBase64(float32: Float32Array): string {
  const len = float32.length;
  const pcm16 = new Int16Array(len);
  for (let i = 0; i < len; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(pcm16.buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToPcmFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const pcm16 = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
  const out = new Float32Array(pcm16.length);
  for (let i = 0; i < pcm16.length; i++) {
    out[i] = pcm16[i] / 0x8000;
  }
  return out;
}

export class PcmPlaybackQueue {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private data = new Uint8Array(32);
  private nextStartTime = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  private outputDeviceId = '';

  private ensureCtx(): AudioContext {
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtor({ sampleRate: 24000 });
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.78;
      this.data = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.connect(this.ctx.destination);
      if (this.outputDeviceId) {
        const sinkable = this.ctx as unknown as { setSinkId?: (id: string) => Promise<void> };
        sinkable.setSinkId?.(this.outputDeviceId).catch(() => {});
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public enqueue(base64Pcm24k: string, onEnd?: () => void) {
    const ctx = this.ensureCtx();
    const samples = base64ToPcmFloat32(base64Pcm24k);
    if (samples.length === 0) return;

    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.copyToChannel(new Float32Array(samples), 0);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.analyser!);

    const now = ctx.currentTime;
    if (this.nextStartTime < now + 0.02) {
      this.nextStartTime = now + 0.04;
    }

    src.start(this.nextStartTime);
    this.nextStartTime += buffer.duration;
    this.activeSources.push(src);

    src.onended = () => {
      this.activeSources = this.activeSources.filter((s) => s !== src);
      if (this.activeSources.length === 0 && onEnd) {
        onEnd();
      }
    };
  }

  public clear() {
    for (const s of this.activeSources) {
      try {
        s.stop();
      } catch {
        // Ignore already stopped
      }
    }
    this.activeSources = [];
    this.nextStartTime = 0;
  }

  public isSpeaking(): boolean {
    return this.activeSources.length > 0;
  }

  public getEnergy(): number {
    if (!this.analyser || this.activeSources.length === 0) return 0;
    this.analyser.getByteFrequencyData(this.data);
    let sum = 0;
    for (let i = 0; i < this.data.length; i++) sum += this.data[i];
    return Math.min(1, sum / (this.data.length * 110));
  }

  public async setOutputDevice(deviceId: string) {
    this.outputDeviceId = deviceId;
    if (this.ctx) {
      const sinkable = this.ctx as unknown as { setSinkId?: (id: string) => Promise<void> };
      if (typeof sinkable.setSinkId === 'function') {
        await sinkable.setSinkId(deviceId);
      }
    }
  }

  public close() {
    this.clear();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export class MicCaptureStream {
  private stream: MediaStream | null = null;
  private ctx: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private data = new Uint8Array(32);

  public async start(onPcmChunk: (base64Pcm16k: string) => void): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtor({ sampleRate: 16000 });
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.source = this.ctx.createMediaStreamSource(this.stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 64;
    this.analyser.smoothingTimeConstant = 0.72;
    this.data = new Uint8Array(this.analyser.frequencyBinCount);

    // ScriptProcessorNode guarantees broad Safari / iPad / Chrome support.
    this.processor = this.ctx.createScriptProcessor(4096, 1, 1);

    this.source.connect(this.analyser);
    this.source.connect(this.processor);
    this.processor.connect(this.ctx.destination);

    const nativeRate = this.ctx.sampleRate;

    this.processor.onaudioprocess = (event) => {
      const input = event.inputBuffer.getChannelData(0);
      let chunk = input;
      // Downsample cleanly if device forces 44.1/48kHz
      if (nativeRate > 16500) {
        const ratio = nativeRate / 16000;
        const newLen = Math.floor(input.length / ratio);
        const down = new Float32Array(newLen);
        for (let i = 0; i < newLen; i++) {
          down[i] = input[Math.floor(i * ratio)];
        }
        chunk = down;
      }
      onPcmChunk(floatTo16BitBase64(chunk));
    };
  }

  public getEnergy(): number {
    if (!this.analyser) return 0;
    this.analyser.getByteFrequencyData(this.data);
    let sum = 0;
    for (let i = 0; i < this.data.length; i++) sum += this.data[i];
    return Math.min(1, sum / (this.data.length * 105));
  }

  public getFrequencyStats(): { energy: number; highFreqRatio: number } {
    if (!this.analyser) return { energy: 0, highFreqRatio: 0 };
    this.analyser.getByteFrequencyData(this.data);
    let sum = 0;
    let highSum = 0;
    const split = Math.floor(this.data.length * 0.45);
    for (let i = 0; i < this.data.length; i++) {
      sum += this.data[i];
      if (i >= split) highSum += this.data[i];
    }
    return {
      energy: Math.min(1, sum / (this.data.length * 105)),
      highFreqRatio: sum > 0 ? highSum / sum : 0,
    };
  }

  public stop() {
    if (this.processor) {
      this.processor.onaudioprocess = null;
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.analyser) {
      this.analyser.disconnect();
      this.analyser = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

let currentWavAudio: HTMLAudioElement | null = null;
let currentSinkId = '';

export function setGlobalAudioSinkId(deviceId: string) {
  currentSinkId = deviceId;
  if (currentWavAudio) {
    const sinkable = currentWavAudio as unknown as { setSinkId?: (id: string) => Promise<void> };
    sinkable.setSinkId?.(deviceId).catch(() => {});
  }
}

export function stopWavPlayback() {
  if (currentWavAudio) {
    currentWavAudio.pause();
    currentWavAudio.src = '';
    currentWavAudio = null;
  }
}

export async function playBase64Wav(
  base64: string,
  mimeType = 'audio/wav',
  onEnded?: () => void,
  playbackRate = 1
): Promise<HTMLAudioElement> {
  stopWavPlayback();
  const audio = new Audio(`data:${mimeType};base64,${base64}`);
  audio.playbackRate = Math.min(1.5, Math.max(0.65, playbackRate));
  if (currentSinkId) {
    const sinkable = audio as unknown as { setSinkId?: (id: string) => Promise<void> };
    await sinkable.setSinkId?.(currentSinkId).catch(() => {});
  }
  currentWavAudio = audio;
  audio.onended = () => {
    if (currentWavAudio === audio) currentWavAudio = null;
    onEnded?.();
  };
  audio.onerror = () => {
    if (currentWavAudio === audio) currentWavAudio = null;
    onEnded?.();
  };
  await audio.play();
  return audio;
}

export function fileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read audio file.'));
    reader.readAsDataURL(file);
  });
}
