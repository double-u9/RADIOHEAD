// Opens the built site in a real browser. Run `npm run build` first.
// Uses Google Chrome, or the browser in CHROME_PATH.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test, { after, before, beforeEach, afterEach } from "node:test";
import { chromium } from "playwright-core";
import { makeSong } from "./tone.mjs";

const PORT = 3199;
const URL = `http://localhost:${PORT}`;
const LYRIC_SONG = "kid-a/01 - Everything in Its Right Place [FLAC][847 kbps].flac";
const PLAYER = 'section[aria-label="Music player"]';

let server, browser, page, errors;

const song = makeSong();

before(async () => {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", PORT], { stdio: "inherit" });
  for (let tries = 0; ; tries++) {
    if (await fetch(URL).then((r) => r.ok, () => false)) break;
    assert.ok(tries < 60, "the site did not start");
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  const { CHROME_PATH } = process.env;
  browser = await chromium.launch({
    ...(CHROME_PATH ? { executablePath: CHROME_PATH } : { channel: "chrome" }),
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
});
after(async () => {
  await browser?.close();
  server?.kill();
});

beforeEach(async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  page = await context.newPage();
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await page.route("**/api/music/**", (route) =>
    /\.lrc$/.test(route.request().url())
      ? route.fulfill({ status: 200, contentType: "text/plain", body: "[00:01.00] la la" })
      : route.fulfill({ status: 200, contentType: "audio/wav", body: song })
  );
  await page.route("**/api/lyrics**", (route) => route.fulfill({ json: { lyrics: null } }));
  // The archives are on the computer with the music, not where the tests run
  await page.route(/\/api\/(bsides|minidiscs|towering)$/, (route) => route.fulfill({ json: [] }));
});
afterEach(async () => {
  await page.context().close();
  assert.deepEqual(errors, []);
});

const tuneIn = () => page.addInitScript(() => window === window.top && sessionStorage.setItem("hasEnteredSite", "true"));
/** The buttons are on the page before they work. Once the world is drawn, they do. */
async function open(path) {
  await page.goto(URL + path);
  await page.waitForFunction(() => document.querySelector("canvas").width === window.innerWidth);
}
const visible = (selector) => page.locator(selector).waitFor({ state: "visible" });

test("the opening screen lets the visitor in", async () => {
  await open("/");
  await visible("[role=dialog]:focus");
  // Backwards from the start, the focus stays in the opening screen and lands on its last button
  await page.keyboard.press("Shift+Tab");
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Enter without sound");
  await page.keyboard.press("Enter");
  await page.getByRole("dialog", { name: "Radiohead" }).waitFor({ state: "detached" });
});

test("a slide across the opening screen goes into the album it lets go of", async () => {
  await page.setViewportSize({ width: 400, height: 800 });
  await open("/");
  const opening = page.getByRole("dialog", { name: "Radiohead" });
  await opening.waitFor();
  const at = (slot) => ((slot + 0.5) / 9) * 400;

  // Between two albums there is only static, so nothing opens
  await page.mouse.move(200, 600);
  await page.mouse.down();
  await page.mouse.move(at(4.5), 600, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(200);
  assert.equal(await opening.count(), 1);

  await page.mouse.down();
  await page.mouse.move(at(3), 600, { steps: 6 });
  await page.mouse.up();
  await page.waitForURL("**/albums/kid-a");
  await opening.waitFor({ state: "detached" });
});

test("an album plays, pauses and opens in the player", async () => {
  await tuneIn();
  await open("/albums/kid-a");
  await page.getByRole("button", { name: "Play Kid A", exact: true }).click();
  await visible(`${PLAYER} [aria-label="Pause"]`);
  assert.match(await page.locator(PLAYER).innerText(), /Kid A/);
  await page.getByRole("button", { name: "Pause Kid A", exact: true }).click();
  await visible(`${PLAYER} [aria-label="Play"]`);

  // A finger that slides the bar aside changes the song
  await page.evaluate(() => {
    const cover = document.querySelector('[aria-label="Open player"]');
    const finger = (type, clientX) =>
      cover.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: "touch", clientX, clientY: 700 }));
    finger("pointerdown", 200);
    finger("pointerup", 100);
  });
  await page.locator(PLAYER).getByText("Kid A", { exact: true }).first().waitFor();
  await page.waitForFunction(
    (player) => !document.querySelector(player).innerText.includes("Everything in Its Right Place"),
    PLAYER
  );

  await page.getByLabel("Open player").click();
  await page.getByRole("dialog", { name: "Now playing" }).waitFor();
});

