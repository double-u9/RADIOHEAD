// The Android app's own server, in front of the built site, in a real browser.
// Run `npm run build` and `node android/bundle.mjs` first. Needs Java 11 or newer, and the org.json jar in JSON_JAR.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after, before } from "node:test";
import { chromium } from "playwright-core";
import { makeSong } from "./tone.mjs";

const PORT = 3198;
const SITE = `127.0.0.1:${PORT}`;
const CORE = "android/app/src/main/java/com/doubleu9/radiohead/core";
const PLAYER = 'section[aria-label="Music player"]';
const FIRST = "01 - Everything in Its Right Place [FLAC][847 kbps]";

const temp = mkdtempSync(join(tmpdir(), "radiohead-app-"));
const songs = join(temp, "songs");
let site, app, browser, page, home, cookie;
let printed = "";

async function until(check, what, tries = 100) {
  for (; !(await check()); tries--) {
    assert.ok(tries > 0, `never happened: ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

async function turnOn() {
  site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", PORT], {
    stdio: "ignore",
    env: { ...process.env, SONGS_PATH: songs },
  });
  await until(() => fetch(`http://${SITE}`).then((r) => r.ok, () => false), "the site starts");
}
async function turnOff() {
  const closed = new Promise((resolve) => site.once("exit", resolve));
  site.kill();
  await closed;
}

const state = () => page.evaluate(() => fetch("/__app/state").then((r) => r.json()));
const visible = (selector) => page.locator(selector).first().waitFor({ state: "visible" });

before(async () => {
  const kidA = join(songs, "MAIN ALBUMS/2000 - Kid A -Album");
  mkdirSync(kidA, { recursive: true });
  mkdirSync(join(songs, "TOWERING ABOVE THE REST/CD 01 Tests & More"), { recursive: true });
  writeFileSync(join(kidA, `${FIRST}.flac`), makeSong());
  writeFileSync(join(kidA, `${FIRST}.lrc`), "[00:01.00]the made-up words of a test\n[00:09.00]and another line");
  writeFileSync(join(kidA, "03 - The National Anthem [FLAC][918 kbps].flac"), makeSong());

  const classes = join(temp, "classes");
  const jar = process.env.JSON_JAR;
  assert.ok(jar, "set JSON_JAR to the org.json jar");
  const sources = readdirSync(CORE).map((file) => join(CORE, file));
  execFileSync("javac", ["--release", "11", "-cp", jar, "-d", classes, ...sources, "android/test/Main.java"]);
  app = spawn("java", ["-cp", [classes, jar].join(":"), "Main", join(temp, "phone"), "android/app/src/main/assets"]);
  app.stdout.on("data", (text) => (printed += text));
  app.stderr.pipe(process.stderr);
  await turnOn();
  await until(() => printed.includes("ready "), "the app starts");
  [, home, cookie] = printed.match(/ready (\S+) radiohead=(\S+)/);

  const { CHROME_PATH } = process.env;
  browser = await chromium.launch({
    ...(CHROME_PATH ? { executablePath: CHROME_PATH } : { channel: "chrome" }),
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const context = await browser.newContext({ viewport: { width: 400, height: 860 }, hasTouch: true, isMobile: true });
  await context.addCookies([{ name: "radiohead", value: cookie, url: home, httpOnly: true, sameSite: "Strict" }]);
  await context.addInitScript(() => sessionStorage.setItem("hasEnteredSite", "true"));
  page = await context.newPage();
  page.setDefaultTimeout(10_000);
});
after(async () => {
  await browser?.close();
  site?.kill();
  app?.kill();
  rmSync(temp, { recursive: true, force: true });
});

test("other apps on the phone get nothing", async () => {
  assert.equal((await fetch(home)).status, 403);
  assert.equal((await fetch(`${home}/__app/state`)).status, 403);
});

test("the site offers the app", async () => {
  const other = await browser.newPage();
  await other.goto(`http://${SITE}/phone`);
  const [file] = await Promise.all([
    other.waitForEvent("download"),
    other.getByRole("link", { name: "Download the app" }).click(),
  ]);
  assert.equal(file.suggestedFilename(), "radiohead.apk");
  await other.close();
});

test("the first start asks for the computer, and refuses what is not the site", async () => {
  await page.goto(home);
  const field = page.getByLabel("Address of your computer");
  const connect = async (address) => {
    await field.fill(address);
    await page.getByRole("button", { name: "Connect" }).click();
  };
  await connect("example.com");
  await page.getByRole("alert").getByText("https://").waitFor();
  await connect("127.0.0.1:9");
  await page.getByRole("alert").getByText("Nothing answered there").waitFor();
  await connect(SITE);
  await visible("canvas");
  assert.equal((await state()).address, `http://${SITE}`);
});

test("a song plays from the computer, and the phone's controls know it", async () => {
  await page.goto(`${home}/albums/kid-a`);
  await page.getByRole("button", { name: "Play Everything in Its Right Place", exact: true }).click();
  await visible(`${PLAYER} [aria-label="Pause"]`);
  await until(() => /"state":"playing"/.test(printed) && printed.includes("Everything in Its Right Place"), "the controls");
  await page.waitForFunction((p) => Number(document.querySelector(`${p} [role=slider]`)?.getAttribute("aria-valuenow")) >= 1, PLAYER);
  await page.evaluate(() => window.RadioheadApp.control("seekto", 15));
  await page.waitForFunction((p) => Number(document.querySelector(`${p} [role=slider]`)?.getAttribute("aria-valuenow")) >= 15, PLAYER);
  await page.evaluate(() => window.RadioheadApp.control("pause"));
  await visible(`${PLAYER} [aria-label="Play"]`);
});

test("the back button closes what is open", async () => {
  // The header is away while a page is read, and comes back on the way up
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("button", { name: "Menu" }).click();
  await visible("#mobile-menu");
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.RadioheadApp.back()), true);
  await page.locator("#mobile-menu").waitFor({ state: "detached" });
  assert.equal(await page.evaluate(() => window.RadioheadApp.back()), false);
});

test("an album is saved, and a song the computer lacks says so", async () => {
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const isDone = ({ songs }) => songs.length === 10 && songs.every((song) => song.state !== "waiting");
  await until(async () => isDone(await state()), "the album is done");
  const { songs } = await state();
  assert.deepEqual(songs.filter((song) => song.state === "saved").map((song) => song.title), [
    "Everything in Its Right Place",
    "The National Anthem",
  ]);
  await page.getByRole("img", { name: "Everything in Its Right Place is on the phone" }).waitFor();
  await page.getByRole("button", { name: /^Treefingers was not saved/ }).waitFor();
  await until(async () => (await state()).isReady, "the site is on the phone", 300);
});

test("with the computer off, the site opens, moves between pages and plays what is saved", async () => {
  await turnOff();
  await page.goto(home);
  await visible("canvas");
  await until(async () => !(await state()).isHere, "the app sees that the computer is off");

  // Pages change without a reload, so the music would go on
  await page.evaluate(() => (window.isSamePage = true));
  for (const [name, path] of [["Albums", "/albums"], ["Towering Above the Rest", "/towering"]]) {
    await page.getByRole("button", { name: "Menu" }).click();
    await page.waitForTimeout(400);
    await page.locator("#mobile-menu").getByRole("link", { name }).click();
    await page.waitForURL(`**${path}`);
  }
  await page.getByRole("link", { name: /Tests & More/ }).click();
  await page.waitForURL("**/towering/CD*");
  assert.equal(await page.evaluate(() => window.isSamePage), true);

  await page.goto(`${home}/albums/kid-a`);
  await page.locator("main img").first().evaluate((image) => image.decode());
  await page.getByRole("button", { name: "Play Everything in Its Right Place", exact: true }).click();
  await page.waitForFunction((p) => Number(document.querySelector(`${p} [role=slider]`)?.getAttribute("aria-valuenow")) >= 1, PLAYER);
  const words = await page.evaluate(
    (name) => fetch(`/api/music/${encodeURIComponent("2000 - Kid A -Album")}/${encodeURIComponent(name)}.lrc`).then((r) => r.text()),
    FIRST
  );
  assert.match(words, /made-up words/);

  // The second song is not on the phone, so the third is next
  await page.evaluate(() => window.RadioheadApp.control("nexttrack"));
  await page.locator(PLAYER).getByText("The National Anthem").first().waitFor();
  await visible(`${PLAYER} [aria-label="Pause"]`);
  await page.evaluate(() => window.RadioheadApp.control("pause"));
});

test("a removed song leaves the phone, and the computer is found again", async () => {
  await page.goto(`${home}/phone`);
  await page.getByText("No signal from your computer").waitFor();
  await page.getByRole("button", { name: "Remove The National Anthem from the phone" }).click();
  await until(async () => !(await state()).songs.some((song) => song.title === "The National Anthem"), "it is removed");
  assert.equal(readdirSync(join(temp, "phone/songs")).filter((file) => file.endsWith(".song")).length, 1);
  await turnOn();
  await page.getByText("Your computer is on the air").waitFor();
});

test("without a computer, the app opens the copy of the site that comes with it", async () => {
  await turnOff();
  rmSync(join(temp, "phone/site"), { recursive: true });
  mkdirSync(join(temp, "phone/site"));
  await page.goto(`${home}/__app/connect`);
  await page.getByRole("button", { name: "Use it without a computer" }).click();
  await page.waitForURL("**/phone");
  await page.getByText("No computer is connected").waitFor();
  const { isAlone, address } = await state();
  assert.deepEqual({ isAlone, address }, { isAlone: true, address: "" });

  const failed = [];
  page.on("response", (response) => response.status() >= 400 && failed.push(response.url()));
  await page.evaluate(() => (window.isSamePage = true));
  for (const [name, path] of [["Albums", "/albums"], ["B-Sides", "/b-sides"], ["Mini Discs", "/minidiscs"], ["Towering Above the Rest", "/towering"]]) {
    await page.getByRole("button", { name: "Menu" }).click();
    await page.waitForTimeout(400);
    await page.locator("#mobile-menu").getByRole("link", { name }).click();
    await page.waitForURL(`**${path}`);
    if (path === "/b-sides") await page.getByRole("button", { name: "Play Gagging Order", exact: true }).waitFor();
    if (path === "/minidiscs") await page.getByRole("button", { name: "Play MD111", exact: true }).waitFor();
  }
  await page.getByText("show up once a computer that has them is connected").waitFor();
  assert.equal(await page.evaluate(() => window.isSamePage), true);
  await page.goto(`${home}/b-sides`);
  await page.locator("main li img").first().evaluate((image) => image.decode());
  // Next.js first asks for parts of pages, and takes the whole page when there are none
  assert.deepEqual(failed.filter((url) => !/\/api\/music\/|icon\.|_rsc=|ambient/.test(url)), []);
});

test("chosen files find their songs and play", async () => {
  await page.goto(`${home}/phone`);
  await page.getByRole("button", { name: "Choose a folder" }).click();
  await until(() => printed.includes("choose true"), "the phone asks for a folder");
  const file = join(temp, "Radiohead - 08 Idioteque.flac");
  writeFileSync(file, makeSong());
  const chosen = [
    { id: file, name: "Radiohead - 08 Idioteque.flac", folder: "Music", type: "audio/flac" },
    { id: join(temp, "gone.mp3"), name: "Optimistic.mp3", folder: "Music", type: "audio/mpeg" },
    { id: join(temp, "other.mp3"), name: "A song of somebody else.mp3", folder: "Music", type: "audio/mpeg" },
  ];
  app.stdin.write(`${JSON.stringify(chosen)}\n`);
  await page.getByText("3 files, and 2 songs on the site play from them.").waitFor();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/files.png`, fullPage: true });

  await page.goto(`${home}/albums/kid-a`);
  await page.getByRole("link", { name: "4 of 10 on the phone" }).or(page.getByRole("link", { name: "3 of 10 on the phone" })).waitFor();
  await page.getByRole("button", { name: "Play Idioteque", exact: true }).click();
  await page.locator(PLAYER).getByText("Idioteque").first().waitFor();
  await page.waitForFunction((p) => Number(document.querySelector(`${p} [role=slider]`)?.getAttribute("aria-valuenow")) >= 1, PLAYER);
  await page.evaluate(() => window.RadioheadApp.control("pause"));
});

test("a song that is not on the phone opens where the band has it", async () => {
  await page.getByRole("button", { name: "Play Treefingers", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Treefingers" });
  await sheet.waitFor();
  assert.match(await sheet.getByRole("link", { name: "Open on YouTube" }).getAttribute("href"), /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
  assert.equal(await sheet.getByRole("link", { name: "Find on Spotify" }).getAttribute("href"), "https://open.spotify.com/search/Radiohead%20Treefingers");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/missing.png` });
  assert.equal(await page.evaluate(() => window.RadioheadApp.back()), true);
  await sheet.waitFor({ state: "detached" });
  await page.locator(PLAYER).getByText("Idioteque").first().waitFor();
});
