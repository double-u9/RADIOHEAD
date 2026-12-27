// Runs a site built on Linux under Windows, against a made-up songs folder
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
const songs = resolve("..", "drive $F music", "songs"), cd = join(songs, "TOWERING ABOVE THE REST", "CD 01 Singles B-Side");
mkdirSync(cd, { recursive: true }); mkdirSync(join(songs, "B-side"), { recursive: true });
writeFileSync(join(cd, "01 Prove Yourself.flac"), Buffer.alloc(200000, 7));
mkdirSync(join(songs, "MINI DISKS"), { recursive: true });
writeFileSync(join(cd, "secret.txt"), "no");
writeFileSync(join(songs, "B-side", "Lift.mp3"), Buffer.alloc(5000, 7));
const p = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3199"], { env: { ...process.env, SONGS_PATH: songs }, stdio: "inherit" });
const B = "http://127.0.0.1:3199", flac = "/api/music/TOWERING%20ABOVE%20THE%20REST/CD%2001%20Singles%20B-Side/01%20Prove%20Yourself.flac";
let bad = 0;
const ok = (n, v) => { console.log(v ? "pass" : "FAIL", n); if (!v) bad++; };
for (let i = 0; i < 60; i++) { try { await fetch(B); break; } catch { await new Promise(r => setTimeout(r, 500)); } }
const html = await (await fetch(B)).text();
for (const u of ["/", "/albums", "/towering", "/api/towering", "/api/bsides", "/api/minidiscs", "/api/offline", "/api/band", "/api/lyrics/albums"]) { const r = await fetch(B + u); ok(`${r.status} ${u}`, r.status === 200); }
const files = [...new Set(html.match(/\/_next\/static\/[^"'\\ )]+/g) ?? [])];
let miss = 0; for (const f of files) if ((await fetch(B + f)).status !== 200) miss++;
ok(`${files.length} scripts and styles of the home page, ${miss} missing`, files.length > 3 && !miss);
const list = await (await fetch(B + "/api/towering")).text(); console.log(list.slice(0, 300)); ok("the made-up disc is listed", list.includes("CD 01"));
const r = await fetch(B + flac, { headers: { Range: "bytes=0-99" } }); ok(`range ${r.status} ${(await r.arrayBuffer()).byteLength}`, r.status === 206);
for (const u of [flac.replace("01%20Prove%20Yourself.flac", "secret.txt"), "/api/music/TOWERING%20ABOVE%20THE%20REST/..%5C..%5C..%5Csite%5Cpackage.json"]) { const x = await fetch(B + u); ok(`refused ${x.status} ${u.slice(-40)}`, x.status >= 400 && x.status < 500); }
const cover = (html.match(/\/_next\/image\?[^" ]+/) ?? [])[0]; if (cover) { const x = await fetch(B + cover.replaceAll("&amp;", "&")); ok(`image ${x.status}`, x.status === 200); } else console.log("no optimised image on the home page");
p.kill(); process.exit(bad ? 1 : 0);
