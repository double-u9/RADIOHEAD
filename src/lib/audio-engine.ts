/**
 * Two-deck audio engine.
 *
 * One deck plays while the other preloads the next track, so tracks can follow
 * each other without a gap, or overlap when a crossfade is set.
 *
 *   deck A ─ gain ┐                         ┌ bend ┐
 *                 ├─ 10-band EQ ─ low-pass ─┴──────┴ reception ─┬─ master volume ─ output
 *   deck B ─ gain ┘                                   static ─┴─ analyser (visuals)
 *
 * The Web Audio graph is created on the first play, because browsers only allow
 * it after a click. If it cannot be created, the decks still play without it.
 */

import { bendAt, type Place } from "@/lib/instrument";

export const EQ_FREQUENCIES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

const TICK_MS = 40;
/** How early the next track starts when there is no crossfade. */
const GAPLESS_LEAD = 0.1;
/** Start loading the next track this long before it is needed. */
const PRELOAD_LEAD = 25;
const OPEN_FILTER_HZ = 20000;
const DIVE_FILTER_HZ = 320;
/** Loudness of the static between two stations, next to music at 1 */
const STATIC_LEVEL = 0.16;
/** Time between two echoes under a finger */
const ECHO_SECONDS = 0.36;
/** Loudness of one played note next to music at 1 */
const NOTE_LEVEL = 0.2;

export interface EngineHandlers {
  onTime: (time: number) => void;
  onDuration: (duration: number) => void;
  onPlayingChange: (playing: boolean) => void;
  /** URL that should follow the current track, or null when playback should stop. */
  getNextUrl: () => string | null;
  /** The engine already moved on to the next track. */
  onAdvance: () => void;
  /** The track finished and there was no next one. */
  onFinished: () => void;
  onError: () => void;
}

interface Deck {
  el: HTMLAudioElement;
  gain: GainNode | null;
  url: string | null;
}

class AudioEngine {
  analyser: AnalyserNode | null = null;
  private spectrum: { at: number; samples: Uint8Array<ArrayBuffer> } | null = null;
  private wave: { at: number; samples: Uint8Array<ArrayBuffer> } | null = null;

  private decks: Deck[] = [];
  private active = 0;
  private handlers: EngineHandlers | null = null;

  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private lowpass: BiquadFilterNode | null = null;
  private eq: BiquadFilterNode[] = [];
  /** How clearly the radio receives the music. Null until the radio is used. */
  private radio: { music: GainNode; hiss: GainNode; whistle: GainNode; pitch: AudioParam } | null = null;
  private reception: GainNode | null = null;
  /** What a finger on the world does to the song. Null until the first one. See instrument.ts. */
  private pad: { dry: GainNode; band: BiquadFilterNode; direct: GainNode; send: GainNode; feedback: GainNode } | null = null;

  private volume = 0.8;
  private eqGains: number[] = EQ_FREQUENCIES.map(() => 0);
  private crossfade = 0;
  private fadeTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingSeek: number | null = null;

  /** Call once, in the browser. */
  init(handlers: EngineHandlers) {
    this.handlers = handlers;
    if (this.decks.length) return;

    this.decks = [0, 1].map((index) => {
      const el = new Audio();
      el.preload = "auto";
      const deck: Deck = { el, gain: null, url: null };
      const isActive = () => this.active === index;

      el.addEventListener("timeupdate", () => {
        if (isActive() && this.pendingSeek === null) this.handlers?.onTime(el.currentTime);
      });
      el.addEventListener("durationchange", () => {
        if (isActive() && Number.isFinite(el.duration)) this.handlers?.onDuration(el.duration);
      });
      el.addEventListener("loadedmetadata", () => {
        if (isActive() && this.pendingSeek !== null) {
          el.currentTime = this.pendingSeek;
          this.pendingSeek = null;
        }
      });
      // Keep the UI honest when the system pauses us (headset unplugged, a call…)
      el.addEventListener("play", () => isActive() && this.handlers?.onPlayingChange(true));
      el.addEventListener("pause", () => {
        if (isActive() && !el.ended) this.handlers?.onPlayingChange(false);
      });
      el.addEventListener("ended", () => {
        if (isActive() && !this.advance(0)) this.handlers?.onFinished();
      });
      el.addEventListener("error", () => {
        // The idle deck keeps its error, and advance() tries it once more
        if (isActive() && deck.url) this.handlers?.onError();
      });
      return deck;
    });

    setInterval(() => this.tick(), TICK_MS);
  }

