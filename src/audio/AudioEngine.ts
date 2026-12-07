import { EqualizerBand, SynthRecipe, Track } from '../types/music';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export const DEFAULT_EQ_BANDS: EqualizerBand[] = [
  { frequency: 60, label: '60 Гц', gain: 0 },
  { frequency: 230, label: '230 Гц', gain: 0 },
  { frequency: 910, label: '910 Гц', gain: 0 },
  { frequency: 3600, label: '3.6 кГц', gain: 0 },
  { frequency: 14000, label: '14 кГц', gain: 0 },
];

export const EQ_PRESETS: Record<string, number[]> = {
  'По умолчанию': [0, 0, 0, 0, 0],
  'Бас-буст': [6, 4, 0, 1, 2],
  'Электроника': [4, 2, -1, 3, 5],
  'Вокал': [-2, -1, 4, 5, 2],
  'Ночной режим': [2, 1, 0, -2, -4],
};

class WebAudioMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private synthBus: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private noiseBuffer: AudioBuffer | null = null;

  // Media element for local uploaded audio files
  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;

  // Playback state
  private currentTrack: Track | null = null;
  private isPlaying = false;
  private volume = 0.78;
  private isMuted = false;
  private currentTime = 0;
  private duration = 0;

  // Sequencer state
  private schedulerTimer: number | null = null;
  private progressTimer: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0;
  private lastTickPerf = 0;

  // Callbacks
  private onTimeUpdateCb: ((time: number, duration: number) => void) | null = null;
  private onEndedCb: (() => void) | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Build signal chain:
      // [synthBus & mediaSource] -> EQ filters -> masterGain -> compressor -> analyser -> destination
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.2;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.82;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;

      this.synthBus = this.ctx.createGain();
      this.synthBus.gain.value = 0.85;

      // Stereo-like feedback delay for synth melodies & pads
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.34;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.28;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2400;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.synthBus);

      // 5-band EQ
      this.eqFilters = DEFAULT_EQ_BANDS.map((band, idx) => {
        const filter = this.ctx!.createBiquadFilter();
        if (idx === 0) filter.type = 'lowshelf';
        else if (idx === DEFAULT_EQ_BANDS.length - 1) filter.type = 'highshelf';
        else filter.type = 'peaking';
        filter.frequency.value = band.frequency;
        filter.Q.value = 1.1;
        filter.gain.value = band.gain;
        return filter;
      });

      let head: AudioNode = this.synthBus;
      for (const filter of this.eqFilters) {
        head.connect(filter);
        head = filter;
      }
      head.connect(this.masterGain);
      this.masterGain.connect(compressor);
      compressor.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      // Pre-generate white noise buffer for percussion & vinyl warmth
      const bufferSize = this.ctx.sampleRate * 1.5;
      this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private ensureAudioElement(): HTMLAudioElement {
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.crossOrigin = 'anonymous';
      this.audioEl.preload = 'auto';

      this.audioEl.addEventListener('ended', () => {
        this.isPlaying = false;
        this.onEndedCb?.();
      });

      this.audioEl.addEventListener('timeupdate', () => {
        if (this.currentTrack?.audioUrl && this.audioEl) {
          this.currentTime = this.audioEl.currentTime;
          const dur = Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : this.duration;
          this.duration = dur;
          this.onTimeUpdateCb?.(this.currentTime, dur);
        }
      });

      this.audioEl.addEventListener('loadedmetadata', () => {
        if (this.currentTrack?.audioUrl && this.audioEl && Number.isFinite(this.audioEl.duration)) {
          this.duration = this.audioEl.duration;
          this.onTimeUpdateCb?.(this.currentTime, this.duration);
        }
      });

      const ctx = this.ensureContext();
      if (!this.mediaSource && this.eqFilters.length > 0) {
        this.mediaSource = ctx.createMediaElementSource(this.audioEl);
        this.mediaSource.connect(this.eqFilters[0]);
      }
    }
    return this.audioEl;
  }

  public setCallbacks(
    onTimeUpdate: (time: number, duration: number) => void,
    onEnded: () => void
  ): void {
    this.onTimeUpdateCb = onTimeUpdate;
    this.onEndedCb = onEnded;
  }

  public loadTrack(track: Track, autoPlay = true): void {
    this.stopTimers();
    if (this.audioEl) {
      this.audioEl.pause();
    }

    this.currentTrack = track;
    this.currentTime = 0;
    this.duration = track.duration;
    this.currentStep = 0;

    if (track.audioUrl) {
      const el = this.ensureAudioElement();
      el.src = track.audioUrl;
      el.currentTime = 0;
      if (autoPlay) {
        this.play();
      } else {
        this.isPlaying = false;
        this.onTimeUpdateCb?.(0, track.duration);
      }
    } else {
      if (autoPlay) {
        this.play();
      } else {
        this.isPlaying = false;
        this.onTimeUpdateCb?.(0, track.duration);
      }
    }
  }

  public play(): void {
    if (!this.currentTrack) return;
    const ctx = this.ensureContext();

    if (this.currentTrack.audioUrl) {
      const el = this.ensureAudioElement();
      void el.play().catch(() => {
        // Autoplay restriction handled gracefully on next interaction
      });
      this.isPlaying = true;
      return;
    }

    this.isPlaying = true;
    this.nextStepTime = ctx.currentTime + 0.04;
    this.lastTickPerf = performance.now();

    const stepDuration = this.getStepDuration(this.currentTrack.synthRecipe.bpm);
    this.currentStep = Math.floor(this.currentTime / stepDuration);

    this.stopTimers();
    this.schedulerTimer = window.setInterval(() => this.scheduleSteps(), 25);
    this.progressTimer = window.setInterval(() => this.updateSynthProgress(), 100);
  }

  public pause(): void {
    this.isPlaying = false;
    this.stopTimers();
    if (this.currentTrack?.audioUrl && this.audioEl) {
      this.audioEl.pause();
    }
  }

  public seek(seconds: number): void {
    if (!this.currentTrack) return;
    const clamped = Math.max(0, Math.min(seconds, this.duration || this.currentTrack.duration));
    this.currentTime = clamped;

    if (this.currentTrack.audioUrl && this.audioEl) {
      this.audioEl.currentTime = clamped;
    } else {
      const stepDuration = this.getStepDuration(this.currentTrack.synthRecipe.bpm);
      this.currentStep = Math.floor(clamped / stepDuration);
      if (this.ctx && this.isPlaying) {
        this.nextStepTime = this.ctx.currentTime + 0.04;
      }
    }
    this.onTimeUpdateCb?.(this.currentTime, this.duration);
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public setEqBand(index: number, gainDb: number): void {
    const filter = this.eqFilters[index];
    if (filter && this.ctx) {
      filter.gain.setTargetAtTime(gainDb, this.ctx.currentTime, 0.03);
    }
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.isPlaying) {
      return false;
    }
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  private stopTimers(): void {
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.progressTimer !== null) {
      clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
  }

  private getStepDuration(bpm: number): number {
    // 16th-note step duration
    return 60 / bpm / 4;
  }

  private updateSynthProgress(): void {
    if (!this.isPlaying || !this.currentTrack || this.currentTrack.audioUrl) return;
    const now = performance.now();
    const delta = (now - this.lastTickPerf) / 1000;
    this.lastTickPerf = now;
    this.currentTime += delta;

    if (this.currentTime >= this.duration) {
      this.currentTime = this.duration;
      this.onTimeUpdateCb?.(this.currentTime, this.duration);
      this.pause();
      this.onEndedCb?.();
      return;
    }

    this.onTimeUpdateCb?.(this.currentTime, this.duration);
  }

  private scheduleSteps(): void {
    if (!this.ctx || !this.isPlaying || !this.currentTrack || this.currentTrack.audioUrl) return;
    const recipe = this.currentTrack.synthRecipe;
    const stepDuration = this.getStepDuration(recipe.bpm);

    while (this.nextStepTime < this.ctx.currentTime + 0.14) {
      this.triggerStep(this.currentStep, this.nextStepTime, stepDuration, recipe);
      this.nextStepTime += stepDuration;
      this.currentStep++;
    }
  }

  private triggerStep(step: number, time: number, stepDur: number, recipe: SynthRecipe): void {
    if (!this.ctx || !this.synthBus) return;
    const stepInBar = step % 16;
    const barIndex = Math.floor(step / 16) % recipe.chords.length;
    const chord = recipe.chords[barIndex];

    // 1. Chord Pad on beat 1 (or beat 1 & 9 for house/indie)
    if (stepInBar === 0 || (recipe.style === 'house' && stepInBar === 10) || (recipe.style === 'lofi' && stepInBar === 6)) {
      const padLen = recipe.style === 'ambient' ? stepDur * 16 : stepDur * 8;
      this.playChord(chord, time, padLen, recipe.style);
    }

    // 2. Bassline
    const bassOffset = recipe.bassPattern[stepInBar];
    if (bassOffset >= 0) {
      const rootMidi = chord[0] - 12 + bassOffset;
      this.playBass(midiToFreq(rootMidi), time, stepDur * 1.6, recipe.style);
    }

    // 3. Lead / Arpeggio Melody
    const melodyIdx = recipe.melodyPattern[stepInBar];
    if (melodyIdx >= 0 && recipe.scale.length > 0) {
      const noteIdx = (melodyIdx + (barIndex % 2 === 1 ? 1 : 0)) % recipe.scale.length;
      const midi = recipe.scale[noteIdx];
      this.playMelody(midiToFreq(midi), time, stepDur * 2.1, recipe.style);
    }

    // 4. Drums (skip heavy drums for ambient)
    if (recipe.style !== 'ambient') {
      if (recipe.style === 'house') {
        if (stepInBar % 4 === 0) this.playKick(time, 0.48);
        if (stepInBar % 8 === 4) this.playSnare(time, 0.16);
        if (stepInBar % 4 === 2) this.playHiHat(time, 0.08, true);
        else if (stepInBar % 2 === 1) this.playHiHat(time, 0.03, false);
      } else if (recipe.style === 'synthwave') {
        if (stepInBar === 0 || stepInBar === 8 || stepInBar === 10) this.playKick(time, 0.5);
        if (stepInBar === 4 || stepInBar === 12) this.playSnare(time, 0.24);
        if (stepInBar % 2 === 0) this.playHiHat(time, 0.04, false);
      } else if (recipe.style === 'lofi' || recipe.style === 'jazz') {
        if (stepInBar === 0 || stepInBar === 7 || stepInBar === 10) this.playKick(time, 0.36);
        if (stepInBar === 4 || stepInBar === 12) this.playSnare(time, 0.11);
        if (stepInBar % 2 === 0) this.playHiHat(time, 0.025, false);
      } else if (recipe.style === 'indie') {
        if (stepInBar === 0 || stepInBar === 6 || stepInBar === 8) this.playKick(time, 0.38);
        if (stepInBar === 4 || stepInBar === 12) this.playSnare(time, 0.15);
        if (stepInBar % 2 === 0) this.playHiHat(time, 0.035, false);
      }
    }
  }

  private playChord(chord: number[], time: number, dur: number, style: SynthRecipe['style']): void {
    if (!this.ctx || !this.synthBus) return;
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = style === 'lofi' ? 1100 : style === 'ambient' ? 1400 : 2100;

    const peak = style === 'ambient' ? 0.11 : 0.075;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + (style === 'ambient' ? 0.45 : 0.06));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    filter.connect(gain);
    gain.connect(this.synthBus);

    chord.forEach((midi, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = style === 'synthwave' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);
      osc.detune.value = (idx % 2 === 0 ? 1 : -1) * 5;
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    });
  }

  private playBass(freq: number, time: number, dur: number, style: SynthRecipe['style']): void {
    if (!this.ctx || !this.synthBus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = style === 'synthwave' || style === 'house' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(style === 'house' ? 580 : 420, time);
    filter.frequency.exponentialRampToValueAtTime(160, time + dur);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.22, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.synthBus);

    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  private playMelody(freq: number, time: number, dur: number, style: SynthRecipe['style']): void {
    if (!this.ctx || !this.synthBus || !this.delayNode) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = style === 'synthwave' ? 'sawtooth' : style === 'lofi' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(style === 'lofi' ? 1600 : 3200, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.11, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.synthBus);
    gain.connect(this.delayNode);

    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  private playKick(time: number, level: number): void {
    if (!this.ctx || !this.synthBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    osc.connect(gain);
    gain.connect(this.synthBus);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  private playSnare(time: number, level: number): void {
    if (!this.ctx || !this.synthBus || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.synthBus);
    noise.start(time);
    noise.stop(time + 0.16);
  }

  private playHiHat(time: number, level: number, open: boolean): void {
    if (!this.ctx || !this.synthBus || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7200;

    const dur = open ? 0.14 : 0.04;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.synthBus);
    noise.start(time);
    noise.stop(time + dur + 0.02);
  }
}

export const audioEngine = new WebAudioMusicEngine();
