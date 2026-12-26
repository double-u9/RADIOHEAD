import assert from "node:assert/strict";
import test from "node:test";
import { bendAt, noteAt } from "@/lib/instrument";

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
