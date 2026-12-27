import { WorldScene } from "../engine/scene";
import { isWorldId, nameBox, type WorldId } from "../engine/formations";
import { moodOf, mhzOf, START, STATIONS } from "../engine/moods";
import { noteAt, returnsOf, type Note } from "../engine/instrument";
import { renderStill } from "../engine/still";
import { followTilt } from "../engine/tilt";
import { BANDS, LENGTH, sound } from "./sound";
import { Wall, type Sign } from "./wall";

declare global {
  interface Window {
    /** Set by the one-file preview, where the other pages are already inside */
    ONE_FILE?: boolean;
  }
}

const $ = <T extends Element = HTMLElement>(query: string, root: ParentNode = document) => root.querySelector<T>(query);
const $$ = <T extends Element = HTMLElement>(query: string, root: ParentNode = document) => [...root.querySelectorAll<T>(query)];
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)");
const wide = matchMedia("(min-width: 56rem)");

/** Whatever a page has set going, to stop when it leaves */
let leaving: (() => void)[] = [];
const on = <T extends EventTarget>(target: T, names: string, run: (event: any) => void, options?: AddEventListenerOptions) => {
  names.split(" ").forEach((name) => target.addEventListener(name, run, options));
  leaving.push(() => names.split(" ").forEach((name) => target.removeEventListener(name, run, options)));
};

// ─── The world behind the page ───────────────────────────────

const view = {
  world: "signal" as WorldId,
  light: 1,
  signal: 0,
  song: null as number | null,
  place: { x: 0, y: 0 },
  hidden: false,
  sign: null as Sign | null,
  room: { top: 0, bottom: 0 },
};
const canvas = $<HTMLCanvasElement>("#world")!;
let scene: WorldScene | null = null;
let shown = "";
const wall = new Wall($<HTMLCanvasElement>("#wall")!, still.matches);
const samples = new Uint8Array(1024);
wall.wave = (into) => {
  if (!sound.playing || !sound.analyser) return false;
  sound.analyser.getByteTimeDomainData(samples);
  for (let i = 0; i < into.length; i++) into[i] = Math.tanh((samples[i * 8] / 128 - 1) * 1.6);
  return true;
};

function startWorld() {
  const isSmall = matchMedia("(pointer: coarse), (max-width: 48rem)").matches;
  try {
    scene = new WorldScene(
      canvas,
      { count: isSmall ? 18000 : 42000, maxDpr: isSmall ? 1.75 : 1.5, saver: isSmall, level: 0, onLevel: () => {} },
      () => (sound.playing ? sound.analyser : null)
    );
  } catch {
    scene = null;
    root.classList.add("no-webgl");
  }
  if (scene && !still.matches) scene.start();
}

/** Browsers without WebGL 2 get a picture of each world that the processor draws. */
function paintStill() {
  const key = `${view.world} ${innerWidth}x${innerHeight} ${view.place.x},${view.place.y}`;
  if (key === shown) return;
  shown = key;
  const plain = document.createElement("canvas");
  const scale = Math.min(1, 900 / Math.max(innerWidth, innerHeight));
  plain.width = Math.round(innerWidth * scale);
  plain.height = Math.round(innerHeight * scale);
  const ctx = plain.getContext("2d");
  if (!ctx) return;
  const image = ctx.createImageData(plain.width, plain.height);
  image.data.set(renderStill(view.world, plain.width, plain.height, 60000, view.place));
  ctx.putImageData(image, 0, 0);
  plain.className = "still-world";
  $(".still-world")?.remove();
  canvas.after(plain);
}

function apply() {
  root.style.setProperty("--mood", moodOf(view.world).accent);
  const light = view.hidden ? 1 : view.light;
  root.style.setProperty("--light", String(light));
  wall.signal = view.hidden ? 0 : still.matches ? 1 : view.signal;
  wall.set(view.sign, view.room);
  if (!scene) {
    if (root.classList.contains("no-webgl")) paintStill();
    return;
  }
  const { input } = scene;
  input.scroll = scrollY;
  input.signal = view.hidden ? 1 : still.matches ? 1 : view.signal;
  input.light = light;
  input.song = view.song;
  input.place = view.hidden ? { x: 0, y: 0 } : view.place;
  input.roaming = view.hidden;
  const ready = scene.show(view.world);
  if (still.matches) void ready.then(() => scene?.drawStill());
}

on(window, "pointermove pointerdown", (e: PointerEvent) => {
  if (scene && !still.matches) scene.input.pointer = { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 };
}, { passive: true });
on(root, "pointerup pointercancel pointerleave", (e: PointerEvent) => {
  if (scene && (e.type === "pointerleave" || e.pointerType !== "mouse")) scene.input.pointer = null;
});
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  scene?.stop();
});
canvas.addEventListener("webglcontextrestored", () => {
  startWorld();
  apply();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && sound.playing) pauseDemo();
});
still.addEventListener("change", () => location.reload());