test("the lyrics follow the song, line by line", async () => {
  await tuneIn();
  await page.route("**/api/music/**/*.lrc", (route) =>
    route.fulfill({ contentType: "text/plain", body: "[00:01.00]first words\n[00:02.00]second words\n[00:03.00]third words" })
  );
  await open("/albums/kid-a");
  await page.getByRole("button", { name: "Play Kid A", exact: true }).click();
  await visible(`${PLAYER} [aria-label="Pause"]`);
  await page.keyboard.press("l");
  for (const line of [1, 2]) await visible(`[aria-label="Lyrics"] [data-line="${line}"][aria-current="true"]`);
  // The sung line is the only one in ink
  assert.equal(await page.locator('[aria-label="Lyrics"] .hand').count() > 2, true);
  assert.equal(await page.locator('[aria-label="Lyrics"] .hand[data-sung] .ink').count() > 0, true);
  assert.equal(await page.locator('[aria-label="Lyrics"] .hand[data-sung]').count(), 1);
});

test("the album covers are thumbnails, not the full pictures", async () => {
  await tuneIn();
  await open("/albums");
  const cover = page.locator('main a[href="/albums/pablo-honey"] img').first();
  await cover.evaluate((image) => image.decode());
  assert.match(await cover.evaluate((image) => image.currentSrc), /_next\/image/);
});

test("the search plays a song, and starts a lyric where it is sung", async () => {
  await tuneIn();
  await page.route("**/api/lyrics/albums", (route) =>
    route.fulfill({ json: { [LYRIC_SONG]: "[00:01.00]first words\n[00:09.00]the made-up words" } })
  );
  await open("/b-sides");
  await page.keyboard.press("/");
  const field = page.getByLabel("Search every song");
  await field.fill("idioteque");
  await field.press("Enter");
  await page.locator(PLAYER).getByText("Idioteque").first().waitFor();
  await page.getByRole("dialog", { name: "Search" }).waitFor({ state: "detached" });

  await page.keyboard.press("/");
  await field.fill("made up words");
  // Letters belong to the field, not to the player
  await visible(`${PLAYER} [aria-label="Pause"]`);
  await page.getByRole("button", { name: "Play Everything in Its Right Place, Kid A" }).click();
  await page.waitForFunction(
    (player) => Number(document.querySelector(`${player} [role=slider]`).getAttribute("aria-valuenow")) >= 9,
    PLAYER
  );
});

test("a phone has a search button on every page but the opening screen", async () => {
  await page.setViewportSize({ width: 360, height: 800 });
  const button = page.getByRole("button", { name: "Search", exact: true });
  await open("/");
  assert.equal(await button.count(), 0);
  await open("/albums/kid-a");
  await button.click();
  await visible('[aria-label="Search every song"]:focus');
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Search" }).waitFor({ state: "detached" });
});

test("the story is written part by part, and hands over to the band", async () => {
  await tuneIn();
  await open("/");
  const current = (section, name) =>
    page.locator(`section[aria-label="${section}"] nav [aria-current="true"][aria-label="${name}"]`).waitFor();
  const story = page.getByRole("region", { name: "The story" });
  const settled = () => page.waitForTimeout(900);
  await story.evaluate((section) => section.scrollIntoView({ behavior: "instant" }));
  await page.waitForFunction(() => document.querySelector('[aria-label="The story"]').style.touchAction === "pinch-zoom");
  await settled();
  for (const name of ["1991", "RADIOHEAD", "Creep"]) {
    await page.keyboard.press("PageDown");
    await current("The story", name);
    await settled();
  }
  // The light has become type
  await story.locator(".story-type", { hasText: "Creep" }).waitFor();
  await story.getByRole("button", { name: "avant-garde" }).click();
  await settled();
  await page.keyboard.press("PageDown");
  await page.waitForFunction(() => document.querySelector('[aria-label="The band"]').style.touchAction === "pinch-zoom");
  await settled();
  await page.keyboard.press("PageUp");
  await page.waitForFunction(() => document.querySelector('[aria-label="The story"]').style.touchAction === "pinch-zoom");
  await current("The story", "avant-garde");
});

