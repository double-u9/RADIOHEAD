import { buildFormation, type WorldId } from "./formations";
import { paletteOf, WORLDS } from "./worlds";

const LENS = 0.55;

/** One picture of a world without a graphics card: for old browsers, and for the picture in link previews. */
export function renderStill(id: WorldId, width: number, height: number, count: number, place = { x: 0, y: 0 }, gain = 1) {
  const { camera, light } = WORLDS[id];
  const aspect = width / height;
  const { points, tones } = buildFormation(id, count, aspect);
  const palette = paletteOf(id);
  const sum = new Float32Array(width * height * 3);
  const distance = Math.max(camera.distance, camera.fit / (LENS * Math.min(aspect, id === "signal" ? Infinity : 1.6)));
  const [cy, sy, cp, sp] = [Math.cos(camera.yaw), Math.sin(camera.yaw), Math.cos(camera.pitch), Math.sin(camera.pitch)];
  const power = light * gain * (width * height) / count / 14;
  for (let i = 0; i < count; i++) {
    let [x, y, z] = [points[i * 4], points[i * 4 + 1] - camera.y, points[i * 4 + 2]];
    [x, z] = [cy * x + sy * z, cy * z - sy * x];
    [y, z] = [cp * y - sp * z, sp * y + cp * z];
    const depth = distance - z;
    if (depth < 0.1) continue;
    const px = ((x / (LENS * aspect * depth) + place.x) * 0.5 + 0.5) * width;
    const py = (0.5 - (y / (LENS * depth) + place.y) * 0.5) * height;
    const color = palette[Math.min(palette.length - 1, Math.floor(tones[i] * palette.length))];
    const level = power * Math.exp(-Math.max(depth - distance, 0) * 0.45);
    const [ix, iy] = [Math.floor(px - 0.5), Math.floor(py - 0.5)];
    const [fx, fy] = [px - 0.5 - ix, py - 0.5 - iy];
    for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
      const [tx, ty] = [ix + dx, iy + dy];
      if (tx < 0 || ty < 0 || tx >= width || ty >= height) continue;
      for (let c = 0; c < 3; c++) sum[(ty * width + tx) * 3 + c] += color[c] * level * w;
    }
  }
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    for (let c = 0; c < 3; c++) pixels[i * 4 + c] = 255 * (1 - Math.exp(-sum[i * 3 + c]));
    pixels[i * 4 + 3] = 255;
  }
  return pixels;
}
