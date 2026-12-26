import { albums } from "@/data/albums";
import type { WorldId } from "./formations";

export interface Camera {
  /** Angle around the shape, in radians */
  yaw: number;
  /** Height of the camera, in radians. Positive looks down. */
  pitch: number;
  distance: number;
  /** Half of the width that has to stay visible on a narrow screen */
  fit: number;
  /** Height of the point the camera looks at */
  y: number;
}

export interface Motion {
  /** Ripples on a flat surface */
  wave: number;
  /** Swelling and shrinking from the middle */
  breathe: number;
  /** Swaying that grows with height */
  sway: number;
  /** Turning, in radians per second */
  spin: number;
  /** Lights that travel along the shape: brightness, how many, and speed */
  flow: [strength: number, count: number, speed: number];
}

/**
 * What a world does when its song gets quiet or loud. The shader has one scene
 * for each number, see perform() in shaders.ts.
 */
const ACTS = {
  "pablo-honey": 1,
  "the-bends": 2,
  "ok-computer": 3,
  "kid-a": 4,
  amnesiac: 5,
  "hail-to-the-thief": 6,
  "in-rainbows": 7,
  "king-of-limbs": 8,
  "moon-shaped-pool": 9,
} as Partial<Record<WorldId, number>>;

export const actOf = (id: WorldId) => ACTS[id] ?? 0;

export interface World {
  camera: Camera;
  motion: Motion;
  /** Overall brightness. Dense shapes need less. */
  light: number;
  /** Fixed colours, dark to light. Albums take theirs from their cover instead. */
  colors?: string[];
  /** Use only the strong colours of the cover */
  vivid?: boolean;
  /** Order the cover's colours by hue, for shapes made of bands */
  byHue?: boolean;
  /** Always seen from the front: the page and the time do not turn it */
  front?: boolean;
}

const STILL: Motion = { wave: 0, breathe: 0, sway: 0, spin: 0.03, flow: [0, 1, 0] };
const PAPER = ["#5c5c62", "#8a8a90", "#c9c9cc", "#ffffff"];

export const WORLDS: Record<WorldId, World> = {
  signal: {
    camera: { yaw: 0, pitch: 0.02, distance: 1.6, fit: 1.1, y: 0 },
    motion: { ...STILL, spin: 0, wave: 0.12, flow: [0.5, 1, 0.12] },
    light: 0.95,
    colors: ["#7a0000", "#ff2a1f", "#e8e6e3", "#ffffff"],
  },
  static: {
    camera: { yaw: 0, pitch: 0, distance: 2.6, fit: 0.6, y: 0 },
    motion: { ...STILL, spin: 0.015, flow: [0.6, 2, 0.3] },
    light: 0.6,
    colors: PAPER,
  },
  "pablo-honey": {
    camera: { yaw: 0.2, pitch: 0.95, distance: 2.7, fit: 1.0, y: 0.05 },
    motion: { ...STILL, breathe: 0.035, spin: 0.06, flow: [0.5, 1, 0.16] },
    light: 0.8,
    vivid: true,
  },
  "the-bends": {
    camera: { yaw: 0.45, pitch: 0.05, distance: 2.7, fit: 0.85, y: 0 },
    motion: { ...STILL, breathe: 0.07, spin: 0, flow: [0.9, 1, 0.22] },
    light: 0.85,
    vivid: true,
  },
  "ok-computer": {
    camera: { yaw: 0.5, pitch: 0.62, distance: 2.5, fit: 0.95, y: 0.05 },
    motion: { ...STILL, spin: 0.025, flow: [3.2, 5, 0.35] },
    light: 0.6,
  },
  "kid-a": {
    camera: { yaw: 0, pitch: 0.1, distance: 2.3, fit: 0.75, y: 0 },
    motion: { ...STILL, spin: 0, flow: [0.35, 1, 0.1] },
    light: 1.5,
  },
  amnesiac: {
    camera: { yaw: 0.7, pitch: 0.8, distance: 2.7, fit: 1.05, y: 0 },
    motion: { ...STILL, spin: 0.03, flow: [2.4, 1.5, 0.16] },
    light: 0.62,
  },
  "hail-to-the-thief": {
    camera: { yaw: 0.6, pitch: 0.55, distance: 2.6, fit: 1.0, y: 0 },
    motion: { ...STILL, spin: 0.04, flow: [1.2, 1, 0.3] },
    light: 1.25,
    vivid: true,
  },
  "in-rainbows": {
    camera: { yaw: -0.25, pitch: 0.02, distance: 2.5, fit: 1.2, y: 0.05 },
    motion: { ...STILL, spin: 0, sway: 0.03, flow: [0.9, 2, 0.14] },
    light: 0.8,
    vivid: true,
    byHue: true,
  },
  "king-of-limbs": {
    camera: { yaw: 0, pitch: 0.02, distance: 2.9, fit: 0.95, y: 0.1 },
    motion: { ...STILL, sway: 0.05, spin: 0.05, flow: [1.3, 1, 0.2] },
    light: 1.25,
  },
  "moon-shaped-pool": {
    camera: { yaw: 0, pitch: 0.17, distance: 2.7, fit: 0.72, y: 0.22 },
    motion: { ...STILL, wave: 1, spin: 0.02, flow: [0.7, 4, 0.12] },
    light: 1.05,
  },
  "b-sides": {
    camera: { yaw: 0.4, pitch: 0.1, distance: 2.7, fit: 1.25, y: 0 },
    motion: { ...STILL, spin: 0, flow: [1.4, 2, 0.35] },
    light: 0.7,
    colors: ["#3c4a63", "#8c94a6", "#c8d0de", "#ffffff"],
  },
  minidiscs: {
    camera: { yaw: -0.5, pitch: 0.12, distance: 2.6, fit: 1.0, y: 0 },
    motion: { ...STILL, spin: 0, flow: [1, 1, 0.25] },
    light: 0.65,
    colors: ["#1f6f6a", "#6fc7bd", "#cfeee8", "#ffffff"],
  },
  towering: {
    camera: { yaw: 0.3, pitch: 0.22, distance: 2.9, fit: 0.75, y: 0 },
    motion: { ...STILL, spin: 0.1, flow: [1.6, 1, 0.18] },
    light: 0.6,
    colors: ["#3c4b5f", "#7d95b5", "#d9e2ee", "#ffffff"],
  },
};

