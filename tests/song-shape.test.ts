import assert from "node:assert/strict";
import test from "node:test";
import { SongShape } from "@/lib/world/song-shape";

const FRAME = 1 / 60;
function play(song: SongShape, level: number, seconds: number) {
  let steepest = 0;
  for (let t = 0; t < seconds; t += FRAME) {
    const before = song.swell;
    // A beat twice a second on top of the level
    const beat = t % 0.5 < 0.08 && level > 0 ? 0.15 : 0;
    song.listen(level + beat, level, level * 0.6, FRAME);
    steepest = Math.max(steepest, Math.abs(song.swell - before) / FRAME);
  }
  return steepest;
}

test("a verse is quiet and a chorus is loud, whatever the volume of the song", () => {
  for (const volume of [1, 0.55]) {
    const song = new SongShape();
    play(song, 0.35 * volume, 20);
    const rise = play(song, 0.7 * volume, 15);
    assert.ok(song.swell > 0.5, `chorus ${song.swell}`);
    play(song, 0.35 * volume, 15);
    assert.ok(song.swell < -0.5, `verse ${song.swell}`);
    assert.ok(rise < 2, `changes slowly enough not to flash: ${rise}`);
  }
});

test("a song that is loud from end to end stays near the middle", () => {
  const song = new SongShape();
  play(song, 0.7, 60);
  assert.ok(Math.abs(song.swell) < 0.35, `${song.swell}`);
});

test("rests in the middle without music", () => {
  const song = new SongShape();
  play(song, 0, 5);
  assert.equal(song.swell, 0);
  play(song, 0.3, 10);
  play(song, 0.7, 5);
  play(song, 0, 12);
  assert.ok(Math.abs(song.swell) < 0.01);
});
