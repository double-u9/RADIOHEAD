// The Android app on an emulator or a phone that adb can see. It replaces the app there.
// Run `npm run build` and `node android/bundle.mjs` first, and `gradle assembleDebug` in android/.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after, before } from "node:test";
import { makeSong } from "./tone.mjs";

const PORT = 3196;
const APP = "com.doubleu9.radiohead";
const SHOTS = "/tmp/shots";
const songs = mkdtempSync(join(tmpdir(), "radiohead-songs-"));
let site, socket;

const adb = (...args) => execFileSync("adb", args, { maxBuffer: 64e6 });
const shell = (command) => adb("shell", command).toString();
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(check, what, tries = 60) {
  for (; ; tries--) {
    const result = await Promise.resolve().then(check).catch(() => false);
    if (result) return result;
    if (tries <= 0) {
      shot("failed");
      console.log(await run("location.href + document.body.innerText").catch(String));
      console.log(shell(`logcat -d -t 150 --pid=$(pidof ${APP})`));
      assert.fail(`never happened: ${what}`);
    }
    await wait(500);
  }
}
function shot(name) {
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(join(SHOTS, `${name}.png`), adb("exec-out", "screencap", "-p"));
}

/** Opens the app and talks to its page. */
async function open() {
  shell(`am start -W -n ${APP}/.MainActivity`);
  const page = await until(async () => {
    const pid = shell(`pidof ${APP}`).trim();
    adb("forward", "tcp:9333", `localabstract:webview_devtools_remote_${pid}`);
    const pages = await (await fetch("http://127.0.0.1:9333/json")).json();
    return pages.find(({ url }) => url.startsWith("http://127.0.0.1:28197"));
  }, "the page opens");
  socket?.close();
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  // The address is known before the page is there, and until then it has no storage
  await until(() => run('document.readyState === "complete" && !!sessionStorage'), "the page is loaded");
}
let id = 0;
function run(expression) {
  const mine = ++id;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("the page did not answer")), 20_000);
    const onMessage = ({ data }) => {
      const { id, result } = JSON.parse(data);
      if (id !== mine) return;
      clearTimeout(timer);
      socket.removeEventListener("message", onMessage);
      if (result?.exceptionDetails) reject(new Error(JSON.stringify(result.exceptionDetails)));
      else resolve(result?.result.value);
    };
    socket.addEventListener("message", onMessage);
    const params = { expression, awaitPromise: true, returnByValue: true, userGesture: true };
    socket.send(JSON.stringify({ id: mine, method: "Runtime.evaluate", params }));
  });
}
const click = (selector) =>
  until(() => run(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e?.click(); return !!e; })()`), selector);
/** The buttons are on the page before they work. Once the world is drawn, they do. */
async function go(path) {
  await run(`sessionStorage.setItem("hasEnteredSite", "true"); window.isLeft = true; location.href = "${path}"`);
  await until(
    () => run('!window.isLeft && (document.querySelector("canvas")?.width ?? 300) !== 300'),
    `${path} is drawn`
  );
}
const state = () => run('fetch("/__app/state").then((r) => r.json())');
const place = () => run(`Number(document.querySelector('section[aria-label="Music player"] [role=slider]')?.getAttribute("aria-valuenow"))`);
const session = () => shell("dumpsys media_session").split(APP).slice(1).join(APP);

before(async () => {
  const kidA = join(songs, "MAIN ALBUMS/2000 - Kid A -Album");
  mkdirSync(kidA, { recursive: true });
  mkdirSync(join(songs, "TOWERING ABOVE THE REST"));
  const flac = join(kidA, "01 - Everything in Its Right Place [FLAC][847 kbps].flac");
  writeFileSync(flac, makeSong(120));
  site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", PORT], {
    stdio: "ignore",
    env: { ...process.env, SONGS_PATH: songs },
  });
  await until(() => fetch(`http://127.0.0.1:${PORT}`).then((r) => r.ok), "the site starts");
  try {
    adb("uninstall", APP);
  } catch {
    // It was not there
  }
  // A new emulator starts without its network
  await until(() => shell("ping -c 1 -W 1 10.0.2.2"), "the emulator reaches this computer", 120);
  adb("install", "android/app/build/outputs/apk/debug/app-debug.apk");
});
after(() => {
  // What went wrong inside the pages, also when every test passed
  console.log(shell('logcat -d | grep -E "CONSOLE.*Error|AndroidRuntime" | cut -c1-400 || true'));
  socket?.close();
  site?.kill();
});

test("it connects to the computer", async () => {
  await open();
  await until(() => run('!!document.querySelector("#address")'), "the first page");
  await wait(1000);
  shot("1-connect");
  // 10.0.2.2 is this computer, seen from the emulator
  await run(`document.querySelector("#address").value = "10.0.2.2:${PORT}"; document.querySelector("form").requestSubmit()`);
  await until(() => run('!!document.querySelector("canvas")'), "the site opens", 120);
  await wait(4000);
  shot("2-home");
});

