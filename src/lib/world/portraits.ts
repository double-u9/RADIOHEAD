import type { Formation } from "./formations";
import type { World } from "./worlds";

/**
 * People and words, drawn in particles. A figure covers the photo or the letters on the
 * page exactly, so one can turn into the other.
 */

/** Pixels, brightness 0..1 with everything outside the figure at 0 */
export interface Figure {
  width: number;
  height: number;
  light: Float32Array;
  /** Letters: as large as the screen, and all equally bright */
  isText?: boolean;
}

/** Where the photo is on the page. Must match its classes in BandMembersShowcase. */
export interface Stage {
  width: number;
  height: number;
}
const WIDE_PX = 768;
/** On an upright phone a wide photo fills this much of the height, and its sides are cut off */
const CROP = { height: 0.62, x: 0.63 };

const DISTANCE = 2.4;
/** How far the light parts of the photo come forward */
const RELIEF = 0.34;

/** The camera looks straight at them, whatever the page has turned until then. */
export const PORTRAIT: World = {
  camera: { yaw: 0, pitch: 0, distance: DISTANCE, fit: 0, y: 0 },
  motion: { wave: 0, breathe: 0, sway: 0, spin: 0, flow: [1.6, 1, 0.5] },
  light: 1,
  front: true,
};

export function placeOf({ width, height }: Stage, figure: { width: number; height: number }) {
  const isWide = width >= WIDE_PX;
  const isCropped = !isWide && height >= width && figure.width > figure.height;
  const scale = isCropped
    ? Math.max(width / figure.width, (height * CROP.height) / figure.height)
    : Math.min(width / figure.width, height / figure.height);
  const size = { width: figure.width * scale, height: figure.height * scale };
  return {
    ...size,
    left: (width - size.width) * (isWide ? 0.8 : isCropped ? CROP.x : 1),
    top: isWide ? (height - size.height) / 2 : 0,
  };
}

/** `lens` is the tangent of half the camera's field of view. */
export function buildPortrait(figure: Figure, stage: Stage, count: number, lens: number): Formation {
  const place = placeOf(stage, figure);
  const isOnStage = (column: number) => {
    const x = place.left + ((column + 0.5) / figure.width) * place.width;
    return x >= 0 && x <= stage.width;
  };
  // Bright places get more particles, and dark clothes still get a few
  const totals = new Float32Array(figure.light.length);
  let total = 0;
  figure.light.forEach((light, i) => {
    total += light > 0.02 && isOnStage(i % figure.width) ? 0.02 + light ** 1.4 : 0;
    totals[i] = total;
  });
  const points = new Float32Array(count * 4);
  const tones = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const target = Math.random() * total;
    let [low, high] = [0, totals.length - 1];
    while (low < high) {
      const mid = (low + high) >> 1;
      if (totals[mid] < target) low = mid + 1;
      else high = mid;
    }
    const light = figure.light[low];
    const u = ((low % figure.width) + Math.random()) / figure.width;
    const v = (Math.floor(low / figure.width) + Math.random()) / figure.height;
    const x = ((place.left + u * place.width) / stage.width) * 2 - 1;
    const y = 1 - ((place.top + v * place.height) / stage.height) * 2;
    // Letters have a few layers behind their face
    const z = figure.isText ? -(Math.random() ** 3) * RELIEF : (light - 0.5) * RELIEF;
    // Further back is wider, so from the front the relief does not show
    const reach = lens * (DISTANCE - z);
    points.set([x * reach * (stage.width / stage.height), y * reach, z, v], i * 4);
    tones[i] = figure.isText ? 0.4 + Math.random() * 0.6 : Math.min(1, light * 1.15);
  }
  return { points, tones };
}
