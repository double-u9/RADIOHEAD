import type { WorldId } from "./formations";

/** The one colour of the page while a world is on, and what its static is made of. */
export const MOODS: Record<string, { accent: string; noise: string }> = {
  signal: { accent: "#ff3b30", noise: "/\\|-_=+*#%:.<>01" },
  "pablo-honey": { accent: "#ffc52e", noise: "*+×oO0°¤.:~" },
  "the-bends": { accent: "#ff8a4a", noise: "~-_^|/\\=≈" },
  "ok-computer": { accent: "#9fd4ff", noise: "0101010110" },
  "kid-a": { accent: "#a9c8ff", noise: "^/\\<>vAV|" },
  amnesiac: { accent: "#ff5247", noise: "+|-_=[]HLT" },
  "hail-to-the-thief": { accent: "#ff6a3d", noise: "#=[]|:HI" },
  "in-rainbows": { accent: "#ff9d2e", noise: "0123456789X" },
  "king-of-limbs": { accent: "#c7d36b", noise: "Yy|/\\vVT" },
  "moon-shaped-pool": { accent: "#e9e4d6", noise: "·.:°oO()~" },
  "b-sides": { accent: "#b9c8ea", noise: "[]=-_|::oo" },
  minidiscs: { accent: "#7fded2", noise: "()oO0@°¤" },
  towering: { accent: "#a8c4e8", noise: "=≡-_—–" },
};
export const moodOf = (id: string) => MOODS[id] ?? MOODS.signal;

/** Every album broadcasts on its year: 1997 is 97.0 MHz. */
export interface Station {
  id: WorldId;
  name: string;
  year: number;
  /** Its name on the wall, on a wide screen and on a tall one, and the paint for it */
  wall: string;
  tall: string;
  paint: string;
}
export const STATIONS: Station[] = [
  { id: "pablo-honey", name: "Pablo Honey", year: 1993, wall: "PABLO/HONEY", tall: "PABLO/HONEY", paint: "#a30f4f" },
  { id: "the-bends", name: "The Bends", year: 1995, wall: "THE/BENDS", tall: "THE/BENDS", paint: "#1238c4" },
  { id: "ok-computer", name: "OK Computer", year: 1997, wall: "OK/COMPUTER", tall: "OK/COM/PUTER", paint: "#c4161c" },
  { id: "kid-a", name: "Kid A", year: 2000, wall: "KID A", tall: "KID/A", paint: "#d4200f" },
  { id: "amnesiac", name: "Amnesiac", year: 2001, wall: "AMNE/SIAC", tall: "AMN/ESI/AC", paint: "#5c4a3a" },
  { id: "hail-to-the-thief", name: "Hail to the Thief", year: 2003, wall: "HAIL TO/THE THIEF", tall: "HAIL/TO THE/THIEF", paint: "#0c6b4a" },
  { id: "in-rainbows", name: "In Rainbows", year: 2007, wall: "IN RAIN/BOWS", tall: "IN/RAIN/BOWS", paint: "#4a22c9" },
  { id: "king-of-limbs", name: "The King of Limbs", year: 2011, wall: "THE KING/OF LIMBS", tall: "THE/KING/OF/LIMBS", paint: "#8a1f12" },
  { id: "moon-shaped-pool", name: "A Moon Shaped Pool", year: 2016, wall: "A MOON/SHAPED POOL", tall: "A MOON/SHAPED/POOL", paint: "#0d5f63" },
];
/** Where the dial of this site begins */
export const START: Station = { id: "signal", name: "Fan player", year: 1988, wall: "RADIO/HEAD", tall: "RADIO/HEAD", paint: "#d81e14" };
export const mhzOf = (station: { year: number }) => station.year - 1900;
