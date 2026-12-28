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
  /** Photos: how it is framed */
  pose?: Pose;
}

/** The part of the page behind everything, in pixels. The photo and the particles share it. */
export interface Stage {
  width: number;
  height: number;
}

/** Where a head goes: its middle as a share of the width, its size and its top as shares of the height. */
interface Spot {
  x: number;
  height: number;
  top?: number;
}

/** Photos are framed by the head, so nobody is cut off by the menu or much smaller than the others. */
export interface Pose {
  /** The photo, and the head in it from the hair to the chin, in pixels of the file */
  width: number;
  height: number;
  head: { x: number; top: number; height: number };
  /** On an upright screen, and on one that is wider than high */
  tall: Spot;
  wide: Spot;
}
/** The menu ends here. On a small screen the words come up to the face, so it stands a little higher. */
const clearOf = ({ width, height }: Stage) => (width > height ? 58 : height < 720 ? 62 : 84);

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

export function placeOf(stage: Stage, pose: Pose) {
  const { width, height } = stage;
  const isWide = width > height;
  const spot = isWide ? pose.wide : pose.tall;
  const scale = (spot.height * height) / pose.head.height;
  const top = Math.max(clearOf(stage), (spot.top ?? 0.09) * height);
  return {
    width: pose.width * scale,
    height: pose.height * scale,
    left: spot.x * width - pose.head.x * scale,
    top: top - pose.head.top * scale,
  };
}

/** `lens` is the tangent of half the camera's field of view. */
export function buildPortrait(figure: Figure, stage: Stage, count: number, lens: number): Formation {
  // Words are drawn over the whole stage
  const place = figure.pose ? placeOf(stage, figure.pose) : { ...stage, left: 0, top: 0 };
  const isOnStage = (column: number, row: number) => {
    const x = place.left + ((column + 0.5) / figure.width) * place.width;
    const y = place.top + ((row + 0.5) / figure.height) * place.height;
    return x >= 0 && x <= stage.width && y >= 0 && y <= stage.height;
  };
  // Bright places get more particles, and dark clothes still get a few
  const totals = new Float32Array(figure.light.length);
  let total = 0;
  figure.light.forEach((light, i) => {
    total += light > 0.02 && isOnStage(i % figure.width, Math.floor(i / figure.width)) ? 0.02 + light ** 1.4 : 0;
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