/** What is written on the wall behind a part of the page, and the room it has there. */
function readSign(part: HTMLElement) {
  const says = part.dataset.wall;
  view.sign = null;
  if (!says) return;
  const isTall = innerWidth < innerHeight * 0.85;
  const station = [START, ...STATIONS].find(({ id }) => id === part.dataset.world) ?? START;
  const words = says === "station" ? station[isTall ? "tall" : "wall"] : says;
  view.sign = { lines: words.split("/"), color: part.dataset.paint ?? station.paint };
  // The words leave the lower part of the screen to whatever is said there
  const foot = $(".foot", part);
  const top = $("header")!.offsetHeight + innerHeight * 0.015;
  const first = foot && $(":scope > :not(.on-wall)", foot);
  const said = first ? foot.getBoundingClientRect().bottom - first.getBoundingClientRect().top : 0;
  view.room = { top, bottom: Math.max(top + innerHeight * 0.28, innerHeight - said - innerHeight * 0.025) };
  const middle = (view.room.top + view.room.bottom) / 2;
  const y = Math.round((1 - (2 * middle) / innerHeight) * 100) / 100;
  if (view.place.y !== y || view.place.x) view.place = { x: 0, y };
  nameBox.ratio = (view.room.bottom - view.room.top) / innerWidth;
}

/** The part of the page in the middle of the screen says which world is on. */
function follow() {
  const middle = innerHeight * 0.55;
  const part = $$("[data-world]").findLast((part) => part.getBoundingClientRect().top <= middle) ?? $("[data-world]");
  if (part) {
    const id = part.dataset.world!;
    if (isWorldId(id)) view.world = id;
    view.light = Number((wide.matches ? null : part.dataset.lightSmall) ?? part.dataset.light ?? 1);
    const [x, y] = (part.dataset[wide.matches ? "place" : "placeSmall"] ?? "0 0").split(" ").map(Number);
    if (!part.dataset.wall && (view.place.x !== x || view.place.y !== y)) view.place = { x, y };
    readSign(part);
    if (part.dataset.act !== undefined) {
      // Scrolling through this part takes the song from its verse to its chorus
      const box = part.getBoundingClientRect();
      const share = clamp(-box.top / Math.max(1, box.height - innerHeight));
      view.song = share * 2 - 1;
      view.sign = { lines: [share < 0.5 ? "QUIET" : "LOUD"], color: share < 0.5 ? "#26364f" : "#d81e14" };
    } else if (!$("#swell")) view.song = null;
    if (part.dataset.world !== root.dataset.at) {
      root.dataset.at = part.dataset.world;
      $$("[data-station]").forEach((link) => (link.dataset.station === id ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current")));
    }
  }
  apply();
}
let queued = 0;
let scrolled = scrollY;
const queueFollow = () => {
  queued ||= requestAnimationFrame(() => {
    queued = 0;
    const speed = Math.abs(scrollY - scrolled) / innerHeight;
    scrolled = scrollY;
    if (speed > 0.03 && speed < 0.6) wall.shake(Math.min(0.22, speed * 0.9));
    follow();
  });
};
addEventListener("scroll", queueFollow, { passive: true });
addEventListener("resize", () => {
  fitDoors();
  queueFollow();
});

// ─── Words that come in like a station ───────────────────────

function tuneIn(element: HTMLElement, text = element.dataset.text ?? element.textContent!.trim(), duration = 800) {
  element.dataset.text = text;
  clearInterval(Number(element.dataset.timer));
  if (still.matches) {
    element.textContent = text;
    return;
  }
  const said = Object.assign(document.createElement("span"), { className: "sr", textContent: text });
  const seen = Object.assign(document.createElement("span"), { ariaHidden: "true" });
  text.split(" ").forEach((word, i) => {
    if (i) seen.append(" ");
    const box = Object.assign(document.createElement("span"), { className: "word" });
    box.append(...[...word].map((letter) => Object.assign(document.createElement("i"), { textContent: letter, className: "off" })));
    seen.append(box);
  });
  element.replaceChildren(said, seen);
  const letters = $$("i", seen);
  const found = letters.map((_, i) => (i / letters.length) * duration * 0.7 + Math.random() * duration * 0.3);
  const start = performance.now();
  const { noise } = moodOf(view.world);
  const timer = window.setInterval(() => {
    const at = performance.now() - start;
    letters.forEach((letter, i) => {
      if (!letter.className || at < found[i] - 300) return;
      letter.className = at >= found[i] ? "" : "noise";
      letter.dataset.noise = noise[Math.floor(Math.random() * noise.length)];
    });
    if (at > duration + 60) {
      clearInterval(timer);
      element.textContent = text;
    }
  }, 55);
  element.dataset.timer = String(timer);
}

function watchWords() {
  if (still.matches || !("IntersectionObserver" in window)) return;
  const seen = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        seen.unobserve(target);
        tuneIn(target as HTMLElement);
      }),
    { threshold: 0.35 }
  );
  $$("[data-tune]").forEach((words) => seen.observe(words));
  leaving.push(() => seen.disconnect());
}

