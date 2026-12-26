import type { SceneId } from "@/lib/world/scene";

/**
 * The world under a finger. While a song plays, the finger bends it, the way a touch pad
 * on stage catches a voice and throws it back. In silence, the world is an instrument in
 * the mood of its album. Places are 0..1, from the left and from the bottom.
 */
export interface Place {
  x: number;
  y: number;
}

/** Semitones from the lowest note, over the width of the screen */
const SCALES = {
  bright: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21],
  dark: [0, 3, 5, 7, 10, 12, 15, 17, 19, 22],
  floating: [0, 2, 4, 6, 7, 11, 12, 14, 18, 19],
  tense: [0, 1, 5, 7, 8, 12, 13, 17, 19, 20],
};

/** The lowest note as a MIDI number, and the scale */
const TUNINGS: Record<string, [number, keyof typeof SCALES]> = {
  "pablo-honey": [55, "bright"],
  "the-bends": [52, "bright"],
  "ok-computer": [57, "dark"],
  "kid-a": [53, "floating"],
  amnesiac: [50, "tense"],
  "hail-to-the-thief": [52, "tense"],
  "in-rainbows": [53, "bright"],
  "king-of-limbs": [50, "floating"],
  "moon-shaped-pool": [49, "dark"],
};
const DEFAULT_TUNING: [number, keyof typeof SCALES] = [52, "dark"];

/** Which note is under the finger. A new `step` is a new note. */
export function noteAt(world: SceneId, { x }: Place): { step: number; hz: number } {
  const [lowest, scale] = TUNINGS[world] ?? DEFAULT_TUNING;
  const notes = SCALES[scale];
  const step = Math.min(notes.length - 1, Math.max(0, Math.floor(x * notes.length)));
  return { step, hz: 440 * 2 ** ((lowest + notes[step] - 69) / 12) };
}

/** Time between two echoes under a finger, in seconds */
export const ECHO_SECONDS = 0.36;

export interface Note {
  /** Seconds since the finger came down */
  at: number;
  hz: number;
  /** Height of the finger */
  height: number;
}

/** How loud a phrase is each time it comes back */
const RETURNS = [0.62, 0.4, 0.24, 0.13];
const SHORTEST_ROUND = ECHO_SECONDS * 6;

/** What was played comes back by itself, each time from further away, in step with the echo. */
export function returnsOf(phrase: Note[], length: number): (Note & { level: number })[] {
  const round = Math.ceil(Math.max(SHORTEST_ROUND, length) / ECHO_SECONDS - 0.001) * ECHO_SECONDS;
  return RETURNS.flatMap((level, i) =>
    phrase.map((note) => ({ ...note, at: note.at + round * (i + 1), height: note.height * level, level }))
  );
}

export interface Bend {
  /** The band of sound that is left, in hertz */
  hz: number;
  /** How much of the song is heard directly */
  direct: number;
  /** How much of it goes into the echo */
  send: number;
  /** How much of the echo comes back each time. Close to 1, the last moment repeats itself. */
  feedback: number;
}

/** Sideways goes from the deepest sound to the highest, and up goes from the song into its echo. */
export function bendAt({ x, y }: Place): Bend {
  const up = Math.min(1, Math.max(0, y));
  return {
    hz: 180 * 2 ** (Math.min(1, Math.max(0, x)) * 5),
    direct: 1 - up * up,
    send: Math.min(1, (1 - up) * 4) * 0.8,
    feedback: 0.25 + up * 0.7,
  };
}
