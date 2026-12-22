// Draws sheets of paper with WebGL, shadows and torn edges included.
const VERTEX = `
attribute vec3 place; attribute vec2 spot; attribute vec3 facing; attribute float torn;
uniform vec4 frame; uniform float size, lift; uniform mediump float shade;
varying vec2 at; varying vec3 normal; varying float edge;
void main() {
  vec3 p = place;
  if (shade > 0.5) { p.xy += vec2(0.25, -0.35) * p.z + vec2(0.012, -0.018); p.z = 0.0; }
  float near = 1.0 + p.z * 0.35;
  gl_Position = vec4(frame.xy + p.xy * size * near * frame.zw, -(p.z * 0.2 + lift), 1.0);
  at = spot; normal = facing; edge = torn;
}`;
const PIXEL = `
precision mediump float;
uniform sampler2D paper; uniform float shade;
varying vec2 at; varying vec3 normal; varying float edge;
void main() {
  if (shade > 0.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, 0.28); return; }
  vec3 n = normalize(normal);
  vec3 color = n.z > 0.0 ? texture2D(paper, at).rgb : vec3(0.95, 0.93, 0.89);
  float back = n.z > 0.0 ? 0.0 : 1.0;
  if (n.z < 0.0) n = -n;
  color = mix(color, vec3(0.98, 0.96, 0.92), smoothstep(0.72, 0.86, edge));
  float light = mix(0.42, 0.62, back) + mix(0.66, 0.44, back) * max(dot(n, normalize(vec3(-0.4, 0.55, 0.85))), 0.0);
  float shine = pow(max(dot(n, normalize(vec3(-0.25, 0.35, 0.95))), 0.0), 40.0) * 0.12;
  gl_FragColor = vec4(color * light + shine, 1.0);
}`;
const WIDTH = 9; // numbers per point

export class View {
  constructor(canvas) {
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
    if (!gl) throw new Error("no WebGL");
    this.canvas = canvas;
    this.gl = gl;
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, PIXEL]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("WebGL program failed");
    gl.useProgram(program);
    this.at = Object.fromEntries(["frame", "size", "lift", "shade"].map((name) => [name, gl.getUniformLocation(program, name)]));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    let offset = 0;
    for (const [name, many] of [["place", 3], ["spot", 2], ["facing", 3], ["torn", 1]]) {
      const where = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(where);
      gl.vertexAttribPointer(where, many, gl.FLOAT, false, WIDTH * 4, offset * 4);
      offset += many;
    }
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.points = new Float32Array(0);
    this.facing = new Float32Array(0);
  }

  texture(picture) {
    const { gl } = this, texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return texture;
  }

  /** What comes next is drawn over everything so far. */
  above() { this.gl.clear(this.gl.DEPTH_BUFFER_BIT); }

  drop(texture) { this.gl.deleteTexture(texture); }

  /** Clears the page. `middle` and sizes are in CSS pixels. */
  begin(middle) {
    const { gl, canvas } = this;
    const sharp = Math.min(devicePixelRatio || 1, 2), width = canvas.clientWidth, height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * sharp) || canvas.height !== Math.round(height * sharp)) {
      canvas.width = Math.round(width * sharp);
      canvas.height = Math.round(height * sharp);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(this.at.frame, (middle.x / width) * 2 - 1, 1 - (middle.y / height) * 2, 2 / width, 2 / height);
  }

  flat(texture, size, lift) {
    const { gl } = this, points = [];
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) points.push(x, y, 0, (x + 1) / 2, (y + 1) / 2, 0, 0, 1, 0);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.DYNAMIC_DRAW);
    this.paint(6, texture, size, lift, 0);
  }

  paper(paper, texture, size, lift) {
    const { position, rest, torn, triangles, count } = paper;
    if (this.facing.length < position.length) this.facing = new Float32Array(position.length);
    if (this.points.length < triangles.length * 3 * WIDTH) this.points = new Float32Array(triangles.length * 3 * WIDTH);
    const { facing, points, gl } = this;
    facing.fill(0, 0, count * 3);
    for (const [a, b, c] of triangles) {
      const A = a * 3, B = b * 3, C = c * 3;
      const ux = position[B] - position[A], uy = position[B + 1] - position[A + 1], uz = position[B + 2] - position[A + 2];
      const vx = position[C] - position[A], vy = position[C + 1] - position[A + 1], vz = position[C + 2] - position[A + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      facing[A] += nx; facing[A + 1] += ny; facing[A + 2] += nz;
      facing[B] += nx; facing[B + 1] += ny; facing[B + 2] += nz;
      facing[C] += nx; facing[C + 1] += ny; facing[C + 2] += nz;
    }
    let n = 0;
    for (const triangle of triangles) {
      for (const i of triangle) {
        points[n++] = position[i * 3]; points[n++] = position[i * 3 + 1]; points[n++] = position[i * 3 + 2];
        points[n++] = (rest[i * 2] + 1) / 2; points[n++] = (rest[i * 2 + 1] + 1) / 2;
        points[n++] = facing[i * 3]; points[n++] = facing[i * 3 + 1]; points[n++] = facing[i * 3 + 2];
        points[n++] = torn[i];
      }
    }
    gl.bufferData(gl.ARRAY_BUFFER, points.subarray(0, n), gl.DYNAMIC_DRAW);
    this.paint(n / WIDTH, texture, size, lift + 0.001, 1);
    this.paint(n / WIDTH, texture, size, lift + 0.002, 0);
  }

  paint(count, texture, size, lift, shade) {
    const { gl, at } = this;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1f(at.size, size);
    gl.uniform1f(at.lift, lift);
    gl.uniform1f(at.shade, shade);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  }
}
