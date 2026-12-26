// Puts a copy of the built site in the app, so it opens on a phone without a computer.
// Run `npm run build` first. The copy has no songs, no lyrics and nothing of anyone's own collection:
// the archives come from android/lists, not from a songs folder.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const PORT = 3194;
const SITE = `http://127.0.0.1:${PORT}`;
const HERE = import.meta.dirname;
const OUT = join(HERE, "app/src/main/assets/site");
const KEPT = ["Content-Type", "Cache-Control", "Content-Security-Policy", "Vary"];
const COVER_PX = 1000;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
let bytes = 0;

/** The same names and shape as Pages.java gives what it keeps. */
function keep(target, headers, body, asData = false) {
  const key = decodeURIComponent(target) + (asData ? "\nrsc=1" : "");
  const name = createHash("sha256").update(key).digest("hex").slice(0, 32);
  const file = Buffer.concat([Buffer.from(`${JSON.stringify(headers)}\n`), Buffer.from(body)]);
  bytes += file.length;
  writeFileSync(join(OUT, name), file);
}

async function get(target, asData = false) {
  const answer = await fetch(SITE + target, { headers: asData ? { rsc: "1" } : {} });
  if (!answer.ok) throw new Error(`${target} answered ${answer.status}`);
  const headers = Object.fromEntries(KEPT.flatMap((name) => (answer.headers.has(name) ? [[name, answer.headers.get(name)]] : [])));
  return [headers, Buffer.from(await answer.arrayBuffer())];
}

const empty = mkdtempSync(join(tmpdir(), "no-songs-"));
const site = spawn(process.execPath, [join(HERE, "../node_modules/next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", PORT], {
  cwd: join(HERE, ".."),
  stdio: "ignore",
  env: { ...process.env, SONGS_PATH: empty, MUSIC_BASE_PATH: empty },
});
try {
  for (let tries = 100; !(await fetch(SITE).then((r) => r.ok, () => false)); tries--) {
    if (!tries) throw new Error("The site did not start");
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  const { pages, files } = JSON.parse((await get("/api/offline"))[1]);
  for (const page of pages) {
    keep(page, ...(await get(page)));
    keep(page, ...(await get(page, true)), true);
  }
  for (const file of files) {
    if (/\.(mp3|wav)$/.test(file)) continue;
    const [headers, body] = await get(file);
    if (!headers["Content-Type"]?.startsWith("image/") || file.startsWith("/_next/")) keep(file, headers, body);
    else {
      const small = await sharp(body).resize(COVER_PX, COVER_PX, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
      keep(file, { ...headers, "Content-Type": "image/webp" }, small);
    }
  }

  const json = { "Content-Type": "application/json" };
  const { covers, ...lists } = JSON.parse(readFileSync(join(HERE, "lists/lists.json"), "utf-8"));
  for (const [target, list] of Object.entries(lists)) keep(target, json, JSON.stringify(list));
  for (const [target, file] of Object.entries(covers)) {
    keep(target, { "Content-Type": "image/webp" }, readFileSync(join(HERE, "lists/covers", file)));
  }
  keep("/api/band", ...(await get("/api/band")));
  keep("/api/lyrics/albums", json, "{}");
  keep("/api/towering", json, "[]");
  console.log(`The app has a copy of the site: ${(bytes / 1e6).toFixed(1)} MB`);
} finally {
  site.kill();
  rmSync(empty, { recursive: true, force: true });
}
