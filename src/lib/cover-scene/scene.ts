import { tilt } from "@/lib/tilt";
import { FrameKeeper } from "@/lib/frame-keeper";
import {
  BACKDROP_FRAG,
  BACKDROP_VERT,
  DUST_FRAG,
  DUST_VERT,
  SHARD_FRAG,
  SHARD_VERT,
} from "./shaders";

const GRID = 18;
const DUST_COUNT = 260;
const SWAP_SECONDS = 1.15;
const MAX_TEXTURE = 1024;
/** Sharpness at each level of the frame keeper */
const DPRS = [2, 1.5, 1];

/** What the listener is doing to the cover. Written by the UI, read every frame. */
export interface SceneInput {
  /** Pointer in CSS pixels from the canvas corner, or null when it is not there */
  pointer: { x: number; y: number } | null;
  /** Horizontal drag, as a fraction of the cover's width */
  drag: number;
  /** The cover is being held under water */
  diving: boolean;
}

interface Pass {
  program: WebGLProgram;
  vao: WebGLVertexArrayObject;
  count: number;
  uniform: (name: string) => WebGLUniformLocation | null;
}

interface Art {
  sharp: WebGLTexture;
  soft: WebGLTexture;
}

/** Frame-rate independent smoothing. */
const ease = (from: number, to: number, speed: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-speed * dt));

/** Average of an analyser range as 0..1 */
function average(data: Uint8Array, from: number, to: number) {
  let sum = 0;
  for (let i = from; i < to; i++) sum += data[i];
  return sum / (to - from) / 255;
}

function buildShards() {
  // A grid with nudged corners looks like broken glass and still tiles perfectly
  const points: [number, number][] = [];
  for (let y = 0; y <= GRID; y++) {
    for (let x = 0; x <= GRID; x++) {
      const inner = (v: number) => (v > 0 && v < GRID ? (Math.random() - 0.5) * 0.75 : 0);
      points.push([(x + inner(x)) / GRID - 0.5, (y + inner(y)) / GRID - 0.5]);
    }
  }
  const data: number[] = [];
  const addShard = (corners: number[]) => {
    const shard = corners.map((i) => points[i]);
    const cx = (shard[0][0] + shard[1][0] + shard[2][0]) / 3;
    const cy = (shard[0][1] + shard[1][1] + shard[2][1]) / 3;
    const rand = [Math.random(), Math.random(), Math.random(), Math.random()];
    shard.forEach(([x, y], i) =>
      data.push(x, y, cx, cy, ...rand, i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0)
    );
  };
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const a = y * (GRID + 1) + x;
      const [b, c, d] = [a + 1, a + GRID + 1, a + GRID + 2];
      if (Math.random() > 0.5) {
        addShard([a, b, c]);
        addShard([b, d, c]);
      } else {
        addShard([a, b, d]);
        addShard([a, d, c]);
      }
    }
  }
  return new Float32Array(data);
}

export class CoverScene {
  readonly input: SceneInput = { pointer: null, drag: 0, diving: false };
  accent: [number, number, number] = [1, 1, 1];

  private gl: WebGL2RenderingContext;
  private backdrop: Pass;
  private shards: Pass;
  private dust: Pass;
  private from: Art;
  private to: Art;
  private swap = 1;
  private direction = 1;
  private hasArt = false;

  private frame = 0;
  private keeper = new FrameKeeper(DPRS.length - 1, 0, () => {
    this.cover.size = 0; // measured in the old pixels
  });
  private time = Math.random() * 100;
  private measured: { at: number; canvas: DOMRect; cover: DOMRect | undefined } | null = null;
  private heardAt = -Infinity;
  private spectrum: Uint8Array<ArrayBuffer> | null = null;

  private cover = { x: 0, y: 0, size: 0 };
  private tilt = { x: 0, y: 0 };
  private hover = { x: 0, y: 0, force: 0 };
  private torch = { x: 0, y: 0 };
  private burst = 1.1; // the cover assembles itself when the player opens
  private drag = 0;
  private dive = 0;
  private sound = { bass: 0, treble: 0, level: 0 };
  private slowBass = 0;
  private beat = { strength: 0, radius: 2 };