test("the band arrives one member at a time, by wheel, by key and by finger", async () => {
  await tuneIn();
  await open("/");
  const band = page.getByRole("region", { name: "The band" });
  const at = (name) => band.locator(`nav button[aria-current="true"][aria-label="${name}"]`).waitFor();
  const settled = () => page.waitForTimeout(900);
  await band.evaluate((section) => section.scrollIntoView({ behavior: "instant" }));
  await page.waitForFunction(() => document.querySelector('[aria-label="The band"]').style.touchAction === "pinch-zoom");
  await at("Thom Yorke");
  await settled();
  await page.mouse.move(600, 300);
  await page.mouse.wheel(0, 400);
  await at("Jonny Greenwood");
  await settled();
  await page.keyboard.press("ArrowDown");
  await at("Ed O'Brien");
  await settled();
  // One short swipe
  await band.evaluate((section) => {
    const send = (type, y) => {
      const touch = new Touch({ identifier: 1, target: section, clientX: 200, clientY: y });
      section.dispatchEvent(new TouchEvent(type, { touches: [touch], bubbles: true }));
    };
    send("touchstart", 400);
    for (let y = 390; y > 100; y -= 10) send("touchmove", y);
  });
  await at("Colin Greenwood");
  assert.equal(
    await band.evaluate((section) => Math.round((window.scrollY - section.offsetTop) / window.innerHeight)),
    3
  );
});

test("the band's own films open on request, and give the page back", async () => {
  await tuneIn();
  await page.route("https://www.youtube-nocookie.com/**", (route) => route.fulfill({ contentType: "text/html", body: "film" }));
  await open("/");
  const band = page.getByRole("region", { name: "The band" });
  await band.evaluate((section) => section.scrollIntoView({ behavior: "instant" }));
  const watch = page.getByRole("button", { name: /^Watch them play Lotus Flower/ }).last();
  assert.equal(await page.locator("iframe").count(), 0);
  await watch.click();
  await page.frameLocator("iframe").getByText("film").waitFor();
  await page.getByRole("button", { name: "Close" }).click();
  await page.locator("iframe").waitFor({ state: "detached" });
  assert.match(await page.evaluate(() => document.activeElement.textContent), /Lotus Flower/);
});

test("one push of the wheel is one album, and the arrows belong to the volume once a song is on", async () => {
  await tuneIn();
  await open("/albums");
  const at = (name) => page.locator(`nav[aria-label="Albums"] [aria-current="true"][aria-label="${name}"]`).waitFor();
  const settled = () => page.waitForTimeout(900);
  await page.mouse.move(600, 300);
  await page.mouse.wheel(0, -300);
  await settled();
  await at("Pablo Honey");
  await page.mouse.wheel(0, 900);
  await at("The Bends");
  await settled();
  await page.keyboard.press("ArrowDown");
  await at("OK Computer");
  await settled();
  await page.locator('nav[aria-label="Albums"]').getByRole("button", { name: "Kid A" }).click();
  await at("Kid A");
  await settled();
  // By keyboard, because click() may scroll the page a little
  await page
    .locator("section", { has: page.getByRole("heading", { name: "Kid A" }) })
    .getByRole("button", { name: "Play" })
    .evaluate((button) => button.focus({ preventScroll: true }));
  await page.keyboard.press("Enter");
  await visible(`${PLAYER} [aria-label="Pause"]`);
  await page.keyboard.press("ArrowDown");
  await settled();
  await at("Kid A");
  await page.keyboard.press("PageDown");
  await at("Amnesiac");
});

