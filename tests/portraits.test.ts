import assert from "node:assert/strict";
import test from "node:test";
import { members } from "@/data/members";
import { buildPortrait, placeOf, PORTRAIT, type Figure, type Pose } from "@/lib/world/portraits";

const LENS = 0.55;
/** A figure that is only bright in its lower right corner */
const figure: Figure = { width: 40, height: 60, light: new Float32Array(40 * 60) };
const pose: Pose = {
  width: 400,
  height: 600,
  head: { x: 200, top: 50, height: 100 },
  tall: { x: 0.5, height: 0.1 },
  wide: { x: 0.7, height: 0.15 },
};
figure.pose = pose;
for (let y = 45; y < 60; y++) for (let x = 30; x < 40; x++) figure.light[y * 40 + x] = 0.8;

for (const stage of [
  { width: 412, height: 839 },
  { width: 1280, height: 800 },
]) {
  test(`a member's particles stand where the photo is at ${stage.width}x${stage.height}`, () => {
    const place = placeOf(stage, pose);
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

for (const [width, height] of [
  [360, 640],
  [412, 839],
  [430, 932],
  [820, 1180],
  [839, 412],
  [1440, 900],
  [2560, 1080],
]) {
  test(`every head is under the menu and whole on the screen at ${width}x${height}`, () => {
    const isWide = width > height;
    for (const { name, pose } of members) {
      const place = placeOf({ width, height }, pose);
      const scale = place.width / pose.width;
      const top = place.top + pose.head.top * scale;
      const bottom = top + pose.head.height * scale;
      const x = place.left + pose.head.x * scale;
      assert.ok(top >= (isWide ? 56 : 60), `${name} starts at ${top}`);
      assert.ok(bottom < height * (isWide ? 0.62 : 0.4), `${name} ends at ${bottom}`);
      assert.ok(x > width * (isWide ? 0.6 : 0.4) && x < width * 0.8, `${name} stands at ${x}`);
    }
  });
}

test("no particle is spent beside the screen", () => {
  const stage = { width: 412, height: 839 };
  const { pose } = members[4];
  const drums: Figure = { width: 60, height: 40, light: new Float32Array(60 * 40).fill(0.8), pose };
  const { points } = buildPortrait(drums, stage, 400, LENS);
  for (let i = 0; i < points.length; i += 4) {
    const depth = LENS * (PORTRAIT.camera.distance - points[i + 2]);
    assert.ok(Math.abs(points[i] / (depth * (stage.width / stage.height))) < 1.05);
  }
});