/** The last words of a page are as wide as the screen. */
function fitDoors() {
  $$(".door span, .fit").forEach((word) => {
    word.style.fontSize = "100px";
    const box = getComputedStyle(word.parentElement!);
    const room = word.parentElement!.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight);
    const width = word.getBoundingClientRect().width;
    if (room && width) word.style.fontSize = `${(100 * room) / width - 0.2}px`;
  });
}

// ─── The dial ────────────────────────────────────────────────

const [MIN, MAX] = [87, 117];
const DIAL = [START, ...STATIONS];

function receive(mhz: number) {
  const index = DIAL.reduce((best, s, i) => (Math.abs(mhzOf(s) - mhz) < Math.abs(mhzOf(DIAL[best]) - mhz) ? i : best), 0);
  const lost = clamp((Math.abs(mhzOf(DIAL[index]) - mhz) - 0.08) / 0.4);
  return { index, signal: 1 - lost * lost * (3 - 2 * lost) };
}

function startDial(part: HTMLElement) {
  const scale = $<HTMLCanvasElement>("canvas", part)!;
  const slider = $("[role=slider]", part)!;
  const [number, name, listen, drift] = [$("[data-mhz]", part)!, $("[data-name]", part)!, $<HTMLButtonElement>("[data-listen]", part)!, $<HTMLButtonElement>("[data-drift]", part)!];
  const ctx = scale.getContext("2d");
  let mhz = 88;
  let target: number | null = null;
  let isListening = false;
  let station = -1;
  let frame = 0;
  let pace = 0.14;
  let drifting = 0;
  const step = () => Math.max(30, Math.min(64, part.clientWidth / 14));

  const draw = () => {
    if (!ctx) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const [w, h] = [scale.clientWidth, scale.clientHeight];
    if (!w) return;
    if (scale.width !== Math.round(w * dpr)) [scale.width, scale.height] = [Math.round(w * dpr), Math.round(h * dpr)];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = "center";
    const gap = step();
    for (let tenth = MIN * 5; tenth <= MAX * 5; tenth++) {
      const at = tenth / 5;
      const x = w / 2 + (at - mhz) * gap;
      if (x < -40 || x > w + 40) continue;
      const isWhole = tenth % 5 === 0;
      const isStation = isWhole && DIAL.some((s) => mhzOf(s) === at);
      const fade = 1 - clamp(Math.abs(x - w / 2) / (w / 2)) ** 2;
      ctx.globalAlpha = fade * (isStation ? 1 : isWhole ? 0.55 : 0.28) * (at > 108 && !isStation ? 0.55 : 1);
      ctx.fillStyle = "#fff";
      const tall = isStation ? 40 : isWhole ? 20 : 10;
      ctx.fillRect(Math.round(x) - (isStation ? 1.5 : 0.5), h - 28 - tall, isStation ? 3 : 1, tall);
      if (isStation) {
        ctx.font = "700 15px Inter, system-ui, sans-serif";
        ctx.fillText(String(at), x, h - 6);
      }
    }
    const end = w / 2 + (108 - mhz) * gap;
    ctx.globalAlpha = 0.75 * (1 - clamp(Math.abs(end - w / 2) / (w / 2)) ** 2);
    ctx.font = "500 13px Inter, system-ui, sans-serif";
    ctx.textAlign = "left";
    if (ctx.globalAlpha > 0.02) ctx.fillText("Real FM ends at 108", end + 8, 14);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ff3b30";
    ctx.fillRect(w / 2 - 2, 0, 4, h - 26);
  };

  const set = (value: number, isPlucked = true) => {
    mhz = clamp(value, MIN, MAX);
    const { index, signal } = receive(mhz);
    number.textContent = mhz.toFixed(1);
    const on = signal > 0.5 ? index : -1;
    part.dataset.world = DIAL[index].id;
    view.signal = 0.06 + signal * 0.94;
    if (on !== station) {
      station = on;
      if (on >= 0) {
        name.hidden = false;
        tuneIn(name, DIAL[on].name, 450);
        if (isPlucked && isListening) [0, 2, 4].forEach((n, i) => setTimeout(() => sound.pluck(noteAt(DIAL[on].id, { x: n / 10 + 0.05, y: 0 }).hz, 0.4, 0.8), 160 + i * 110));
        scene?.strike();
      }
    }
    if (on < 0) {
      clearInterval(Number(name.dataset.timer));
      name.textContent = "Static";
    }
    slider.setAttribute("aria-valuenow", mhz.toFixed(1));
    slider.setAttribute("aria-valuetext", `${mhz.toFixed(1)} megahertz, ${on < 0 ? "static" : DIAL[on].name}`);
    if (isListening) sound.tune(signal);
    draw();
    follow();
  };
  const glide = () => {
    cancelAnimationFrame(frame);
    if (target === null) return;
    const left = target - mhz;
    if (still.matches || Math.abs(left) < 0.02) {
      const to = target;
      target = null;
      return set(to);
    }
    set(mhz + clamp(left * pace, -0.9, 0.9));
    frame = requestAnimationFrame(glide);
  };
  const go = (to: number, speed = 0.14) => {
    pace = speed;
    target = clamp(to, MIN, MAX);
    glide();
  };
  const next = (way: 1 | -1) => {
    const from = target ?? mhz;
    const list = DIAL.map(mhzOf);
    go((way > 0 ? list.find((at) => at > from + 0.05) : list.findLast((at) => at < from - 0.05)) ?? (way > 0 ? list[0] : list.at(-1)!));
  };

  /** Left alone, the needle leaves for the next station by itself */
  const setDrift = (isOn: boolean) => {
    clearInterval(drifting);
    drifting = isOn ? window.setInterval(() => {
      if (document.hidden || view.hidden || part.dataset.seen !== "true" || target !== null) return;
      const list = DIAL.map(mhzOf);
      go(list.find((at) => at > mhz + 0.05) ?? list[0], 0.075);
    }, 5200) : 0;
    drift.setAttribute("aria-pressed", String(isOn));
  };
  drift.hidden = still.matches;
  drift.addEventListener("click", () => setDrift(!drifting));

  let grip: { x: number; from: number; id: number } | null = null;
  slider.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    setDrift(false);
    slider.setPointerCapture(e.pointerId);
    target = null;
    cancelAnimationFrame(frame);
    grip = { x: e.clientX, from: mhz, id: e.pointerId };
  });
  slider.addEventListener("pointermove", (e) => {
    if (grip?.id === e.pointerId) set(grip.from - (e.clientX - grip.x) / step());
  });
  const drop = () => {
    if (!grip) return;
    grip = null;
    // Let go near a station, and the dial falls into it
    const { index } = receive(mhz);
    if (Math.abs(mhzOf(DIAL[index]) - mhz) < 0.6) go(mhzOf(DIAL[index]));
  };
  slider.addEventListener("pointerup", drop);
  slider.addEventListener("pointercancel", drop);
  slider.addEventListener("keydown", (e) => {
    const base = target ?? mhz;
    const to = { ArrowRight: base + 0.2, ArrowUp: base + 0.2, ArrowLeft: base - 0.2, ArrowDown: base - 0.2, PageUp: base + 2, PageDown: base - 2, Home: 88, End: 116 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setDrift(false);
    go(Math.round(to * 5) / 5);
  });
  $("[data-prev]", part)!.addEventListener("click", () => (setDrift(false), next(-1)));
  $("[data-next]", part)!.addEventListener("click", () => (setDrift(false), next(1)));
  listen.addEventListener("click", () => {
    isListening = !isListening && !!sound.wake();
        listen.textContent = isListening ? "Sound off" : "Sound on";
    sound.tune(isListening ? receive(mhz).signal : null);
  });

  const sight = new IntersectionObserver(([entry]) => {
    const wasSeen = part.dataset.seen === "true";
    part.dataset.seen = String(entry.isIntersecting);
    if (isListening) sound.tune(entry.isIntersecting ? receive(mhz).signal : null);
    if (!entry.isIntersecting) {
      if (!wasSeen) return;
      view.signal = 1;
      queueFollow();
    } else set(mhz, false);
  }, { rootMargin: "-45% 0px -45% 0px" });
  sight.observe(part);
  on(window, "resize", draw);
  void document.fonts?.ready.then(draw);
  set(mhz, false);
  view.signal = 1;
  if (!still.matches) setDrift(true);
  leaving.push(() => {
    sight.disconnect();
    clearInterval(drifting);
    cancelAnimationFrame(frame);
    sound.tune(null);
  });
}