test("the menu shows the world of each place, and gives the page's own back", async () => {
  await page.setViewportSize({ width: 400, height: 800 });
  await open("/albums/ok-computer");
  const mood = () => page.evaluate(() => document.documentElement.style.getPropertyValue("--mood"));
  const own = await mood();
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("link", { name: "Mini Discs" }).focus();
  await page.waitForFunction((own) => document.documentElement.style.getPropertyValue("--mood") !== own, own);
  await page.keyboard.press("Escape");
  await page.waitForFunction((own) => document.documentElement.style.getPropertyValue("--mood") === own, own);
  await visible("main");

  // A thumb that slides from one place to another goes where it lets go
  await page.getByRole("button", { name: "Menu" }).click();
  const middle = async (name) => {
    const { x, y, width, height } = await page.locator("#mobile-menu").getByRole("link", { name }).boundingBox();
    return [x + width / 4, y + height / 2];
  };
  await page.waitForTimeout(500);
  await page.mouse.move(...(await middle("Albums")));
  await page.mouse.down();
  await page.mouse.move(...(await middle("B-Sides")), { steps: 5 });
  await page.mouse.up();
  await page.waitForURL("**/b-sides");
});

test("the end of an album is the world of the next one", async () => {
  await tuneIn();
  await open("/albums/ok-computer");
  const mood = () => page.evaluate(() => document.documentElement.style.getPropertyValue("--mood"));
  const own = await mood();
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await page.waitForFunction((own) => document.documentElement.style.getPropertyValue("--mood") !== own, own);
  const next = await mood();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForFunction((own) => document.documentElement.style.getPropertyValue("--mood") === own, own);
  await page.getByRole("link", { name: /Next station.*Kid A/ }).focus();
  await page.keyboard.press("Enter");
  await page.waitForURL("**/albums/kid-a");
  await page.waitForFunction((next) => document.documentElement.style.getPropertyValue("--mood") === next, next);
});

test("a slide along an album plays the song it lets go of", async () => {
  await tuneIn();
  await open("/albums/kid-a");
  const song = page.getByRole("button", { name: /^Play Idioteque, / });
  await song.evaluate((button) => button.scrollIntoView({ block: "center", behavior: "instant" }));
  const { x, y, width, height } = await song.boundingBox();
  await page.mouse.move(x - 120, y + height - 5);
  await page.mouse.down();
  await page.mouse.move(x + width / 2, y + height - 5, { steps: 8 });
  assert.equal(await page.locator(PLAYER).count(), 0, "nothing plays before the finger lifts");
  await page.mouse.up();
  await page.locator(PLAYER).getByText("Idioteque").first().waitFor();
});

test("a slide over the wall of covers opens the album it lets go of", async () => {
  await tuneIn();
  await page.setViewportSize({ width: 400, height: 800 });
  await open("/albums");
  await page.getByRole("button", { name: "covers" }).click();
  const middle = async (name) => {
    const { x, y, width, height } = await page.getByRole("link", { name: `${name} cover` }).boundingBox();
    return [x + width / 2, y + height / 2];
  };
  await page.mouse.move(...(await middle("Pablo Honey")));
  await page.mouse.down();
  await page.mouse.move(...(await middle("Kid A")), { steps: 6 });
  await page.getByRole("heading", { name: "Kid A" }).waitFor();
  await page.mouse.up();
  await page.waitForURL("**/albums/kid-a");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
});

test("a song tells its story one part at a time, and the next song follows", async () => {
  await tuneIn();
  await open("/albums/kid-a");
  await page.getByRole("button", { name: "Story of Kid A" }).click();
  const story = page.getByRole("dialog", { name: "Story of Kid A" });
  await story.waitFor();
  const parts = Number((await story.innerText()).match(/1 of (\d+)/)[1]);
  for (let i = 0; i < parts; i++) await page.keyboard.press("ArrowRight");
  await page.getByRole("dialog", { name: "Story of The National Anthem" }).waitFor();
  await page.keyboard.press("ArrowLeft");
  await story.getByText(`${parts} of ${parts}`).waitFor();
  await page.keyboard.press("Escape");
  await story.waitFor({ state: "detached" });
  await visible("main");
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Story of Kid A");
});

