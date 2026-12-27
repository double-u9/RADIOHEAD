/**
 * The shapes the particles take, one for each album and collection.
 *
 * A formation fills three numbers per particle besides its position:
 *   phase  0..1  how far along the shape it is. Beats and lights travel along it:
 *                up the tree, down the motorway, out from the middle of the maze.
 *   tone   0..1  which colour of the palette it takes, dark to light.
 *
 * Particles are independent of their index, so drawing only the first half of
 * them still shows the whole shape. That is how slow devices keep up.
 */

export interface Formation {
  /** x, y, z, phase */
  points: Float32Array<ArrayBuffer>;
  tones: Float32Array<ArrayBuffer>;
}

type Point = [x: number, y: number, z: number, phase: number, tone: number];
type Random = () => number;
/** Prepares a shape, then returns a function that places one particle on it. */
type Shape = (random: Random, aspect: number) => () => Point;

const TAU = Math.PI * 2;

/** Small seeded generator, so a world looks the same on every visit. */
function seeded(seed: number): Random {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Bell-shaped random number around 0, mostly within -1..1 */
const spread = (random: Random) => random() + random() + random() - 1.5;

function noise2(x: number, y: number) {
  const hash = (i: number, j: number) => {
    const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - ix, y - iy];
  const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
  const top = hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u;
  const bottom = hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u;
  return top * (1 - v) + bottom * v;
}

/** Loose dust around a shape, so it sits in a space and not in a void. */
function dust(random: Random): Point {
  const r = 0.9 + random() * 2.2;
  const a = random() * TAU;
  return [Math.cos(a) * r, (random() - 0.4) * 1.8, Math.sin(a) * r, random(), 0.25 + random() * 0.4];
}

// ─── Name and noise ──────────────────────────────────────────

/** Height of the name for its width. The page sets it, so the dust lies on the letters of the wall. */
export const nameBox = { ratio: 0.42 };

/** RADIOHEAD, in two lines that fill the screen. */
const signal: Shape = (random) => {
  const lines = ["RADIO", "HEAD"];
  const canvas = document.createElement("canvas");
  const width = 900;
  const height = Math.round(width * nameBox.ratio);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  ctx.font = "900 200px Inter, system-ui, sans-serif";
  if ("letterSpacing" in ctx) ctx.letterSpacing = "-9px";
  const boxes = lines.map((line) => {
    const box = ctx.measureText(line);
    const left = -box.actualBoundingBoxLeft;
    return { line, left, scale: width / (box.actualBoundingBoxRight - left) };
  });
  const gap = height * 0.035;
  const pull = (height - gap) / boxes.reduce((sum, box) => sum + 146 * box.scale, 0);
  let y = 0;
  for (const { line, left, scale } of boxes) {
    y += 146 * scale * pull;
    ctx.setTransform(scale, 0, 0, scale * pull, -left * scale, y);
    ctx.fillText(line, 0, 0);
    y += gap;
  }
  const { data } = ctx.getImageData(0, 0, width, height);
  const inside: number[] = [];
  for (let i = 0; i < width * height; i++) if (data[i * 4 + 3] > 128) inside.push(i);

  return () => {
    if (random() < 0.12) {
      const [x, y, z, phase, tone] = dust(random);
      return [x, y * 0.7, z * 0.6, phase, tone];
    }
    const pixel = inside[Math.floor(random() * inside.length)];
    const x = ((pixel % width) + random()) / width - 0.5;
    const y = 0.5 - (Math.floor(pixel / width) + random()) / height;
    // A few layers behind the face of the letters give them depth
    const layer = random() < 0.72 ? 0 : random();
    return [x * 2, y * 2 * (height / width), -layer * 0.32, x + 0.5, 1 - layer * 0.7];
  };
};

const noise: Shape = (random) => () => {
  const y = random();
  return [(random() - 0.5) * 5, (y - 0.5) * 3.4, (random() - 0.5) * 3, y, random()];
};

// ─── The nine albums ─────────────────────────────────────────

/** Pablo Honey: an open flower. */
const flower: Shape = (random) => {
  const layers = 4;
  return () => {
    const pick = random();
    if (pick < 0.05) return dust(random);
    if (pick < 0.24) {
      // The middle: seeds on a dome, placed like a sunflower's
      const n = Math.floor(random() * 420);
      const r = 0.3 * Math.sqrt(n / 420);
      const a = n * 2.39996;
      return [
        Math.cos(a) * r + spread(random) * 0.006,
        0.2 - r * r * 1.1 + spread(random) * 0.008,
        Math.sin(a) * r + spread(random) * 0.006,
        r * 0.7,
        0.15 + random() * 0.4,
      ];
    }
    const layer = Math.floor(random() * layers);
    const petals = 9 + layer * 2;
    const petal = Math.floor(random() * petals);
    const along = Math.sqrt(random());
    // Most particles sit near the edge, so each petal reads as a petal
    const side = Math.sign(random() - 0.5) * Math.pow(random(), 0.45);
    const width = Math.sin(Math.pow(along, 0.8) * Math.PI) * (0.16 + layer * 0.035);
    const length = 0.55 + layer * 0.24;
    const r = 0.24 + along * length;
    const a = ((petal + layer * 0.5) / petals) * TAU + (side * width) / r;
    const lift = (0.55 - layer * 0.17) * along * along - Math.abs(side) * width * 0.35;
    return [Math.cos(a) * r, lift, Math.sin(a) * r, 0.2 + along * 0.8, 0.45 + along * 0.5];
  };
};

/** The Bends: a rib cage that breathes, for My Iron Lung. */
const ribs: Shape = (random) => () => {
  const pick = random();
  if (pick < 0.05) return dust(random);
  if (pick < 0.17) {
    // Spine
    const t = random();
    const bead = Math.pow(Math.abs(Math.sin(t * Math.PI * 16)), 0.6);
    const a = random() * TAU;
    const r = 0.02 + bead * 0.05;
    const y = 0.98 - t * 2.05;
    return [Math.cos(a) * r, y, -0.36 - Math.sin(t * Math.PI) * 0.08 + Math.sin(a) * r, t, 0.5 + bead * 0.4];
  }
  if (pick < 0.22) {
    // Breastbone
    const t = random();
    return [spread(random) * 0.045, 0.52 - t * 0.72, 0.4 + t * 0.07, 0.95, 0.9];
  }
  const rib = Math.floor(random() * 10);
  const down = rib / 9;
  const side = random() < 0.5 ? -1 : 1;
  const reach = rib > 7 ? 0.62 : rib > 5 ? 0.88 : 1; // the lowest ribs float
  const t = random();
  const a = t * Math.PI * reach;
  const width = 0.3 + 0.42 * Math.pow(Math.sin((0.16 + down * 0.6) * Math.PI), 0.8);
  // Out of the spine, down around the side, and up again to the breastbone
  const y = 0.86 - down * 1.2 - 0.42 * Math.sin(a * 0.72) + (t > 0.7 ? (t - 0.7) * down * 0.8 : 0);
  const around = random() * TAU;
  const thick = 0.017;
  return [
    side * Math.sin(a) * width + Math.cos(around) * thick * 0.6,
    y + Math.sin(around) * thick * 1.6,
    -Math.cos(a) * 0.4 + Math.cos(around) * thick * 0.6,
    t,
    0.35 + (Math.sin(around) * 0.5 + 0.5) * 0.6,
  ];
};

/** OK Computer: a motorway junction, with the traffic as light. */
const motorway: Shape = (random) => {
  const lane = () => (Math.floor(random() * 4) - 1.5) * 0.045 + spread(random) * 0.005;
  const long = 2.6;
  return () => {
    const pick = random();
    const t = random();
    const offset = lane();
    // Each lane starts its traffic at a different place
    const phase = (shift: number) => (t + Math.abs(Math.sin(offset * 90 + shift) * 7)) % 1;
    const bright = 0.1 + random() * 0.9;
    if (pick < 0.04) return dust(random);
    if (pick < 0.3) {
      const x = (t - 0.5) * 2 * long;
      const way = random() < 0.5 ? -1 : 1;
      return [x, 0, way * 0.14 + offset, way > 0 ? phase(1) : 1 - phase(1), bright];
    }
    if (pick < 0.56) {
      const z = (t - 0.5) * 2 * long;
      const way = random() < 0.5 ? -1 : 1;
      const bridge = 0.26 * Math.exp(-z * z * 1.1);
      return [way * 0.14 + offset, bridge, z, way > 0 ? phase(2) : 1 - phase(2), bright];
    }
    const quarter = Math.floor(random() * 4);
    const [sx, sz] = [quarter & 1 ? 1 : -1, quarter & 2 ? 1 : -1];
    if (pick < 0.76) {
      // Loops of the clover leaf
      const a = t * TAU * 0.75 + Math.PI * 0.75;
      const r = 0.36 + offset * 0.6;
      return [
        sx * (0.64 + Math.cos(a + Math.PI / 4) * r),
        0.26 * (1 - t) * 0.8,
        sz * (0.64 + Math.sin(a + Math.PI / 4) * r),
        phase(3 + quarter),
        bright,
      ];
    }
    if (pick < 0.93) {
      // Slip roads that cut the corner
      const curve = t * 2 - 1;
      const bend = Math.sqrt(curve * curve + 0.12);
      const u = 0.36 + (bend + curve) * 1.0 + offset * 0.5;
      const v = 0.36 + (bend - curve) * 1.0 + offset * 0.5;
      return [sx * u, 0.07 * Math.sin(t * Math.PI), sz * v, phase(8 + quarter), bright];
    }
    // The ground: lamps and fields
    const [x, z] = [(random() - 0.5) * 5, (random() - 0.5) * 5];
    return [Math.round(x * 5) / 5, -0.05 + (random() < 0.3 ? random() * 0.1 : 0), Math.round(z * 5) / 5, random(), 0.2];
  };
};

/** Kid A: ice mountains, range behind range. */
const mountains: Shape = (random) => {
  const ranges = Array.from({ length: 11 }, (_, i) => {
    const back = i / 10;
    const peaks = Array.from({ length: 9 }, () => ({
      x: (random() - 0.5) * 5.4,
      h: (0.3 + Math.pow(random(), 1.6) * 0.95) * (0.45 + back * 0.75),
      left: 0.75 + random() * 1.1,
      right: 0.75 + random() * 1.1,
    }));
    return { z: 1 - back * 2.7, peaks };
  });
  const ridge = (range: number, x: number) => {
    let top = 0;
    for (const { x: at, h, left, right } of ranges[range].peaks) {
      top = Math.max(top, h * (1 - Math.abs(x - at) * (x < at ? left : right) * (1.1 / (h + 0.3))));
    }
    // Broken rock along the line
    return top + (noise2(x * 9, range * 7.7) - 0.5) * 0.09 + (noise2(x * 31, range * 3.1) - 0.5) * 0.035;
  };
  return () => {
    if (random() < 0.05) {
      // Snow in the air
      return [(random() - 0.5) * 5, random() * 1.8 - 0.5, (random() - 0.5) * 3, random(), 0.9];
    }
    const range = Math.floor(Math.sqrt(random()) * ranges.length);
    const x = (random() - 0.5) * 5.4;
    const top = ridge(range, x);
    // Dense on the ridge, thinning out down the slope, in streaks like snow in gullies
    const streak = noise2(x * 16, range * 5.3);
    const down = random() < 0.26 ? random() * 0.014 : Math.pow(random(), 1.35) * top * (0.2 + streak);
    const y = Math.max(0, top - down);
    return [
      x + down * (streak - 0.5) * 0.5,
      y - 0.62,
      ranges[range].z + down * 0.35,
      clamp(y / 1.4),
      clamp(1 - down * 1.9 - random() * 0.25),
    ];
  };
};

/** Amnesiac: the Minotaur's labyrinth. */
const labyrinth: Shape = (random) => {
  const size = 15;
  const middle = Math.floor(size / 2);
  // Bit 1: open to the right. Bit 2: open downwards.
  const open = new Uint8Array(size * size);
  const steps = new Int16Array(size * size).fill(-1);
  const stack = [middle * size + middle];
  steps[stack[0]] = 0;
  let longest = 1;
  while (stack.length) {
    const cell = stack[stack.length - 1];
    const [cx, cy] = [cell % size, Math.floor(cell / size)];
    const ways = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].filter(([dx, dy]) => {
      const [nx, ny] = [cx + dx, cy + dy];
      return nx >= 0 && ny >= 0 && nx < size && ny < size && steps[ny * size + nx] < 0;
    });
    if (!ways.length) {
      stack.pop();
      continue;
    }
    const [dx, dy] = ways[Math.floor(random() * ways.length)];
    const next = (cy + dy) * size + cx + dx;
    if (dx) open[dx > 0 ? cell : next] |= 1;
    else open[dy > 0 ? cell : next] |= 2;
    steps[next] = steps[cell] + 1;
    longest = Math.max(longest, steps[next]);
    stack.push(next);
  }

  const walls: { x: number; y: number; along: boolean; phase: number }[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const phase = steps[y * size + x] / longest;
      if (!(open[y * size + x] & 1) && x < size - 1) walls.push({ x: x + 1, y, along: false, phase });
      if (!(open[y * size + x] & 2) && y < size - 1) walls.push({ x, y: y + 1, along: true, phase });
      if (y === 0) walls.push({ x, y, along: true, phase });
      if (y === size - 1 && x !== middle) walls.push({ x, y: size, along: true, phase });
      if (x === 0) walls.push({ x, y, along: false, phase });
      if (x === size - 1) walls.push({ x: size, y, along: false, phase });
    }
  }
  const scale = 2.5 / size;
  return () => {
    const pick = random();
    if (pick < 0.05) return dust(random);
    if (pick < 0.2) {
      // The floor, lit by whoever walks it
      const [x, y] = [random() * size, random() * size];
      const phase = steps[Math.floor(y) * size + Math.floor(x)] / longest;
      return [(x - size / 2) * scale, 0, (y - size / 2) * scale, phase, 0.3];
    }
    const wall = walls[Math.floor(random() * walls.length)];
    const t = random();
    const top = random() < 0.45;
    const x = (wall.x + (wall.along ? t : 0) - size / 2) * scale;
    const z = (wall.y + (wall.along ? 0 : t) - size / 2) * scale;
    const h = top ? 1 : random();
    return [x + spread(random) * 0.006, h * 0.17, z + spread(random) * 0.006, wall.phase, 0.3 + h * 0.6];
  };
};

