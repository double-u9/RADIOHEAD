export const POINT_VERT = `#version 300 es
in vec4 a_from;     // xyz, phase
in vec4 a_to;
in vec3 a_colorFrom;
in vec3 a_colorTo;
in vec4 a_rand;
uniform vec2 u_view;      // half of the visible width and height, per unit of depth
uniform vec2 u_pointer;   // -1..1
uniform vec2 u_angle;     // yaw, pitch
uniform vec2 u_shift;     // where on the screen the middle of the world is
uniform vec3 u_motion;    // wave, breathe, sway
uniform vec3 u_flow;      // strength, count, position
uniform vec3 u_sound;     // bass, middle, treble
uniform vec2 u_beat;      // strength, how far it has travelled
uniform vec3 u_song;      // over seconds: how loud, how quiet, how bright (-1..1) this part is
uniform vec2 u_act;       // what this world does with the song, and how much of it to show
uniform float u_height, u_distance, u_time, u_morph, u_scatter, u_light, u_touch;
uniform float u_pixel, u_maxSize;
out vec3 v_color;

const float TAU = 6.28318;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

// How each world lives through a song: "loud" and "quiet" are 0..1 and never both.
// The numbers are the acts in worlds.ts.
void perform(inout vec3 p, inout vec3 color, inout float glow, float phase) {
  int act = int(u_act.x + 0.5);
  float loud = u_song.x * u_act.y, quiet = u_song.y * u_act.y;
  if (act == 1) {
    // Pablo Honey: the flower closes into a bud, and opens flat in the sun
    float edge = smoothstep(0.24, 1.3, length(p.xz));
    p.xz *= 1.0 - quiet * edge * 0.62 + loud * edge * 0.1;
    p.y += edge * (quiet * 0.75 - loud * 0.14);
  } else if (act == 2) {
    // The Bends: shallow breaths, then the whole cage opens and the spine bends
    p.x *= 1.0 - quiet * 0.2 + loud * (0.12 + phase * 0.3);
    p.z *= 1.0 - quiet * 0.25 + loud * phase * 0.35;
    p.x += loud * 0.2 * sin(p.y * 1.7 + u_time * 0.5);
  } else if (act == 3) {
    // OK Computer: empty roads at night, then the junction lifts off the ground
    p.y += loud * (0.2 * sin(p.x * 1.6 + u_time * 0.6) + 0.16 * sin(p.z * 2.1 - u_time * 0.5));
    glow *= 1.0 - quiet * 0.3;
  } else if (act == 4) {
    // Kid A: frozen blue, then the ice cracks into slabs
    vec2 slab = floor(vec2(p.x * 1.5 + p.y * 0.9, p.z * 3.7));
    float h = hash(slab), k = hash(slab + 7.0);
    p += loud * vec3((k - 0.5) * 0.24, (h - 0.3) * 0.5, 0.0);
    color = mix(color, vec3(0.42, 0.7, 1.0) * (0.35 + 0.75 * dot(color, vec3(0.33))), quiet * 0.75);
  } else if (act == 5) {
    // Amnesiac: the walls sink into the floor, then grow over your head
    float wave = 0.65 + 0.35 * sin(phase * 14.0 - u_time * 0.8);
    p.y *= 1.0 - quiet * 0.85 + loud * 1.9 * wave;
  } else if (act == 6) {
    // Hail to the Thief: a flat map, then towers that follow their own part of the sound
    float ground = -0.09 * dot(p.xz, p.xz);
    float part = phase < 0.33 ? u_sound.x : phase < 0.66 ? u_sound.y * 1.3 : u_sound.z * 1.8;
    p.y = ground + max(p.y - ground, 0.0) * (1.0 - quiet * 0.8 + loud * (0.2 + part * 1.1));
  } else if (act == 7) {
    // In Rainbows: one ribbon, then seven that come apart
    vec2 v = p.xy + vec2(0.0, 0.55);
    float r = length(v), band = clamp((r - 0.92) / 0.3, -1.6, 1.6);
    v *= (r + band * (loud * 0.17 - quiet * 0.2)) / max(r, 0.001);
    p = vec3(v - vec2(0.0, 0.55), p.z + band * loud * 0.24);
  } else if (act == 8) {
    // The King of Limbs: leaves fall in the quiet, and the crown spreads with the band
    float leaf = step(0.6, phase) * step(a_rand.w, 0.55);
    float fall = fract(a_rand.z + u_time * 0.045);
    float down = leaf * quiet * smoothstep(0.0, 0.15, fall);
    p.x += down * 0.16 * sin(fall * 14.0 + a_rand.x * TAU);
    p.z += down * 0.16 * cos(fall * 11.0 + a_rand.y * TAU);
    p.y = mix(p.y, -1.0, down * fall);
    p.xz *= 1.0 + loud * 0.22 * smoothstep(-0.2, 0.9, p.y);
  } else if (act == 9) {
    // A Moon Shaped Pool: the water goes still, then the tide rises to the moon
    float water = step(0.001, phase) * step(p.y, -0.3);
    p.y += water * (loud * 0.42 - quiet * 0.08);
    p.y += water * loud * 0.1 * sin(p.x * 3.4 + u_time * 1.1) * sin(p.z * 2.7 - u_time * 0.8);
    glow *= 1.0 + (1.0 - water) * quiet * 0.8;
  }
}

void main() {
  // Each particle leaves at its own moment
  float m = clamp(u_morph * 1.5 - a_rand.w * 0.5, 0.0, 1.0);
  m = m * m * (3.0 - 2.0 * m);
  vec3 p = mix(a_from.xyz, a_to.xyz, m);
  float phase = mix(a_from.w, a_to.w, m);
  vec3 color = mix(a_colorFrom, a_colorTo, m);
  float moving = sin(m * 3.14159);
  p += moving * 0.4 * vec3(sin(a_rand.x * TAU + p.y * 3.0), a_rand.y - 0.5, cos(a_rand.z * TAU + p.x * 3.0));

  float glow = 1.0;
  perform(p, color, glow, phase);
  // All worlds draw together in the quiet, and open when it gets loud
  p *= 1.0 + u_song.x * 0.05 - u_song.y * 0.07;

  // The world moves by itself...
  float r = length(p.xz);
  p.y += step(0.001, phase) * u_motion.x * (sin(r * 15.0 - u_time * 1.7) * 0.014 + sin(p.x * 6.0 + u_time * 0.8) * 0.01) * (1.0 + u_sound.x * 5.0);
  p.xz *= 1.0 + u_motion.y * (sin(u_time * 1.15) + u_sound.x * 2.0);
  float bend = max(p.y + 0.6, 0.0);
  p.x += u_motion.z * bend * sin(u_time * 0.7 + p.y * 1.4 + a_rand.x) * (1.0 + u_sound.y);
  p.z += u_motion.z * bend * cos(u_time * 0.53 + p.x * 1.7);

  // ...and with the music: a beat travels along the shape and lifts what it passes
  float pulse = exp(-pow((phase - u_beat.y) * 7.0, 2.0)) * u_beat.x;
  p *= 1.0 + pulse * 0.07;
  p += (a_rand.xyz - 0.5) * (u_sound.z * 0.05 + 0.004);

  float lights = pow(0.5 + 0.5 * sin((phase * u_flow.y - u_flow.z) * TAU), 14.0) * u_flow.x;

  // Camera
  p.y -= u_height;
  float cy = cos(u_angle.x), sy = sin(u_angle.x), cp = cos(u_angle.y), sp = sin(u_angle.y);
  p.xz = vec2(cy * p.x + sy * p.z, cy * p.z - sy * p.x);
  p.yz = vec2(cp * p.y - sp * p.z, sp * p.y + cp * p.z);

  // Without a signal, every particle is a speck of static somewhere on the screen
  float lost = smoothstep(a_rand.w * 0.55, a_rand.w * 0.55 + 0.45, u_scatter);
  float tick = floor(u_time * 18.0 + a_rand.x * 9.0);
  vec3 snow = vec3(
    (hash(vec2(a_rand.x, tick * 0.017)) * 2.0 - 1.0) * u_view.x * u_distance * 1.05,
    (hash(vec2(a_rand.y, tick * 0.013)) * 2.0 - 1.0) * u_view.y * u_distance * 1.05,
    0.0);
  // On the way there it drifts, and only then starts to flicker
  vec3 drift = vec3(a_rand.x * 2.0 - 1.0, a_rand.y * 2.0 - 1.0, 0.0) * vec3(u_view * u_distance * 1.05, 0.0);
  p = mix(p, mix(drift, snow, smoothstep(0.55, 1.0, lost)), lost);

  float depth = max(u_distance - p.z, 0.05);
  vec2 screen = p.xy / (u_view * depth) + u_shift * (1.0 - lost);

  // Particles make room for the pointer
  vec2 away = (screen - u_pointer) * vec2(u_view.x / u_view.y, 1.0);
  float near = exp(-dot(away, away) * 16.0) * u_touch;
  screen += normalize(away + 0.0001) * near * 0.09 / vec2(u_view.x / u_view.y, 1.0);

  gl_Position = vec4(screen, 0.0, 1.0);

  // Out of focus: bigger and fainter, like a lens
  float blur = 1.0 + min(abs(depth / u_distance - 1.0) * 2.2, 2.2) * (1.0 - lost);
  float size = (0.8 + a_rand.w * a_rand.w * 1.8) * u_pixel * clamp(u_distance / depth, 0.5, 2.4);
  gl_PointSize = min(size * blur, u_maxSize);

  float light = u_light * (0.55 + a_rand.z * 0.6) / (blur * blur);
  light *= 1.0 + lights + pulse * 2.2 + u_sound.y * 0.7 + near * 1.6;
  light *= glow * (1.0 + u_song.x * 0.3 - u_song.y * 0.32);
  light *= exp(-max(depth - u_distance, 0.0) * 0.45) * smoothstep(0.1, 0.7, depth);
  light *= 1.0 + u_sound.z * 3.0 * step(0.86, hash(vec2(a_rand.y, floor(u_time * 9.0))));
  color *= 1.0 + u_song.z * vec3(-0.06, 0.0, 0.1); // bright sound is a little colder
  vec3 grey = vec3(dot(color, vec3(0.3, 0.59, 0.11)));
  v_color = mix(color, grey * 1.1, lost * 0.8) * light * mix(1.0, 0.75, lost);
}`;

export const POINT_FRAG = `#version 300 es
precision mediump float;
in vec3 v_color;
out vec4 color;
void main() {
  float d = smoothstep(0.5, 0.12, length(gl_PointCoord - 0.5));
  color = vec4(v_color * d, 1.0);
}`;