// ─── The page steps aside, and the world is an instrument ────

const stage = $("#stage")!;
const pads = new Map<number, { step: number; since: number; x: number; y: number; moved: boolean; phrase: Note[] }>();
let echoes: number[] = [];
let opener: HTMLElement | null = null;

function hide(world?: WorldId) {
  if (view.hidden) return;
  opener = document.activeElement as HTMLElement;
  if (world) view.world = world;
  sound.wake();
  view.hidden = true;
  root.classList.add("hidden-page");
  $$("header, main, footer, .band").forEach((part) => (part.inert = true));
  stage.hidden = false;
  stage.focus({ preventScroll: true });
  apply();
}
function comeBack() {
  if (!view.hidden) return;
  view.hidden = false;
  echoes.forEach(clearTimeout);
  echoes = [];
  pads.clear();
  root.classList.remove("hidden-page");
  $$("header, main, footer, .band").forEach((part) => (part.inert = false));
  stage.hidden = true;
  opener?.focus({ preventScroll: true });
  follow();
}
const strike = (note: Note, level = 1) => {
  sound.pluck(note.hz, note.height, level);
  if (!still.matches) scene?.strike();
};
function touch(e: PointerEvent, isNew = false) {
  const pad = pads.get(e.pointerId);
  if (!pad) return;
  if (Math.hypot(e.clientX - pad.x, e.clientY - pad.y) > 10) pad.moved = true;
  if (!pad.moved && !isNew) return;
  const height = clamp(1 - e.clientY / innerHeight);
  const { step, hz } = noteAt(view.world, { x: e.clientX / innerWidth, y: height });
  if (step === pad.step || !pad.moved) return;
  pad.step = step;
  const note = { at: (performance.now() - pad.since) / 1000, hz, height };
  pad.phrase.push(note);
  strike(note);
}
stage.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  stage.setPointerCapture(e.pointerId);
  pads.set(e.pointerId, { step: -1, since: performance.now(), x: e.clientX, y: e.clientY, moved: false, phrase: [] });
});
stage.addEventListener("pointermove", (e) => touch(e));
stage.addEventListener("pointerup", (e) => {
  const pad = pads.get(e.pointerId);
  pads.delete(e.pointerId);
  if (!pad) return;
  if (!pad.moved) return comeBack();
  const length = (performance.now() - pad.since) / 1000;
  returnsOf(pad.phrase, length).forEach((note) => echoes.push(window.setTimeout(() => strike(note, note.level), (note.at - length) * 1000)));
});
stage.addEventListener("pointercancel", (e) => pads.delete(e.pointerId));
stage.addEventListener("keydown", (e) => {
  if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    return comeBack();
  }
  const key = "1234567890".indexOf(e.key);
  if (key >= 0 && !e.repeat) strike({ at: 0, height: 0.5, hz: noteAt(view.world, { x: (key + 0.5) / 10, y: 0.5 }).hz });
});