/** Hail to the Thief: a city of blocks, like the painted map. */
const city: Shape = (random) => {
  const blocks: { x: number; z: number; w: number; d: number; h: number; tone: number; phase: number }[] = [];
  const split = (x: number, z: number, w: number, d: number, depth: number) => {
    if (depth <= 0 || (depth < 3 && random() < 0.16)) {
      const gap = 0.024;
      const far = Math.hypot(x + w / 2, z + d / 2);
      blocks.push({
        x: x + gap,
        z: z + gap,
        w: Math.max(0.02, w - gap * 2),
        d: Math.max(0.02, d - gap * 2),
        h: 0.05 + Math.pow(random(), 2.4) * 0.75 * Math.exp(-far * 0.55),
        tone: random(),
        phase: random(),
      });
      return;
    }
    const cut = 0.36 + random() * 0.28;
    if (w > d) {
      split(x, z, w * cut, d, depth - 1);
      split(x + w * cut, z, w * (1 - cut), d, depth - 1);
    } else {
      split(x, z, w, d * cut, depth - 1);
      split(x, z + d * cut, w, d * (1 - cut), depth - 1);
    }
  };
  split(-1.7, -1.7, 3.4, 3.4, 8);
  // Bigger blocks get more particles, so they all look equally solid
  const totals: number[] = [];
  let total = 0;
  for (const b of blocks) totals.push((total += b.w * b.d + (b.w + b.d) * b.h + 0.015));
  return () => {
    if (random() < 0.03) return dust(random);
    const target = random() * total;
    let [low, high] = [0, blocks.length - 1];
    while (low < high) {
      const mid = (low + high) >> 1;
      if (totals[mid] < target) low = mid + 1;
      else high = mid;
    }
    const b = blocks[low];
    let [u, v, h] = [random(), random(), 1];
    const edge = random();
    if (edge < 0.8) {
      // Snap to a side: outlines of roofs and walls
      if (random() < 0.5) u = Math.round(u);
      else v = Math.round(v);
      if (random() < 0.35) h = random();
    }
    const x = b.x + u * b.w;
    const z = b.z + v * b.d;
    const curve = -0.09 * (x * x + z * z);
    return [x, curve + h * b.h, z, b.phase, clamp(b.tone + (h - 1) * 0.25)];
  };
};

