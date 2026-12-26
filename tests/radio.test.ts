import assert from "node:assert/strict";
import test from "node:test";
import { MAX_MHZ, MIN_MHZ, receive, STATIONS, sweep } from "@/lib/radio";

test("every album is a station on its year, inside the dial", () => {
  assert.equal(STATIONS.length, 9);
  for (const { album, mhz } of STATIONS) {
    assert.equal(mhz, album.year - 1900);
    assert.ok(mhz > MIN_MHZ && mhz < MAX_MHZ, album.title);
  }
});

test("a station is clear on its frequency and lost half way to the next", () => {
  STATIONS.forEach(({ mhz }, index) => {
    assert.deepEqual(receive(mhz), { index, signal: 1 });
    assert.deepEqual(receive(mhz + 0.05), { index, signal: 1 });
    assert.equal(receive(mhz + 0.5).signal, 0);
  });
});

test("the signal only gets weaker on the way out", () => {
  const { mhz } = STATIONS[2];
  let previous = 1;
  for (let off = 0; off <= 0.5; off += 0.01) {
    const { signal } = receive(mhz + off);
    assert.ok(signal <= previous && signal >= 0);
    assert.ok(Math.abs(signal - receive(mhz - off).signal) < 1e-9, "same on both sides");
    previous = signal;
  }
});

test("the ends of the dial belong to the first and last album", () => {
  assert.equal(receive(MIN_MHZ).index, 0);
  assert.equal(receive(MAX_MHZ).index, STATIONS.length - 1);
});

test("one sweep of a thumb passes every album, with static between them", () => {
  const clear = new Set<number>();
  let last = 0;
  for (let place = 0; place <= 1; place += 0.002) {
    const { index, mhz, signal } = sweep(place);
    assert.ok(mhz >= last, "the number only goes up");
    last = mhz;
    if (signal === 1) clear.add(index);
  }
  assert.equal(clear.size, STATIONS.length);
  assert.equal(sweep(1 / STATIONS.length).signal, 0);
  assert.equal(sweep(-1).index, 0);
  assert.equal(sweep(2).index, STATIONS.length - 1);
});
