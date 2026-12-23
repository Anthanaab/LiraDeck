import { empty } from "./depth.js";

// Même rendu que depth.js, calculé par la carte graphique : une première passe
// garde la profondeur et la matière du point le plus proche, la seconde l’éclaire.
// Un seul contexte par fenêtre sert à tous les hologrammes.
// Décalage de 0,5 : un pixel WebGL s’évalue en son centre, celui de depth.js en son coin.
const meshPass = [
  `#version 300 es
  in vec3 spot;
  in float light;
  uniform vec2 size;
  out float depth;
  flat out float material;
  void main() {
    vec2 at = (spot.xy + 0.5) / size * 2.0 - 1.0;
    gl_Position = vec4(at, -spot.z / 4096.0, 1.0);
    depth = spot.z;
    material = light;
  }`,
  `#version 300 es
  precision highp float;
  in float depth;
  flat in float material;
  out vec4 surface;
  void main() { surface = vec4(depth, material, 0.0, 1.0); }`,
];
const lightPass = [
  `#version 300 es
  void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`,
  `#version 300 es
  precision highp float;
  uniform highp sampler2D surface;
  uniform float frequency;
  uniform vec3 tint;
  uniform bool tinted;
  out vec4 pixel;
  void main() {
    ivec2 size = textureSize(surface, 0);
    ivec2 at = ivec2(gl_FragCoord.xy);
    at.y = size.y - 1 - at.y;
    pixel = vec4(0.0);
    if (any(lessThan(at, ivec2(1))) || any(greaterThan(at, size - 2))) return;
    vec2 here = texelFetch(surface, at, 0).rg;
    float z = here.r;
    if (z == ${empty.toFixed(1)}) return;
    float dx = (texelFetch(surface, at + ivec2(1, 0), 0).r - texelFetch(surface, at - ivec2(1, 0), 0).r) * 0.5;
    float dy = (texelFetch(surface, at + ivec2(0, 1), 0).r - texelFetch(surface, at - ivec2(0, 1), 0).r) * 0.5;
    float normal = 1.0 / sqrt(1.0 + dx * dx + dy * dy);
    float edge = 1.0 - normal;
    float rim = edge * (0.42 + 0.58 * edge);
    float key = max(0.0, (dx * 0.45 + dy * 0.82 + 0.32) * normal);
    float wave = 0.5 + 0.5 * cos((float(at.y) + 0.145 * z) * frequency);
    float bands = wave * wave * wave * (0.66 + 0.34 * normal);
    float glow = here.g == 255.0 ? 1.0 : 0.0;
    float level = (here.g - 32.0) / 330.0 + 0.12 + key * 0.15 + bands * 0.33 + rim * 0.76;
    float low = 10.0 + rim * 92.0 + bands * 26.0 + glow * 143.0;
    float mid = 46.0 + level * 163.0 + rim * 64.0;
    float high = 102.0 + level * 185.0 + rim * 72.0;
    vec3 color = tinted
      ? mix(low + (mid - low) * 2.0 * tint, mid + (high - mid) * (2.0 * tint - 1.0), step(0.5, tint))
      : vec3(low, mid, high);
    float alpha = min(1.0, (128.0 + level * 171.0) / 255.0);
    pixel = vec4(clamp(color / 255.0, 0.0, 1.0) * alpha, alpha);
  }`,
];

function program(gl, sources) {
  const made = gl.createProgram();
  for (const [i, source] of sources.entries()) {
    const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(made) || "WebGL");
  return made;
}

// `caveat` accepte un rendu WebGL logiciel, plus lent que depth.js : tests seulement.
export function shipRenderer({ caveat = false } = {}) {
  const canvas = new OffscreenCanvas(3, 2);
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: !caveat,
    powerPreference: "low-power",
  });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;
  const mesh = program(gl, meshPass),
    light = program(gl, lightPass);
  const uniform = (made, name) => gl.getUniformLocation(made, name);
  const at = {
    size: uniform(mesh, "size"),
    frequency: uniform(light, "frequency"),
    tint: uniform(light, "tint"),
    tinted: uniform(light, "tinted"),
  };
  const [spot, value] = ["spot", "light"].map((name) =>
    gl.getAttribLocation(mesh, name),
  );
  const target = gl.createFramebuffer(),
    surface = gl.createTexture(),
    nearest = gl.createRenderbuffer();
  gl.bindTexture(gl.TEXTURE_2D, surface);
  for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, filter, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  let width = 0,
    height = 0;
  function resize(w, h) {
    if (w === width && h === height) return;
    canvas.width = width = w;
    canvas.height = height = h;
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA32F,
      w,
      h,
      0,
      gl.RGBA,
      gl.FLOAT,
      null,
    );
    gl.bindRenderbuffer(gl.RENDERBUFFER, nearest);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      surface,
      0,
    );
    gl.framebufferRenderbuffer(
      gl.FRAMEBUFFER,
      gl.DEPTH_ATTACHMENT,
      gl.RENDERBUFFER,
      nearest,
    );
    gl.viewport(0, 0, w, h);
  }
  // Une plaque a une matière unique : un point partagé par deux plaques est répété.
  const shapes = new Map();
  function prepare(faces) {
    if (shapes.has(faces)) return shapes.get(faces);
    const corners = [],
      lights = [],
      order = [];
    for (const { ids, light } of faces) {
      const first = corners.length;
      corners.push(...ids);
      for (let i = 0; i < ids.length; i++) lights.push(light);
      for (let i = 2; i < ids.length; i++)
        order.push(first, first + i - 1, first + i);
    }
    const shape = {
      corners,
      spots: new Float32Array(corners.length * 3),
      count: order.length,
      layout: gl.createVertexArray(),
      buffer: gl.createBuffer(),
    };
    gl.bindVertexArray(shape.layout);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lights), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(value);
    gl.vertexAttribPointer(value, 1, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, shape.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, shape.spots.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(spot);
    gl.vertexAttribPointer(spot, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint16Array(order),
      gl.STATIC_DRAW,
    );
    shapes.set(faces, shape);
    return shape;
  }
  gl.depthFunc(gl.LESS);
  return {
    lost: () => gl.isContextLost(),
    // Renvoie l’image, prête à être posée dans un contexte « bitmaprenderer ».
    draw({ faces, points }, w, h, frequency, tint) {
      resize(w, h);
      const shape = prepare(faces);
      shape.corners.forEach((id, i) => {
        shape.spots[i * 3] = points[id];
        shape.spots[i * 3 + 1] = points[id + 1];
        shape.spots[i * 3 + 2] = points[id + 2];
      });
      gl.bindVertexArray(shape.layout);
      gl.bindBuffer(gl.ARRAY_BUFFER, shape.buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, shape.spots);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.useProgram(mesh);
      gl.uniform2f(at.size, w, h);
      gl.enable(gl.DEPTH_TEST);
      gl.clearBufferfv(gl.COLOR, 0, [empty, 0, 0, 0]);
      gl.clearBufferfv(gl.DEPTH, 0, [1]);
      gl.drawElements(gl.TRIANGLES, shape.count, gl.UNSIGNED_SHORT, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(light);
      gl.uniform1f(at.frequency, frequency);
      gl.uniform1i(at.tinted, tint ? 1 : 0);
      gl.uniform3fv(at.tint, tint || [0, 0, 0]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return gl.isContextLost() ? null : canvas.transferToImageBitmap();
    },
  };
}
