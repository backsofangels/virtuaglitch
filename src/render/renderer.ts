import type { Before } from '../engine/engine';
import { between, type Word } from '../engine/scene';
import type { Media } from './media';
import { createWordPainter } from './words';
import { FlashLimiter } from './flashLimiter';

const PROBE_W = 160;
const PROBE_H = 90;
const GRID = 8;

const VERTEX = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID & 1) * 2, gl_VertexID & 2); // one triangle covering the screen
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;

// Glitch is derived from the cycle position only: same instant, same image.
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D tex, previous;
uniform float amount, time, slices, decay, aspect;
in vec2 uv;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// folds the screen into mirrored wedges around the centre
vec2 fold(vec2 p) {
  if (slices < 2.0) return p;
  vec2 q = (p - 0.5) * vec2(aspect, 1.0);
  float wedge = 6.2831853 / slices;
  float a = abs(mod(atan(q.y, q.x), wedge) - wedge * 0.5);
  return length(q) * vec2(cos(a), sin(a)) * vec2(1.0 / aspect, 1.0) + 0.5;
}
// the image spread into a small rainbow, as through a bad lens
vec3 spread(vec2 p, float width) {
  if (width <= 0.0) return texture(tex, fold(p)).rgb;
  vec3 sum = vec3(0.0), total = vec3(0.0);
  for (int i = 0; i < 9; i++) {
    float t = float(i) / 8.0;
    vec3 w = vec3(smoothstep(0.65, 0.0, t), 1.0 - abs(t - 0.5) * 2.0, smoothstep(0.35, 1.0, t));
    sum += texture(tex, fold(p + vec2((0.5 - t) * 2.0 * width, 0.0))).rgb * w;
    total += w;
  }
  return sum / total;
}
void main() {
  vec2 p = uv;
  float width = 0.0, lines = 1.0;
  if (amount > 0.0) {
    float tick = floor(time * 32.0);
    // calm moments between the bursts: the word stays readable
    float a = amount * mix(0.2, 1.0, step(0.65 - 0.45 * amount, hash(vec2(tick, 3.0))));
    // torn bands of uneven height; most move a little, few a lot
    float zone = floor(uv.y * 7.0);
    float parts = 1.0 + floor(hash(vec2(zone, floor(tick * 0.5))) * 6.0);
    float band = zone * 8.0 + floor(fract(uv.y * 7.0) * parts);
    float torn = step(1.0 - 0.45 * a, hash(vec2(band, tick)));
    float d = hash(vec2(tick, band + 0.5)) * 2.0 - 1.0;
    p.x += torn * d * abs(d) * 0.16 * a;
    // every line of the screen trembles
    p.x += (hash(vec2(floor(uv.y * 360.0), tick)) - 0.5) * 0.007 * a;
    // blocks that arrive in the wrong place
    vec2 cell = floor(uv * vec2(16.0, 12.0));
    float lost = step(1.0 - 0.09 * a, hash(cell + tick * 0.37));
    p += lost * (vec2(hash(cell.yx + tick), hash(cell + 7.0 + tick)) - 0.5) * vec2(0.14, 0.1);
    width = a * (0.002 + 0.006 * hash(vec2(tick, 9.0)) + 0.007 * torn);
    lines = 1.0 - 0.3 * a * step(0.5, fract(uv.y * 270.0));
  }
  vec3 now = spread(p, width) * lines;
  // the 1/255 lets faint ghosts die: with 8 bit colour, multiplying alone rounds back up
  color = vec4(max(now, texture(previous, uv).rgb * decay - 1.0 / 255.0), 1.0);
}`;

// Lens and film, on the finished picture: never fed back into the trail.
const LOOK = `#version 300 es
precision highp float;
uniform sampler2D tex;
uniform float glow, film, time, aspect;
in vec2 uv;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 soft(float level) {
  // four taps around the point hide the squares of the small copies
  vec2 d = 0.75 * exp2(level) / vec2(textureSize(tex, 0));
  return 0.25 * (textureLod(tex, uv + d, level).rgb + textureLod(tex, uv - d, level).rgb
    + textureLod(tex, uv + vec2(d.x, -d.y), level).rgb + textureLod(tex, uv + vec2(-d.x, d.y), level).rgb);
}
void main() {
  vec2 centre = uv - 0.5;
  vec2 fringe = centre * dot(centre, centre) * film * 0.012;
  vec3 c = vec3(textureLod(tex, uv - fringe, 0.0).r, textureLod(tex, uv, 0.0).g, textureLod(tex, uv + fringe, 0.0).b);
  if (glow > 0.0) {
    // as in a lens: little right at the edge, and a long way out before it is gone
    vec3 halo = 0.14 * soft(2.0) + 0.13 * soft(3.0) + 0.15 * soft(4.0) + 0.17 * soft(5.0) + 0.2 * soft(6.0) + 0.21 * soft(7.0);
    // light areas do not glow into the dark letters on them
    float around = dot(soft(7.0), vec3(0.2126, 0.7152, 0.0722));
    halo *= (1.0 - smoothstep(0.3, 0.6, around)) * glow;
    halo = pow(halo, vec3(0.85)) * 0.8; // thin letters spread little light, but must show it
    // only around the shapes: added on top of them it would shift their colour
    c += halo * (1.0 - max(c.r, max(c.g, c.b)));
  }
  c *= 1.0 - film * 0.55 * smoothstep(0.35, 1.05, length(centre * vec2(aspect, 1.0)));
  // the last term breaks the bands of 8 bit colour in soft gradients
  float noise = hash(gl_FragCoord.xy + floor(time * 48.0) * vec2(17.0, 31.0)) - 0.5;
  color = vec4(c + noise * (film * 0.11 + 1.0 / 255.0), 1.0);
}`;

const SHUTTER = 0.04; // seconds, at motionblur 1: a full frame of 24 per second film
const SAMPLES = 16; // at most

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => linear(i / 255));

export function createRenderer(canvas: HTMLCanvasElement, media: Media) {
  const painter = createWordPainter(media);
  const gl = canvas.getContext('webgl2', { antialias: false }) /* blit needs a single-sample canvas */;
  if (!gl) throw new Error('WebGL2 is not available in this browser');
  let W = 1920;
  let H = 1080;
  let background = '#000000';
  const source = document.createElement('canvas');
  canvas.width = source.width = W;
  canvas.height = source.height = H;
  const ctx = source.getContext('2d')!;

  // motion blur: several instants averaged into one picture
  const average = document.createElement('canvas');
  average.width = W;
  average.height = H;
  const averageCtx = average.getContext('2d')!;

  const compile = (fragment: string) => {
    const program = gl.createProgram()!;
    for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader)!);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return program;
  };
  const lookProgram = compile(LOOK);
  const lookUniform = (name: string) => gl.getUniformLocation(lookProgram, name);
  const look = { glow: lookUniform('glow'), film: lookUniform('film'), time: lookUniform('time'), aspect: lookUniform('aspect') };
  const program = compile(FRAGMENT);
  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uAmount = uniform('amount');
  const uTime = uniform('time');
  const uSlices = uniform('slices');
  const uDecay = uniform('decay');
  const uAspect = uniform('aspect');
  gl.uniform1i(uniform('previous'), 1); // texture unit 1; 'tex' stays on 0

  const makeTexture = () => {
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  };

  const makeTarget = (width: number, height: number) => {
    const texture = makeTexture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const framebuffer = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, framebuffer };
  };
  // the trail reads the last shown frame while writing the next one
  let shown = makeTarget(W, H);
  let next = makeTarget(W, H);
  // the same frames after the look, when there is one
  let finished = makeTarget(W, H);
  let finishing = makeTarget(W, H);
  let onScreen = shown.framebuffer;
  let shownAt = 0;
  // small copy of the output, measured before showing the frame
  const probe = makeTarget(PROBE_W, PROBE_H);
  const pixels = new Uint8Array(PROBE_W * PROBE_H * 4);

  const copy = (from: WebGLFramebuffer, to: WebGLFramebuffer | null, width: number, height: number) => {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.LINEAR);
  };

  const textTexture = makeTexture();
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const limiter = new FlashLimiter();

  // luminance per cell, followed by saturated red per cell (red flashes can keep the same luminance)
  const flashGrid = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, probe.framebuffer);
    gl.readPixels(0, 0, PROBE_W, PROBE_H, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    const cells = GRID * GRID;
    const grid = new Float32Array(cells * 2);
    const counts = new Float32Array(cells);
    for (let y = 0; y < PROBE_H; y++)
      for (let x = 0; x < PROBE_W; x++) {
        const i = (y * PROBE_W + x) * 4;
        const cell = Math.floor((y * GRID) / PROBE_H) * GRID + Math.floor((x * GRID) / PROBE_W);
        const red = LINEAR[pixels[i]], green = LINEAR[pixels[i + 1]], blue = LINEAR[pixels[i + 2]];
        grid[cell] += 0.2126 * red + 0.7152 * green + 0.0722 * blue;
        grid[cells + cell] += Math.max(0, red - green - blue);
        counts[cell]++;
      }
    return grid.map((sum, i) => sum / counts[i % cells]);
  };

  let missing = '';
  let trail = 0;
  let glow = 0;
  let film = 0;
  return {
    /** A file the last frame asked for and is not loaded, or ''. */
    missing: () => missing,
    /** Changes the size of the video output and the colour behind the text. */
    setOutput(width: number, height: number, color: string) {
      background = color;
      if (width === W && height === H) return;
      W = canvas.width = source.width = average.width = width;
      H = canvas.height = source.height = average.height = height;
      for (const { texture } of [shown, next, finished, finishing]) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
    },
    /** The last frame shown, as a PNG. */
    png(done: (blob: Blob | null) => void) {
      // read from our own target: the browser empties the screen buffer once it is shown
      const data = new Uint8ClampedArray(W * H * 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, onScreen);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(data.buffer));
      const still = Object.assign(document.createElement('canvas'), { width: W, height: H });
      const ctx2 = still.getContext('2d')!;
      ctx2.putImageData(new ImageData(data, W, H), 0, 0);
      // WebGL rows go bottom up
      ctx2.globalCompositeOperation = 'copy';
      ctx2.setTransform(1, 0, 0, -1, 0, H);
      ctx2.drawImage(still, 0, 0);
      still.toBlob(done, 'image/png');
    },
    /** Returns false when the flash limiter held the previous frame. */
    draw(words: Word[], cycle: number, seconds: number, limitFlashes: boolean, before?: Before): boolean {
      const most = (key: 'motionblur' | 'glow' | 'film') => Math.max(0, ...words.map((w) => w[key] ?? 0));
      const shutter = most('motionblur') * SHUTTER;
      const now = { cycle, words };
      const then = shutter && before ? before(shutter) : now;
      const samples = shutter && before ? Math.min(SAMPLES, painter.steps(now, between(now, then, 1), W, H)) : 1;
      const moments = Array.from({ length: samples }, (_, i) => (i ? between(now, then, i / samples) : now));
      painter.prepare(moments, W, H);
      moments.forEach((moment, i) => {
        missing = painter.frame(ctx, moment.words, moment.cycle, W, H, background);
        if (samples === 1) return;
        averageCtx.globalAlpha = 1 / (i + 1);
        averageCtx.drawImage(source, 0, 0);
      });
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, shown.texture);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, samples > 1 ? average : source);
      // whole-image effects: the strongest value among the visible words wins
      const strongest = (key: 'glitch' | 'kaleid' | 'trail') => Math.max(0, ...words.map((w) => w[key]));
      // in a rest the last look stays and the trail keeps fading; cycle 0 with no words is Stop, which clears at once
      if (words.length || !cycle) [trail, glow, film] = [strongest('trail'), most('glow'), most('film')];
      gl.uniform1f(uAmount, strongest('glitch'));
      gl.uniform1f(uTime, cycle);
      gl.uniform1f(uAspect, W / H);
      gl.uniform1f(uSlices, strongest('kaleid'));
      // trail is the share kept after 1/60 s, so it looks the same at any frame rate
      gl.uniform1f(uDecay, trail && trail ** ((seconds - shownAt) * 60));

      gl.bindFramebuffer(gl.FRAMEBUFFER, next.framebuffer);
      gl.viewport(0, 0, W, H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      let result = next.framebuffer;
      if (glow || film) {
        gl.bindTexture(gl.TEXTURE_2D, next.texture);
        // the glow reads the smaller and smaller copies made here
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        if (glow) gl.generateMipmap(gl.TEXTURE_2D);
        else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.useProgram(lookProgram);
        gl.uniform1f(look.glow, glow);
        gl.uniform1f(look.film, film);
        gl.uniform1f(look.time, cycle);
        gl.uniform1f(look.aspect, W / H);
        result = finishing.framebuffer;
        gl.bindFramebuffer(gl.FRAMEBUFFER, result);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.useProgram(program);
      }
      copy(result, probe.framebuffer, PROBE_W, PROBE_H);
      const allowed = !limitFlashes || limiter.allow(seconds, flashGrid());
      if (allowed) {
        copy(result, null, W, H); // not copying leaves the previous frame on screen
        [shown, next] = [next, shown];
        if (result === finishing.framebuffer) [finished, finishing] = [finishing, finished];
        onScreen = result;
        shownAt = seconds;
      }
      return allowed;
    },
  };
}
