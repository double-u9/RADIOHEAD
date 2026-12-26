import assert from "node:assert/strict";
import test from "node:test";
import { buildPortrait, placeOf, PORTRAIT, type Figure } from "@/lib/world/portraits";

const LENS = 0.55;
/** A figure that is only bright in its lower right corner */
const figure: Figure = { width: 40, height: 60, light: new Float32Array(40 * 60) };
for (let y = 45; y < 60; y++) for (let x = 30; x < 40; x++) figure.light[y * 40 + x] = 0.8;

for (const stage of [
  { width: 412, height: 839 },
  { width: 1280, height: 800 },
]) {
  test(`a member's particles stand where the photo is at ${stage.width}x${stage.height}`, () => {
    const place = placeOf(stage, figure);
    const { points } = buildPortrait(figure, stage, 400, LENS);
    for (let i = 0; i < points.length; i += 4) {
      const depth = LENS * (PORTRAIT.camera.distance - points[i + 2]);
      const x = ((points[i] / (depth * (stage.width / stage.height)) + 1) / 2) * stage.width;
      const y = ((1 - points[i + 1] / depth) / 2) * stage.height;
      assert.ok(x >= place.left + place.width * 0.749 && x <= place.left + place.width * 1.001, `x ${x}`);
      assert.ok(y >= place.top + place.height * 0.749 && y <= place.top + place.height * 1.001, `y ${y}`);
    }
  });
}

test("a wide photo fills an upright phone, and no particle is spent beside the screen", () => {
  const stage = { width: 412, height: 839 };
  const wide: Figure = { width: 60, height: 40, light: new Float32Array(60 * 40).fill(0.8) };
  const place = placeOf(stage, wide);
  assert.ok(place.height > stage.height * 0.6 && place.left < 0 && place.left + place.width > stage.width);
  const { points } = buildPortrait(wide, stage, 400, LENS);
  for (let i = 0; i < points.length; i += 4) {
    const depth = LENS * (PORTRAIT.camera.distance - points[i + 2]);
    const x = points[i] / (depth * (stage.width / stage.height));
    assert.ok(Math.abs(x) < 1.05, `x ${x}`);
  }
});
