import type { Word } from '../engine/scene';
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
void main() {
  float tick = floor(time * 32.0);
  float band = floor(uv.y * 24.0);
  float shift = (hash(vec2(band, tick)) - 0.5) * step(0.5, hash(vec2(tick, band))) * amount * 0.25;
  float split = amount * 0.012;
  vec2 p = vec2(uv.x + shift, uv.y);
  vec3 now = vec3(texture(tex, fold(p + vec2(split, 0.0))).r, texture(tex, fold(p)).g, texture(tex, fold(p - vec2(split, 0.0))).b);
  // the 1/255 lets faint ghosts die: with 8 bit colour, multiplying alone rounds back up
  color = vec4(max(now, texture(previous, uv).rgb * decay - 1.0 / 255.0), 1.0);
}`;

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => linear(i / 255));

export function createRenderer(canvas: HTMLCanvasElement, media: Media) {
  const painter = createWordPainter(media);
  const gl = canvas.getContext('webgl2', { antialias: false }) /* blit needs a single-sample canvas */;
  if (!gl) throw new Error('WebGL2 non disponibile in questo browser');
  let W = 1920;
  let H = 1080;
  let background = '#000000';
  const source = document.createElement('canvas');
  canvas.width = source.width = W;
  canvas.height = source.height = H;
  const ctx = source.getContext('2d')!;

  const program = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader)!);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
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
  return {
    /** A file the last frame asked for and is not loaded, or ''. */
    missing: () => missing,
    /** Changes the size of the video output and the colour behind the text. */
    setOutput(width: number, height: number, color: string) {
      background = color;
      if (width === W && height === H) return;
      W = canvas.width = source.width = width;
      H = canvas.height = source.height = height;
      for (const { texture } of [shown, next]) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
    },
    /** The last frame shown, as a PNG. */
    png(done: (blob: Blob | null) => void) {
      // read from our own target: the browser empties the screen buffer once it is shown
      const data = new Uint8ClampedArray(W * H * 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shown.framebuffer);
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
    draw(words: Word[], cycle: number, seconds: number, limitFlashes: boolean): boolean {
      missing = painter.frame(ctx, words, cycle, W, H, background);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, shown.texture);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      // whole-image effects: the strongest value among the visible words wins
      const strongest = (key: 'glitch' | 'kaleid' | 'trail') => Math.max(0, ...words.map((w) => w[key]));
      const trail = strongest('trail');
      gl.uniform1f(uAmount, strongest('glitch'));
      gl.uniform1f(uTime, cycle);
      gl.uniform1f(uAspect, W / H);
      gl.uniform1f(uSlices, strongest('kaleid'));
      // trail is the share kept after 1/60 s, so it looks the same at any frame rate
      gl.uniform1f(uDecay, trail && trail ** ((seconds - shownAt) * 60));

      gl.bindFramebuffer(gl.FRAMEBUFFER, next.framebuffer);
      gl.viewport(0, 0, W, H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      copy(next.framebuffer, probe.framebuffer, PROBE_W, PROBE_H);
      const allowed = !limitFlashes || limiter.allow(seconds, flashGrid());
      if (allowed) {
        copy(next.framebuffer, null, W, H); // not copying leaves the previous frame on screen
        [shown, next] = [next, shown];
        shownAt = seconds;
      }
      return allowed;
    },
  };
}
