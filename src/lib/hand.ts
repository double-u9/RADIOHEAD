import type { SceneId } from "./world/scene";

/**
 * Handwriting made of pen strokes, not a font: every letter is drawn again each time it is
 * written, so no two are the same, and a line can be written while it is sung.
 *
 * A letter is ten units tall and stands on y = 10. Its strokes only use M, L and Q.
 */
const LETTERS: Record<string, [width: number, ...strokes: string[]]> = {
  A: [7.2, "M0 10 L3.6 0 L7.2 10", "M1.5 6.6 L6 6.2"],
  B: [6.3, "M.6 0 L.6 10", "M.4 .3 Q5.6 -.4 5.2 2.4 Q4.9 4.6 .8 4.8 Q6.4 4.4 6.2 7.2 Q6 10.2 .4 9.9"],
  C: [6.6, "M6.4 1.6 Q4.6 -.6 2.3 .6 Q0 2 .1 5.4 Q.3 9.6 3.2 10 Q5 10.2 6.6 8.4"],
  D: [6.8, "M.6 .1 L.6 10", "M.2 .2 Q6.8 -.2 6.8 5 Q6.6 10 .4 9.9"],
  E: [5.7, "M5.4 .2 L.6 .3 L.5 9.9 L5.7 9.7", "M.6 4.9 L4.7 4.7"],
  F: [5.4, "M5.6 .1 L.6 .3 L.6 10.2", "M.6 4.9 L4.5 4.7"],
  G: [6.8, "M6.4 1.6 Q4.4 -.7 2.2 .7 Q0 2.2 .2 5.6 Q.5 9.8 3.4 10 Q6.4 10 6.6 6 L3.9 6.1"],
  H: [6.8, "M.5 0 L.6 10", "M6.4 -.1 L6.3 10.1", "M.5 5 L6.4 4.7"],
  I: [1.6, "M.8 0 L.8 10"],
  J: [4.8, "M4.4 0 L4.4 7.4 Q4.2 10.2 2 10 Q.2 9.8 .2 7.6"],
  K: [6.2, "M.6 0 L.6 10", "M5.9 .2 L.8 5.6", "M2.3 4.4 L6.3 10"],
  L: [5.2, "M.6 0 L.5 9.8 L5.3 9.6"],
  M: [8.4, "M.4 10 L1.2 0 L4.3 6.8 L7.3 0 L8.2 10"],
  N: [7, "M.5 10 L.7 0 L6.5 9.9 L6.6 0"],
  O: [7.4, "M3.9 .1 Q.2 .2 .2 5.1 Q.3 10 3.8 10 Q7.4 9.9 7.4 4.8 Q7.2 -.1 3.2 .3"],
  P: [5.8, "M.6 0 L.6 10", "M.3 .3 Q5.9 -.5 5.8 2.7 Q5.6 5.7 .7 5.6"],
  Q: [7.6, "M3.9 .1 Q.2 .2 .2 5.1 Q.3 10 3.8 10 Q7.4 9.9 7.4 4.8 Q7.2 -.1 3.2 .3", "M4.7 7.2 L7.7 10.8"],
  R: [6.4, "M.6 0 L.6 10", "M.3 .3 Q5.8 -.5 5.6 2.6 Q5.3 5.2 .8 5.2 L6.3 10"],
  S: [5.9, "M5.4 1.5 Q4 -.4 2 .4 Q-.2 1.6 1.2 3.7 Q2.4 4.7 3.9 5.3 Q6.6 6.8 5.2 8.9 Q3.2 11 .2 8.7"],
  T: [6.6, "M0 .3 L6.8 .1", "M3.4 .2 L3.3 10"],
  U: [6.8, "M.5 0 L.5 6.4 Q.7 10 3.5 10 Q6.4 9.9 6.4 6.2 L6.5 0"],
  V: [6.8, "M.1 0 L3.5 10 L6.9 0"],
  W: [9.4, "M.1 0 L2.3 10 L4.8 2.6 L7.2 10 L9.5 0"],
  X: [6.4, "M.2 0 L6.4 10", "M6.2 0 L.1 10"],
  Y: [6.4, "M.1 0 L3.4 5.2", "M6.6 0 L2.4 10.2"],
  Z: [6.3, "M.3 .3 L6.1 .2 L.2 9.8 L6.4 9.7"],
  0: [6.4, "M3.3 .1 Q.2 .3 .2 5.1 Q.3 10 3.2 10 Q6.2 9.8 6.2 4.8 Q6 -.1 2.8 .3"],
  1: [2.6, "M.1 2.1 L1.9 0 L1.9 10"],
  2: [6, "M.4 2.2 Q1.4 -.4 3.8 .2 Q6.2 1.2 5 4.2 Q3.6 6.8 .2 9.8 L6 9.6"],
  3: [5.8, "M.4 .9 Q5 -1 5.2 2.3 Q5.2 4.6 2 4.8 Q6 4.8 5.8 7.4 Q5.2 10.8 .2 9.3"],
  4: [6.2, "M4.3 10 L4.4 0 L.1 6.9 L6.2 6.7"],
  5: [5.8, "M5.4 .2 L1.2 .3 L.7 4.4 Q5.6 3.4 5.7 6.9 Q5.4 10.8 .2 9.5"],
  6: [6, "M5 .2 Q.6 2 .3 6.6 Q.5 10.2 3.2 10 Q6 9.6 5.8 7 Q5 4.4 .6 6.4"],
  7: [5.8, "M.1 .3 L5.8 .2 L2 10"],
  8: [6, "M5.2 1.6 Q3.6 -.8 1.4 .8 Q0 2.8 3 4.8 Q6.6 7 5 9.2 Q2.6 11 .6 8.8 Q-.2 6.4 3 4.8 Q5.6 3.6 5.2 1.6"],
  9: [5.8, "M5.4 3 Q4.6 5.6 2.2 5.2 Q-.4 4.2 .6 1.6 Q2.6 -.8 5.4 1.4 L4.8 10"],
  "'": [1.3, "M.9 -.4 L.4 2.2"],
  '"': [2.8, "M.7 -.4 L.4 2.2", "M2.4 -.4 L2.1 2.2"],
  ",": [1.4, "M1 9.3 Q1.1 10.8 .1 11.8"],
  ".": [1.2, "M.5 9.5 L.8 10"],
  ":": [1.2, "M.5 3.4 L.8 3.9", "M.5 8.6 L.8 9.1"],
  ";": [1.4, "M.7 3.4 L1 3.9", "M1 8.8 Q1.1 10.4 .1 11.4"],
  "!": [1.4, "M.9 0 L.6 7", "M.5 9.5 L.8 10"],
  "?": [5, "M.2 1.8 Q1.4 -.8 3.8 .3 Q6 2 3.6 4.4 Q2.4 5.4 2.4 7.2", "M2.3 9.5 L2.6 10"],
  "-": [3.6, "M.3 5.4 L3.4 5.2"],
  "(": [2.6, "M2.5 -.6 Q-1.6 5 2.4 11"],
  ")": [2.6, "M.1 -.6 Q4.2 5 .2 11"],
  "/": [4, "M3.8 -.4 L.2 10.6"],
  "+": [4.6, "M2.3 2.8 L2.3 7.6", "M.1 5.2 L4.5 5.1"],
  "&": [7, "M6.8 9.8 L1.8 2.8 Q1.4 .2 3.2 .2 Q5 .8 3.8 3 Q-.4 5.6 .4 8 Q2.6 11.6 6.6 5.6"],
};

