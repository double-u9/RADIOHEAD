import assert from "node:assert/strict";
import test from "node:test";
import { albums } from "@/data/albums";
import { buildFormation, isWorldId, type WorldId } from "@/lib/world/formations";

const COUNT = 3000;
const WORLDS: WorldId[] = ["signal", "static", "b-sides", "minidiscs", "towering"];

// The name is drawn on a canvas. Here every letter is a solid block.
Object.assign(globalThis, {
  document: {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({
        measureText: () => ({ width: 700 }),
        fillText: () => {},
        getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8Array(w * h * 4).fill(255) }),
      }),
    }),
  },
});

test("every album has a world", () => {
  for (const { id } of albums) assert.ok(isWorldId(id), id);
  assert.equal(isWorldId("nothing"), false);
});

for (const id of [...WORLDS, ...albums.map((album) => album.id as WorldId)]) {
  test(`${id} is complete and stays in view`, () => {
    for (const aspect of [0.5, 1.7]) {
      const { points, tones } = buildFormation(id, COUNT, aspect);
      assert.equal(points.length, COUNT * 4);
      assert.equal(tones.length, COUNT);
      assert.ok(points.every(Number.isFinite) && tones.every(Number.isFinite), "all numbers are finite");
      let farthest = 0;
      for (let i = 0; i < COUNT; i++) {
        farthest = Math.max(farthest, Math.hypot(points[i * 4], points[i * 4 + 1], points[i * 4 + 2]));
        const phase = points[i * 4 + 3];
        assert.ok(phase >= -0.001 && phase <= 1.001, `phase ${phase}`);
      }
      assert.ok(farthest > 0.5 && farthest < 8, `reaches ${farthest}`);
    }
  });
}

test("a world looks the same on every visit", () => {
  assert.deepEqual(buildFormation("kid-a", 200, 1), buildFormation("kid-a", 200, 1));
});