  /** How loud each pitch is, 0 to 255. Shared like the wave. */
  readSpectrum(): Uint8Array | null {
    const { analyser } = this;
    if (!analyser) return null;
    this.spectrum ??= { at: -Infinity, samples: new Uint8Array(analyser.frequencyBinCount) };
    const now = performance.now();
    if (now - this.spectrum.at > 25) {
      this.spectrum.at = now;
      analyser.getByteFrequencyData(this.spectrum.samples);
    }
    return this.spectrum.samples;
  }

  /** The sound of this moment, as bytes around 128. Everything drawn in one frame shares one reading. */
  readWave(): Uint8Array | null {
    const { analyser } = this;
    if (!analyser) return null;
    this.wave ??= { at: -Infinity, samples: new Uint8Array(analyser.fftSize) };
    const now = performance.now();
    if (now - this.wave.at > 8) {
      this.wave.at = now;
      analyser.getByteTimeDomainData(this.wave.samples);
    }
    return this.wave.samples;
  }

  get currentTime() {
    return this.pendingSeek ?? this.decks[this.active]?.el.currentTime ?? 0;
  }

  /** Replace the current track. */
  load(url: string, { autoplay = true, startAt = 0 } = {}) {
    if (!this.decks.length) return;
    this.finishFade();
    const deck = this.decks[this.active];
    deck.url = url;
    deck.el.preload = autoplay ? "auto" : "metadata";
    deck.el.src = url;
    this.pendingSeek = startAt > 0 ? startAt : null;
    this.setDeckGain(deck, 1);
    if (autoplay) this.play();
  }

  play() {
    const deck = this.decks[this.active];
    if (!deck?.url) return;
    this.ensureGraph();
    // iOS also has "interrupted", after a phone call
    if (this.ctx && this.ctx.state !== "running") this.ctx.resume().catch(() => {});
    deck.el.play().catch((error: DOMException) => {
      // AbortError only means another track was picked before this one started
      if (error.name !== "AbortError") this.handlers?.onPlayingChange(false);
    });
  }

  pause() {
    this.finishFade();
    this.decks[this.active]?.el.pause();
  }

  seek(time: number) {
    const deck = this.decks[this.active];
    if (!deck?.url) return;
    this.finishFade();
    if (deck.el.readyState === 0) this.pendingSeek = time;
    else deck.el.currentTime = time;
  }

