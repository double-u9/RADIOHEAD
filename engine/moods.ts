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
export const STATIONS: { id: WorldId; name: string; year: number }[] = [
  { id: "pablo-honey", name: "Pablo Honey", year: 1993 },
  { id: "the-bends", name: "The Bends", year: 1995 },
  { id: "ok-computer", name: "OK Computer", year: 1997 },
  { id: "kid-a", name: "Kid A", year: 2000 },
  { id: "amnesiac", name: "Amnesiac", year: 2001 },
  { id: "hail-to-the-thief", name: "Hail to the Thief", year: 2003 },
  { id: "in-rainbows", name: "In Rainbows", year: 2007 },
  { id: "king-of-limbs", name: "The King of Limbs", year: 2011 },
  { id: "moon-shaped-pool", name: "A Moon Shaped Pool", year: 2016 },
];
export const mhzOf = (station: { year: number }) => station.year - 1900;