// ─── The nine worlds ─────────────────────────────────────────

function startWorlds() {
  const range = $<HTMLInputElement>("#swell");
  if (!range) return;
  const say = () => {
    const value = Number(range.value);
    view.song = value / 100;
    range.style.setProperty("--at", `${(value + 100) / 2}%`);
    range.setAttribute("aria-valuetext", value < -33 ? "Quiet verse" : value > 33 ? "Loud chorus" : "In between");
    apply();
  };
  range.addEventListener("input", say);
  $$<HTMLButtonElement>("[data-swell]").forEach((button) =>
    button.addEventListener("click", () => {
      const [from, to, start] = [Number(range.value), Number(button.dataset.swell), performance.now()];
      const move = (now: number) => {
        const share = still.matches ? 1 : clamp((now - start) / 500);
        range.value = String(from + (to - from) * share * (2 - share));
        say();
        if (share < 1) requestAnimationFrame(move);
      };
      requestAnimationFrame(move);
    })
  );
  say();
  leaving.push(() => (view.song = null));
}

// ─── The player that works ───────────────────────────────────

const PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  "Bass Boost": [6, 5, 4, 2, 0, 0, 0, 0, 0, 0],
  Electronic: [5, 4, 1, -1, -2, 0, 2, 3, 4, 5],
  Acoustic: [2, 2, 1, 0, -1, -1, 1, 2, 2, 1],
  "Vocal Boost": [-1, -2, -1, 1, 3, 4, 3, 1, 0, -1],
  Rock: [4, 3, 2, -1, -2, -1, 1, 2, 3, 4],
};
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
let pauseDemo = () => {};

/** A smooth line through all the bands, in a box of 100 by 100. */
function curve(gains: number[]) {
  const points = gains.map((gain, i) => ({ x: (i + 0.5) * 10, y: 50 - (gain / 12) * 50 }));
  let path = `M0 ${points[0].y}L${points[0].x} ${points[0].y}`;
  for (let i = 0; i < 9; i++) {
    const [a, b, c, d] = [points[Math.max(i - 1, 0)], points[i], points[i + 1], points[Math.min(i + 2, 9)]];
    path += `C${b.x + (c.x - a.x) * 0.2} ${b.y + (c.y - a.y) * 0.2} ${c.x - (d.x - b.x) * 0.2} ${c.y - (d.y - b.y) * 0.2} ${c.x} ${c.y}`;
  }
  return `${path}L100 ${points[9].y}`;
}

