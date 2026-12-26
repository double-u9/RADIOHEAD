import { tilt } from "@/lib/tilt";
import { FrameKeeper } from "@/lib/frame-keeper";
import { buildFormation, type WorldId } from "./formations";
import { figureOf } from "./figure";
import { buildPortrait, PORTRAIT } from "./portraits";
import { POINT_FRAG, POINT_VERT } from "./shaders";
import { SongShape } from "./song-shape";
import { actOf, loadPalette, WORLDS, type Motion } from "./worlds";

/** A world of its own, or something on the page that is drawn in light, see figure.ts */
export type SceneId = WorldId | (string & {});

const lookOf = (id: SceneId | null) => (id && figureOf(id) ? PORTRAIT : WORLDS[(id ?? "static") as WorldId]);

const MORPH_SECONDS = 1.9;
/** A person arrives faster than a world */
const PORTRAIT_SECONDS = 1.15;
/** Tangent of half the field of view */
const LENS = 0.55;
const FULL_RATE = 60;
const RESTING_RATE = 30;
/** Darker than this, the world is only a backdrop for reading */
const DIM = 0.3;
const DPR_STEP = 0.35;
/** Enough to go from the sharpest picture to a quarter of the particles */
const MAX_LEVEL = 8;

/** What the page wants from the world. Written by the UI, read every frame. */
export interface WorldInput {
  /** 1 is a clear picture, 0 is static */
  signal: number;
  /** Brightness, 0..1 */
  light: number;
  /** Page scroll in pixels. The camera turns a little with it. */
  scroll: number;
  /** Pointer in -1..1 with y up, or null when it is not there */
  pointer: { x: number; y: number } | null;
  /** Text covers the foot of the screen, so the world moves out of its way */
  aside: boolean;
  /** Nothing covers the world, so the camera may wander */
  roaming: boolean;
}

interface Model {
  points: WebGLBuffer;
  colors: WebGLBuffer;
  positions: Float32Array<ArrayBuffer>;
  tints: Uint8Array<ArrayBuffer>;
}

export interface SceneOptions {
  count: number;
  maxDpr: number;
  /** Rest whenever the music does, to save a phone's battery */
  saver: boolean;
  /** How much less to draw from the start. See FrameKeeper. */
  level: number;
  onLevel: (level: number) => void;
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

/** One cloud of particles that turns into the world of each page and album. */
export class WorldScene {
  readonly input: WorldInput = { signal: 1, light: 1, scroll: 0, pointer: null, aside: false, roaming: false };

  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private uniforms = new Map<string, WebGLUniformLocation | null>();
  private vao: WebGLVertexArrayObject;
  private random: Float32Array<ArrayBuffer>;
  private models = new Map<string, Promise<Model>>();
  private buffers: WebGLBuffer[] = [];
  private disposed = false;
  private baked: Model;

  private from: Model;
  private to: Model;
  private world: SceneId | null = null;
  /** The shape on screen, and the last one asked for. See shapeOf. */
  private shape: string | null = null;
  private wanted: string | null = null;
  private morph = 1;

  private frame = 0;
  private keeper: FrameKeeper;
  private time = 0;
  private flowAt = 0;
  private turn = 0;
  private wander = 0;
  private leaning = { x: 0, y: 0 };
  /** 0 while the camera has to look straight ahead */
  private free = 1;
  /** Starts as static, and tunes in once there is something to show */
  private scatter = 1;
  private light = 0;
  private scroll = 0;
  private touch = 0;
  private shift = { x: 0, y: 0 };
  private pointer = { x: 0, y: 0 };
  private camera = { ...WORLDS.signal.camera };
  private motion: Motion = { ...WORLDS.signal.motion };
  private brightness = WORLDS.signal.light;
  private aspect = 1;
  private size = { at: -Infinity, width: 0, height: 0 };

  private heardAt = -Infinity;
  private spectrum: Uint8Array<ArrayBuffer> | null = null;
  private sound = { bass: 0, middle: 0, treble: 0 };
  private slowBass = 0;
  private song = new SongShape();
  private act = { id: 0, weight: 0 };
  private beat = { strength: 0, at: 2 };

