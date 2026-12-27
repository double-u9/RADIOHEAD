/** Slower than about 40 frames a second */
const SLOW_SECONDS = 0.024;
/** The first frames of a scene are always slow */
const WARM_UP_FRAMES = 30;
const PATIENCE_FRAMES = 28;

/**
 * Decides when a scene draws, and how much. Phones refresh up to 120 times a second,
 * and drawing a cloud of dust that often only costs battery.
 */
export class FrameKeeper {
  private last = 0;
  private wasFast = false;
  private slowFrames = 0;
  private measured = 0;
  /** Average seconds per frame lately */
  private pace = 0;
  /** The pace before each time the level went up */
  private paces: number[] = [];
  private settled = false;

  private maxLevel: number;
  private onLevel?: (level: number) => void;
  /** 0 is full quality, and each step draws less */
  level: number;

  /** The level starts higher on a device that was slow last time. */
  constructor(maxLevel: number, level = 0, onLevel?: (level: number) => void) {
    this.maxLevel = maxLevel;
    this.level = level;
    this.onLevel = onLevel;
  }

  start(now: number) {
    this.last = now;
    this.wasFast = false;
    this.settled = false;
  }

  /** Seconds since the last picture, or null when it is too early for a new one. */
  next(now: number, fps: number): number | null {
    const elapsed = (now - this.last) / 1000;
    // Screens are never exact, so a picture may come a little early
    if (elapsed < 1 / fps - 0.0025) return null;
    this.last = now;
    // A scene that rests says nothing about what the device can do
    const isFast = fps >= 60;
    if (isFast && this.wasFast) this.measure(elapsed);
    this.wasFast = isFast;
    return elapsed;
  }

  /**
   * Draw less when frames take too long, until the device can follow. Some screens
   * are simply held at 30 frames, to save battery for one. Drawing less does not
   * help there, so the picture gets its quality back.
   */
  private measure(elapsed: number) {
    if (this.settled || elapsed > 0.25) return; // came back from another tab
    this.pace += (elapsed - this.pace) * 0.06;
    this.measured++;
    if (this.measured < WARM_UP_FRAMES) return;
    this.slowFrames = Math.max(0, this.slowFrames + (elapsed > SLOW_SECONDS ? 1 : -1.5));
    if (this.slowFrames < PATIENCE_FRAMES) return;
    this.slowFrames = 0;
    const before = this.paces.at(-2);
    if (before && this.pace > before * 0.9) {
      this.level -= 2;
      this.paces = [];
      this.settled = true;
    } else if (this.level < this.maxLevel) {
      this.paces.push(this.pace);
      this.level++;
    } else return;
    this.onLevel?.(this.level);
  }
}