function startPlayer(part: HTMLElement) {
  const button = $<HTMLButtonElement>("[data-play]", part)!;
  const [bar, volume] = [$<HTMLInputElement>("[data-seek]", part)!, $<HTMLInputElement>("[data-volume]", part)!];
  const [title, mood, now, ring] = [$("[data-title]", part)!, $("[data-mood]", part)!, $("[data-now]", part)!, $<HTMLCanvasElement>("[data-ring]", part)!];
  const dive = $<HTMLButtonElement>("[data-dive]", part)!;
  let index = 2;
  let loudness = 70;
  let isMuted = false;
  let hasPlayed = false;
  let frame = 0;
  let size = 0;
  const wave = new Uint8Array(1024);
  const ctx = ring.getContext("2d");

  const choose = (to: number) => {
    index = (to + STATIONS.length) % STATIONS.length;
    const station = STATIONS[index];
    sound.world = station.id;
    part.dataset.world = station.id;
    mood.textContent = `In the mood of ${station.name}`;
    part.dataset.wall = mhzOf(station).toFixed(0);
    part.dataset.paint = station.paint;
    title.textContent = `Test signal ${mhzOf(station).toFixed(1)}`;
    follow();
  };
  const tick = () => {
    frame = requestAnimationFrame(tick);
    const at = sound.position;
    if (document.activeElement !== bar || !bar.matches(":active")) bar.value = String((at / LENGTH) * 1000);
    bar.style.setProperty("--at", `${(at / LENGTH) * 100}%`);
    bar.setAttribute("aria-valuetext", `${clock(at)} of ${clock(LENGTH)}`);
    now.textContent = clock(at);
    if (!ctx || still.matches) {
      if (!sound.playing) cancelAnimationFrame(frame);
      return;
    }
    // The sound bent into a ring around the button
    size += ((sound.playing ? 1 : 0) - size) * 0.18;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = ring.clientWidth;
    if (ring.width !== w * dpr) ring.width = ring.height = w * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, w);
    if (!sound.playing && size < 0.01) return cancelAnimationFrame(frame);
    sound.analyser?.getByteTimeDomainData(wave);
    ctx.strokeStyle = getComputedStyle(root).getPropertyValue("--mood");
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 96; i++) {
      const share = i / 96;
      const sample = wave[Math.floor((1 - Math.abs(share * 2 - 1)) * 511)] / 128 - 1;
      const radius = w * (0.29 * (0.8 + 0.2 * size) + Math.tanh(sample * 2) * 0.17 * size);
      const angle = (share - 0.25) * Math.PI * 2;
      ctx.lineTo(w / 2 + Math.cos(angle) * radius, w / 2 + Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.stroke();
  };
  const toggle = () => {
    hasPlayed = true;
    if (sound.playing) sound.pause();
    else sound.play();
    button.setAttribute("aria-label", sound.playing ? "Pause" : "Play");
    part.toggleAttribute("data-playing", sound.playing);
    cancelAnimationFrame(frame);
    tick();
    wall.shake(0.3);
  };
  pauseDemo = () => sound.playing && toggle();
  const setVolume = (value: number) => {
    loudness = clamp(value, 0, 100);
    isMuted = false;
    volume.value = String(loudness);
    volume.style.setProperty("--at", `${loudness}%`);
    sound.setVolume((loudness / 100) ** 1.5);
  };
  const setDive = (under: boolean) => {
    dive.setAttribute("aria-pressed", String(under));
    sound.dive(under);
  };

  button.addEventListener("click", toggle);
  $("[data-prev]", part)!.addEventListener("click", () => choose(index - 1));
  $("[data-next]", part)!.addEventListener("click", () => choose(index + 1));
  bar.addEventListener("input", () => {
    sound.seek(Number(bar.value) / 1000);
    bar.style.setProperty("--at", `${Number(bar.value) / 10}%`);
    now.textContent = clock(sound.position);
  });
  volume.addEventListener("input", () => setVolume(Number(volume.value)));
  dive.addEventListener("click", () => setDive(dive.getAttribute("aria-pressed") !== "true"));
  sound.onEnd = () => choose(index + 1);

  // Equalizer
  const sliders = $$<HTMLInputElement>("[data-band]", part);
  const line = $<SVGPathElement>("[data-curve]", part)!;
  const presets = $$<HTMLButtonElement>("[data-preset]", part);
  const equalize = () => {
    const gains = sliders.map((slider) => Number(slider.value));
    line.setAttribute("d", curve(gains));
    gains.forEach((gain, i) => {
      sound.setBand(i, gain);
      sliders[i].setAttribute("aria-valuetext", `${gain > 0 ? "+" : ""}${gain} decibels at ${BANDS[i]} hertz`);
    });
    presets.forEach((preset) => preset.setAttribute("aria-pressed", String(PRESETS[preset.dataset.preset!].every((gain, i) => gain === gains[i]))));
  };
  sliders.forEach((slider) => slider.addEventListener("input", equalize));
  presets.forEach((preset) =>
    preset.addEventListener("click", () => {
      PRESETS[preset.dataset.preset!].forEach((gain, i) => (sliders[i].value = String(gain)));
      equalize();
    })
  );

  // The same keys as in the player. They listen while the player or its keys are on the screen.
  const isNear = () => [part, $(".keys")!].some((area) => {
    const box = area.getBoundingClientRect();
    return box.top < innerHeight * 0.8 && box.bottom > innerHeight * 0.2;
  });
  const light = (key: string, isDown: boolean) => $$(`kbd[data-key="${CSS.escape(key)}"]`).forEach((cap) => cap.toggleAttribute("data-down", isDown));
  on(document, "keydown", (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || view.hidden || !isNear()) return;
    const key = e.key.toLowerCase();
    light(key, true);
    const target = e.target as HTMLElement;
    const isField = target.matches("input");
    if (target.matches("button, a, summary") && (key === " " || key === "enter")) return;
    if (isField && (key.startsWith("arrow") || key === " ")) return;
    if (key === " " && hasPlayed) {
      e.preventDefault();
      if (!e.repeat) toggle();
    } else if (key === "n") choose(index + 1);
    else if (key === "p") choose(index - 1);
    else if (key === "d" && !e.repeat) setDive(true);
    else if (key === "h") hide(STATIONS[index].id);
    else if (key === "m") {
      isMuted = !isMuted;
      sound.setVolume(isMuted ? 0 : (loudness / 100) ** 1.5);
    } else if (hasPlayed && (key === "arrowup" || key === "arrowdown")) {
      e.preventDefault();
      setVolume(loudness + (key === "arrowup" ? 5 : -5));
    } else if (hasPlayed && (key === "arrowleft" || key === "arrowright")) sound.seek(clamp((sound.position + (key === "arrowright" ? 10 : -10)) / LENGTH));
  });
  on(document, "keyup", (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    light(key, false);
    if (key === "d") setDive(false);
  });
  on(window, "blur", () => {
    $$("kbd[data-down]").forEach((cap) => cap.removeAttribute("data-down"));
    setDive(false);
  });

  equalize();
  setVolume(loudness);
  choose(index);
  $("[data-length]", part)!.textContent = clock(LENGTH);
  leaving.push(() => {
    pauseDemo();
    setDive(false);
    cancelAnimationFrame(frame);
    pauseDemo = () => {};
    sound.onEnd = () => {};
  });
}