/** In Rainbows: seven arcs of paint, still wet. */
const rainbow: Shape = (random) => () => {
  if (random() < 0.05) return dust(random);
  const band = Math.floor(random() * 7);
  const t = random();
  const a = t * Math.PI * 1.1 - Math.PI * 0.05;
  const splash = Math.pow(random(), 7);
  const r = 0.62 + band * 0.1 + spread(random) * 0.03 + splash * (random() - 0.35) * 1.1;
  const wobble = noise2(t * 9 + band * 3, band * 5.1) - 0.5;
  // Paint runs down from the arcs
  const drip = random() < 0.13 ? Math.pow(random(), 2) * 0.75 * noise2(Math.round(t * 60), band) : 0;
  return [
    Math.cos(a) * (r + wobble * 0.07),
    Math.sin(a) * (r + wobble * 0.07) - 0.55 - drip,
    wobble * 0.35 + spread(random) * 0.1 + splash * spread(random) * 0.9,
    t,
    clamp((band + 0.5) / 7 + spread(random) * 0.03),
  ];
};

/** The King of Limbs: an old oak, roots and all. */
const tree: Shape = (random) => {
  type Limb = { from: number[]; to: number[]; r0: number; r1: number; p0: number; p1: number; bend: number[] };
  const limbs: Limb[] = [];
  const tips: { at: number[]; phase: number }[] = [];
  const grow = (from: number[], yaw: number, pitch: number, length: number, r: number, depth: number, p: number) => {
    const to = [
      from[0] + Math.cos(yaw) * Math.cos(pitch) * length,
      from[1] + Math.sin(pitch) * length,
      from[2] + Math.sin(yaw) * Math.cos(pitch) * length,
    ];
    const p1 = p + (1 - p) * 0.24;
    const bend = [spread(random) * length * 0.16, spread(random) * length * 0.1, spread(random) * length * 0.16];
    limbs.push({ from, to, r0: r, r1: r * 0.66, p0: p, p1, bend });
    if (depth === 0) {
      tips.push({ at: to, phase: p1 });
      return;
    }
    const children = depth > 4 ? 3 : 2 + (random() < 0.35 ? 1 : 0);
    const turn = random() * TAU;
    for (let i = 0; i < children; i++) {
      const spreadOut = 0.3 + random() * 0.34;
      grow(
        to,
        depth > 4 ? turn + (i / children) * TAU : yaw + (i - (children - 1) / 2) * 1.35 + (random() - 0.5) * 0.7,
        pitch - spreadOut * (depth > 5 ? 1.7 : depth > 4 ? 0.7 : i % 2 ? 0.7 : -0.1) + (random() - 0.3) * 0.4,
        length * (0.72 + random() * 0.14),
        r * 0.62,
        depth - 1,
        p1
      );
    }
  };
  grow([0, -0.95, 0], 0.3, 1.5, 0.62, 0.1, 6, 0.04);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + random() * 0.5;
    const reach = 0.4 + random() * 0.5;
    limbs.push({
      from: [0, -0.88, 0],
      to: [Math.cos(a) * reach, -1.05 - random() * 0.1, Math.sin(a) * reach],
      r0: 0.075,
      r1: 0.008,
      p0: 0.05,
      p1: 0,
      bend: [0, 0.07, 0],
    });
  }
  const totals: number[] = [];
  let total = 0;
  for (const { from, to, r0 } of limbs) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    totals.push((total += length * (0.022 + r0)));
  }
  return () => {
    const pick = random();
    if (pick < 0.05) return dust(random);
    if (pick < 0.33) {
      const { at, phase } = tips[Math.floor(random() * tips.length)];
      const r = 0.1;
      return [
        at[0] + spread(random) * r,
        at[1] + spread(random) * r * 0.8,
        at[2] + spread(random) * r,
        phase + (1 - phase) * random(),
        0.55 + random() * 0.45,
      ];
    }
    const target = random() * total;
    let [low, high] = [0, limbs.length - 1];
    while (low < high) {
      const mid = (low + high) >> 1;
      if (totals[mid] < target) low = mid + 1;
      else high = mid;
    }
    const limb = limbs[low];
    const t = random();
    const r = limb.r0 + (limb.r1 - limb.r0) * t;
    const a = random() * TAU;
    const arc = Math.sin(t * Math.PI);
    const at = (i: number) => limb.from[i] + (limb.to[i] - limb.from[i]) * t + limb.bend[i] * arc;
    return [
      at(0) + Math.cos(a) * r,
      at(1) + spread(random) * r * 0.4,
      at(2) + Math.sin(a) * r,
      limb.p0 + (limb.p1 - limb.p0) * t,
      0.2 + t * 0.2 + limb.p0 * 0.4,
    ];
  };
};

