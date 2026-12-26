import assert from "node:assert/strict";
import test from "node:test";
import { albums } from "@/data/albums";
import { isTypo, makeSong, searchSongs, simplify } from "@/lib/search";

const songs = albums.flatMap((album) =>
  album.tracks.map((track) =>
    makeSong(
      album,
      track,
      track.title === "Let Down" ? [{ time: 12, text: "A made-up line, isn't it" }] : []
    )
  )
);
const titles = (input: string) => searchSongs(songs, input).map(({ song }) => song.track.title);

test("accents, capitals and punctuation do not matter", () => {
  assert.equal(simplify("  Ça, DON'T… (Live)"), "ca dont live");
  assert.equal(titles("KARMA police")[0], "Karma Police");
  assert.deepEqual(titles("2+2=5"), titles("2 2 5"));
  assert.match(titles("2 + 2 = 5")[0], /^2 \+ 2/);
});

test("every studio song is found first by its own title", () => {
  for (const { track } of songs) {
    assert.equal(simplify(titles(track.title)[0]), simplify(track.title));
  }
});

test("the start of a title comes before a word inside one", () => {
  const found = titles("you");
  assert.equal(found[0], "You");
  assert.ok(found.indexOf("You and Whose Army?") < found.indexOf("How Do You?"));
});

test("a title and an album can be combined", () => {
  const found = searchSongs(songs, "fog amnesiac");
  assert.deepEqual(found.map(({ song }) => [song.track.title, song.album.id]), [["Fog", "amnesiac"]]);
});

test("a lyric finds its song and the moment it is sung", () => {
  const [match] = searchSongs(songs, "made up line isnt");
  assert.equal(match.song.track.title, "Let Down");
  assert.equal(match.line?.time, 12);
  assert.equal(searchSongs(songs, "de up line").length, 0, "a lyric starts at the start of a word");
});

test("one typo is forgiven, but only when nothing fits", () => {
  assert.equal(titles("krama police")[0], "Karma Police");
  assert.equal(titles("paranoid andriod")[0], "Paranoid Android");
  assert.ok(isTypo("creep", "crep") && isTypo("creep", "creeep") && isTypo("creep", "craep") && isTypo("creep", "crepe"));
  assert.ok(!isTypo("creep", "sleep") && !isTypo("creep", "cr"));
  assert.deepEqual(titles("zzzzzz"), []);
  assert.deepEqual(titles(" ?! "), []);
});