  private count: number;
  private maxDpr: number;
  private saver: boolean;

  constructor(
    private canvas: HTMLCanvasElement,
    { count, maxDpr, saver, level, onLevel }: SceneOptions,
    private getAnalyser: () => AnalyserNode | null
  ) {
    const gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: false,
      depth: false,
      powerPreference: "low-power",
    });
    if (!gl) throw new Error("WebGL 2 is not available");
    this.gl = gl;
    this.count = count;
    this.maxDpr = maxDpr;
    this.saver = saver;
    this.keeper = new FrameKeeper(MAX_LEVEL, level, onLevel);
    this.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    this.program = this.createProgram();
    this.vao = gl.createVertexArray();
    this.random = Float32Array.from({ length: count * 4 }, () => Math.random());

    const blank = this.createModel(new Float32Array(count * 4), new Uint8Array(count * 4));
    this.from = blank;
    this.to = blank;
    this.baked = this.createModel(new Float32Array(count * 4), new Uint8Array(count * 4));

    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, this.random, gl.STATIC_DRAW);
    this.attribute("a_rand", 4, gl.FLOAT);
    this.bindModels();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.clearColor(0, 0, 0, 1);
  }

  // ─── Control ───────────────────────────────────────────────

  start() {
    cancelAnimationFrame(this.frame);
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

  stop() {
    cancelAnimationFrame(this.frame);
  }

  /** Draw one finished picture, for people who prefer no motion. */
  drawStill() {
    if (this.disposed) return;
    this.morph = 1;
    this.update(0);
    this.scatter = 1 - this.input.signal;
    this.light = this.input.light;
    this.camera = { ...this.framing() };
    this.shift = this.place();
    this.size.at = -Infinity;
    this.draw();
  }

  /** Free the GPU memory. The context itself goes away with the canvas. */
  dispose() {
    this.stop();
    this.disposed = true;
    this.gl.deleteProgram(this.program);
    this.gl.deleteVertexArray(this.vao);
    this.buffers.forEach((buffer) => this.gl.deleteBuffer(buffer));
  }

  /** Send a beat through the world, as the music does. */
  strike() {
    this.beat = { strength: 0.8, at: -0.1 };
  }

  /** Turn into another world. The last one asked for wins. */
  async show(id: SceneId) {
    this.aspect = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
    const shape = this.shapeOf(id);
    this.wanted = shape;
    const model = await this.load(id);
    if (this.disposed || this.wanted !== shape || this.shape === shape) return;
    const first = this.world === null;
    if (first) this.from = model;
    else if (this.morph < 1) this.bake();
    else this.from = this.to;
    this.to = model;
    this.world = id;
    this.shape = shape;
    this.morph = first ? 1 : 0;
    this.bindModels();
    // The next swipe should find the next one ready
    const source = figureOf(id);
    if (source) [source.world, ...source.near].forEach((next) => this.preload(next));
  }

  /** Prepare a world ahead of time, so turning into it does not stutter. */
  preload(id: SceneId) {
    void this.load(id);
  }

  // ─── Simulation ────────────────────────────────────────────

  /** Pictures per second. Nobody watches the world behind a list, so it rests there. */
  private rate() {
    const { input } = this;
    const changing =
      this.morph < 1 ||
      input.pointer !== null ||
      input.roaming ||
      Math.abs(this.scatter - (this.world ? 1 - input.signal : 1)) > 0.02 ||
      Math.abs(this.scroll - input.scroll) > 4 ||
      Math.abs(this.light - input.light) > 0.02;
    if (changing) return FULL_RATE;
    const silent = this.sound.bass + this.sound.middle < 0.02;
    return input.light < DIM || (this.saver && silent) ? RESTING_RATE : FULL_RATE;
  }

  /** First fewer pixels, then fewer particles */
  private quality() {
    const { level } = this.keeper;
    const sharp = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    const steps = Math.ceil((sharp - 1) / DPR_STEP);
    return {
      dpr: level < steps ? sharp - level * DPR_STEP : Math.min(sharp, 1),
      count: (this.count * Math.max(0.25, 0.72 ** Math.max(0, level - steps))) | 0,
    };
  }

  private framing() {
    const { camera } = lookOf(this.world);
    const distance = Math.max(camera.distance, camera.fit / (LENS * Math.min(this.aspect, 1.6)));
    return { ...camera, distance };
  }

  private place() {
    if (!this.input.aside) return { x: 0, y: 0 };
    return this.aspect < 1 ? { x: 0, y: 0.3 } : { x: 0.26, y: 0.14 };
  }

  private update(dt: number) {
    const { input } = this;
    const world = lookOf(this.world);
    const isFront = world.front === true;
    this.time += dt;
    this.morph = Math.min(1, this.morph + dt / (isFront ? PORTRAIT_SECONDS : MORPH_SECONDS));

    const lost = this.world ? 1 - input.signal : 1;
    this.scatter = ease(this.scatter, lost, lost > this.scatter ? 7 : 2.4, dt);
    this.light = ease(this.light, input.light, 3, dt);
    this.scroll = ease(this.scroll, input.scroll, 5, dt);

    const place = this.place();
    this.shift.x = ease(this.shift.x, place.x, 1.8, dt);
    this.shift.y = ease(this.shift.y, place.y, 1.8, dt);

    const target = this.framing();
    for (const key of ["yaw", "pitch", "distance", "y"] as const) {
      this.camera[key] = ease(this.camera[key], target[key], isFront ? 7 : 1.7, dt);
    }
    this.free = ease(this.free, isFront ? 0 : 1, isFront ? 7 : 1.2, dt);
    this.brightness = ease(this.brightness, world.light, 2, dt);
    for (const key of ["wave", "breathe", "sway", "spin"] as const) {
      this.motion[key] = ease(this.motion[key], world.motion[key], 2, dt);
    }
    this.motion.flow = this.motion.flow.map((v, i) => ease(v, world.motion.flow[i], 2, dt)) as Motion["flow"];
    const { swell } = this.song;
    this.flowAt += this.motion.flow[2] * dt * (1 + this.sound.middle * 1.5 + swell * (swell > 0 ? 1 : 0.5));
    // Shapes that have a front come back to it, the others keep turning
    if (world.motion.spin) this.turn += this.motion.spin * dt;
    else this.turn = ease(this.turn, Math.round(this.turn / (Math.PI * 2)) * Math.PI * 2, 1.7, dt);
    // One world leaves the stage before the next one starts its own act
    const act = actOf((this.world ?? "static") as WorldId);
    this.act.weight = ease(this.act.weight, act === this.act.id ? 1 : 0, act === this.act.id ? 1.2 : 5, dt);
    if (act !== this.act.id && this.act.weight < 0.02) this.act = { id: act, weight: 0 };
    this.wander = ease(this.wander, input.roaming ? 1 : 0, 0.6, dt);

    this.leaning.x = ease(this.leaning.x, tilt.x, 7, dt);
    this.leaning.y = ease(this.leaning.y, tilt.y, 7, dt);

    const { pointer } = input;
    if (pointer) {
      const speed = this.touch < 0.05 ? 60 : 12;
      this.pointer.x = ease(this.pointer.x, pointer.x, speed, dt);
      this.pointer.y = ease(this.pointer.y, pointer.y, speed, dt);
    }
    this.touch = ease(this.touch, pointer ? 1 : 0, pointer ? 6 : 2, dt);
    this.listen(dt);
  }

  private listen(dt: number) {
    const analyser = this.getAnalyser();
    let [bass, middle, treble] = [0, 0, 0];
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
      middle = average(this.spectrum, 8, 200);
      treble = average(this.spectrum, 200, 600);
    }
    this.song.listen(bass, middle, treble, dt);
    // A beat is bass that jumps well above its own recent average
    if (bass > 0.35 && bass > this.slowBass * 1.13 && this.beat.at > 0.45) {
      this.beat = { strength: Math.min(1, (bass - this.slowBass) * 5), at: -0.1 };
    }
    this.slowBass = ease(this.slowBass, bass, 3, dt);
    this.beat.at += dt * 1.3;
    this.beat.strength *= Math.exp(-dt * 1.3);
    this.sound.bass = ease(this.sound.bass, bass, bass > this.sound.bass ? 20 : 5, dt);
    this.sound.middle = ease(this.sound.middle, middle, 6, dt);
    this.sound.treble = ease(this.sound.treble, treble, 9, dt);
  }

  // ─── Drawing ───────────────────────────────────────────────

  private draw() {
    const { gl, canvas, camera, motion, sound } = this;
    const { dpr, count } = this.quality();
    // Asking for the size makes the browser lay the page out, so not on every picture
    if (Math.abs(this.time - this.size.at) > 0.2) {
      this.size = { at: this.time, width: canvas.clientWidth, height: canvas.clientHeight };
    }
    const width = Math.round(this.size.width * dpr);
    const height = Math.round(this.size.height * dpr);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      this.aspect = width / height;
    }
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (this.light < 0.004) return;

    const lean = this.touch * 0.12;
    const yaw =
      camera.yaw + this.pointer.x * lean +
      this.free * (this.turn + this.leaning.x * 0.24 + this.scroll * 0.00022 + Math.sin(this.time * 0.11) * 0.07) +
      Math.sin(this.time * 0.07) * this.wander * 0.7;
    const pitch =
      camera.pitch + this.free * (Math.sin(this.time * 0.09) * 0.03 + this.leaning.y * 0.12) - this.pointer.y * lean * 0.5 +
      Math.sin(this.time * 0.05) * this.wander * 0.12;
    // Fewer particles have to shine brighter to give the same picture
    const density = Math.pow(42000 / count, 0.55);
    // One particle is about a pixel and a half on a 900 pixel tall screen
    const pixel = Math.max(1.25 * dpr, (height / 900) * 1.7);

    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.uniform2f(this.uniform("u_view"), LENS * this.aspect, LENS);
    gl.uniform2f(this.uniform("u_pointer"), this.pointer.x, this.pointer.y);
    gl.uniform2f(this.uniform("u_angle"), yaw, pitch);
    gl.uniform2f(this.uniform("u_shift"), this.shift.x, this.shift.y);
    gl.uniform3f(this.uniform("u_motion"), motion.wave, motion.breathe, motion.sway);
    gl.uniform3f(this.uniform("u_flow"), motion.flow[0], motion.flow[1], this.flowAt);
    gl.uniform3f(this.uniform("u_sound"), sound.bass, sound.middle, sound.treble);
    gl.uniform2f(this.uniform("u_beat"), this.beat.strength, this.beat.at);
    gl.uniform3f(this.uniform("u_song"), Math.max(0, this.song.swell), Math.max(0, -this.song.swell), this.song.air);
    gl.uniform2f(this.uniform("u_act"), this.act.id, this.act.weight);
    gl.uniform1f(this.uniform("u_height"), camera.y);
    gl.uniform1f(this.uniform("u_distance"), camera.distance * (1 - this.wander * 0.08 * (1 + Math.sin(this.time * 0.08))));
    gl.uniform1f(this.uniform("u_time"), this.time);
    gl.uniform1f(this.uniform("u_morph"), this.morph);
    gl.uniform1f(this.uniform("u_scatter"), this.scatter);
    gl.uniform1f(this.uniform("u_light"), this.light * this.brightness * density);
    gl.uniform1f(this.uniform("u_touch"), this.touch);
    gl.uniform1f(this.uniform("u_pixel"), pixel);
    gl.uniform1f(this.uniform("u_maxSize"), 9 * dpr);
    gl.drawArrays(gl.POINTS, 0, count);
  }

  /** Freeze a half-finished change, so the next one can start from there. */
  private bake() {
    const { baked, from, to, random, morph } = this;
    const [positions, tints] = [new Float32Array(this.count * 4), new Uint8Array(this.count * 4)];
    for (let i = 0; i < this.count; i++) {
      let m = Math.min(1, Math.max(0, morph * 1.5 - random[i * 4 + 3] * 0.5));
      m = m * m * (3 - 2 * m);
      for (let c = i * 4; c < i * 4 + 4; c++) {
        positions[c] = from.positions[c] + (to.positions[c] - from.positions[c]) * m;
        tints[c] = from.tints[c] + (to.tints[c] - from.tints[c]) * m;
      }
    }
    this.upload(baked.points, positions);
    this.upload(baked.colors, tints);
    this.baked = this.from = { ...baked, positions, tints };
  }

  // ─── GPU resources ─────────────────────────────────────────

  /** What is measured against the screen has a shape for each size of it. */
  private shapeOf(id: SceneId) {
    if (figureOf(id)) return `${id} ${this.canvas.clientWidth}x${this.canvas.clientHeight}`;
    return id === "signal" && this.aspect < 0.8 ? "signal-tall" : id;
  }

  private load(id: SceneId): Promise<Model> {
    const shape = this.shapeOf(id);
    let model = this.models.get(shape);
    if (!model) {
      model = this.build(id, this.aspect);
      this.models.set(shape, model);
    }
    return model;
  }

  private async build(id: SceneId, aspect: number): Promise<Model> {
    const source = figureOf(id);
    const stage = { width: this.canvas.clientWidth, height: this.canvas.clientHeight };
    const [palette, figure] = await Promise.all([
      loadPalette(source?.world ?? (id as WorldId)),
      source?.load() ?? null,
      // The name is drawn with the site's own font
      id === "signal" ? document.fonts?.load("900 100px Inter", "RADIOHEAD").catch(() => null) : null,
    ]);
    if (this.disposed) return this.baked;
    const { points, tones } = figure
      ? buildPortrait(figure, stage, this.count, LENS)
      : buildFormation(source?.world ?? (id as WorldId), this.count, aspect);
    const tints = new Uint8Array(this.count * 4);
    for (let i = 0; i < this.count; i++) {
      const color = palette[Math.min(palette.length - 1, Math.max(0, Math.floor(tones[i] * palette.length)))];
      for (let c = 0; c < 3; c++) tints[i * 4 + c] = Math.min(255, color[c] * 255);
    }
    return this.createModel(points, tints);
  }

  private createModel(positions: Float32Array<ArrayBuffer>, tints: Uint8Array<ArrayBuffer>): Model {
    const model = { points: this.createBuffer(), colors: this.createBuffer(), positions, tints };
    this.upload(model.points, positions);
    this.upload(model.colors, tints);
    return model;
  }

  private createBuffer() {
    const buffer = this.gl.createBuffer();
    this.buffers.push(buffer);
    return buffer;
  }

  private upload(buffer: WebGLBuffer, data: Float32Array<ArrayBuffer> | Uint8Array<ArrayBuffer>) {
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, buffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, data, this.gl.STATIC_DRAW);
  }

  private bindModels() {
    const { gl } = this;
    gl.bindVertexArray(this.vao);
    for (const [model, suffix] of [
      [this.from, "from"],
      [this.to, "to"],
    ] as const) {
      gl.bindBuffer(gl.ARRAY_BUFFER, model.points);
      this.attribute(`a_${suffix}`, 4, gl.FLOAT);
      gl.bindBuffer(gl.ARRAY_BUFFER, model.colors);
      // Three colour bytes and one to keep them aligned
      this.attribute(suffix === "from" ? "a_colorFrom" : "a_colorTo", 3, gl.UNSIGNED_BYTE, 4);
    }
  }

  private attribute(name: string, size: number, type: number, stride = 0) {
    const { gl } = this;
    const location = gl.getAttribLocation(this.program, name);
    if (location < 0) return;
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, type, type === gl.UNSIGNED_BYTE, stride, 0);
  }

  private uniform(name: string) {
    if (!this.uniforms.has(name)) {
      this.uniforms.set(name, this.gl.getUniformLocation(this.program, name));
    }
    return this.uniforms.get(name)!;
  }

  private createProgram(): WebGLProgram {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, POINT_VERT],
      [gl.FRAGMENT_SHADER, POINT_FRAG],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      const logs = gl.getAttachedShaders(program)?.map((s) => gl.getShaderInfoLog(s));
      throw new Error(`Shader error: ${gl.getProgramInfoLog(program)} ${logs}`);
    }
    return program;
  }
}
