import assert from "node:assert/strict";
import test from "node:test";
import { CLEAR_SECONDS, makeGame, MOST_POINTS, pointsAt, ROUNDS, soundAt, worldAt } from "@/lib/guess";

test("a game is five songs from five albums, and each has one right answer among four", () => {
  for (let i = 0; i < 2000; i++) {
    const game = makeGame();
    assert.equal(game.length, ROUNDS);
    assert.equal(new Set(game.map(({ album }) => album.id)).size, ROUNDS);
    for (const { album, track, choices, startAt } of game) {
      assert.equal(new Set(choices.map((song) => song.track.title)).size, 4, "four different names");
      assert.equal(choices.filter((song) => song.album.id === album.id).length, 3);
      assert.equal(choices.filter((song) => song.track === track).length, 1);
      // Enough of the song is left to clear up and be listened to
      assert.ok(startAt > 0 && startAt + CLEAR_SECONDS < track.durationSeconds, track.title);
    }
  }
});

test("the longer it is heard, the clearer it is and the less it is worth", () => {
  assert.equal(pointsAt(0), MOST_POINTS);
  for (let at = 1; at <= CLEAR_SECONDS; at++) {
    assert.ok(soundAt(at) > soundAt(at - 1));
    assert.ok(worldAt(at) >= worldAt(at - 1));
    assert.ok(pointsAt(at) < pointsAt(at - 1));
  }
  assert.equal(soundAt(999), 1);
  assert.equal(worldAt(999), 1);
  assert.ok(pointsAt(999) > 0);
  assert.equal(worldAt(CLEAR_SECONDS / 4), 0, "the world is a late hint");
});

test("a phone without its computer plays with the songs it has", () => {
  const [first] = makeGame();
  const songs = first.album.tracks.filter((track) => track.durationSeconds >= 90).slice(0, 2);
  const game = makeGame((album) => (album.id === first.album.id ? songs : []));
  assert.deepEqual(new Set(game.map(({ track }) => track)), new Set(songs));
  assert.ok(game.every(({ choices }) => choices.length === 4));
  assert.deepEqual(makeGame(() => []), []);
});
