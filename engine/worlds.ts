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
  /** Fixed colours, dark to light. */
  colors?: string[];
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
    colors: ["#7a2a00", "#d9480f", "#ff9f1c", "#ffd23f", "#fff3c4"],
  },
  "the-bends": {
    camera: { yaw: 0.45, pitch: 0.05, distance: 2.7, fit: 0.85, y: 0 },
    motion: { ...STILL, breathe: 0.07, spin: 0, flow: [0.9, 1, 0.22] },
    light: 0.85,
    colors: ["#5a1a08", "#c2410c", "#ff8a4a", "#ffd0a8", "#ffffff"],
  },
  "ok-computer": {
    camera: { yaw: 0.5, pitch: 0.62, distance: 2.5, fit: 0.95, y: 0.05 },
    motion: { ...STILL, spin: 0.025, flow: [3.2, 5, 0.35] },
    light: 0.6,
    colors: ["#16324a", "#3f7ea6", "#9fd4ff", "#e6f4ff", "#ffffff"],
  },
  "kid-a": {
    camera: { yaw: 0, pitch: 0.1, distance: 2.3, fit: 0.75, y: 0 },
    motion: { ...STILL, spin: 0, flow: [0.35, 1, 0.1] },
    light: 1.5,
    colors: ["#1c2d57", "#4a6fb5", "#a9c8ff", "#eef4ff", "#ffffff"],
  },
  amnesiac: {
    camera: { yaw: 0.7, pitch: 0.8, distance: 2.7, fit: 1.05, y: 0 },
    motion: { ...STILL, spin: 0.03, flow: [2.4, 1.5, 0.16] },
    light: 0.62,
    colors: ["#4a0d0a", "#a81f17", "#ff5247", "#f3b49f", "#f6e9dc"],
  },
  "hail-to-the-thief": {
    camera: { yaw: 0.6, pitch: 0.55, distance: 2.6, fit: 1.0, y: 0 },
    motion: { ...STILL, spin: 0.04, flow: [1.2, 1, 0.3] },
    light: 1.25,
    colors: ["#b3261e", "#ff6a3d", "#ffc233", "#3fb37f", "#4aa3ff", "#f7f3e8"],
  },
  "in-rainbows": {
    camera: { yaw: -0.25, pitch: 0.02, distance: 2.5, fit: 1.2, y: 0.05 },
    motion: { ...STILL, spin: 0, sway: 0.03, flow: [0.9, 2, 0.14] },
    light: 0.8,
    colors: ["#ff2d2d", "#ff8a1f", "#ffe03a", "#49d66b", "#2fb8ff", "#5b5bff", "#c04dff"],
  },
  "king-of-limbs": {
    camera: { yaw: 0, pitch: 0.02, distance: 2.9, fit: 0.95, y: 0.1 },
    motion: { ...STILL, sway: 0.05, spin: 0.05, flow: [1.3, 1, 0.2] },
    light: 1.25,
    colors: ["#22330f", "#5e7a24", "#c7d36b", "#ffb45e", "#fff2cf"],
  },
  "moon-shaped-pool": {
    camera: { yaw: 0, pitch: 0.17, distance: 2.7, fit: 0.72, y: 0.22 },
    motion: { ...STILL, wave: 1, spin: 0.02, flow: [0.7, 4, 0.12] },
    light: 1.05,
    colors: ["#3d3a34", "#7f7a6e", "#c9c3b4", "#e9e4d6", "#ffffff"],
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

function fromHex(colors: string[]): Rgb[] {
  const stops = colors.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255));
  return Array.from({ length: PALETTE_SIZE }, (_, i) => {
    const at = (i / (PALETTE_SIZE - 1)) * (stops.length - 1);
    const from = Math.min(Math.floor(at), stops.length - 2);
    return stops[from].map((v, c) => v + (stops[from + 1][c] - v) * (at - from)) as Rgb;
  });
}

/** Colours of a world, dark to light. This site shows no covers, so each world has colours of its own. */
export const loadPalette = async (id: WorldId): Promise<Rgb[]> => fromHex(WORLDS[id].colors ?? PAPER);
export const paletteOf = (id: WorldId): Rgb[] => fromHex(WORLDS[id].colors ?? PAPER);
