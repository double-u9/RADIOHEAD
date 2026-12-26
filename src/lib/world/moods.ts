import { figureOf } from "./figure";
import type { WorldId } from "./formations";
import type { SceneId } from "./scene";

/** How the interface looks and sounds while a world is on: its one colour, and what its static is made of. */
export interface Mood {
  /** At least 4.5 to 1 on black */
  accent: string;
  noise: string;
}

const RADIO: Mood = { accent: "#ff3b30", noise: "/\\|-_=+*#%:.<>01" };

const MOODS: Partial<Record<WorldId, Mood>> = {
  "pablo-honey": { accent: "#ffc52e", noise: "*+×oO0°¤.:~" },
  "the-bends": { accent: "#ff8a4a", noise: "~-_^|/\\=≈∿" },
  "ok-computer": { accent: "#9fd4ff", noise: "0101010110" },
  "kid-a": { accent: "#a9c8ff", noise: "^/\\<>vAΛ|" },
  amnesiac: { accent: "#ff5247", noise: "┼┤├┐└┴┬│─┌┘" },
  "hail-to-the-thief": { accent: "#ff6a3d", noise: "▖▗▘▝■□▪▫" },
  "in-rainbows": { accent: "#ff9d2e", noise: "0123456789X" },
  "king-of-limbs": { accent: "#c7d36b", noise: "ψYy|/\\vVT" },
  "moon-shaped-pool": { accent: "#e9e4d6", noise: "·.:°oO()~" },
  "b-sides": { accent: "#b9c8ea", noise: "[]=-_|::oo" },
  minidiscs: { accent: "#7fded2", noise: "()oO0@°¤" },
  towering: { accent: "#a8c4e8", noise: "=≡-_—–" },
};

export const moodOf = (id: SceneId): Mood => MOODS[(figureOf(id)?.world ?? id) as WorldId] ?? RADIO;
