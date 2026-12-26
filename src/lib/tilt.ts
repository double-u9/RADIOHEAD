/** Leaning the phone this far shows all there is to see */
const FULL_DEGREES = 22;
/** Seconds until a new way of holding the phone is the middle */
const SETTLE_SECONDS = 4;

const clamp = (value: number) => Math.min(1, Math.max(-1, value));

/**
 * How the phone leans in the hand, -1..1, measured from how it is usually held, so it works in
 * bed as well as on a table. `beta` and `gamma` are the browser's angles, `turned` is the way
 * the screen is held.
 */
export class Tilt {
  x = 0;
  y = 0;
  private middle: { x: number; y: number; at: number } | null = null;

  read(beta: number, gamma: number, turned: number, seconds: number) {
    // Upright past the vertical, gamma jumps from one end to the other
    const flat = Math.abs(beta) > 90 ? -gamma : gamma;
    const [x, y] = turned === 90 ? [beta, -flat] : turned === 270 ? [-beta, flat] : [flat, beta];
    const { middle } = this;
    // A phone that was put away or turned starts again
    if (!middle || seconds - middle.at > 1 || Math.hypot(x - middle.x, y - middle.y) > 70) {
      this.middle = { x, y, at: seconds };
      this.x = this.y = 0;
      return;
    }
    const share = 1 - Math.exp(-(seconds - middle.at) / SETTLE_SECONDS);
    middle.x += (x - middle.x) * share;
    middle.y += (y - middle.y) * share;
    middle.at = seconds;
    this.x = clamp((x - middle.x) / FULL_DEGREES);
    this.y = clamp((y - middle.y) / FULL_DEGREES);
  }
}

export const tilt = new Tilt();

/** Browsers give the angles only to a page with a safe address, so the app has them, and a plain http page does not. */
export function followTilt() {
  const read = ({ beta, gamma, timeStamp }: DeviceOrientationEvent) => {
    if (beta === null || gamma === null) return;
    tilt.read(beta, gamma, screen.orientation?.angle ?? 0, timeStamp / 1000);
  };
  window.addEventListener("deviceorientation", read);
  return () => window.removeEventListener("deviceorientation", read);
}
