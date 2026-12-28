import { getImageProps } from "next/image";
import { members } from "@/data/members";
import type { WorldId } from "./formations";
import type { Figure, Pose } from "./portraits";

/** Something on the page that the particles can take the exact shape of. */
export interface FigureSource {
  /** Its colours come from here */
  world: WorldId;
  /** What probably comes next, to have it ready */
  near: string[];
  load: () => Promise<Figure | null>;
}

const SMALL_WIDTH = 260;
/** Text needs sharper edges than a face, but not every pixel of a big screen */
const TEXT_WIDTH = 900;

/** Reads how bright each part of a photo is. A small copy of it is enough. */
async function loadPhoto(src: string, pose: Pose): Promise<Figure> {
  const image = new Image();
  image.src = getImageProps({ src, alt: "", width: 192, height: 192 }).props.src;
  await image.decode();
  const width = SMALL_WIDTH;
  const height = Math.round((width * image.naturalHeight) / image.naturalWidth);
  return { ...read(width, height, (ctx) => ctx.drawImage(image, 0, 0, width, height)), pose };
}

function read(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): Figure {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  draw(ctx);
  const { data } = ctx.getImageData(0, 0, width, height);
  const light = new Float32Array(width * height);
  for (let i = 0; i < light.length; i++) {
    const [r, g, b, a] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];
    light[i] = ((r * 0.3 + g * 0.59 + b * 0.11) / 255) * (a / 255);
  }
  return { width, height, light };
}

/** Draws an element's text where it stands on the stage, letter by letter as the browser set it. */
export async function readText(element: HTMLElement, stage: HTMLElement): Promise<Figure | null> {
  const style = getComputedStyle(element);
  const font = (size: number) => `${style.fontWeight} ${size}px ${style.fontFamily}`;
  await document.fonts?.load(font(100), element.textContent ?? "").catch(() => null);
  const frame = stage.getBoundingClientRect();
  const canvas = document.querySelector<HTMLCanvasElement>("canvas[data-world]");
  if (!element.isConnected || !frame.width || !canvas) return null;
  const scale = Math.min(1, TEXT_WIDTH / canvas.clientWidth);
  const width = Math.round(canvas.clientWidth * scale);
  const height = Math.round(canvas.clientHeight * scale);
  const figure = read(width, height, (ctx) => {
    ctx.scale(scale, scale);
    ctx.fillStyle = "#fff";
    ctx.font = font(parseFloat(style.fontSize));
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent ?? "";
      for (let i = 0; i < text.length; i++) {
        range.setStart(walker.currentNode, i);
        range.setEnd(walker.currentNode, i + 1);
        const rect = range.getBoundingClientRect();
        const ascent = ctx.measureText(text[i]).fontBoundingBoxAscent;
        ctx.fillText(text[i], rect.left - frame.left, rect.top - frame.top + ascent);
      }
    }
  });
  return { ...figure, isText: true };
}

const sources = new Map<string, FigureSource>(
  members.map(({ id, world, image, pose }, i) => [
    id,
    {
      world,
      near: [members[i + 1]?.id, members[i - 1]?.id].filter(Boolean),
      load: () => loadPhoto(image, pose).catch(() => null),
    },
  ])
);

export const figureOf = (id: string) => sources.get(id);
export const addFigure = (id: string, source: FigureSource) => void sources.set(id, source);
