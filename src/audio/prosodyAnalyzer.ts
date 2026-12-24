// Lightweight real-time browser vocal prosody tracker for live hands-free calls.
// Reads energy, dynamic swing, and speaking cadence purely on-device with zero network delay.

export interface LiveProsodyCue {
  hint: string;
  energy: 'low' | 'steady' | 'high';
  cadence: 'slow' | 'even' | 'fast';
}

export class LiveProsodyTracker {
  private energyHistory: number[] = [];
  private activeFrames = 0;
  private totalFrames = 0;
  private lastEmitTs = 0;

  public pushSample(energy: number, highFreqRatio: number): LiveProsodyCue | null {
    const now = Date.now();
    this.energyHistory.push(energy);
    if (this.energyHistory.length > 40) this.energyHistory.shift();

    this.totalFrames++;
    if (energy > 0.08) this.activeFrames++;

    // Emit gentle cue every ~3.2s when enough voice energy was heard
    if (now - this.lastEmitTs < 3200 || this.energyHistory.length < 12) return null;
    if (this.activeFrames < 4) return null;

    const avg =
      this.energyHistory.reduce((acc, v) => acc + v, 0) / this.energyHistory.length;
    const meanDiff =
      this.energyHistory.reduce((acc, v) => acc + Math.abs(v - avg), 0) /
      this.energyHistory.length;
    const density = this.activeFrames / Math.max(1, this.totalFrames);

    this.activeFrames = 0;
    this.totalFrames = 0;
    this.lastEmitTs = now;

    if (avg < 0.14 && density < 0.48) {
      return { hint: 'Soft & slow voice', energy: 'low', cadence: 'slow' };
    }
    if (avg < 0.16 && meanDiff < 0.05) {
      return { hint: 'Quiet & even tone', energy: 'low', cadence: 'even' };
    }
    if (avg > 0.36 && meanDiff > 0.1 && density > 0.62) {
      return { hint: 'Animated & vigorous', energy: 'high', cadence: 'fast' };
    }
    if (avg > 0.28 && highFreqRatio > 0.42) {
      return { hint: 'Bright & sharp energy', energy: 'high', cadence: 'fast' };
    }
    if (density > 0.72) {
      return { hint: 'Urgent brisk pace', energy: 'high', cadence: 'fast' };
    }
    if (meanDiff > 0.09) {
      return { hint: 'Expressive dynamic tone', energy: 'steady', cadence: 'even' };
    }
    return { hint: 'Calm steady voice', energy: 'steady', cadence: 'even' };
  }

  public reset() {
    this.energyHistory = [];
    this.activeFrames = 0;
    this.totalFrames = 0;
    this.lastEmitTs = 0;
  }
}
