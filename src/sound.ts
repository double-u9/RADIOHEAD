import { noteAt } from "../engine/instrument";
import type { WorldId } from "../engine/formations";

/**
 * Every sound on this site is made here, by the browser, while you listen. There are no
 * recordings on the site, and nothing starts before somebody presses something.
 */
export const BANDS = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const BPM = 84;
const STEP = 60 / BPM / 2;
/** Eight quiet bars, then eight loud ones */
const STEPS = 16 * 8;
export const LENGTH = STEPS * STEP;

class Sound {
  analyser: AnalyserNode | null = null;
  playing = false;
  world: WorldId = "ok-computer";
  onEnd = () => {};
  private ctx: AudioContext | null = null;
  private input!: GainNode;
  private master!: GainNode;
  private sea!: BiquadFilterNode;
  private echo!: DelayNode;
  private eq: BiquadFilterNode[] = [];
  private hiss!: GainNode;
  private whistle!: GainNode;
  private pitch!: AudioParam;
  private noise!: AudioBuffer;
  private gains = BANDS.map(() => 0);
  private volume = 0.7;
  private timer = 0;
  private step = 0;
  private nextAt = 0;
  private walk = 3;

  /** Only ever called from a press, as browsers ask for. */
  wake() {
    if (!this.ctx) this.build();
    if (this.ctx?.state !== "running") void this.ctx?.resume().catch(() => {});
    return this.ctx;
  }

  private build() {
    const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Context) return;
    const ctx = (this.ctx = new Context());
    const gain = (value: number) => set(ctx.createGain(), value);
    const set = (node: GainNode, value: number) => ((node.gain.value = value), node);
    this.input = gain(1);
    this.master = gain(this.volume);
    this.sea = ctx.createBiquadFilter();
    this.sea.type = "lowpass";
    this.sea.frequency.value = 20000;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.6;
    let last: AudioNode = this.input;
    this.eq = BANDS.map((hz, i) => {
      const band = ctx.createBiquadFilter();
      band.type = "peaking";
      band.frequency.value = hz;
      band.gain.value = this.gains[i];
      last.connect(band);
      last = band;
      return band;
    });
    last.connect(this.sea);
    this.sea.connect(this.analyser);
    this.sea.connect(this.master);
    const limit = ctx.createDynamicsCompressor();
    this.master.connect(limit).connect(ctx.destination);