/** Scrolling winds the tape. */
function startTape(tape: Element) {
  const reels = $$<SVGGElement>("[data-reel]", tape);
  const [left, right] = $$<SVGCircleElement>("[data-roll]", tape);
  const wind = () => {
    const box = tape.getBoundingClientRect();
    const share = clamp((innerHeight - box.top) / (innerHeight + box.height));
    const edge = (part: number) => Math.sqrt(19 ** 2 + (40 ** 2 - 19 ** 2) * part);
    left.setAttribute("r", String(edge(1 - share)));
    right.setAttribute("r", String(edge(share)));
    if (!still.matches) reels.forEach((reel) => reel.setAttribute("transform", `rotate(${share * 900})`));
  };
  on(window, "scroll", wind, { passive: true });
  wind();
}

// ─── Small things ────────────────────────────────────────────

function startCopies() {
  $$<HTMLButtonElement>("[data-copy]").forEach((button) => {
    const label = button.textContent!;
    button.addEventListener("click", async () => {
      const source = document.getElementById(button.dataset.copy!)!;
      try {
        await navigator.clipboard.writeText(source.textContent!.trim());
        button.textContent = "Copied";
      } catch {
        getSelection()?.selectAllChildren(source);
        button.textContent = "Selected. Copy it now";
      }
      setTimeout(() => (button.textContent = label), 2000);
    });
  });
  $$<HTMLButtonElement>("[data-hide]").forEach((button) => button.addEventListener("click", () => {
    const id = button.dataset.hide!;
    hide(isWorldId(id) ? id : undefined);
  }));
}