test("a song plays on with the app out of sight, and the notification controls it", async () => {
  await go("/albums/kid-a");
  await click('[aria-label="Play Everything in Its Right Place"]');
  await until(async () => (await place()) >= 2, "the song plays");
  shot("3-playing");
  await until(() => /state=PLAYING/.test(session()), "the phone knows that it plays");
  assert.match(session(), /Everything in Its Right Place/);
  assert.match(shell(`dumpsys activity services ${APP}`), /isForeground=true/);
  console.log("audio focus:", shell("dumpsys audio | grep -A4 'Audio Focus stack'"));

  shell("input keyevent KEYCODE_HOME");
  const before = await place();
  await wait(8000);
  assert.ok((await place()) >= before + 6, "the song went on behind the home screen");
  shell("cmd statusbar expand-notifications");
  await wait(2500);
  shot("4-notification");
  shell("cmd statusbar collapse");

  shell("input keyevent KEYCODE_MEDIA_PAUSE");
  await until(() => /state=PAUSED/.test(session()), "it pauses");
  shell("input keyevent KEYCODE_MEDIA_PLAY");
  await until(() => /state=PLAYING/.test(session()), "it plays again");
  shell("input keyevent KEYCODE_MEDIA_PAUSE");
  await until(() => /state=PAUSED/.test(session()), "it pauses again");
});

test("the back button closes the menu before it leaves", async () => {
  await open();
  await run(`[...document.querySelectorAll("button")].find((b) => b.textContent === "Menu").click()`);
  await until(() => run('!!document.querySelector("#mobile-menu")'), "the menu opens");
  await wait(800);
  shot("5-menu");
  shell("input keyevent KEYCODE_BACK");
  await until(() => run('!document.querySelector("#mobile-menu")'), "the menu closes");
  assert.equal(await run("location.pathname"), "/albums/kid-a");
});

test("a saved song plays after a restart with the computer off", async () => {
  await click('[aria-label="Save Everything in Its Right Place on the phone"]');
  await until(async () => (await state()).songs[0]?.state === "saved", "the song is saved");
  await until(async () => (await state()).isReady, "the site is saved", 120);
  // Android may ask about notifications now
  await wait(1500);
  shot("6-saved");
  shell(`am force-stop ${APP}`);
  site.kill();
  await wait(1000);

  await open();
  await until(() => run('!!document.querySelector("canvas")'), "the site opens from the phone");
  await until(async () => !(await state()).isHere, "it knows that the computer is off");
  await go("/albums/kid-a");
  await click('[aria-label="Play Everything in Its Right Place"]');
  const from = await place();
  await until(async () => (await place()) > from + 2, "the saved song plays");
  shot("7-computer-off");
});

/** Taps what says this on Android's own screens. */
async function tap(...words) {
  const [x, y] = await until(() => {
    shell("uiautomator dump /sdcard/ui.xml");
    const nodes = shell("cat /sdcard/ui.xml").match(/<node [^>]*>/g) ?? [];
    for (const word of words) {
      const node = nodes.find((n) => n.includes(`text="${word}"`) || n.includes(`content-desc="${word}"`));
      const at = node?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/)?.slice(1).map(Number);
      if (at) return [(at[0] + at[2]) / 2, (at[1] + at[3]) / 2];
    }
    return false;
  }, `Android shows ${words.join(" or ")}`, 20);
  shell(`input tap ${x} ${y}`);
  await wait(1200);
}

test("a new phone without a computer plays the files that are on it", async () => {
  shell(`pm clear ${APP}`);
  const file = join(songs, "song.flac");
  writeFileSync(file, makeSong(309)); // as long as the real one
  shell("mkdir -p /sdcard/Music/Radiohead");
  adb("push", file, "/sdcard/Music/Radiohead/08_Idioteque.flac");
  await open();
  await click("#alone");
  await until(() => run('(document.querySelector("canvas")?.width ?? 300) !== 300'), "the site opens from the app");
  await go("/phone");
  shot("8-alone");
  await run(`[...document.querySelectorAll("button")].find((b) => b.textContent.includes("Choose a folder")).click()`);
  // The window opens at the top of the phone's storage, or where it was last
  await wait(2500);
  shot("9-choose");
  await tap("Music");
  await tap("Radiohead");
  await tap("USE THIS FOLDER", "Use this folder");
  await tap("ALLOW", "Allow");
  await until(async () => (await state()).own.songs.length === 1, "the file finds its song");
  await wait(1000);
  shot("10-found");

  // The choice is still there after a restart
  shell(`am force-stop ${APP}`);
  await open();
  await go("/albums/kid-a");
  await click('[aria-label="Play Idioteque"]');
  await until(async () => (await place()) >= 2, "the phone's own file plays");
  await click('[aria-label="Play Treefingers"]');
  await until(() => run('!!document.querySelector("#missing-song")'), "a missing song has other places");
  await wait(500);
  shot("11-missing");
});
