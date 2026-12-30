/**
 * Procedural Web Audio API turbofan synthesizer.
 * Generates smooth dual-spool N1/N2 harmonic whine + filtered bypass jet rush
 * synchronized directly with throttle and thrust-reverser state.
 * Never throws in browsers without AudioContext; strictly OFF until user enables.
 */

class TurbineSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private n1Osc: OscillatorNode | null = null;
  private n1Gain: GainNode | null = null;
  private n2Osc: OscillatorNode | null = null;
  private n2Gain: GainNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;
  private active = false;

  start(throttle: number, reverser: boolean) {
    if (typeof window === 'undefined') return;
    if (this.active) {
      this.update(throttle, reverser);
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);
      this.masterGain = master;

      // LP Fan/N1 blade-pass hum
      const n1Osc = ctx.createOscillator();
      n1Osc.type = 'sawtooth';
      const n1Lp = ctx.createBiquadFilter();
      n1Lp.type = 'lowpass';
      n1Lp.frequency.value = 620;
      const n1Gain = ctx.createGain();
      n1Gain.gain.value = 0.08;
      n1Osc.connect(n1Lp);
      n1Lp.connect(n1Gain);
      n1Gain.connect(master);
      n1Osc.start();
      this.n1Osc = n1Osc;
      this.n1Gain = n1Gain;

      // HP Core/N2 high-frequency whine
      const n2Osc = ctx.createOscillator();
      n2Osc.type = 'triangle';
      const n2Gain = ctx.createGain();
      n2Gain.gain.value = 0.025;
      n2Osc.connect(n2Gain);
      n2Gain.connect(master);
      n2Osc.start();
      this.n2Osc = n2Osc;
      this.n2Gain = n2Gain;

      // Filtered white noise bypass jet rush
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 280;
      filter.Q.value = 0.55;

      const noiseGain = ctx.createGain();
      noiseGain.gain.value = 0.14;

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(master);
      noise.start();

      this.noiseFilter = filter;
      this.noiseGain = noiseGain;
      this.active = true;

      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      this.update(throttle, reverser);
    } catch {
      this.stop();
    }
  }

  update(throttle: number, reverser: boolean) {
    if (!this.active || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const t = Math.max(0, Math.min(1, throttle));

    // Smooth spool harmonic curves
    const n1Freq = 110 + t * 290;
    const n2Freq = 580 + Math.pow(t, 0.85) * 920;
    const jetFreq = reverser ? 460 + t * 720 : 180 + t * 520;

    this.n1Osc?.frequency.setTargetAtTime(n1Freq, now, 0.18);
    this.n1Gain?.gain.setTargetAtTime(0.03 + t * 0.09, now, 0.18);

    this.n2Osc?.frequency.setTargetAtTime(n2Freq, now, 0.18);
    this.n2Gain?.gain.setTargetAtTime(0.014 + t * 0.04, now, 0.18);

    this.noiseFilter?.frequency.setTargetAtTime(jetFreq, now, 0.18);
    this.noiseGain?.gain.setTargetAtTime((reverser ? 0.28 : 0.1) + t * (reverser ? 0.34 : 0.26), now, 0.18);

    this.masterGain.gain.setTargetAtTime(0.14 + t * 0.2, now, 0.2);
  }

  stop() {
    this.active = false;
    try {
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.masterGain = null;
    this.n1Osc = null;
    this.n1Gain = null;
    this.n2Osc = null;
    this.n2Gain = null;
    this.noiseFilter = null;
    this.noiseGain = null;
  }
}

export const turbineSynth = new TurbineSynth();
