const SETTLE_MS = 400;

export interface Pen {
  width: number;
  height: number;
  /** The text colour of the canvas, which follows the mood of the world */
  color: string;
}

/**
 * Draws a small canvas over and over while it can be seen. Size and colour are read now and
 * then instead of on every frame, because reading them makes the browser lay the page out
 * again, and a touch screen gets 30 pictures a second, which is plenty for a thin line.
 *
 * `draw` returns false when nothing moves any more. Call the returned `wake` to go on.
 */
export function liveCanvas(canvas: HTMLCanvasElement, draw: (ctx: CanvasRenderingContext2D, pen: Pen) => boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { wake() {}, stop() {} };
  const gap = window.matchMedia("(pointer: coarse)").matches ? 28 : 14;
  const pen: Pen = { width: 0, height: 0, color: "#fff" };
  let frame = 0;
  let drawnAt = 0;
  let coloredAt = -Infinity;
  let isSeen = true;

  const paint = (now: number) => {
    if (now - coloredAt > SETTLE_MS) {
      coloredAt = now;
      pen.color = getComputedStyle(canvas).color || "#fff"; // empty once the canvas is off the page
    }
    drawnAt = now;
    if (!pen.width || !pen.height) return true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, pen.width, pen.height);
    return draw(ctx, pen);
  };
  const loop = (now: number) => {
    frame = 0;
    if (!isSeen) return;
    if (now - drawnAt < gap || paint(now)) frame = requestAnimationFrame(loop);
  };
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(loop);
  };

  const sizes = new ResizeObserver(() => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    pen.width = canvas.clientWidth;
    pen.height = canvas.clientHeight;
    canvas.width = Math.round(pen.width * dpr);
    canvas.height = Math.round(pen.height * dpr);
    paint(performance.now());
    wake();
  });
  const sight = new IntersectionObserver(([entry]) => {
    isSeen = entry.isIntersecting;
    if (isSeen) wake();
  });
  sizes.observe(canvas);
  sight.observe(canvas);
  return {
    wake,
    stop() {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
    },
  };
}
