// Warm, gentle Web Audio API lofi chord + soft vinyl-rain ambience (works offline)

class LofiEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private chordTimer: number | null = null;
  private step = 0;
  private playing = false;

  // Chill lofi progression: Cmaj7 -> Am7 -> Fmaj7 -> G6
  private readonly chords: number[][] = [
    [261.63, 329.63, 392.0, 493.88], // Cmaj7
    [220.0, 261.63, 329.63, 392.0],  // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 329.63], // G6
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.22;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private startVinylBed(ctx: AudioContext) {
    if (this.noiseNode || !this.masterGain) return;
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Brown/pinkish warm noise
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 0.35;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;

    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.09;

    source.connect(filter);
    filter.connect(bedGain);
    bedGain.connect(this.masterGain);
    source.start();
    this.noiseNode = source;
  }

  private playChord() {
    if (!this.playing || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = this.chords[this.step % this.chords.length];
    this.step++;

    const chordFilter = ctx.createBiquadFilter();
    chordFilter.type = 'lowpass';
    chordFilter.frequency.value = 780;
    chordFilter.connect(this.masterGain);

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      // Slight detune for warm lofi tape feel
      osc.frequency.value = freq * (1 + (idx - 1.5) * 0.0012);

      const startOffset = idx * 0.04;
      noteGain.gain.setValueAtTime(0.0001, now + startOffset);
      noteGain.gain.linearRampToValueAtTime(0.08, now + startOffset + 0.35);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, now + startOffset + 3.1);

      osc.connect(noteGain);
      noteGain.connect(chordFilter);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + 3.2);
    });
  }

  public start() {
    if (this.playing) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playing = true;
    this.startVinylBed(ctx);
    this.playChord();
    this.chordTimer = window.setInterval(() => {
      this.playChord();
    }, 3200);
  }

  public stop() {
    this.playing = false;
    if (this.chordTimer !== null) {
      clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.noiseNode) {
      try {
        this.noiseNode.stop();
        this.noiseNode.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.noiseNode = null;
    }
  }
}

export const lofiAudio = new LofiEngine();

export function playRetroBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.13);
    });
  } catch {
    // Ignore audio errors
  }
}
