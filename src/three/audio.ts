// 100% procedural Web Audio API acoustic feedback for Mnemos 3D Memory Palace

class PalaceAudioEngine {
  private ctx: AudioContext | null = null;
  private droneGain: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private ambientEnabled = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playLocusChime(locusIndex: number) {
    if (!this.ambientEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Warm pentatonic frequencies (D major pentatonic across 2 octaves)
    const scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99];
    const freq = scale[(Math.max(1, locusIndex) - 1) % scale.length];

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.065, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.18, now);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 1.4);
    overtone.stop(now + 1.4);
  }

  public setAmbient(enabled: boolean) {
    this.ambientEnabled = enabled;
    if (enabled) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (this.droneOscs.length > 0) return;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.028, ctx.currentTime + 1.2);

      filter.connect(master);
      master.connect(ctx.destination);

      const freqs = [146.83, 220.0, 293.66]; // D3 - A3 - D4 serene architectural resonance
      this.droneOscs = freqs.map((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        osc.connect(filter);
        osc.start();
        return osc;
      });
      this.droneGain = master;
    } else {
      if (this.droneGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.droneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
        const oscsToStop = this.droneOscs;
        setTimeout(() => {
          oscsToStop.forEach((o) => {
            try {
              o.stop();
              o.disconnect();
            } catch {
              // ignore already stopped
            }
          });
        }, 450);
      }
      this.droneOscs = [];
      this.droneGain = null;
    }
  }
}

export const palaceAudio = new PalaceAudioEngine();
