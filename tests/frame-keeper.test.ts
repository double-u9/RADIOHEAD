import assert from "node:assert/strict";
import test from "node:test";
import { FrameKeeper } from "@/lib/frame-keeper";

/** Runs a screen for some seconds and counts the pictures. */
function run(keeper: FrameKeeper, hertz: number, seconds: number, fps: number | ((level: number) => number), slowness = (level: number) => 0 * level) {
  let now = 0;
  let pictures = 0;
  keeper.start(now);
  while (now < seconds * 1000) {
    now += Math.max(1000 / hertz, slowness(keeper.level));
    if (keeper.next(now, typeof fps === "number" ? fps : fps(keeper.level)) !== null) pictures++;
  }
  return pictures / seconds;
}
const near = (value: number, target: number) => assert.ok(Math.abs(value - target) < 2, `${value} is not ${target}`);

test("a fast screen does not draw more than sixty pictures", () => {
  near(run(new FrameKeeper(3), 60, 5, 60), 60);
  near(run(new FrameKeeper(3), 120, 5, 60), 60);
  near(run(new FrameKeeper(3), 120, 5, 30), 30);
  near(run(new FrameKeeper(3), 60, 5, 30), 30);
});

test("resting is not mistaken for a slow device", () => {
  const keeper = new FrameKeeper(3);
  run(keeper, 60, 20, 30);
  assert.equal(keeper.level, 0);
});

test("a slow device draws less until it can follow, and that is remembered", () => {
  const saved: number[] = [];
  const keeper = new FrameKeeper(5, 0, (level) => saved.push(level));
  run(keeper, 60, 30, 60, (level) => 50 - level * 15);
  assert.equal(keeper.level, 2);
  assert.deepEqual(saved, [1, 2]);
});

test("a screen held at thirty frames keeps its quality", () => {
  const keeper = new FrameKeeper(5);
  run(keeper, 30, 30, 60);
  assert.equal(keeper.level, 0);
});