test("a slide along the letters flies through a long list", async () => {
  await tuneIn();
  const songs = [..."ABCDEFGHIJKLMNOPQRSTUVWX"].map((letter, i) => ({
    number: i + 1,
    title: `${letter} song`,
    duration: "3:00",
    durationSeconds: 180,
    fileName: `${letter}.flac`,
  }));
  await page.route("**/api/bsides", (route) => route.fulfill({ json: songs }));
  // These songs are made up, so they have no covers
  await page.route("**/_next/image?*bsides*", (route) => route.fulfill({ path: "public/covers/kid-a.jpg" }));
  await open("/b-sides");
  await page.getByText("C song").evaluate((song) => song.scrollIntoView({ block: "center", behavior: "instant" }));
  // The letters take a finger only once the list has reached the middle of the screen
  await page.waitForFunction(() => getComputedStyle(document.querySelector("[data-letters]")).pointerEvents === "auto");
  const { x, y, width, height } = await page.locator("[data-letters]").boundingBox();
  await page.mouse.move(x + width / 2, y + 5);
  await page.mouse.down();
  await page.mouse.move(x + width / 2, y + (height * 20.5) / 24, { steps: 5 });
  await page.mouse.up();
  const { y: top } = await page.getByText("U song").boundingBox();
  assert.ok(top > 0 && top < page.viewportSize().height, `U is on the screen, at ${top}`);
});

test("the radio tunes from the keyboard, and pausing turns it off", async () => {
  await tuneIn();
  await open("/");
  await page.locator("[aria-labelledby=dial-title]").evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
  // By keyboard: click() may scroll the page a little, and going up there means going back to the band
  await page.getByRole("button", { name: "Turn on the radio" }).evaluate((button) => button.focus({ preventScroll: true }));
  await page.keyboard.press("Enter");
  await page.locator(PLAYER).getByText("OK Computer").first().waitFor();
  await page.locator(".dial").focus();
  await page.keyboard.press("Home");
  await visible('.dial[aria-valuetext*="Pablo Honey"]');
  await page.locator(PLAYER).getByText("Pablo Honey").first().waitFor();
  await page.getByRole("button", { name: "Radio is on" }).waitFor();
  await page.locator(PLAYER).getByLabel("Pause", { exact: true }).click();
  await page.getByRole("button", { name: "Turn on the radio" }).waitFor();
});

test("the radio drifts to another station by itself, and a pause ends it", async () => {
  await tuneIn();
  await open("/");
  await page.locator("[aria-labelledby=dial-title]").evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
  await visible('.dial[aria-valuetext*="OK Computer"]');
  await page.getByRole("button", { name: "Let it drift" }).evaluate((button) => button.focus({ preventScroll: true }));
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Radio is on" }).waitFor();
  // The needle has left, and stands on another station
  await visible(".dial.dragging");
  await visible(".dial:not(.dragging)");
  const station = await page.locator(".dial").getAttribute("aria-valuetext");
  assert.doesNotMatch(station, /OK Computer/);
  await page.locator(PLAYER).getByText(station.split(", ")[1]).first().waitFor();
  await page.locator(PLAYER).getByLabel("Pause", { exact: true }).click();
  await page.getByRole("button", { name: "Let it drift", pressed: false }).waitFor();
});

test("disappearing hides the page, and Escape brings it back", async () => {
  await tuneIn();
  await open("/albums/in-rainbows");
  await page.getByRole("button", { name: "Disappear completely" }).click();
  await page.locator("main").waitFor({ state: "hidden" });
  await page.keyboard.press("Escape");
  await page.locator("main").waitFor({ state: "visible" });
});