export type Rgb = [number, number, number];

const PALETTE_SIZE = 64;

const luminance = ([r, g, b]: Rgb) => r * 0.3 + g * 0.59 + b * 0.11;

function hue([r, g, b]: Rgb) {
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b) || 1;
  const h = max === r ? (g - b) / range : max === g ? 2 + (b - r) / range : 4 + (r - g) / range;
  return (h + 6) % 6;
}

function fromHex(colors: string[]): Rgb[] {
  const stops = colors.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255));
  return Array.from({ length: PALETTE_SIZE }, (_, i) => {
    const at = (i / (PALETTE_SIZE - 1)) * (stops.length - 1);
    const from = Math.min(Math.floor(at), stops.length - 2);
    return stops[from].map((v, c) => v + (stops[from + 1][c] - v) * (at - from)) as Rgb;
  });
}

/** The colours of a picture, sorted. Black is left out: it would be invisible. */
function fromImage(image: HTMLImageElement, { vivid, byHue }: World): Rgb[] | null {
  const size = 40;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  let pixels: Rgb[] = [];
  for (let i = 0; i < data.length; i += 4) {
    pixels.push([data[i] / 255, data[i + 1] / 255, data[i + 2] / 255]);
  }
  pixels = pixels.filter((p) => luminance(p) > 0.1);
  if (vivid) {
    const strong = pixels.filter((p) => Math.max(...p) - Math.min(...p) > 0.3 && Math.max(...p) > 0.45);
    if (strong.length > 40) pixels = strong;
  }
  if (pixels.length < 20) return null;
  pixels.sort(byHue ? (a, b) => hue(a) - hue(b) : (a, b) => luminance(a) - luminance(b));
  return Array.from({ length: PALETTE_SIZE }, (_, i) => {
    const pixel = pixels[Math.floor((i / PALETTE_SIZE) * pixels.length)];
    // Light adds up on a dark screen, so dim colours need a floor
    const lift = Math.max(1, 0.4 / Math.max(...pixel));
    const grey = luminance(pixel);
    return pixel.map((v) => Math.min(1, Math.max(0, grey + (v - grey) * 1.3) * lift)) as Rgb;
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.src = src;
    // Decoded away from the main thread, so the page does not stutter
    image.decode().then(() => resolve(image), reject);
  });
}

/** Colours of a world, dark to light. An album's world is painted with its own cover. */
export async function loadPalette(id: WorldId): Promise<Rgb[]> {
  const world = WORLDS[id];
  if (world.colors) return fromHex(world.colors);
  const album = albums.find((a) => a.id === id);
  const fallback = fromHex(PAPER);
  if (!album) return fallback;
  // The full picture: a smaller one has softer edges, and the rainbow loses its blue
  const image = await loadImage(album.coverPath).catch(() => null);
  return (image && fromImage(image, world)) ?? fallback;
}
