import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import test from "node:test";
import { activeLineIndex, parseLyrics } from "@/lib/lyrics";

test("reads timed lines, in order, without the headers", () => {
  const lyrics = parseLyrics("[ar:Radiohead]\n[00:20.50] second\n[00:10.00] first\n[01:05.250] third");
  assert.deepEqual(lyrics, {
    synced: true,
    lines: [
      { time: 10, text: "first" },
      { time: 20.5, text: "second" },
      { time: 65.25, text: "third" },
    ],
  });
});

test("a line with several times is sung several times", () => {
  const lines = parseLyrics("[00:05.00][00:15.00] again\n[00:10.00] once")!.lines;
  assert.deepEqual(lines.map((l) => l.text), ["again", "once", "again"]);
});

test("lines that share a time are spread until the next one", () => {
  const lines = parseLyrics("[00:10.00] a\n[00:10.00] b\n[00:20.00] c")!.lines;
  assert.deepEqual(lines.map((l) => l.time), [10, 15, 20]);
});

test("plain and empty lyrics", () => {
  assert.deepEqual(parseLyrics("one\ntwo"), {
    synced: false,
    lines: [
      { time: null, text: "one" },
      { time: null, text: "two" },
    ],
  });
  assert.equal(parseLyrics("  \n "), null);
  assert.equal(parseLyrics(null), null);
});

test("finds the line being sung", () => {
  const lyrics = parseLyrics("[00:10.00] a\n[00:20.00] b")!;
  assert.deepEqual([0, 10, 19.9, 20, 99].map((t) => activeLineIndex(lyrics, t)), [-1, 0, 0, 1, 1]);
  assert.equal(activeLineIndex(parseLyrics("plain")!, 5), -1);
});

test("with a lead a line counts early, but leaves the one before it half its time", () => {
  const lyrics = parseLyrics("[00:10.00] a\n[00:10.40] b\n[00:20.00] c")!;
  assert.deepEqual([9.4, 9.6, 10.1, 10.3, 19.5, 19.6].map((t) => activeLineIndex(lyrics, t, 0.5)), [-1, 0, 0, 1, 2, 2]);
});

test("the site's own lyrics are timed from start to end", () => {
  const files = readdirSync("lyrics", { recursive: true, encoding: "utf-8" }).filter((file) => file.endsWith(".lrc"));
  assert.ok(files.length > 150);
  for (const file of files) {
    const text = readFileSync(join("lyrics", file), "utf-8");
    if (text.startsWith("[au:")) continue;
    const lyrics = parseLyrics(text);
    assert.ok(lyrics?.synced, file);
    const times = text.trimEnd().split("\n").map((line) => /^\[(\d\d):(\d\d\.\d\d)\]/.exec(line));
    assert.ok(times.every(Boolean), `${file} has a line without a time`);
    const seconds = times.map((t) => Number(t![1]) * 60 + Number(t![2]));
    assert.ok(seconds.every((s, i) => !i || s >= seconds[i - 1]), `${file} goes back in time`);
  }
});
