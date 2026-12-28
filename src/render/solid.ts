// Turns the flat picture of a word into a solid: tilted, with depth, lit like metal in a studio.
// A ray per pixel goes through the thickness of the letters, so sides, perspective and light are real.
const VERTEX = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID & 1) * 2, gl_VertexID & 2); // one triangle covering the picture
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;

// The height of the letters: their shape made soft, so that the edges become slopes.
const HEIGHT = `#version 300 es
precision highp float;
uniform sampler2D tex;
uniform vec2 along; // one step of the blur, in uv
uniform bool first;
in vec2 uv;
out vec4 color;
void main() {
  float sum = 0.0, total = 0.0;
  for (int i = -6; i <= 6; i++) {
    float w = exp(-float(i * i) / 9.0);
    vec4 c = texture(tex, uv + along * float(i));
    sum += w * (first ? c.a : c.r);
    total += w;
  }
  color = vec4(sum / total);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D tex, height;
uniform vec2 size, middle; // pixels; middle: the centre of the word, from the centre of the picture
uniform float ax, ay, depth, metal, soft, unit, light;
in vec2 uv;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f *= f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
vec2 at(vec2 q) { return q / size + 0.5; }
// y goes down, z away from the viewer
vec3 turn(vec3 p) {
  p = vec3(p.x, p.y * cos(ax) - p.z * sin(ax), p.y * sin(ax) + p.z * cos(ax));
  return vec3(p.x * cos(ay) - p.z * sin(ay), p.y, p.x * sin(ay) + p.z * cos(ay));
}
vec3 unturn(vec3 p) {
  p = vec3(p.x * cos(ay) + p.z * sin(ay), p.y, -p.x * sin(ay) + p.z * cos(ay));
  return vec3(p.x, p.y * cos(ax) + p.z * sin(ax), -p.y * sin(ax) + p.z * cos(ax));
}
// 0..1 per side: how much the surface falls there
vec2 slope(vec2 q) {
  vec2 d = vec2(max(1.0, soft * 0.5), 0.0);
  return vec2(texture(height, at(q - d.xy)).r - texture(height, at(q + d.xy)).r,
              texture(height, at(q - d.yx)).r - texture(height, at(q + d.yx)).r) * soft * 1.25 / d.x;
}
// what the metal mirrors: a dark studio, a large lamp above, a thin one on each side, a weak floor
float studio(vec3 r) {
  float up = -r.y;
  float e = 0.05 + 0.16 * smoothstep(0.25, -0.7, up);
  e += 1.15 * smoothstep(-0.02, 0.24, up) * smoothstep(1.0, 0.45, up);
  e += 0.9 * smoothstep(0.16, 0.0, abs(abs(r.x) - 0.72)) * smoothstep(0.8, 0.0, abs(r.y));
  return e;
}
void main() {
  vec2 s = vec2(uv.x - 0.5, 0.5 - uv.y) * size;
  float eye = size.y * 1.5; // distance of the viewer
  vec3 from = unturn(vec3(0.0, 0.0, -eye)), ray = unturn(vec3(s, eye));
  float t = -from.z / ray.z;
  if (t <= 0.0) { color = vec4(0.0); return; } // beyond the horizon of a strong tilt
  vec2 q = from.xy + ray.xy * t;
  bool inside = all(lessThan(abs(q), size * 0.5));
  vec4 face = inside ? texture(tex, at(q)) : vec4(0.0);
  vec4 result = face;
  if (face.a > 0.0 && metal + depth > 0.0) {
    vec3 base = face.rgb / face.a;
    vec2 fall = slope(q);
    vec2 p = (q - middle) / unit;
    // light from above catches the edges, even without metal
    vec3 lit = base * (0.94 + 0.3 * dot(fall, vec2(-0.5, -0.8)));
    if (metal > 0.0) {
      // no real surface is flat: it bends a little, and the reflections flow
      vec2 bend = vec2(0.10 * sin(p.x * 1.7 + p.y * 1.1), 0.34 * p.y - 0.07 + 0.09 * sin(p.x * 1.15 - p.y * 0.8) + 0.05 * sin(p.x * 2.9));
      vec3 n = turn(normalize(vec3(fall * 1.1 + bend, -1.0)));
      float e = studio(reflect(normalize(vec3(s, eye)), n));
      e *= 0.9 + 0.2 * noise(vec2(q.x / 90.0, q.y / 1.3)); // brushed
      float beam = (p.x + 0.35 * p.y - light + fall.x * 0.5) / 0.2;
      e += 1.3 * exp(-beam * beam);
      // coloured metal tints what it mirrors, except the strongest light
      vec3 mirrored = 1.0 - exp(-1.7 * (base * e + 0.35 * max(0.0, e - 0.8)));
      lit = mix(lit, mirrored, metal);
    }
    result = vec4(lit * face.a, face.a);
  }
  if (depth > 0.0 && face.a < 0.996) {
    // through the thickness: seen from slightly above, narrowing with the distance
    float end = (depth - from.z) / ray.z;
    vec2 far = from.xy + ray.xy * end;
    far = far * (1.0 + depth / eye) - vec2(0.0, depth * 0.5);
    int steps = int(clamp(length(far - q), 2.0, 72.0));
    float most = face.a;
    for (int i = 1; i <= steps; i++) {
      float z = float(i) / float(steps);
      vec2 p = mix(q, far, z);
      vec4 c = texture(tex, at(p));
      if (c.a <= most + 0.004 || any(greaterThan(abs(p), size * 0.5))) continue;
      vec2 out2 = slope(p);
      out2 /= max(0.001, length(out2));
      // a lamp on the left, a weaker one on the right, and what comes up from the floor
      float lamp = 0.07 + 0.5 * max(0.0, -out2.x) + 0.2 * max(0.0, out2.x) + 0.17 * max(0.0, out2.y);
      lamp *= exp(-1.1 * z);
      result += vec4(c.rgb / c.a * lamp, 1.0) * (c.a - most);
      most = c.a;
      if (most > 0.996) break;
    }
  }
  color = result;
}`;