    this.echo = ctx.createDelay(1);
    this.echo.delayTime.value = 0.36;
    const back = gain(0.42);
    this.echo.connect(back).connect(this.echo);
    this.echo.connect(gain(0.5)).connect(this.input);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (Math.random() < 0.0004 ? 1 : 0.55);
    const hiss = ctx.createBufferSource();
    hiss.buffer = this.noise;
    hiss.loop = true;
    const tone = ctx.createBiquadFilter();
    tone.type = "bandpass";
    tone.frequency.value = 2400;
    tone.Q.value = 0.35;
    const whistle = ctx.createOscillator();
    this.hiss = gain(0);
    this.whistle = gain(0);
    this.pitch = whistle.frequency;
    hiss.connect(tone).connect(this.hiss).connect(this.master);
    whistle.connect(this.whistle).connect(this.master);
    hiss.start();
    whistle.start();
  }

  /** The radio between two stations. 1 is a clear station, and null is off. */
  tune(signal: number | null) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const lost = signal === null ? 0 : 1 - signal;
    this.hiss.gain.setTargetAtTime(lost * 0.16, now, 0.05);
    this.whistle.gain.setTargetAtTime((signal ?? 0) * lost * 0.05, now, 0.05);
    this.pitch.setTargetAtTime(180 + lost * 2100, now, 0.03);
  }

  setVolume(value: number) {
    this.volume = value;
    this.master?.gain.setTargetAtTime(value, this.ctx!.currentTime, 0.03);
  }
  setBand(index: number, gain: number) {
    this.gains[index] = gain;
    this.eq[index]?.gain.setTargetAtTime(gain, this.ctx!.currentTime, 0.03);
  }
  dive(under: boolean) {
    this.sea?.frequency.setTargetAtTime(under ? 320 : 20000, this.ctx!.currentTime, under ? 0.12 : 0.3);
  }

  /** One note: two strings not quite in tune, over one an octave below. */
  pluck(hz: number, height: number, level = 1, at = 0) {
    const { ctx } = this;
    if (!ctx) return;
    const when = Math.max(at, ctx.currentTime);
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.setValueAtTime(hz * (2 + height * 8), when);
    tone.frequency.exponentialRampToValueAtTime(hz * 1.2, when + 1.4);
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0.0001, when);
    envelope.gain.linearRampToValueAtTime(0.16 * level, when + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + 2.2);
    tone.connect(envelope);
    envelope.connect(this.input);
    envelope.connect(this.echo);
    for (const [type, pitch, cents] of [["triangle", hz, -5], ["triangle", hz, 6], ["sine", hz / 2, 0]] as const) {
      const string = ctx.createOscillator();
      string.type = type;
      string.frequency.value = pitch;
      string.detune.value = cents;
      string.connect(tone);
      string.start(when);
      string.stop(when + 2.3);
      string.onended = () => cents === 0 && envelope.disconnect();
    }
  }

  private drum(at: number, kind: "low" | "air") {
    const ctx = this.ctx!;
    const envelope = ctx.createGain();
    envelope.connect(this.input);
    if (kind === "low") {
      const body = ctx.createOscillator();
      body.frequency.setValueAtTime(115, at);
      body.frequency.exponentialRampToValueAtTime(42, at + 0.12);
      envelope.gain.setValueAtTime(0.75, at);
      envelope.gain.exponentialRampToValueAtTime(0.0001, at + 0.38);
      body.connect(envelope);
      body.start(at);
      body.stop(at + 0.4);
      body.onended = () => envelope.disconnect();
      return;
    }
    const air = ctx.createBufferSource();
    air.buffer = this.noise;
    const high = ctx.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = 7000;
    envelope.gain.setValueAtTime(0.13, at);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + 0.06);
    air.connect(high).connect(envelope);
    air.start(at, Math.random());
    air.stop(at + 0.07);
    air.onended = () => envelope.disconnect();
  }

  /** The test signal: a random walk over the notes of a world, different on every visit. */
  play() {
    if (!this.wake() || this.playing) return;
    this.playing = true;
    this.nextAt = this.ctx!.currentTime + 0.08;
    this.timer = window.setInterval(() => this.schedule(), 60);
  }
  pause() {
    this.playing = false;
    clearInterval(this.timer);
  }
  seek(share: number) {
    this.step = Math.min(STEPS - 1, Math.max(0, Math.round((share * STEPS) / 8) * 8));
  }
  get position() {
    return this.step * STEP;
  }

  private schedule() {
    const ctx = this.ctx!;
    if (this.nextAt < ctx.currentTime - 1) this.nextAt = ctx.currentTime; // back from another tab
    while (this.nextAt < ctx.currentTime + 0.18) {
      const { step, nextAt: at } = this;
      const beat = step % 8;
      const isLoud = step >= STEPS / 2;
      if (beat === 0) {
        const root = noteAt(this.world, { x: 0, y: 0 }).hz;
        this.pluck(root / 2, 0.25, isLoud ? 1.5 : 0.9, at);
      }
      if (Math.random() < (isLoud ? 0.86 : beat % 2 ? 0.16 : 0.72)) {
        this.walk = Math.min(9, Math.max(0, this.walk + Math.round((Math.random() - 0.5) * 4)));
        const { hz } = noteAt(this.world, { x: (this.walk + 0.5) / 10, y: 0 });
        this.pluck(hz, isLoud ? 0.75 : 0.35, isLoud ? 0.95 : 0.6, at);
      }
      if (isLoud) {
        if (beat === 0 || beat === 3 || beat === 6) this.drum(at, "low");
        if (beat % 2 === 1 || beat === 4) this.drum(at, "air");
      }
      this.nextAt += STEP;
      this.step++;
      if (this.step >= STEPS) {
        this.step = 0;
        this.onEnd();
      }
    }
  }
}

export const sound = new Sound();
