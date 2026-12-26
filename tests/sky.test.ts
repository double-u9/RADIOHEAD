import assert from "node:assert/strict";
import test from "node:test";
import { albums } from "@/data/albums";
import { middleOf, nearestStar, skyOf } from "@/lib/sky";

const sky = skyOf(albums);
const [WIDTH, HEIGHT] = [330, 420];

test("every song has a star of its own that a finger can find", () => {
  assert.equal(sky.length, albums.reduce((sum, { tracks }) => sum + tracks.length, 0));
  sky.forEach((star, i) => {
    assert.ok(star.x > 0 && star.x < 1 && star.y >= 0 && star.y <= 1);
    assert.equal(nearestStar(sky, star.x * WIDTH, star.y * HEIGHT, WIDTH, HEIGHT), i);
  });
});

test("longer songs stand higher in their constellation", () => {
  for (const a of sky)
    for (const b of sky)
      if (a.row === b.row && a.track.durationSeconds > b.track.durationSeconds) assert.ok(a.y < b.y);
  for (let row = 1; row < albums.length; row++) assert.ok(middleOf(row, albums.length) > middleOf(row - 1, albums.length));
});
