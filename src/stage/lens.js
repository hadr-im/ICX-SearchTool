// The lens: a photo that is sharp in the middle and loses focus and light towards the sides, drawn by the graphics card.
// Its frame: a gold arc on each side, a hairline outside it and fine marks inside, open at the top and bottom.
// Photos change with a fade: the old one moves slightly closer as it goes, the new one settles into place.
// Meanwhile the arcs draw in and open again, and a light runs along them.

// The looks of the frame. arc: thickness, line: the hairline outside, marks: strength of the marks, long: their length, gap: dark band between the photo and the arc, dark: how dark the surroundings get
const LOOK = { arc: 0.0062, line: 0.8, marks: 0.5, long: 0.042, gap: 0, dark: 0.5 }
const KEEP = 14 // photos kept on the graphics card
const NIGHT = [0.008, 0.035, 0.066] // the night blue of the site

const VERT = `#version 300 es
in vec2 at; void main() { gl_Position = vec4(at, 0.0, 1.0); }`

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D tA, tB;
uniform vec4 rA, rB;      // where each photo lies on the screen, in pixels
uniform vec2 uSize, uC, texA, texB;
uniform float uDpr, uR, uR0, uM, uDir, uTwist, uEdge, uSoft, uFoot, uFloor, uGlass, uHas, uOpen, uFrame, uSpan, uRot, uGlint, uBare, uDive;
uniform float uShade, uHem;
uniform vec3 uNight;      // the colour the floor and the top darken to
uniform float uArc, uLine, uMarks, uLong, uGap, uDark;
out vec4 color;

const float PI = 3.14159265;

float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float ease(float t) { t = clamp(t, 0.0, 1.0); return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
vec3 at(sampler2D t, vec4 r, vec2 tex, vec2 p, float spread) { return textureLod(t, (p - r.xy) / r.zw, log2(max(1.0, tex.x / r.z * max(1.0 / uDpr, spread)))).rgb; }

vec3 blur(sampler2D t, vec4 r, vec2 tex, vec2 p, float radius) {
  vec3 sum = vec3(0.0);
  float a0 = noise(gl_FragCoord.xy) * 6.2831;
  for (int i = 0; i < 20; i++) {
    float f = (float(i) + 0.5) / 20.0, a = float(i) * 2.39996323 + a0;
    sum += at(t, r, tex, p + vec2(cos(a), sin(a)) * sqrt(f) * radius, radius * 0.42);
  }
  return sum / 20.0;
}

// where the two photos are sampled: the old one drifts closer, the new one settles
vec2 goes(vec2 v) { return uC + v * (1.0 - uDive * ease(uM) - 0.14 * uTwist); }
vec2 comes(vec2 v) { return uC + v * (1.0 - 0.07 * (1.0 - ease(uM)) - 0.14 * uTwist); }
float fade() { return smoothstep(0.06, 0.94, uM) * uHas; }

vec3 inside(vec2 v, float d) {
  float m = fade();
  vec3 col = m < 1.0 ? at(tA, rA, texA, goes(v), 1.0) : vec3(0.0);
  if (m > 0.0) col = mix(col, at(tB, rB, texB, comes(v), 1.0), m);
  // a touch more depth than the picture around it
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.18 * uGlass);
  return col * (1.0 - 0.35 * smoothstep(0.86, 1.0, d / uR) * (1.0 - uOpen) * uGlass);
}

