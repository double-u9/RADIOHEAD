import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";

test("the repository holds no songs", () => {
  // Lists the songs folder even where it is not checked out, as on GitHub
  const files = execFileSync("git", ["ls-files", "-z", "--", "songs"], { encoding: "utf-8" }).split("\0");
  assert.ok(files.length > 1, "the songs folder is listed");
  const audio = /\.(flac|mp3|m4a|aac|ogg|opus|wav|wma|aiff?|alac|ape|mp4|webm|zip|rar|7z)$/i;
  assert.deepEqual(files.filter((file) => audio.test(file)), []);
});
