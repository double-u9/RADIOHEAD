// Puts the pages together in docs/, which is the folder GitHub Pages shows.
// `node build.mjs --one-file <path>` makes one page with everything inside, for a preview.
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const REPO = "https://github.com/double-u9/RADIOHEAD";
const SITE = "https://double-u9.github.io/RADIOHEAD/";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const values = { ...JSON.parse(read("release.json")), repo: REPO };

const { outputFiles } = await build({
  entryPoints: [new URL("src/site.ts", import.meta.url).pathname],
  bundle: true, minify: true, write: false, format: "iife", target: "es2022", charset: "utf8",
});
const script = outputFiles[0].text;
const css = read("src/site.css");
// A new version gets a new address, so nobody sees new pages with an old style
const stamp = createHash("sha256").update("2" + css + script).digest("hex").slice(0, 8);
const icon = `<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="#fff" d="M4 11h3v10H4zM9.500 11h3v6h-3zM19.500 11h3v6h-3zM25 11h3v10h-3z"/><path class="needle" d="M14.500 5h3v22h-3z"/></svg>`;
const links = [["worlds.html", "Worlds"], ["player.html", "Player"], ["download.html", "Download"], ["code.html", "Code"]];

function page(file) {
  let body = read(`src/pages/${file}`);
  const head = Object.fromEntries([...body.match(/^<!--([\s\S]*?)-->/)[1].matchAll(/^(\w+): (.*)$/gm)].map((m) => [m[1], m[2]]));
  body = body.replace(/^<!--[\s\S]*?-->\s*/, "").replace(/\{\{(\w+)\}\}/g, (_, name) => values[name] ?? fail(`No value for ${name} in ${file}`));
  let band = "";
  body = body.replace(/<!--band-->([\s\S]*?)<!--\/band-->/, (_, inner) => ((band = inner), ""));
  const url = SITE + (file === "index.html" ? "" : file);
  const nav = links.map(([to, name]) => `<a href="${to}"${to === file ? ' aria-current="page"' : ""}>${name}</a>`).join("");
  const isLost = file === "404.html";
  let html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${head.title}</title>
<meta name="description" content="${head.description}">
<meta name="theme-color" content="#000000">
${isLost ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${head.title}">
<meta property="og:description" content="${head.description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The word Radiohead in huge red letters full of static, with the words: Fan player, unofficial, plays the copies you own.">
<meta name="twitter:card" content="summary_large_image">`}
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="preload" href="inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="site.css?${stamp}">
<script defer src="site.js?${stamp}"></script>
</head>
<body data-page="${file}">
<canvas id="wall" aria-hidden="true"></canvas>
<canvas id="world" aria-hidden="true"></canvas>
<a class="skip button" href="#main">Skip to the page</a>
<header><div class="wrap">
<a class="home" href="index.html">${icon}<span>Radiohead <b>fan player</b></span></a>
<nav aria-label="Pages">${nav}</nav>
</div></header>
<main id="main" tabindex="-1">
${body.trim()}
</main>
${band.trim()}
<footer><div class="wrap">
<nav aria-label="More"><a href="${REPO}" target="_blank" rel="noopener">GitHub</a><a href="${REPO}/releases" target="_blank" rel="noopener">Releases</a><a href="code.html#rights">Licence and rights</a><a href="https://www.radiohead.com" target="_blank" rel="noopener">radiohead.com</a></nav>
<p>An unofficial fan project. It is not affiliated with or endorsed by Radiohead or their labels, and it includes no music.</p>
<p>This site sets no cookies and follows nobody around. Its pictures and sounds are made in your browser.</p>
</div></footer>
<button id="stage" type="button" hidden aria-label="The world as an instrument. Keys 1 to 0 play notes, and Escape brings the page back."><span>Slide a finger across it to play. Tap to come back.</span></button>
</body>
</html>
`;
  // GitHub shows this one at any address, so its own links start at the top of the site
  if (isLost) html = html.replace(/(href|src)="(?!https?:|#)([^"]+)"/g, '$1="/RADIOHEAD/$2"');
  return html;
}
function fail(text) { throw new Error(text); }

const files = readdirSync(new URL("src/pages/", import.meta.url));
const at = process.argv.indexOf("--one-file");
if (at > 0) {
  const font = readFileSync(new URL("assets/inter.woff2", import.meta.url)).toString("base64");
  const inside = files.filter((file) => file !== "404.html").map((file) => `<template data-file="${file}">${page(file).replace(/<script[\s\S]*?<\/script>/g, "")}</template>`).join("\n");
  const html = page("index.html")
    .replace(/<link rel="(icon|preload|canonical)[^>]*>\n/g, "")
    .replace(/<meta property="og:[^>]*>\n/g, "")
    .replace(`<link rel="stylesheet" href="site.css?${stamp}">`, () => `<meta name="claude:search" content="Preview of the promotional website for the Radiohead fan player: worlds, player demo, Android download and open source pages.">\n<style>${css.replace("inter.woff2", `data:font/woff2;base64,${font}`)}</style>`)
    .replace(`<script defer src="site.js?${stamp}"></script>\n`, "")
    .replace("</body>", () => `${inside}\n<script>window.ONE_FILE=true</script>\n<script>${script.replace(/<\/script/g, "<\\/script")}</script>\n</body>`);
  writeFileSync(process.argv[at + 1], html);
} else {
  const out = new URL("docs/", import.meta.url);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out);
  for (const file of files) writeFileSync(new URL(file, out), page(file));
  writeFileSync(new URL("site.css", out), css);
  writeFileSync(new URL("site.js", out), `/*! AGPL-3.0, source: ${REPO} */\n${script}`);
  writeFileSync(new URL(".nojekyll", out), "");
  writeFileSync(new URL("robots.txt", out), "User-agent: *\nAllow: /\n");
  if (existsSync(new URL("assets/", import.meta.url))) cpSync(new URL("assets/", import.meta.url), out, { recursive: true });
}