  constructor(
    private canvas: HTMLCanvasElement,
    private getCoverRect: () => DOMRect | undefined,
    private getAnalyser: () => AnalyserNode | null
  ) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
    if (!gl) throw new Error("WebGL 2 is not available");
    this.gl = gl;

    this.backdrop = this.createPass(BACKDROP_VERT, BACKDROP_FRAG, new Float32Array([-1, -1, 3, -1, -1, 3]), {
      a_pos: 2,
    });
    this.shards = this.createPass(SHARD_VERT, SHARD_FRAG, buildShards(), {
      a_pos: 2,
      a_center: 2,
      a_rand: 4,
      a_bary: 3,
    });
    this.dust = this.createPass(
      DUST_VERT,
      DUST_FRAG,
      Float32Array.from({ length: DUST_COUNT * 4 }, () => Math.random()),
      { a_rand: 4 }
    );
    this.from = this.createBlankArt();
    this.to = this.createBlankArt();
    gl.depthFunc(gl.LEQUAL);
  }

  start() {
    this.keeper.start(performance.now());
    const loop = (now: number) => {
      this.frame = requestAnimationFrame(loop);
      const elapsed = this.keeper.next(now, this.rate());
      if (elapsed === null) return;
      this.update(Math.min(elapsed, 0.1));
      this.draw();
    };
    this.frame = requestAnimationFrame(loop);
  }

  /** Free the GPU memory. The context itself goes away with the canvas. */
  dispose() {
    cancelAnimationFrame(this.frame);
    const { gl } = this;
    for (const pass of [this.backdrop, this.shards, this.dust]) {
      gl.deleteProgram(pass.program);
      gl.deleteVertexArray(pass.vao);
    }
    for (const art of [this.from, this.to]) this.deleteArt(art);
  }

  setCover(image: CanvasImageSource & { width: number; height: number }, direction: number) {
    this.deleteArt(this.from);
    this.from = this.to;
    this.to = this.createArt(image);
    this.direction = direction;
    // The very first cover has nothing to replace
    this.swap = this.hasArt ? 0 : 1;
    this.hasArt = true;
  }

  // ─── Simulation ────────────────────────────────────────────

  /** Pictures per second: half when the cover only floats there without music. */
  private rate() {
    const { sound, input } = this;
    const still = !input.pointer && !input.diving && this.swap === 1 && this.burst < 0.01 && Math.abs(this.drag) < 0.01;
    return still && sound.bass + sound.level < 0.02 ? 30 : 60;
  }

  /** Fewer pixels on a device that cannot follow */
  private get dpr() {
    return Math.min(window.devicePixelRatio || 1, DPRS[this.keeper.level]);
  }

  private update(dt: number) {
    // The cover glides to its place anyway, so a look ten times a second is enough
    if (!this.measured || this.time - this.measured.at > 0.1) {
      this.measured = { at: this.time, canvas: this.canvas.getBoundingClientRect(), cover: this.getCoverRect() };
    }
    const { canvas: canvasRect, cover: rect } = this.measured;
    const { dpr } = this;
    const width = Math.round(canvasRect.width * dpr);
    const height = Math.round(canvasRect.height * dpr);
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }

    this.time += dt;
    this.swap = Math.min(1, this.swap + dt / SWAP_SECONDS);

    // Follow the placeholder in the layout, in GL pixels with y pointing up
    if (rect) {
      const target = {
        x: (rect.left - canvasRect.left + rect.width / 2) * dpr,
        y: height - (rect.top - canvasRect.top + rect.height / 2) * dpr,
        size: rect.width * dpr,
      };
      if (!this.cover.size) this.cover = target;
      this.cover.x = ease(this.cover.x, target.x, 7, dt);
      this.cover.y = ease(this.cover.y, target.y, 7, dt);
      this.cover.size = ease(this.cover.size, target.size, 7, dt);
    }

    const { pointer, diving, drag } = this.input;
    const x = pointer ? pointer.x * dpr : this.cover.x;
    const y = pointer ? height - pointer.y * dpr : this.cover.y;
    const localX = (x - this.cover.x) / (this.cover.size || 1);
    const localY = (y - this.cover.y) / (this.cover.size || 1);
    const over = pointer !== null && Math.abs(localX) < 0.62 && Math.abs(localY) < 0.62;

    this.torch.x = ease(this.torch.x, x, 5, dt);
    this.torch.y = ease(this.torch.y, y, 5, dt);
    this.hover.x = ease(this.hover.x, localX, 12, dt);
    this.hover.y = ease(this.hover.y, localY, 12, dt);
    this.hover.force = ease(this.hover.force, over && !diving ? 0.9 : 0, 6, dt);

    // Lean towards the pointer. When there is none, drift slowly and lean with the phone
    const tiltX = pointer ? (x / width - 0.5) * 0.42 : Math.sin(this.time * 0.35) * 0.1 + tilt.x * 0.3;
    const tiltY = pointer ? (y / height - 0.5) * -0.32 : Math.cos(this.time * 0.28) * 0.07 - tilt.y * 0.24;
    this.tilt.x = ease(this.tilt.x, tiltX, 4, dt);
    this.tilt.y = ease(this.tilt.y, tiltY, 4, dt);

    this.drag = ease(this.drag, drag, drag ? 22 : 9, dt);
    this.dive = ease(this.dive, diving ? 1 : 0, diving ? 2.6 : 5, dt);
    this.burst = ease(this.burst, diving ? 0.62 : 0, diving ? 2.6 : 3.6, dt);
    if (this.burst < 0.0005) this.burst = 0;

    this.listen(dt);
  }

  private listen(dt: number) {
    const analyser = this.getAnalyser();
    let [bass, treble, level] = [0, 0, 0];
    if (analyser) {
      if (this.spectrum?.length !== analyser.frequencyBinCount) {
        this.spectrum = new Uint8Array(analyser.frequencyBinCount);
      }
      // The browser works a new spectrum out for every reading, and 30 a second look the same
      if (Math.abs(this.time - this.heardAt) > 0.03) {
        this.heardAt = this.time;
        analyser.getByteFrequencyData(this.spectrum);
      }
      bass = average(this.spectrum, 1, 8); // about 20-170 Hz
      level = average(this.spectrum, 8, 200);
      treble = average(this.spectrum, 200, 600);
    }

    // A beat is bass that jumps well above its own recent average
    if (bass > 0.35 && bass > this.slowBass * 1.13 && this.beat.radius > 0.5) {
      this.beat = { strength: Math.min(1, (bass - this.slowBass) * 5), radius: 0 };
    }
    this.slowBass = ease(this.slowBass, bass, 3, dt);
    this.beat.radius += dt * 1.5;
    this.beat.strength *= Math.exp(-dt * 2.2);

    this.sound.bass = ease(this.sound.bass, bass, bass > this.sound.bass ? 20 : 5, dt);
    this.sound.level = ease(this.sound.level, level, 6, dt);
    this.sound.treble = ease(this.sound.treble, treble, 8, dt);
  }

  // ─── Drawing ───────────────────────────────────────────────

  private draw() {
    const { gl, canvas, cover } = this;
    if (!canvas.width || !canvas.height) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const swap = this.swap * this.swap * (3 - 2 * this.swap);

    gl.disable(gl.DEPTH_TEST);
    this.use(this.backdrop, "soft");
    gl.uniform1f(this.backdrop.uniform("u_swap"), swap);
    gl.uniform1f(this.backdrop.uniform("u_bass"), this.sound.bass);
    gl.uniform1f(this.backdrop.uniform("u_level"), this.sound.level);
    gl.uniform2f(this.backdrop.uniform("u_pointer"), this.torch.x, this.torch.y);
    gl.drawArrays(gl.TRIANGLES, 0, this.backdrop.count);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.use(this.dust, "soft");
    gl.uniform1f(this.dust.uniform("u_treble"), this.sound.treble);
    gl.uniform1f(this.dust.uniform("u_dpr"), this.dpr);
    gl.drawArrays(gl.POINTS, 0, this.dust.count);
    gl.disable(gl.BLEND);

    if (!this.hasArt) return;
    gl.enable(gl.DEPTH_TEST);
    this.use(this.shards, "sharp");
    gl.uniform1f(this.shards.uniform("u_size"), cover.size * (1 + this.sound.bass * 0.035));
    gl.uniform2f(this.shards.uniform("u_hover"), this.hover.x, this.hover.y);
    gl.uniform1f(this.shards.uniform("u_hoverForce"), this.hover.force);
    gl.uniform1f(this.shards.uniform("u_burst"), this.burst);
    gl.uniform1f(this.shards.uniform("u_drag"), this.drag);
    gl.uniform1f(this.shards.uniform("u_beat"), this.beat.strength);
    gl.uniform1f(this.shards.uniform("u_beatRadius"), this.beat.radius);
    gl.uniform1f(this.shards.uniform("u_swap"), this.swap);
    gl.uniform1f(this.shards.uniform("u_direction"), this.direction);
    gl.drawArrays(gl.TRIANGLES, 0, this.shards.count);
  }

  /** Bind a pass and the uniforms that all of them share. */
  private use(pass: Pass, texture: keyof Art) {
    const { gl } = this;
    gl.useProgram(pass.program);
    gl.bindVertexArray(pass.vao);
    [this.from, this.to].forEach((art, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, art[texture]);
    });
    gl.uniform1i(pass.uniform("u_from"), 0);
    gl.uniform1i(pass.uniform("u_to"), 1);
    gl.uniform1f(pass.uniform("u_time"), this.time);
    gl.uniform1f(pass.uniform("u_dive"), this.dive);
    gl.uniform1f(pass.uniform("u_size"), this.cover.size);
    gl.uniform2f(pass.uniform("u_res"), this.canvas.width, this.canvas.height);
    gl.uniform2f(pass.uniform("u_center"), this.cover.x, this.cover.y);
    gl.uniform2f(pass.uniform("u_tilt"), this.tilt.x, this.tilt.y);
    gl.uniform3f(pass.uniform("u_accent"), ...this.accent);
  }

  // ─── GPU resources ─────────────────────────────────────────

  private createPass(
    vertex: string,
    fragment: string,
    data: Float32Array<ArrayBuffer>,
    attributes: Record<string, number>
  ): Pass {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      const shaderLogs = gl.getAttachedShaders(program)?.map((s) => gl.getShaderInfoLog(s));
      throw new Error(`Shader error: ${gl.getProgramInfoLog(program)} ${shaderLogs}`);
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const floats = Object.values(attributes).reduce((a, b) => a + b, 0);
    let offset = 0;
    for (const [name, size] of Object.entries(attributes)) {
      const location = gl.getAttribLocation(program, name);
      if (location >= 0) {
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, floats * 4, offset * 4);
      }
      offset += size;
    }

    const locations = new Map<string, WebGLUniformLocation | null>();
    const uniform = (name: string) => {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
      return locations.get(name)!;
    };
    return { program, vao, count: data.length / floats, uniform };
  }

  private createTexture(source: TexImageSource, wrap: number): WebGLTexture {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return texture;
  }

  private createArt(image: CanvasImageSource & { width: number; height: number }): Art {
    const { gl } = this;
    const resize = (source: CanvasImageSource & { width: number; height: number }, size: number) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      // Crop to a square, like object-fit: cover
      const side = Math.min(source.width, source.height);
      const [sx, sy] = [(source.width - side) / 2, (source.height - side) / 2];
      ctx.drawImage(source, sx, sy, side, side, 0, 0, size, size);
      return canvas;
    };
    const size = Math.min(MAX_TEXTURE, image.width, image.height);
    // Shrinking to a few pixels and growing in steps is a cheap, wide blur
    let soft = resize(image, 8);
    for (const step of [16, 32, 64, 128]) soft = resize(soft, step);
    return {
      sharp: this.createTexture(resize(image, size), gl.CLAMP_TO_EDGE),
      soft: this.createTexture(soft, gl.MIRRORED_REPEAT),
    };
  }

  private createBlankArt(): Art {
    const pixel = new ImageData(1, 1);
    pixel.data[3] = 255;
    const { gl } = this;
    return {
      sharp: this.createTexture(pixel, gl.CLAMP_TO_EDGE),
      soft: this.createTexture(pixel, gl.MIRRORED_REPEAT),
    };
  }

  private deleteArt(art: Art) {
    this.gl.deleteTexture(art.sharp);
    this.gl.deleteTexture(art.soft);
  }
}
