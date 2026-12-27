/**
 * The wall: words as big as the screen, behind the world.
 * It is one picture that gets cut into strips. Without a signal the strips slide
 * apart like a torn broadcast, and with sound on, the wave itself moves them.
 */
export interface Sign {
  lines: string[];
  color: string;
}
interface Room {
  top: number;
  bottom: number;
}
/** How far the letters may be pulled to fill their room */
const [LOW, HIGH] = [0.45, 2.3];
const GAP = 0.022;

export class Wall {
  /** 1 is a clean picture, 0 is nothing but noise */
  signal = 0;
  light = 1;
  /** Fills the numbers with -1..1 and says true while there is sound */
  wave: ((into: Float32Array) => boolean) | null = null;

  private ink = document.createElement("canvas");
  private ctx: CanvasRenderingContext2D | null;
  private sign: Sign | null = null;
  private next: Sign | null = null;
  private room: Room = { top: 0, bottom: 0 };
  private key = "";
  private tear = 1;
  private kick = 0;
  private frame = 0;
  private last = 0;
  private cuts: { size: number; slide: number; gone: number }[] = [];
  private cutAt = 0;
  private samples = new Float32Array(56);

  constructor(private canvas: HTMLCanvasElement, private isStill: boolean) {
    this.ctx = canvas.getContext("2d");
    if (isStill) return;
    // Now and then the picture slips, as an old set does
    const slip = () => {
      if (!document.hidden && this.sign) this.shake(0.1 + Math.random() * 0.12);
      setTimeout(slip, 2600 + Math.random() * 5200);
    };
    setTimeout(slip, 4000);
  }

  shake(amount: number) {
    if (this.isStill) return;
    this.kick = Math.max(this.kick, amount);
    this.wake();
  }

  set(sign: Sign | null, room: Room) {
    const key = sign ? `${sign.lines.join("/")} ${sign.color} ${Math.round(room.top)} ${Math.round(room.bottom)} ${innerWidth}x${innerHeight}` : "";
    if (key !== this.key) {
      const isSame = sign && this.sign && sign.lines.join() === this.sign.lines.join();
      this.key = key;
      this.room = room;
      if (this.isStill || isSame || !this.sign || this.tear > 0.8) {
        this.sign = sign;
        this.next = null;
        this.paint();
      } else this.next = sign ?? { lines: [], color: "#000" };
    }
    this.wake();
  }

  private wake() {
    if (this.isStill) return this.draw();
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.step);
  }

  private step = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.next && this.tear > 0.86) {
      this.sign = this.next.lines.length ? this.next : null;
      this.next = null;
      this.paint();
    }
    const goal = this.next ? 1 : 1 - this.signal;
    this.tear += (goal - this.tear) * (1 - Math.exp(-dt * (goal > this.tear ? 15 : 6)));
    if (Math.abs(goal - this.tear) < 0.004) this.tear = goal;
    this.kick = this.kick < 0.01 ? 0 : this.kick * Math.exp(-dt * 7);
    const isLoud = !!this.sign && !!this.wave?.(this.samples);
    this.draw(now, isLoud);
    const isMoving = isLoud || !!this.next || this.kick > 0 || this.tear !== goal || (this.tear > 0.02 && this.tear < 0.98);
    this.frame = isMoving ? requestAnimationFrame(this.step) : 0;
  };

  /** The letters, drawn once for each sign and size of the screen */
  private paint() {
    const { ink, sign, room, canvas } = this;
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    canvas.width = ink.width = Math.round(w * dpr);
    canvas.height = ink.height = Math.round(h * dpr);
    const ctx = ink.getContext("2d");
    if (!ctx || !sign?.lines.length) return;
    ctx.fillStyle = sign.color;
    ctx.font = "900 200px Inter, system-ui, sans-serif";
    if ("letterSpacing" in ctx) ctx.letterSpacing = "-9px";
    const side = Math.max(10, w * 0.014);
    const boxes = sign.lines.map((line) => {
      const box = ctx.measureText(line);
      const left = -box.actualBoundingBoxLeft;
      // Capitals only, so H says how tall a line is. O and S reach over it a little
      const scale = (w - side * 2) / (box.actualBoundingBoxRight - left);
      return { line, left, scale, tall: 146 * scale };
    });
    const gap = h * GAP;
    const natural = boxes.reduce((sum, box) => sum + box.tall, 0);
    const space = room.bottom - room.top - gap * (boxes.length - 1);
    const pull = Math.min(HIGH, Math.max(LOW, space / natural));
    let y = room.top + Math.max(0, (space - natural * pull) / 2);
    for (const { line, left, scale, tall } of boxes) {
      y += tall * pull;
      ctx.setTransform(scale * dpr, 0, 0, scale * pull * dpr, (side - left * scale) * dpr, y * dpr);
      ctx.fillText(line, 0, 0);
      y += gap;
    }
  }

  private draw(now = 0, isLoud = false) {
    const { ctx, canvas, ink } = this;
    if (!ctx || !canvas.width) return;
    const [w, h] = [canvas.width, canvas.height];
    ctx.clearRect(0, 0, w, h);
    const tear = this.isStill ? 0 : Math.min(1, this.tear + this.kick);
    if (!this.sign || tear > 0.97) return;
    ctx.globalAlpha = this.light * Math.min(1, (1 - tear) * 1.8);
    if (isLoud) {
      const rows = this.samples.length;
      const size = Math.ceil(h / rows);
      for (let i = 0; i < rows; i++) ctx.drawImage(ink, 0, i * size, w, size, this.samples[i] * w * 0.16, i * size, w, size);
      return;
    }
    if (tear < 0.012) return void ctx.drawImage(ink, 0, 0);
    if (now - this.cutAt > 58) {
      this.cutAt = now;
      this.cuts = Array.from({ length: 34 }, () => ({ size: 0.004 + Math.random() ** 2.4 * 0.13, slide: (Math.random() - 0.5) * 2, gone: Math.random() }));
    }
    let y = 0;
    for (let i = 0; y < h; i++) {
      const cut = this.cuts[i % this.cuts.length];
      const size = Math.max(2, Math.round(cut.size * h));
      // A small tear moves a few strips a lot, a big one moves them all
      const isCut = cut.gone < 0.12 + tear * 1.3;
      if (cut.gone > tear * 0.75 || !isCut) {
        const slide = isCut ? cut.slide * (0.03 + tear * 0.75) * w * Math.min(1, tear * 6) : 0;
        ctx.drawImage(ink, 0, y, w, size, slide, y, w, size);
      }
      y += size;
    }
  }
}