/** A Moon Shaped Pool: a moon, and the water that holds it. */
const pool: Shape = (random) => () => {
  const pick = random();
  if (pick < 0.03) return dust(random);
  if (pick < 0.24) {
    // The moon, a thin shell with darker seas
    const v = random() * 2 - 1;
    const a = random() * TAU;
    const r = 0.36;
    const flat = Math.sqrt(1 - v * v);
    const sea = noise2(a * 1.6 + 3, v * 2.6 + 7);
    return [Math.cos(a) * flat * r, 0.62 + v * r, Math.sin(a) * flat * r, 0, clamp(0.35 + sea * 0.8)];
  }
  if (pick < 0.32) {
    // Its light on the water
    const z = Math.pow(random(), 0.8) * 1.9;
    return [spread(random) * 0.13 * (0.6 + z), -0.48, z, Math.min(1, z / 2.2), 1];
  }
  const ring = Math.floor(Math.sqrt(random()) * 46) / 46;
  const r = 0.05 + (ring + random() * random() * 0.02) * 2.2;
  const a = random() * TAU;
  return [Math.cos(a) * r, -0.5, Math.sin(a) * r, Math.min(1, r / 2.2), 0.25 + random() * 0.5];
};

// ─── The collections ─────────────────────────────────────────

/** B-sides: a cassette. */
const cassette: Shape = (random) => () => {
  const pick = random();
  if (pick < 0.08) return dust(random);
  const [w, h, d] = [1.12, 0.7, 0.09];
  const face = random() < 0.5 ? d : -d;
  if (pick < 0.34) {
    // Shell outline
    const t = random() * 4;
    const u = (t % 1) * 2 - 1;
    const [x, y] = t < 1 ? [u * w, h] : t < 2 ? [u * w, -h] : t < 3 ? [w, u * h] : [-w, u * h];
    return [x, y, random() < 0.6 ? face : (random() * 2 - 1) * d, t / 4, 0.8];
  }
  const side = random() < 0.5 ? -1 : 1;
  if (pick < 0.72) {
    // Two reels: the left one is nearly full
    const full = side < 0 ? 0.4 : 0.23;
    const wind = 0.13 + (Math.floor(random() * 24) / 24) * (full - 0.13);
    const a = random() * TAU;
    return [side * 0.45 + Math.cos(a) * wind, 0.06 + Math.sin(a) * wind, spread(random) * 0.03, a / TAU, 0.5];
  }
  if (pick < 0.84) {
    // Hubs with their teeth
    const a = (Math.floor(random() * 6) / 6) * TAU;
    const r = 0.065 + random() * 0.05;
    return [side * 0.45 + Math.cos(a) * r, 0.06 + Math.sin(a) * r, face, a / TAU, 1];
  }
  if (pick < 0.92) {
    // Label lines
    const line = Math.floor(random() * 3);
    return [(random() * 2 - 1) * 0.9, 0.6 - line * 0.06, d, random(), 0.65];
  }
  // The foot, where the tape meets the head
  const t = random() * 2 - 1;
  const edge = random() < 0.5;
  return [t * (edge ? 0.62 : 0.72), edge ? -0.44 : -0.7, face, (t + 1) / 2, 0.8];
};