/** The person holding the pen */
export interface Hand {
  /** How far a point lands from where it should, in units */
  shake: number;
  /** How far the letters climb or sink */
  drift: number;
  /** To the right, in units over the height of a letter */
  slant: number;
  /** Of the pen, in units */
  weight: number;
  /** Letters stand this close */
  tight: number;
}

const PLAIN: Hand = { shake: 0.28, drift: 0.35, slant: 0.4, weight: 1.35, tight: 1.8 };

/** Each album is written by someone in its own state */
const HANDS: Partial<Record<SceneId, Hand>> = {
  "pablo-honey": { shake: 0.22, drift: 0.5, slant: 0.2, weight: 1.7, tight: 1.7 },
  "the-bends": { shake: 0.3, drift: 0.3, slant: 1.2, weight: 1.45, tight: 1.8 },
  "ok-computer": { shake: 0.34, drift: 0.2, slant: 0.3, weight: 1, tight: 2 },
  "kid-a": { shake: 0.42, drift: 0.55, slant: -0.4, weight: 1.15, tight: 1.9 },
  amnesiac: { shake: 0.4, drift: 0.3, slant: 0, weight: 1.55, tight: 1.6 },
  "hail-to-the-thief": { shake: 0.16, drift: 0.12, slant: 0, weight: 2, tight: 1.9 },
  "in-rainbows": { shake: 0.24, drift: 0.7, slant: 0.5, weight: 1.6, tight: 1.8 },
  "king-of-limbs": { shake: 0.4, drift: 0.65, slant: 0.9, weight: 1.05, tight: 1.9 },
  "moon-shaped-pool": { shake: 0.3, drift: 0.45, slant: 1.5, weight: 1.1, tight: 2 },
};

