export const BACKDROP_VERT = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

/** The cover, melted into slow light, with a glow behind it and one under the cursor. */
export const BACKDROP_FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 color;
uniform sampler2D u_from, u_to;
uniform float u_swap, u_time, u_bass, u_level, u_dive, u_size;
uniform vec2 u_res, u_center, u_pointer;
uniform vec3 u_accent;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

void main() {
  vec2 px = v_uv * u_res;
  float unit = min(u_res.x, u_res.y);
  float t = u_time * 0.07;

  // Domain warp: each pass bends the coordinates of the next one
  vec2 p = (px - u_res * 0.5) / unit;
  p += 0.22 * vec2(sin(p.y * 2.3 + t * 3.0), cos(p.x * 2.0 - t * 2.4));
  p += 0.13 * vec2(sin(p.y * 4.7 - t * 4.0), cos(p.x * 4.1 + t * 3.3));
  vec2 uv = p * 0.42 + 0.5;
  vec3 light = mix(texture(u_from, uv).rgb, texture(u_to, uv).rgb, u_swap);
  float grey = dot(light, vec3(0.3, 0.59, 0.11));
  light = max(mix(vec3(grey), light, 1.45), 0.0);

  float toCover = length(px - u_center) / u_size;
  float glow = exp(-toCover * toCover * 1.5) * (0.22 + u_bass * 0.5);
  float torch = exp(-pow(length(px - u_pointer) / unit * 3.2, 2.0));

  vec3 c = light * (0.2 + u_level * 0.13 + torch * 0.16);
  c += u_accent * glow * 0.6;
  // Under water everything goes dark and cold
  c = mix(c, c * vec3(0.25, 0.5, 0.75), u_dive);

  float vignette = smoothstep(1.25, 0.3, length((v_uv - 0.5) * vec2(1.35, 1.6)));
  c *= mix(0.3, 1.0, vignette);
  c += (hash(px + fract(u_time)) - 0.5) / 128.0; // hides banding
  color = vec4(c, 1.0);
}`;

/**
 * The cover, cut into shards. Every movement is an offset multiplied by "amount",
 * so at rest the shards meet exactly and the picture is whole.
 */
export const SHARD_VERT = `#version 300 es
in vec2 a_pos;     // vertex on the cover, -0.5..0.5
in vec2 a_center;  // middle of its shard
in vec4 a_rand;
in vec3 a_bary;
uniform vec2 u_res, u_center, u_hover, u_tilt;
uniform float u_size, u_time, u_hoverForce, u_burst, u_drag, u_beat, u_beatRadius;
uniform float u_swap, u_direction;
out vec2 v_uv;
out vec3 v_bary;
out vec3 v_normal;
out float v_amount;
out float v_flip;

mat3 rotation(vec3 axis, float a) {
  float c = cos(a), s = sin(a), o = 1.0 - c;
  return mat3(
    o * axis.x * axis.x + c, o * axis.x * axis.y + axis.z * s, o * axis.z * axis.x - axis.y * s,
    o * axis.x * axis.y - axis.z * s, o * axis.y * axis.y + c, o * axis.y * axis.z + axis.x * s,
    o * axis.z * axis.x + axis.y * s, o * axis.y * axis.z - axis.x * s, o * axis.z * axis.z + c);
}