test("a slide over the sky of songs plays the star it lets go of, and the keyboard reaches every star", async () => {
  await tuneIn();
  await page.setViewportSize({ width: 400, height: 800 });
  await open("/albums");
  await page.getByRole("button", { name: "songs", exact: true }).click();
  const star = async (name) => {
    const box = await page.getByRole("button", { name, exact: true }).boundingBox();
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  const [from, to] = [await star("Play Creep, Pablo Honey"), await star("Play Idioteque, Kid A")];
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 10 });
  await page.getByText("Kid A, 5:09").waitFor();
  await page.mouse.up();
  await page.locator(PLAYER).getByText("Idioteque").first().waitFor();

  await page.getByRole("button", { name: "Play Nude, In Rainbows", exact: true }).press("Enter");
  await page.locator(PLAYER).getByText("Nude").first().waitFor();

  // The way back from an album leads to the sky again
  await page.locator(PLAYER).getByLabel("Open player").press("Enter");
  await page.getByRole("dialog", { name: "Now playing" }).getByRole("link", { name: /In Rainbows/ }).press("Enter");
  await page.waitForURL("**/albums/in-rainbows");
  await page.goBack();
  await page.getByRole("button", { name: "songs", exact: true, pressed: true }).waitFor();
});

test("the vanished world is played by sliding over it, and only a tap leaves it", async () => {
  await tuneIn();
  await page.addInitScript(() => {
    const create = AudioContext.prototype.createAnalyser;
    AudioContext.prototype.createAnalyser = function () {
      return (window.ears = create.call(this));
    };
  });
  /** The loudest moment of the next seconds, 0 to 1 */
  const loudest = (seconds) =>
    page.evaluate(async (ms) => {
      const until = performance.now() + ms;
      const wave = new Float32Array(window.ears.fftSize);
      let peak = 0;
      while (performance.now() < until) {
        window.ears.getFloatTimeDomainData(wave);
        for (const sample of wave) peak = Math.max(peak, Math.abs(sample));
        await new Promise((resolve) => setTimeout(resolve, 30));
      }
      return peak;
    }, seconds * 1000);
  const vanish = async () => {
    await page.getByRole("button", { name: "Disappear completely", exact: true }).click();
    await page.locator("main").waitFor({ state: "hidden" });
  };
  const slide = async (to) => {
    await page.mouse.move(200, 600);
    await page.mouse.down();
    await page.mouse.move(...to, { steps: 12 });
  };

  await open("/albums/kid-a");
  await vanish();
  await slide([1000, 400]);
  assert.ok((await loudest(0.6)) > 0.02, "no note was heard");
  await page.mouse.up();
  await page.locator("main").waitFor({ state: "hidden" });
  await page.mouse.click(600, 300);
  await page.locator("main").waitFor({ state: "visible" });

  await page.locator('main li button[aria-label^="Play "]').first().click();
  await page.waitForTimeout(3500);
  const plain = await loudest(1);
  assert.ok(plain > 0.02, "the song is not heard");
  await vanish();
  await slide([500, 5]);
  assert.ok((await loudest(4)) < Math.max(1, plain * 2), "the echo grows");
  await page.mouse.up();
  await page.waitForTimeout(600);
  const after = await loudest(1);
  assert.ok(after > plain * 0.5, `the song did not come back: ${after} after ${plain}`);
  await page.keyboard.press("Escape");
  await page.locator("main").waitFor({ state: "visible" });

  await page.getByLabel("Open player").click();
  await page.getByRole("button", { name: "Play with the song" }).click();
  await page.getByText("Slide to bend the song").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("main").waitFor({ state: "visible" });
});