// The frame, lit from above. Returns colour and cover.
vec4 over(vec4 under, vec3 c, float a) { return vec4(mix(under.rgb, c, a), under.a + (1.0 - under.a) * a); }
vec4 frame(vec4 col, vec2 v, float d) {
  float px = 1.0 / uDpr, small = smoothstep(46.0, 110.0, uR), y = v.y / uR;
  float cut = 0.645 * uSpan, reach = abs(y), level = 1.0 - smoothstep(cut - px / uR, cut + px / uR, reach);
  float along = clamp(reach / max(cut, 0.001), 0.0, 1.0);
  vec3 gold = mix(vec3(0.98, 0.89, 0.66), vec3(0.82, 0.62, 0.27), smoothstep(-0.62, 0.02, y));
  gold = mix(gold, vec3(0.42, 0.29, 0.11), smoothstep(0.0, 0.66, y));
  float glint = exp(-pow((y - uGlint) / 0.17, 2.0));
  gold += (vec3(1.0, 0.97, 0.88) - gold) * glint * 0.85;

  // the arc: full in the middle, fine at both ends
  float half_ = max(uR * uArc * mix(1.0, 0.42, along * along), 0.55), off = d - uR;
  float a = (1.0 - smoothstep(half_ - px * 0.5, half_ + px * 0.5, abs(off))) * level;
  vec3 c = gold * (0.86 + 0.24 * smoothstep(-half_, half_, off));
  // a dark band sets the photo apart from the arc
  float ends = 1.0 - smoothstep(0.72, 1.0, along), band = smoothstep(uR * 0.962, uR * 0.975, d) * (1.0 - step(uR, d));
  col = over(col, vec3(0.008, 0.03, 0.055), band * ends * uGap * uFrame * small * 0.85);
  float shadow = exp(-abs(off) / (uR * 0.016)) * 0.22 * (1.0 - smoothstep(0.45, 1.0, along)) * small;
  col = over(col, vec3(0.0), shadow * uFrame);
  col = over(col, c, a * uFrame);
  // the hairline outside it
  a = (1.0 - smoothstep(0.1, 0.55 + px * 0.5, abs(d - uR * (1.024 + uArc)))) * level;
  col = over(col, gold, a * uFrame * uLine * small);
  // the marks inside it
  float step_ = 2.0 * PI / (uR > 240.0 ? 300.0 : 200.0), side = abs(fract((atan(v.y, v.x) + uRot) / step_) - 0.5) * step_ * d;
  a = (1.0 - smoothstep(0.35, 0.55 + px * 0.5, side)) * smoothstep(0.0, px, d - uR * (0.955 - uLong)) * smoothstep(0.0, px, uR * 0.955 - d);
  float yy = abs(y), span = 0.645 * min(1.0, uSpan * 1.35);
  a *= 1.0 - smoothstep(span * 0.82, span, yy);
  return over(col, mix(vec3(0.93, 0.89, 0.8), vec3(1.0, 0.95, 0.8), glint), a * uFrame * small * uMarks * (1.0 + 0.6 * glint));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr, v = p - uC;
  float d = length(v), px = 1.0 / uDpr;
  if (uBare > 0.5) { color = frame(vec4(0.0), v, d); return; }
  // the sides are cut clean along the arcs. The top and bottom melt into the picture when the lens is open.
  float side = mix(1.0, smoothstep(0.42, 0.765, abs(v.x) / max(d, 1.0)), uOpen);
  float in_ = 1.0 - smoothstep(mix(uR * 0.84, uR - px, side), mix(uR * 1.08, uR + px * 0.5, side), d) * step(1.0, uR);
  vec4 back = vec4(0.0);
  if (in_ < 1.0 && uEdge > 0.0) {
    float past = max(0.0, d - uR) / uR0, far = smoothstep(0.0, 1.25, past), m = fade();
    float radius = uR0 * ((0.006 + 0.016 * side + 0.1 * far) * uGlass + 0.16 * uSoft);
    vec3 c = m < 1.0 ? blur(tA, rA, texA, goes(v), radius) : vec3(0.0);
    if (m > 0.0) c = mix(c, blur(tB, rB, texB, comes(v), radius), m);
    // shade as one slow gradient: none beside the lens, most at the edges of the screen
    float dim = smoothstep(0.95, 2.15, d / max(uR, uR0 * 0.6)) * uGlass;
    c = mix(c, vec3(dot(c, vec3(0.299, 0.587, 0.114))), 0.12 * dim);
    c *= 1.0 - dim * (0.5 + 0.25 * uDark);
    back = vec4(c, 1.0) * (1.0 - smoothstep(uEdge * uHem, uEdge, d));
  }
  float gap = length(v - vec2(0.0, uR * 0.02)) / max(uR, 1.0) - 1.0;
  float shade = 0.5 * uShade * (1.0 - uOpen) * uGlass * exp(-max(gap, 0.0) * 13.0) * step(1.0, uR);
  vec4 col = vec4(back.rgb * (1.0 - shade), back.a + (1.0 - back.a) * shade);
  if (in_ > 0.0) col = mix(col, vec4(inside(v, d), 1.0), in_);

  // the floor of the page, where the thumbnails sit, and a little shade under the menu
  if (uFoot > 0.0) {
    float y = smoothstep(uFloor - uR0 * 0.85, uFloor, p.y);
    col.rgb = mix(col.rgb, uNight * col.a, y * 0.9 * uFoot);
    col.rgb = mix(col.rgb, uNight * col.a, 0.22 * smoothstep(uSize.y * 0.2, 0.0, p.y) * uFoot);
  }
  if (uFrame > 0.0) col = frame(col, v, d);
  col.rgb += (noise(gl_FragCoord.xy + 17.0) - 0.5) / 255.0 * col.a;
  color = col;
}`

// Opens a photo away from the animation: from the file the browser does it in the background, from an <img> everything stops meanwhile
// most: how wide it has to be. Only a much larger photo is made smaller, to save memory, because everything waits for that.
export const unpack = (im, most = Infinity, w = im.naturalWidth, size = w > most * 1.3 ? { resizeWidth: most, resizeHeight: Math.round((most * im.naturalHeight) / w), resizeQuality: 'high' } : {}) => fetch(im.src, { cache: 'force-cache' }).then((r) => r.blob()).then((file) => createImageBitmap(file, size)).catch(() => createImageBitmap(im, size))

// A drawing on a canvas only happens when somebody looks at it. This lets the graphics card do it now, in the background, so it does not disturb
// the moment when the picture appears. (Reading a pixel back does the same, but everything waits for it, up to a tenth of a second.)
export const early = (...all) => all.forEach((cv) => createImageBitmap(cv, 0, 0, 1, 1).then((b) => b.close(), () => {}))

export class Lens {
  // later: prepare the shader in the background and finish in `ready`, so the page never freezes
  constructor(later) {
    this.cv = document.createElement('canvas')
    const gl = (this.gl = this.cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance' }))
    if (!gl) throw new Error('no WebGL')
    this.cv.addEventListener('webglcontextlost', () => { this.lost = true })
    this.async = later && gl.getExtension('KHR_parallel_shader_compile')
    const prog = (this.prog = gl.createProgram())
    for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type)
      gl.shaderSource(sh, text)
      gl.compileShader(sh)
      gl.attachShader(prog, sh)
    }
    gl.linkProgram(prog)
    this.tex = new Map() // least recently used first
    if (!this.async) this.finish()
  }

  get ready() {
    if (!this.done && !this.lost && this.gl.getProgramParameter(this.prog, this.async.COMPLETION_STATUS_KHR)) {
      try { this.finish() } catch { this.lost = true }
    }
    return !!this.done
  }

  finish() {
    const { gl, prog } = this
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'shader')
    this.done = true
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const at = gl.getAttribLocation(prog, 'at')
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    this.u = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(prog, k))) })
    gl.uniform1i(this.u.tA, 0)
    gl.uniform1i(this.u.tB, 1)
    gl.enable(gl.SCISSOR_TEST)
  }

  // Sends a photo to the graphics card ahead of time, so no change ever waits for it
  photo(key, image) {
    const gl = this.gl, had = this.tex.get(key)
    if (had && (!image || had.image === image)) { this.tex.delete(key); this.tex.set(key, had); return had }
    if (!image) return null
    const t = { image, w: image.width, h: image.height, id: gl.createTexture() }
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D, t.id)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT)
    if (had) gl.deleteTexture(had.id)
    this.tex.delete(key)
    this.tex.set(key, t)
    if (this.tex.size > KEEP) { const [old, o] = this.tex.entries().next().value; gl.deleteTexture(o.id); this.tex.delete(old) }
    return t
  }

  size(W, H, dpr) {
    if (this.W === W && this.H === H && this.dpr === dpr) return
    Object.assign(this, { W, H, dpr })
    this.cv.width = Math.round(W * dpr)
    this.cv.height = Math.round(H * dpr)
  }

  // Draws into the 2D context g. a, b: { key, image, rect }. m: 0 shows a, 1 shows b.
  // edge: how far the picture around the lens reaches, 0 for the lens alone. foot: the dark floor under the thumbnails, darkest from `floor` down. twist: 1 brings the photo closer, for a lens that arrives or leaves. dive: how much closer the old photo gets while it fades.
  // hem: where the picture around the lens starts to fade, as a part of edge. shade: the shadow of a closed lens.
  // night: the colour of the floor, as [r, g, b] from 0 to 1. open: 1 lets the top and bottom melt into the picture. frame: strength of the gold. span: length of the arcs. Without a, only the frame is drawn.
  draw(g, { a, b = null, x, y, r, r0 = r, m = 0, dir = 1, twist = 0, edge = 0, soft = 0, foot = 0, floor = this.H, glass = 1, open = 0, frame = 1, span = 1, dive = 0.06, look = LOOK, rot = 0, glint = -9, shade = 1, hem = 0.5, night = NIGHT }) {
    const { gl, u, W, H, dpr } = this
    if (a) for (const [i, s, rect, tex] of [[0, a, 'rA', 'texA'], [1, b || a, 'rB', 'texB']]) {
      const t = s && this.photo(s.key, s.image)
      if (!t) return false
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, t.id)
      gl.uniform4f(u[rect], ...s.rect)
      gl.uniform2f(u[tex], t.w, t.h)
    }
    gl.uniform2f(u.uSize, W, H)
    gl.uniform2f(u.uC, x, y)
    gl.uniform3f(u.uNight, ...night)
    for (const [k, v] of Object.entries({ uDpr: dpr, uR: r, uR0: r0, uM: b ? m : 0, uDir: dir, uTwist: twist, uEdge: edge, uSoft: soft, uFoot: foot, uFloor: floor, uGlass: glass, uHas: b ? 1 : 0, uOpen: open, uFrame: frame, uSpan: span, uRot: rot, uGlint: glint, uBare: a ? 0 : 1, uDive: dive, uShade: shade, uHem: hem, uArc: look.arc, uLine: look.line, uMarks: look.marks, uLong: look.long, uGap: look.gap, uDark: look.dark })) gl.uniform1f(u[k], v)
    // only the part of the screen that changes
    const q = edge > 0 ? edge : r * 1.4, x0 = Math.max(0, Math.floor((x - q) * dpr)), y0 = Math.max(0, Math.floor((y - q) * dpr))
    const w = Math.min(this.cv.width, Math.ceil((x + q) * dpr)) - x0, h = Math.min(this.cv.height, Math.ceil((y + q) * dpr)) - y0
    if (w <= 0 || h <= 0) return true
    gl.viewport(0, 0, this.cv.width, this.cv.height)
    gl.scissor(x0, this.cv.height - y0 - h, w, h)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    g.drawImage(this.cv, x0, y0, w, h, x0 / dpr, y0 / dpr, w / dpr, h / dpr)
    return true
  }

  dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext() }
}
