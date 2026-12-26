/** Seconds of steady sound before the song's own range is trusted */
const LEARN_SECONDS = 6;
/** How much of the song so far it is compared with */
const MEMORY_SECONDS = 45;
/** The least difference from the usual loudness that counts as a full change */
const LEAST_CHANGE = 0.07;

const ease = (from: number, to: number, seconds: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-dt / seconds));

/**
 * Follows a song over seconds instead of beats: is this its quiet verse or its
 * loud chorus? Every song is measured against itself, so a soft song still has a
 * high point, and one that is loud from end to end stays in the middle.
 */
export class SongShape {
  /** -1 is far quieter than the song so far, 1 far louder, 0 the same or no music */
  swell = 0;
  /** The same for how bright the sound is: -1 dark, 1 full of cymbals and air */
  air = 0;

  private heard = 0;
  private level = 0;
  private usual = 0;
  /** Average squared distance from the usual loudness */
  private variety = 0;
  private tone = 0;
  private usualTone = 0;

  /** Takes the loudness of three bands, 0..1, and the seconds since the last time. */
  listen(bass: number, middle: number, treble: number, dt: number) {
    const loudness = bass * 0.35 + middle * 0.45 + treble * 0.2;
    if (loudness < 0.02) {
      // A pause, or no music at all: rest in the middle, and learn the next song afresh
      this.heard = Math.max(0, this.heard - dt * 3);
      this.swell = ease(this.swell, 0, 1.6, dt);
      this.air = ease(this.air, 0, 1.6, dt);
      return;
    }
    const tone = treble / (bass + middle + treble);
    if (this.heard === 0) {
      this.level = this.usual = loudness;
      this.variety = 0;
      this.tone = this.usualTone = tone;
    }
    this.heard += dt;
    this.level = ease(this.level, loudness, loudness > this.level ? 0.7 : 1.3, dt);
    // Learns quickly at first, so a fade-in is soon forgotten
    const memory = Math.min(MEMORY_SECONDS, 2 + this.heard * 0.7);
    this.usual = ease(this.usual, this.level, memory, dt);
    this.variety = ease(this.variety, (this.level - this.usual) ** 2, memory, dt);
    this.tone = ease(this.tone, tone, 2, dt);
    this.usualTone = ease(this.usualTone, tone, 40, dt);

    const trust = Math.min(1, this.heard / LEARN_SECONDS);
    const place = (this.level - this.usual) / Math.max(LEAST_CHANGE, Math.sqrt(this.variety) * 1.3);
    this.swell = ease(this.swell, Math.max(-1, Math.min(1, place)) * trust, 0.9, dt);
    this.air = ease(this.air, Math.max(-1, Math.min(1, (this.tone - this.usualTone) * 8)) * trust, 1.2, dt);
  }
}