function startPage() {
  const dial = $(".dial");
  const player = $(".player");
  const tape = $(".tape");
  if (dial) startDial(dial);
  if (player) startPlayer(player);
  if (tape) startTape(tape);
  startWorlds();
  startCopies();
  watchWords();
  fitDoors();
  void document.fonts?.ready.then(() => {
    fitDoors();
    follow();
  });
  $$("header nav a").forEach((link) => {
    if (link.getAttribute("href") === document.body.dataset.page) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  follow();
}

// ─── From page to page without a cut ─────────────────────────

const PAGE = /^(?:\.\/)?((?:index|worlds|player|download|code)\.html)?(#[\w-]+)?$/;
const pages = new Map<string, Promise<Document>>();
let current = document.body.dataset.page!;

function load(page: string) {
  let found = pages.get(page);
  if (!found) {
    const inside = $<HTMLTemplateElement>(`template[data-file="${page}"]`);
    found = (inside
      ? Promise.resolve(inside.innerHTML)
      : fetch(page).then((answer) => {
          if (!answer.ok) throw new Error(String(answer.status));
          return answer.text();
        })
    ).then((html) => new DOMParser().parseFromString(html, "text/html"));
    pages.set(page, found);
    found.catch(() => pages.delete(page));
  }
  return found;
}
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
let trip = 0;

/** Seven strips that shut the picture between two pages */
const cut = still.matches ? null : Object.assign(document.createElement("div"), { id: "cut", ariaHidden: "true" });
if (cut) {
  cut.append(...[9, 17, 6, 22, 12, 20, 14].map((size, i) => {
    const strip = document.createElement("i");
    strip.style.cssText = `flex:${size};--wait:${[90, 0, 150, 50, 120, 20, 70][i]}ms;--from:${i % 2 ? "0%" : "100%"}`;
    return strip;
  }));
  document.body.append(cut);
}

function land(hash: string, y = 0) {
  const place = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
  if (place) place.scrollIntoView({ behavior: "instant" as ScrollBehavior });
  else scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
}

async function visit(page: string, hash = "", y = 0) {
  const mine = ++trip;
  if (page === current) return land(hash, y);
  let next: Document;
  try {
    root.classList.add("leaving");
    view.signal = 0;
    apply();
    cut?.classList.add("shut");
    [next] = await Promise.all([load(page), wait(still.matches ? 0 : 420)]);
  } catch {
    cut?.classList.remove("shut");
    location.href = page + hash;
    return;
  }
  if (mine !== trip) return;
  leaving.splice(first).forEach((stop) => stop());
  current = page;
  document.title = next.title;
  document.body.dataset.page = page;
  $("main")!.replaceWith(next.querySelector("main")!);
  $(".band")?.remove();
  const band = next.querySelector(".band");
  if (band) $("main")!.after(band);
  delete root.dataset.at;
  startPage();
  land(hash, y);
  view.signal = 1;
  follow();
  root.classList.remove("leaving");
  cut?.classList.remove("shut");
  const heading = $("main h1");
  if (heading && !hash) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

document.addEventListener("click", (e) => {
  const link = (e.target as Element).closest?.("a");
  if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target || link.hasAttribute("download")) return;
  const match = PAGE.exec(link.getAttribute("href") ?? "-");
  if (!match) return;
  const [, page = match[2] ? current : "index.html", hash = ""] = match;
  e.preventDefault();
  if (window.ONE_FILE) {
    const to = `#to-${page.replace(".html", "")}${hash ? `-at-${hash.slice(1)}` : ""}`;
    try {
      if (location.hash !== to) location.hash = to;
    } catch {
      // The page still changes, only without the back button
    }
    void visit(page, hash);
    return;
  }
  history.replaceState({ y: scrollY }, "");
  history.pushState({ y: 0 }, "", (page === "index.html" ? "./" : page) + hash);
  void visit(page, hash);
});
for (const name of ["pointerover", "focusin"])
  document.addEventListener(name, (e) => {
    const match = PAGE.exec((e.target as Element).closest?.("a")?.getAttribute("href") ?? "-");
    if (match?.[1]) load(match[1]).catch(() => {});
  });
const pageAt = (path: string) => path.split("/").pop() || "index.html";
if (window.ONE_FILE) {
  const go = () => {
    const [, page = "index", place] = /^#to-(\w+?)(?:-at-([\w-]+))?$/.exec(location.hash) ?? [];
    void visit(`${page}.html`, place ? `#${place}` : "");
  };
  addEventListener("hashchange", go);
  if (location.hash.startsWith("#to-")) setTimeout(go);
} else {
  addEventListener("popstate", (e) => void visit(pageAt(location.pathname), location.hash, e.state?.y ?? 0));
}

const first = leaving.length;
root.classList.add("js");
if (!still.matches) followTilt();
startWorld();
if (scene) view.signal = 0;
startPage();
view.signal = still.matches ? 1 : 0;
apply();
setTimeout(() => {
  view.signal = 1;
  follow();
}, 650);