  setVolume(volume: number) {
    this.volume = volume;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.04);
    } else {
      this.decks.forEach((d) => (d.el.volume = volume));
    }
  }

  setEq(gains: number[]) {
    this.eqGains = gains;
    this.eq.forEach((filter, i) => {
      filter.gain.setTargetAtTime(gains[i] ?? 0, this.ctx!.currentTime, 0.1);
    });
  }

  setCrossfade(seconds: number) {
    this.crossfade = seconds;
  }

  /** Sink the music under water, or bring it back up. */
  setDive(diving: boolean) {
    if (!this.lowpass || !this.ctx) return;
    const now = this.ctx.currentTime;
    const { frequency } = this.lowpass;
    frequency.cancelScheduledValues(now);
    frequency.setValueAtTime(frequency.value, now);
    frequency.exponentialRampToValueAtTime(
      diving ? DIVE_FILTER_HZ : OPEN_FILTER_HZ,
      now + (diving ? 0.7 : 0.45)
    );
  }

  /**
   * Tune the radio: 1 is a clear station, 0 is only static. In between, the music
   * fades under the hiss and a faint whistle slides past, as on an old receiver.
   */
  setReception(signal: number) {
    if (!this.radio && signal >= 1) return;
    this.ensureGraph();
    this.radio ??= this.createRadio();
    if (!this.radio || !this.ctx) return;
    const now = this.ctx.currentTime;
    const lost = 1 - signal;
    this.radio.music.gain.setTargetAtTime(signal * signal, now, 0.05);
    this.radio.hiss.gain.setTargetAtTime(Math.pow(lost, 0.8) * STATIC_LEVEL, now, 0.05);
    this.radio.whistle.gain.setTargetAtTime(signal * lost * 0.05, now, 0.05);
    this.radio.pitch.setTargetAtTime(180 + lost * 2100, now, 0.03);
  }

  /** Bend the song under a finger, or let it go. Its echo rings out by itself. */
  bend(place: Place | null) {
    if (!this.pad && !place) return;
    this.ensureGraph();
    this.pad ??= this.createPad();
    if (!this.pad || !this.ctx) return;
    const now = this.ctx.currentTime;
    const { dry, band, direct, send, feedback } = this.pad;
    const set = (param: AudioParam, value: number) => param.setTargetAtTime(value, now, 0.03);
    set(dry.gain, place ? 0 : 1);
    if (!place) {
      set(direct.gain, 0);
      set(send.gain, 0);
      set(feedback.gain, 0.45);
      return;
    }
    const bend = bendAt(place);
    set(band.frequency, bend.hz);
    set(direct.gain, bend.direct);
    set(send.gain, bend.send);
    set(feedback.gain, bend.feedback);
  }

  /** One note of the world, softer or brighter with the height of the finger. */
  pluck(hz: number, height: number) {
    this.ensureGraph();
    this.pad ??= this.createPad();
    const { ctx, pad, reception } = this;
    if (!ctx || !pad || !reception) return;
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.setValueAtTime(hz * (2 + height * 8), now);
    tone.frequency.exponentialRampToValueAtTime(hz * 1.2, now + 1.4);
    const level = ctx.createGain();
    level.gain.setValueAtTime(0, now);
    level.gain.linearRampToValueAtTime(NOTE_LEVEL, now + 0.012);
    level.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    tone.connect(level);
    level.connect(reception);
    level.connect(pad.feedback);
    // Two strings that are not quite in tune, over one an octave below
    const strings = [
      { type: "triangle", hz, cents: -5 },
      { type: "triangle", hz, cents: 6 },
      { type: "sine", hz: hz / 2, cents: 0 },
    ] as const;
    strings.forEach(({ type, hz, cents }, i) => {
      const string = ctx.createOscillator();
      string.type = type;
      string.frequency.value = hz;
      string.detune.value = cents;
      string.connect(tone);
      string.start(now);
      string.stop(now + 2.5);
      if (i === 0) string.onended = () => level.disconnect();
    });
  }

  // ─── Internals ─────────────────────────────────────────────

  private ensureGraph() {
    if (this.ctx) return;
    try {
      const ctx = new AudioContext();
      const master = ctx.createGain();
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = OPEN_FILTER_HZ;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.6;

      const eq = EQ_FREQUENCIES.map((hz, i) => {
        const filter = ctx.createBiquadFilter();
        filter.type = "peaking";
        filter.frequency.value = hz;
        filter.Q.value = 1;
        filter.gain.value = this.eqGains[i] ?? 0;
        return filter;
      });
      eq.forEach((filter, i) => filter.connect(eq[i + 1] ?? lowpass));
      const reception = ctx.createGain();
      lowpass.connect(reception);
      reception.connect(analyser);
      reception.connect(master);
      master.connect(ctx.destination);
      master.gain.value = this.volume;

      this.decks.forEach((deck) => {
        const gain = ctx.createGain();
        ctx.createMediaElementSource(deck.el).connect(gain);
        gain.connect(eq[0]);
        deck.gain = gain;
        deck.el.volume = 1;
      });

      this.ctx = ctx;
      this.master = master;
      this.lowpass = lowpass;
      this.reception = reception;
      this.eq = eq;
      this.analyser = analyser;
    } catch (error) {
      console.error("Audio effects are not available:", error);
    }
  }

  private createRadio() {
    const { ctx, master, analyser, reception } = this;
    if (!ctx || !master || !analyser || !reception) return null;

    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      // White noise with a few crackles
      samples[i] = (Math.random() * 2 - 1) * (Math.random() < 0.0004 ? 1 : 0.55);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const tone = ctx.createBiquadFilter();
    tone.type = "bandpass";
    tone.frequency.value = 2400;
    tone.Q.value = 0.35;
    const oscillator = ctx.createOscillator();

    const [hiss, whistle] = [ctx.createGain(), ctx.createGain()];
    hiss.gain.value = whistle.gain.value = 0;
    noise.connect(tone).connect(hiss);
    oscillator.connect(whistle);
    for (const node of [hiss, whistle]) {
      node.connect(master);
      node.connect(analyser);
    }
    noise.start();
    oscillator.start();
    return { music: reception, hiss, whistle, pitch: oscillator.frequency };
  }

  /**
   *   low-pass ─┬─ dry ───────────────────────────┬─ reception
   *             └─ band ─┬─ direct ───────────────┤
   *                      └─ send ─ delay ─ worn ──┤
   *                                  └─ feedback ─┘ (back into the delay)
   */
  private createPad() {
    const { ctx, lowpass, reception } = this;
    if (!ctx || !lowpass || !reception) return null;
    const [dry, direct, send, feedback] = [ctx.createGain(), ctx.createGain(), ctx.createGain(), ctx.createGain()];
    direct.gain.value = send.gain.value = 0;
    feedback.gain.value = 0.45;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1000;
    band.Q.value = 0.8;
    const delay = ctx.createDelay(1);
    delay.delayTime.value = ECHO_SECONDS;
    // Every repeat is a little darker than the one before, like tape
    const worn = ctx.createBiquadFilter();
    worn.type = "lowpass";
    worn.frequency.value = 4200;

    // The new way in stands before the old one goes, so the song has no gap
    lowpass.connect(dry).connect(reception);
    lowpass.disconnect(reception);
    lowpass.connect(band);
    band.connect(direct).connect(reception);
    band.connect(send).connect(delay);
    delay.connect(worn).connect(reception);
    worn.connect(feedback).connect(delay);
    return { dry, band, direct, send, feedback };
  }

  private setDeckGain(deck: Deck, value: number) {
    if (!deck.gain || !this.ctx) return;
    deck.gain.gain.cancelScheduledValues(this.ctx.currentTime);
    deck.gain.gain.setValueAtTime(value, this.ctx.currentTime);
  }

  private tick() {
    const deck = this.decks[this.active];
    if (!deck?.url || deck.el.paused || !Number.isFinite(deck.el.duration)) return;

    const { duration, currentTime } = deck.el;
    const remaining = duration - currentTime;
    const overlap = Math.min(this.crossfade, duration / 3);
    if (remaining > overlap + PRELOAD_LEAD) return;

    const idle = this.decks[1 - this.active];
    if (this.fadeTimer) return; // the idle deck is still fading out

    const nextUrl = this.handlers?.getNextUrl() ?? null;
    if (idle.url !== nextUrl) {
      idle.url = nextUrl;
      if (nextUrl) {
        idle.el.preload = "auto";
        idle.el.src = nextUrl;
      }
    }
    if (nextUrl && remaining <= Math.max(overlap, GAPLESS_LEAD)) this.advance(overlap);
  }

  /** Hand over to the preloaded deck. Returns false when there is nothing to play. */
  private advance(overlap: number): boolean {
    const nextUrl = this.handlers?.getNextUrl() ?? null;
    if (!nextUrl) return false;

    this.finishFade();
    const from = this.decks[this.active];
    const to = this.decks[1 - this.active];
    if (to.url !== nextUrl || to.el.error) {
      to.url = nextUrl;
      to.el.src = nextUrl;
    }

    this.active = 1 - this.active;
    this.pendingSeek = null;
    this.handlers?.onAdvance();
    if (Number.isFinite(to.el.duration)) this.handlers?.onDuration(to.el.duration);

    if (overlap > 0 && from.gain && to.gain && this.ctx) {
      this.fade(from.gain, to.gain, overlap);
    } else {
      this.setDeckGain(to, 1);
    }

    to.el.play().catch((error: DOMException) => {
      if (error.name === "AbortError" || this.decks[this.active] !== to) return;
      // Some mobile browsers only let the element that was tapped play. Go back to it.
      this.active = 1 - this.active;
      to.url = null;
      this.load(nextUrl);
    });

    // Let the old track ring out, then free its deck
    this.fadeTimer = setTimeout(() => this.finishFade(), Math.max(overlap, 0.3) * 1000);
    return true;
  }

  /** Equal-power fade, so the loudness does not dip half way. */
  private fade(from: GainNode, to: GainNode, seconds: number) {
    const now = this.ctx!.currentTime;
    const steps = 32;
    const curve = (fn: (x: number) => number) =>
      Float32Array.from({ length: steps }, (_, i) => fn(((i / (steps - 1)) * Math.PI) / 2));
    from.gain.cancelScheduledValues(now);
    to.gain.cancelScheduledValues(now);
    from.gain.setValueCurveAtTime(curve(Math.cos), now, seconds);
    to.gain.setValueCurveAtTime(curve(Math.sin), now, seconds);
  }

  private finishFade() {
    if (!this.fadeTimer) return;
    clearTimeout(this.fadeTimer);
    this.fadeTimer = null;
    const idle = this.decks[1 - this.active];
    idle.el.pause();
    idle.url = null;
    this.setDeckGain(idle, 1);
    this.setDeckGain(this.decks[this.active], 1);
  }
}

export const audioEngine = new AudioEngine();
