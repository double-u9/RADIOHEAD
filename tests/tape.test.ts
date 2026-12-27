import assert from "node:assert/strict";
import test from "node:test";
import { albums } from "@/data/albums";
import { emptyTape, isSame, lengthOf, readTape, SIDE_SECONDS, songAt, writeTape, type Song, type Tape } from "@/lib/tape";

const song = (album: number, track: number): Song => ({ album: albums[album], track: albums[album].tracks[track] });
const tape: Tape = { name: "بغداد / 3am", sides: [[song(2, 1), song(6, 0)], [song(8, 9)]] };

test("a tape comes back from its link as it was", () => {
  const back = readTape(`#${writeTape(tape)}`);
  assert.equal(back?.name, tape.name);
  back.sides.forEach((songs, side) => {
    assert.equal(songs.length, tape.sides[side].length);
    songs.forEach((other, i) => assert.ok(isSame(other, tape.sides[side][i])));
  });
  // Every song has a code of its own
  const codes = albums.flatMap((album) => album.tracks.map((track) => writeTape({ name: "", sides: [[{ album, track }], []] })));
  assert.equal(new Set(codes).size, codes.length);
  assert.ok(codes.every((code) => /^\/..\/$/.test(code)));
});

test("a link that somebody wrote by hand breaks nothing", () => {
  for (const text of ["", "#", "#dial", "a/b", "//", "x/zz!!/zz", "%E0%A4%A/zz/"]) assert.equal(readTape(text), null, text);
  const code = writeTape({ name: "", sides: [[song(0, 0)], []] }).slice(1, 3);
  assert.equal(readTape(`/${code}${code}/${code}`)?.sides.flat().length, 1, "a song is on it once");
  const all = albums.flatMap((album, a) => album.tracks.map((_, t) => a.toString(36) + t.toString(36))).join("");
  assert.ok(lengthOf(readTape(`/${all}/`)!.sides[0]) <= SIDE_SECONDS);
  assert.equal(readTape(`${"n".repeat(500)}/${code}/`)?.name.length, 28);
});

test("a place on a side is a place in one of its songs", () => {
  const [songs] = tape.sides;
  const { durationSeconds } = songs[0].track;
  assert.deepEqual(songAt(songs, 0), { index: 0, into: 0 });
  assert.deepEqual(songAt(songs, durationSeconds - 1), { index: 0, into: durationSeconds - 1 });
  assert.deepEqual(songAt(songs, durationSeconds + 5), { index: 1, into: 5 });
  assert.deepEqual(songAt(songs, 99999), { index: 1, into: songs[1].track.durationSeconds - 1 });
  assert.equal(songAt(emptyTape().sides[0], 10).into, 0);
});