test("a long song name is whole and stays off the cover", async () => {
  await tuneIn();
  for (const [width, height] of [[412, 839], [360, 640], [839, 412], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await open("/albums/moon-shaped-pool");
    await page.locator("main li button").filter({ hasText: "Tinker Tailor" }).first().press("Enter");
    await page.getByLabel("Open player").press("Enter");
    const dialog = page.getByRole("dialog", { name: "Now playing" });
    await dialog.getByRole("heading", { name: /Beggar Man Thief/ }).waitFor();
    await page.waitForTimeout(1500);
    const { name, cover, hidden } = await dialog.evaluate((node) => {
      const heading = node.querySelector("h2");
      const box = (each) => each.getBoundingClientRect().toJSON();
      return { name: box(heading), cover: box(node.querySelector("[data-cover]")), hidden: heading.scrollHeight - heading.clientHeight };
    });
    assert.ok(name.top >= cover.bottom - 2 || name.right <= cover.left + 2, `the name lies on the cover at ${width}x${height}`);
    assert.ok(hidden < 8, `the name is cut at ${width}x${height}`);
    await page.keyboard.press("Escape");
  }
});

test("reporting an issue opens the repository with the page filled in", async () => {
  await tuneIn();
  await open("/albums/kid-a");
  await page.context().route("https://github.com/**", (route) => route.fulfill({ contentType: "text/html", body: "issues" }));
  const popup = page.waitForEvent("popup");
  await page.getByRole("banner").getByRole("link", { name: "Report an issue" }).click();
  const url = new globalThis.URL((await popup).url());
  assert.equal(url.pathname, "/double-u9/radiohead/issues/new");
  assert.match(url.searchParams.get("body"), /Page: `\/albums\/kid-a`/);
});

test("the 3D world survives losing the graphics card", async () => {
  await tuneIn();
  await open("/albums/amnesiac");
  const disappear = page.getByRole("button", { name: "Disappear completely" });
  await disappear.waitFor();
  await page.evaluate(() => {
    window.graphics = document.querySelector("canvas").getContext("webgl2").getExtension("WEBGL_lose_context");
    window.graphics.loseContext();
  });
  await disappear.waitFor({ state: "detached" });
  await page.evaluate(() => window.graphics.restoreContext());
  await disappear.waitFor();
});

test("a wrong address and a broken page both lead back to the radio", async () => {
  await tuneIn();
  await open("/albums/nothing");
  await page.getByRole("heading", { name: "No station here" }).waitFor();
  await page.getByRole("link", { name: "Back to the dial" }).click();
  await page.waitForURL("**/#dial");
  await page.getByRole("heading", { name: "Turn the dial" }).waitFor();

  await page.route("**/api/bsides", (route) => route.fulfill({ json: [null] }));
  await open("/b-sides");
  await page.getByRole("heading", { name: "The signal dropped" }).waitFor();
  await page.route("**/api/bsides", (route) => route.fulfill({ json: [] }));
  await page.getByRole("button", { name: "Tune in again" }).click();
  await page.getByRole("heading", { name: "B-Sides" }).waitFor();
  errors = []; // both are reported in the console, as they should be
});

test("the site can be installed, with icons that exist", async () => {
  const manifest = await (await fetch(`${URL}/manifest.webmanifest`)).json();
  for (const { src } of manifest.icons) assert.ok((await fetch(URL + src)).ok, src);
  for (const { url } of manifest.shortcuts) assert.ok((await fetch(URL + url)).ok, url);
});

test("no page is wider than a phone", async () => {
  await tuneIn();
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/", "/albums", "/nothing", "/albums/hail-to-the-thief"]) {
    await open(path);
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(extra <= 0, `${path} is ${extra}px too wide`);
  }
  errors = []; // the wrong address answers 404
});

test("a song comes out of the static and is named, and nothing tells it before", async () => {
  await tuneIn();
  await open("/signal");
  await page.getByRole("button", { name: "Start listening" }).press("Enter");
  for (let round = 1; round <= 5; round++) {
    await page.getByRole("heading", { name: `Song ${round} of 5` }).waitFor();
    assert.equal(await page.locator(PLAYER).count(), 0, "the player stays away");
    const song = await page.evaluate(() => {
      const { queue, queueIndex, albums } = JSON.parse(localStorage.getItem("radiohead-player"));
      const [album, track] = queue[queueIndex];
      return albums[album].tracks[track].title;
    });
    const answers = page.locator("main li button");
    assert.equal(await answers.count(), 4);
    // The second one is wrong on purpose
    const pick = round === 2 ? answers.filter({ hasNotText: song }).first() : page.locator("main").getByRole("button", { name: song, exact: true });
    await pick.press("Enter");
    await page.getByRole("heading", { name: song, exact: true }).waitFor();
    await visible(PLAYER);
    await page.getByRole("button", { name: round < 5 ? "Next song" : "See the score" }).press("Enter");
  }
  const points = await page.locator("main ol li span:last-child").allInnerTexts();
  assert.equal(points.length, 5);
  assert.equal(points[1], "0");
  const total = points.reduce((sum, text) => sum + Number(text), 0);
  await page.getByRole("heading", { name: `${total} of 500 points` }).waitFor();
  assert.equal(await page.evaluate(() => Number(localStorage.getItem("radiohead-signal-best"))), total);
});