/** MiniDiscs: a disc in its square shell. */
const minidisc: Shape = (random) => () => {
  const pick = random();
  if (pick < 0.07) return dust(random);
  const s = 0.86;
  const d = 0.05;
  const face = random() < 0.5 ? d : -d;
  if (pick < 0.25) {
    const t = random() * 4;
    const u = (t % 1) * 2 - 1;
    const [x, y] = t < 1 ? [u * s, s] : t < 2 ? [u * s, -s] : t < 3 ? [s, u * s] : [-s, u * s];
    return [x, y, random() < 0.6 ? face : (random() * 2 - 1) * d, t / 4, 0.75];
  }
  if (pick < 0.4) {
    // The metal shutter
    const [u, v] = [random(), random()];
    const edge = random() < 0.6;
    return [0.34 + (edge ? Math.round(u) : u) * 0.4, -0.5 + v * 1.0, d * 1.3, v, 1];
  }
  if (pick < 0.46) {
    const a = random() * TAU;
    return [Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.01, a / TAU, 1];
  }
  // Grooves
  const r = 0.2 + (Math.floor(random() * 26) / 26) * 0.58;
  const a = random() * TAU;
  // Brighter in two cones, the way light falls on a disc
  const shine = Math.pow(Math.abs(Math.cos(a - 0.7)), 6);
  return [Math.cos(a) * r, Math.sin(a) * r, 0, (r - 0.2) / 0.58, 0.25 + shine * 0.7];
};

