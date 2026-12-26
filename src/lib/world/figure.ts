import { getImageProps } from "next/image";
import type { Figure } from "./portraits";

/** Reads how bright each part of a photo is. A small copy of it is enough. */
export async function loadFigure(src: string): Promise<Figure> {
  const image = new Image();
  image.src = getImageProps({ src, alt: "", width: 192, height: 192 }).props.src;
  await image.decode();
  const width = 260;
  const height = Math.round((width * image.naturalHeight) / image.naturalWidth);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);
  const light = new Float32Array(width * height);
  for (let i = 0; i < light.length; i++) {
    const [r, g, b, a] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];
    light[i] = ((r * 0.3 + g * 0.59 + b * 0.11) / 255) * (a / 255);
  }
  return { width, height, light };
}