test("a tape is recorded, wound, turned over and given away", async () => {
  await tuneIn();
  await page.setViewportSize({ width: 412, height: 839 });
  await open("/tape");
  await page.getByLabel("Name of the tape").fill("For you");
  const shelf = page.getByRole("list", { name: "OK Computer" });
  await shelf.getByRole("button", { name: /^Airbag/ }).press("Enter");
  await shelf.getByRole("button", { name: /^Lucky/ }).press("Enter");
  await page.getByRole("button", { name: "Turn over" }).press("Enter");
  await page.getByRole("heading", { name: "Record on side B" }).waitFor();
  await shelf.getByRole("button", { name: /^Karma Police/ }).press("Enter");
  await page.getByRole("button", { name: "Turn over" }).press("Enter");
  assert.equal(await page.getByRole("list", { name: "Side A" }).getByRole("button", { name: /^Play/ }).count(), 2);

  // Half a turn of the right reel, by hand
  const reel = page.getByRole("slider", { name: "Wind the tape" });
  // Waits until the reel stands still
  await reel.hover();
  const box = await reel.boundingBox();
  const [x, y] = [box.x + box.width * 0.767, box.y + box.height / 2];
  await page.mouse.move(x, y - 30);
  await page.mouse.down();
  await page.mouse.move(x + 30, y, { steps: 4 });
  await page.mouse.move(x, y + 30, { steps: 4 });
  await page.mouse.up();
  const wound = Number(await reel.getAttribute("aria-valuenow"));
  assert.ok(Math.abs(wound - 10) <= 1, `wound to ${wound}`);

  await page.getByRole("button", { name: "Play side A" }).press("Enter");
  await page.locator(PLAYER).getByText("Airbag", { exact: true }).first().waitFor();

  // Without a safe address or a share sheet, the link stands there to be copied
  await page.getByRole("button", { name: "Give it to somebody" }).press("Enter");
  const link = await page.getByLabel(/All the songs are in it/).inputValue();
  assert.match(link, /\/tape#For%20you\/.{4}\/..$/);

  // Somebody else opens it, and it is theirs once they keep it
  await page.evaluate(() => localStorage.clear());
  await open("/");
  await page.goto(link);
  await page.getByRole("heading", { name: "A tape for you" }).waitFor();
  await page.getByRole("button", { name: "Keep it", exact: true }).press("Enter");
  await page.getByRole("heading", { name: "Your tape" }).waitFor();
  assert.equal(await page.getByLabel("Name of the tape").inputValue(), "For you");
  await page.reload();
  await page.getByRole("list", { name: "Side A" }).getByRole("button", { name: "Play Lucky" }).waitFor();
});

test("the foot of the home page leads to everything there is to play with", async () => {
  await tuneIn();
  await page.setViewportSize({ width: 412, height: 839 });
  await open("/");
  await page.getByRole("link", { name: /^Songs as stars/ }).press("Enter");
  await page.waitForURL("**/albums#songs");
  await page.getByRole("button", { name: "songs", pressed: true }).waitFor();
  await page.goBack();
  await page.getByRole("button", { name: /^Touch the world/ }).press("Enter");
  await page.waitForFunction(() => document.body.classList.contains("vanished"));
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.body.classList.contains("vanished"));
});

test("the song that plays goes on the tape from the player", async () => {
  await tuneIn();
  await open("/albums/kid-a");
  await page.getByRole("button", { name: "Play Kid A", exact: true }).press("Enter");
  await page.getByLabel("Open player").press("Enter");
  const player = page.getByRole("dialog", { name: "Now playing" });
  await player.getByRole("button", { name: "Record it on your tape" }).press("Enter");
  await player.getByText("On side A").waitFor();
  await player.getByRole("button", { name: "Take it off your tape" }).waitFor();
  await page.keyboard.press("Escape");
  await open("/tape");
  await page.getByRole("list", { name: "Side A" }).getByRole("button", { name: "Play Kid A", exact: true }).waitFor();
});