export const handOf = (world: SceneId): Hand => HANDS[world] ?? PLAIN;

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[‘’`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐‑–—]/g, "-")
    .replace(/…/g, "...")
    .toUpperCase();

/** Whether every letter of it is in this alphabet */
export const canWrite = (text: string): boolean => [...plain(text)].every((c) => /\s/.test(c) || c in LETTERS);

export interface Stroke {
  d: string;
  /** Where in the line the pen starts it, from 0 to 1 */
  from: number;
  /** How much of the line it takes, from 0 to 1 */
  share: number;
}

export interface Word {
  width: number;
  strokes: Stroke[];
}

/** The same line is always written the same way */
function chance(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

const round = (n: number) => Math.round(n * 100) / 100;

export function write(text: string, hand: Hand): Word[] {
  const random = chance(text);
  const near = (reach: number) => (random() - 0.5) * 2 * reach;
  let written = 0;
  const words = plain(text)
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      let x = 0;
      const strokes = [...word].flatMap((letter) => {
        const [width, ...shapes] = LETTERS[letter];
        const size = 1 + near(0.07);
        const rise = near(hand.drift);
        const left = x;
        x += width * size + hand.tight;
        const put = (px: number, py: number) => ({
          x: left + px * size + ((10 - py) / 10) * hand.slant + near(hand.shake),
          y: 10 + (py - 10) * size + rise + near(hand.shake),
        });
        return shapes.map((shape) => {
          let at = { x: 0, y: 0 };
          let length = 0.6;
          const d = [...shape.matchAll(/([MLQ])([^MLQ]+)/g)].map(([, command, numbers]) => {
            const n = numbers.trim().split(/\s+/).map(Number);
            const end = put(n[n.length - 2], n[n.length - 1]);
            const reach = Math.hypot(end.x - at.x, end.y - at.y);
            // Nobody draws a straight line
            const bend =
              command === "Q"
                ? put(n[0], n[1])
                : { x: (at.x + end.x) / 2 + near(reach * 0.035), y: (at.y + end.y) / 2 + near(reach * 0.035) };
            at = end;
            if (command === "M") return `M${round(end.x)} ${round(end.y)}`;
            length += command === "Q" ? reach * 1.2 : reach;
            return `Q${round(bend.x)} ${round(bend.y)} ${round(end.x)} ${round(end.y)}`;
          });
          const stroke = { d: d.join(""), from: written, share: length };
          written += length;
          return stroke;
        });
      });
      return { width: round(x - hand.tight), strokes };
    });
  for (const { strokes } of words) {
    for (const stroke of strokes) {
      stroke.from /= written;
      stroke.share /= written;
    }
  }
  return words;
}
