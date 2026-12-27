// Tilts a flat picture in 3D. Canvas 2D has no perspective, so a tiny WebGL canvas of its own does it.
const VERTEX = `#version 300 es
uniform vec2 size;
uniform float ax, ay;
out vec2 uv;
void main() {
  uv = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec3 p = vec3((uv - 0.5) * size, 0.0);
  p = vec3(p.x, p.y * cos(ax), p.y * sin(ax));
  p = vec3(p.x * cos(ay) - p.z * sin(ay), p.y, p.x * sin(ay) + p.z * cos(ay));
  float eye = size.y * 1.5; // distance of the viewer
  float w = 1.0 + p.z / eye;
  gl_Position = vec4(p.x * 2.0 / size.x, -p.y * 2.0 / size.y, 0.0, w);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D tex;
in vec2 uv;
out vec4 color;
void main() { color = texture(tex, uv); }`;

export function createPerspective() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2')!;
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
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const [size, ax, ay] = ['size', 'ax', 'ay'].map((name) => gl.getUniformLocation(program, name));

  /** Angles in turns. The result is valid until the next call. */
  return (picture: HTMLCanvasElement, tiltx: number, tilty: number) => {
    if (canvas.width !== picture.width || canvas.height !== picture.height) {
      canvas.width = picture.width;
      canvas.height = picture.height;
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform1f(ax, tiltx * 2 * Math.PI);
    gl.uniform1f(ay, tilty * 2 * Math.PI);
    gl.clear(gl.COLOR_BUFFER_BIT); // this canvas is never shown, so the browser never empties it
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return canvas;
  };
}
