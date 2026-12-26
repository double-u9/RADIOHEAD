import type { WorldId } from "@/lib/world/formations";

export interface Member {
  id: string;
  /** Each one plays in front of a world that suits them */
  world: WorldId;
  name: string;
  role: string;
  birthDate: string;
  bio: string;
  signature: string;
  image: string;
  /** The photo is wider than it is high. An upright phone shows the middle of it, as large as the others. */
  isLandscape?: boolean;
  /** A performance from the band's own YouTube channel, or From The Basement's */
  live: { video: string; title: string };
}

export const members: Member[] = [
  {
    id: "thom-yorke",
    world: "moon-shaped-pool",
    name: "Thom Yorke",
    role: "Lead Vocalist, Keyboards, Guitars",
    birthDate: "October 7, 1968",
    bio: "The emotional and thematic core of Radiohead, Yorke's ethereal falsetto and cryptic lyricism define the band's signature sound. His constant push towards electronic experimentation continues to shape modern music.",
    signature: "Ethereal Falsetto & Electronics",
    image: "/shadow/Thom Yorke.png",
    live: { video: "JAhywJkalUE", title: "Lotus Flower, From the Basement" },
  },
  {
    id: "jonny-greenwood",
    world: "in-rainbows",
    name: "Jonny Greenwood",
    role: "Lead Guitar, Keyboards, Orchestral",
    birthDate: "November 5, 1971",
    bio: "A multi-instrumental virtuoso and classically trained composer. Greenwood's aggressive guitar playing in the 90s paved the way for his breathtaking orchestral arrangements in their later work.",
    signature: "Aggressive Guitar & Orchestration",
    image: "/shadow/Jonny Greenwood.png",
    live: { video: "lcmbLpCXUGk", title: "Pyramid Song, Paris 2001" },
  },
  {
    id: "ed-obrien",
    world: "the-bends",
    name: "Ed O'Brien",
    role: "Guitars, Backing Vocals, Effects",
    birthDate: "April 15, 1968",
    bio: "The architect of Radiohead's ambient textures. O'Brien uses his guitar not just as an instrument, but as a textural tool to create vast, atmospheric soundscapes and immersive effects.",
    signature: "Ambient Textures & Atmospheric Effects",
    image: "/shadow/Ed O'Brien.png",
    live: { video: "pcEJyvv6_kc", title: "Weird Fishes, From the Basement" },
  },
  {
    id: "colin-greenwood",
    world: "amnesiac",
    name: "Colin Greenwood",
    role: "Bass Guitar",
    birthDate: "June 26, 1969",
    bio: "The rhythmic anchor of Radiohead. His melodic, deep-pocket basslines provide the soulful foundation upon which the band builds its most complex sonic architectures.",
    signature: "Melodic & Deep-pocket Basslines",
    image: "/shadow/Colin Greenwood.png",
    live: { video: "0bYDeZpIZvk", title: "Where I End and You Begin, From the Basement" },
  },
  {
    id: "philip-selway",
    world: "king-of-limbs",
    name: "Philip Selway",
    role: "Drums, Percussion",
    birthDate: "May 23, 1967",
    bio: "Blending human precision with mechanical complexities, Selway's drumming bridges the gap between organic rock and electronic IDM, serving as the heartbeat of the band's evolving rhythm.",
    signature: "Precise & IDM-influenced Rhythms",
    image: "/shadow/Philip Selway drums.png",
    isLandscape: true,
    live: { video: "i9rN9eY2hRc", title: "Reckoner, From the Basement" },
  },
];
