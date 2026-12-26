import assert from "node:assert/strict";
import test from "node:test";
import { bendAt, ECHO_SECONDS, noteAt, returnsOf } from "@/lib/instrument";

test("notes rise from left to right in every world, and stay on the screen", () => {
  for (const world of ["kid-a", "amnesiac", "pablo-honey", "b-sides"]) {
    const notes = Array.from({ length: 101 }, (_, i) => noteAt(world, { x: i / 100, y: 0 }));
    for (let i = 1; i < notes.length; i++) assert.ok(notes[i].hz >= notes[i - 1].hz);
    assert.ok(notes[0].hz > 100 && notes[100].hz < 1200);
    assert.deepEqual(noteAt(world, { x: -1, y: 0 }), notes[0]);
    assert.deepEqual(noteAt(world, { x: 2, y: 0 }), notes[100]);
  }
});

test("the top of the screen holds the last moment, and its echo never grows", () => {
  const [bottom, top] = [bendAt({ x: 0.5, y: 0 }), bendAt({ x: 0.5, y: 1 })];
  assert.equal(bottom.direct, 1);
  assert.equal(top.direct, 0);
  assert.equal(top.send, 0);
  assert.ok(bendAt({ x: 0, y: 5 }).feedback < 1);
  assert.ok(bendAt({ x: 1, y: 0 }).hz < 8000);
});

test("a phrase comes back after it has ended, quieter each time, in step with the echo", () => {
  const phrase = [0, 0.5, 3].map((at) => ({ at, hz: 220, height: 0.5 }));
  const returns = returnsOf(phrase, 3.1);
  assert.ok(returns.every(({ at }) => at >= 3.1));
  const firsts = returns.filter((_, i) => i % phrase.length === 0);
  for (let i = 0; i < firsts.length; i++) {
    const steps = firsts[i].at / ECHO_SECONDS;
    assert.ok(Math.abs(steps - Math.round(steps)) < 1e-6);
    if (i) assert.ok(firsts[i].level < firsts[i - 1].level);
  }
  assert.deepEqual(returnsOf([], 1), []);
});
