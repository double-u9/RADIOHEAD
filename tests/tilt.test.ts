import assert from "node:assert/strict";
import test from "node:test";
import { Tilt } from "@/lib/tilt";

const hold = (tilt: Tilt, beta: number, gamma: number, from: number, seconds: number, turned = 0) => {
  for (let at = from; at <= from + seconds; at += 1 / 60) tilt.read(beta, gamma, turned, at);
};

test("the way a phone is held is the middle, and leaning it moves away from there", () => {
  const tilt = new Tilt();
  hold(tilt, 50, 5, 0, 1);
  assert.ok(Math.abs(tilt.x) < 0.01 && Math.abs(tilt.y) < 0.01);
  hold(tilt, 50, 20, 1, 0.2);
  assert.ok(tilt.x > 0.5 && Math.abs(tilt.y) < 0.05);
  hold(tilt, 50, 20, 1.2, 30);
  assert.ok(Math.abs(tilt.x) < 0.01, "held like this long enough, it is the middle");
  hold(tilt, 50, 80, 31.2, 0.1);
  assert.equal(tilt.x, 1, "never further than the end");
});

test("sideways, left and right stay left and right", () => {
  const tilt = new Tilt();
  hold(tilt, 0, -50, 0, 1, 90);
  hold(tilt, 12, -50, 1, 0.1, 90);
  assert.ok(tilt.x > 0.4 && Math.abs(tilt.y) < 0.05);
});

test("a phone taken out of a pocket starts again", () => {
  const tilt = new Tilt();
  hold(tilt, 50, 0, 0, 1);
  hold(tilt, -20, 60, 60, 0.05);
  assert.ok(Math.abs(tilt.x) < 0.02 && Math.abs(tilt.y) < 0.02);
});