export interface Solid {
  tiltx: number; // turns
  tilty: number;
  depth: number; // pixels
  metal: number; // 0..1
  unit: number; // size of the letters in pixels
  x: number; // centre of the word, in pixels from the centre of the picture
  y: number;
  light: number; // where the moving light is, in units from the centre of the word
}

export function createSolid() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: false })!;
  const build = (fragment: string) => {
    const program = gl.createProgram()!;
    for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader)!);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    return { program, at: (name: string) => gl.getUniformLocation(program, name) };
  };
  const texture = () => {
    const made = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return made;
  };
  // 8 bits would show as steps on the slopes
  const deep = !!gl.getExtension('EXT_color_buffer_float');
  const picture = texture();
  const targets = [0, 1].map(() => ({ texture: texture(), framebuffer: gl.createFramebuffer()! }));
  const height = build(HEIGHT);
  const [along, first] = [height.at('along'), height.at('first')];
  const solid = build(FRAGMENT);
  gl.uniform1i(solid.at('height'), 1);
  const at = Object.fromEntries(['size', 'middle', 'ax', 'ay', 'depth', 'metal', 'soft', 'unit', 'light'].map((name) => [name, solid.at(name)]));

  /** The result is valid until the next call. */
  return (source: HTMLCanvasElement, look: Solid) => {
    const { width, height: tall } = source;
    const [w, h] = [Math.ceil(width / 2), Math.ceil(tall / 2)];
    gl.activeTexture(gl.TEXTURE0);
    if (canvas.width !== width || canvas.height !== tall) {
      Object.assign(canvas, { width, height: tall });
      for (const target of targets) {
        gl.bindTexture(gl.TEXTURE_2D, target.texture);
        if (deep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.HALF_FLOAT, null);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
      }
    }
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    const soft = Math.max(1.5, look.unit * 0.017);
    if (look.depth || look.metal) {
      gl.useProgram(height.program);
      gl.viewport(0, 0, w, h);
      targets.forEach((target, i) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
        gl.uniform2f(along, i ? 0 : (soft * 0.47) / width, i ? (soft * 0.47) / tall : 0);
        gl.uniform1i(first, i ? 0 : 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindTexture(gl.TEXTURE_2D, target.texture);
      });
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, targets[1].texture);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, picture);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, tall);
    gl.useProgram(solid.program);
    gl.uniform2f(at.size, width, tall);
    gl.uniform2f(at.middle, look.x, look.y);
    gl.uniform1f(at.ax, look.tiltx * 2 * Math.PI);
    gl.uniform1f(at.ay, look.tilty * 2 * Math.PI);
    gl.uniform1f(at.depth, look.depth);
    gl.uniform1f(at.metal, look.metal);
    gl.uniform1f(at.soft, soft);
    gl.uniform1f(at.unit, look.unit);
    gl.uniform1f(at.light, look.light);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return canvas;
  };
}