void main() {
  float hover = u_hoverForce * smoothstep(0.32, 0.0, distance(a_center, u_hover));
  float ring = exp(-pow((length(a_center) - u_beatRadius) * 9.0, 2.0)) * u_beat;

  // A new cover sweeps in from the side the listener is heading to
  float order = (0.5 + a_center.x * u_direction) * 0.55 + a_rand.w * 0.12;
  float turn = smoothstep(0.0, 1.0, clamp((u_swap - order) / 0.33, 0.0, 1.0));
  float turning = sin(turn * 3.14159);
  float drag = abs(u_drag);

  float amount = hover + u_burst + ring * 0.4 + turning + drag * 0.7;
  vec3 axis = normalize(a_rand.xyz - 0.5 + vec3(0.0, 0.001, 0.0));
  float sway = sin(u_time * (0.5 + a_rand.x) + a_rand.y * 6.28) * u_burst;
  float angle = hover * (0.5 + a_rand.w * 0.8) + ring * 0.25 + turning * 1.7
    + u_burst * (0.6 + a_rand.w * 1.6) + sway * 0.4 + drag * a_rand.z * 1.4;
  mat3 spin = rotation(axis, angle);

  vec3 local = vec3(a_pos - a_center, 0.0);
  vec3 p = vec3(a_pos, 0.0) + (spin * local - local);
  vec2 away = a_center - u_hover;
  p.xy += away / (length(away) + 0.08) * hover * 0.05;
  p.xy += a_center * u_burst * (0.35 + a_rand.x * 0.9);
  p.y += sway * 0.03;
  p.x += u_drag * (0.55 + a_rand.x * 0.9);
  p.z += hover * (0.05 + a_rand.y * 0.12) + ring * 0.09 + turning * (0.1 + a_rand.y * 0.35)
    + u_burst * (a_rand.y - 0.35) * 0.9;

  mat3 tilt = rotation(vec3(0.0, 1.0, 0.0), u_tilt.x) * rotation(vec3(1.0, 0.0, 0.0), u_tilt.y);
  vec3 world = tilt * p * u_size;
  float focal = 1500.0 * max(u_size / 440.0, 0.4);
  float perspective = focal / max(focal - world.z, focal * 0.1);
  vec2 screen = (u_center + world.xy * perspective) / u_res * 2.0 - 1.0;
  gl_Position = vec4(screen, -world.z / (u_size * 4.0), 1.0);

  v_uv = a_pos + 0.5;
  v_bary = a_bary;
  v_normal = tilt * spin * vec3(0.0, 0.0, 1.0);
  v_amount = clamp(amount, 0.0, 1.0);
  v_flip = step(0.5, turn);
}`;

export const SHARD_FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
in vec3 v_bary;
in vec3 v_normal;
in float v_amount;
in float v_flip;
out vec4 color;
uniform sampler2D u_from, u_to;
uniform vec3 u_accent;
uniform vec2 u_tilt;
uniform float u_dive;

void main() {
  vec3 art = mix(texture(u_from, v_uv).rgb, texture(u_to, v_uv).rgb, v_flip);
  vec3 n = normalize(v_normal);
  if (n.z < 0.0) n = -n;

  vec3 light = normalize(vec3(0.35 + u_tilt.x * 2.0, 0.55 - u_tilt.y * 2.0, 0.8));
  float shine = pow(max(dot(n, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 38.0);
  vec3 c = art * mix(1.0, 0.35 + 0.85 * max(dot(n, light), 0.0), v_amount);
  c += shine * v_amount * 0.3;

  // Glass edges catch the light only once the shard has moved
  vec3 width = fwidth(v_bary) * 1.3;
  vec3 near = smoothstep(vec3(0.0), width, v_bary);
  float edge = 1.0 - min(min(near.x, near.y), near.z);
  c += edge * v_amount * mix(u_accent, vec3(1.0), 0.55) * 0.55;

  // A soft sheen that follows the tilt, like a print behind glass
  c += 0.05 * smoothstep(0.35, 0.0, abs(v_uv.x + v_uv.y - 1.0 - u_tilt.x * 5.0));
  c = mix(c, c * vec3(0.35, 0.62, 0.85), u_dive * 0.8);
  color = vec4(c, 1.0);
}`;

export const DUST_VERT = `#version 300 es
in vec4 a_rand;
uniform vec2 u_res, u_tilt;
uniform float u_time, u_treble, u_dive, u_dpr;
out float v_alpha;
void main() {
  float depth = 0.25 + a_rand.z * 0.75;
  vec2 p = a_rand.xy;
  p.y = fract(p.y + u_time * 0.012 * depth * (1.0 + u_dive * 5.0));
  p.x += sin(u_time * 0.25 * depth + a_rand.w * 6.28) * 0.015;
  p -= vec2(u_tilt.x, -u_tilt.y) * depth * 0.18;
  gl_Position = vec4(p * 2.2 - 1.1, 0.0, 1.0);
  gl_PointSize = (1.0 + a_rand.w * 2.2) * depth * u_dpr * (1.0 + u_treble);
  v_alpha = depth * (0.12 + u_treble * 0.7 + u_dive * 0.25) * (0.5 + 0.5 * sin(u_time * (0.4 + a_rand.w) + a_rand.x * 40.0));
}`;

export const DUST_FRAG = `#version 300 es
precision mediump float;
in float v_alpha;
out vec4 color;
uniform vec3 u_accent;
void main() {
  float d = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
  color = vec4(mix(u_accent, vec3(1.0), 0.6) * d * v_alpha, 0.0);
}`;