/** Towering Above the Rest: twenty-four discs, stacked. */
const tower: Shape = (random) => {
  const discs = Array.from({ length: 24 }, (_, i) => ({
    x: spread(random) * 0.05 + Math.sin(i * 0.7) * 0.05,
    z: spread(random) * 0.05,
  }));
  return () => {
    const pick = random();
    if (pick < 0.08) return dust(random);
    const i = Math.floor(random() * 24);
    const y = -1.1 + (i / 23) * 2.3;
    const a = random() * TAU;
    const r = pick < 0.62 ? 0.5 : pick < 0.75 ? 0.09 : 0.09 + Math.sqrt(random()) * 0.41;
    const shine = Math.pow(Math.abs(Math.cos(a - i * 0.35)), 5);
    return [
      discs[i].x + Math.cos(a) * r,
      y + (pick < 0.62 ? spread(random) * 0.008 : 0),
      discs[i].z + Math.sin(a) * r,
      i / 23,
      0.35 + shine * 0.65,
    ];
  };
};

const SHAPES = {
  signal,
  static: noise,
  "pablo-honey": flower,
  "the-bends": ribs,
  "ok-computer": motorway,
  "kid-a": mountains,
  amnesiac: labyrinth,
  "hail-to-the-thief": city,
  "in-rainbows": rainbow,
  "king-of-limbs": tree,
  "moon-shaped-pool": pool,
  "b-sides": cassette,
  minidiscs: minidisc,
  towering: tower,
} satisfies Record<string, Shape>;

export type WorldId = keyof typeof SHAPES;

export const isWorldId = (id: string): id is WorldId => id in SHAPES;

export function buildFormation(id: WorldId, count: number, aspect: number): Formation {
  const place = SHAPES[id](seeded(id.length * 7919 + id.charCodeAt(0)), aspect);
  const points = new Float32Array(count * 4);
  const tones = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const [x, y, z, phase, tone] = place();
    points.set([x, y, z, phase], i * 4);
    tones[i] = tone;
  }
  return { points, tones };
}
