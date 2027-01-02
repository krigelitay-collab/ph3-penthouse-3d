// The opening screen: path-traced 360° stills of the flat, rendered in Blender at the plan's true size.
// Plain WebGL2 with no library, so it is on screen long before the real-time model (main.js), which loads only on demand.
const qs = new URLSearchParams(location.search), $ = s => document.querySelector(s);
const DIRECT = ['shot', 'rec', 'mode', 'style', 'layout', 't', 'low', 'nolm', '3d'].some(k => qs.has(k));   // links into the model skip the 360°
const TOUCH = matchMedia('(pointer: coarse)').matches, CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = 1, TIMES = ['day', 'sunset', 'night'], R = Math.PI / 180;
// plan metres, x right, z towards the terrace; yaw as in the model: 0 looks up the plan, positive turns left
// go: [room, x, z, yaw on arrival, height of the marker when it sits on a near door instead of the floor]
// one: an inner room without a window has a single picture for every hour; glow: the sunset tint on the western sky
const ST = {
  living: { name: 'סלון', ids: ['living', 'dining'], at: [3.35, 4.75, 1.5], yaw: -128, pitch: -6, glow: 1, big: 8192, go: [['kitchen', 8.1, 4.05, 84], ['terrace', 2.1, 7.6, 142], ['entry', 8.9, 5.0, -40, .02]], fire: [6.25, 7.84, .668, 1.1, .155] },
  kitchen: { name: 'מטבח', ids: ['kitchen'], at: [8.1, 4.05, 1.55], yaw: 84, pitch: -7, glow: 1, big: 8192, go: [['living', 4.4, 4.5, 100], ['entry', 10.2, 4.8, -60]], fire: [6.25, 7.84, .742, 1.06, .075] },
  terrace: { name: 'מרפסת', ids: ['terrace'], at: [-1.45, 9.35, 1.55], yaw: 142, pitch: -7, glow: 1, big: 8192, go: [['living', 1.9, 8.75, -104]], fire: [-3.05, 12.0, .5, .33, .2] },
  entry: { name: 'כניסה', ids: ['entry'], at: [10.9, 4.9, 1.55], yaw: 52, pitch: -4, glow: 1, go: [['living', 6.6, 5.3, 100, .02], ['kitchen', 6.9, 3.7, 84, .02], ['bed1', 12.0, 3.37, 34, 1.15], ['hall', 13.9, 3.9, -84]] },
  hall: { name: 'מסדרון', ids: ['corridor'], at: [17.45, 3.95, 1.55], yaw: 84, pitch: -5, go: [['entry', 12.2, 3.85, 80, .02], ['powder', 14.13, 4.36, -95, 1.45], ['bed2', 15.22, 3.37, 48, 1.15], ['bath', 16.07, 4.3, 30, 1.15], ['master', 17.2, 3.37, 52, 1.25], ['bed3', 18.87, 3.85, -136, 1.15], ['mamad', 18.35, 6.0, -128]] },
  master: { name: 'סוויטת הורים', ids: ['master'], at: [21.15, 2.0, 1.5], yaw: 52, pitch: -7, go: [['shower', 17.3, 1.75, -62], ['hall', 17.2, 2.95, 84]] },
  bed1: { name: 'חדר ילדים', ids: ['bed1'], at: [11.55, 2.45, 1.45], yaw: 34, pitch: -8, go: [['entry', 12.0, 3.25, 60, 1.15]] },
  bed2: { name: 'חדר נוער', ids: ['bed2'], at: [14.95, 2.35, 1.5], yaw: 48, pitch: -8, go: [['hall', 15.22, 3.25, 84, 1.15]] },
  bed3: { name: 'חדר אורחים', ids: ['bed3'], at: [19.9, 3.95, 1.5], yaw: -136, pitch: -8, go: [['hall', 18.99, 3.85, 84, 1.15]] },
  mamad: { name: 'חדר עבודה', note: 'ממ״ד', ids: ['mamad'], at: [19.3, 7.3, 1.5], yaw: -128, pitch: -8, go: [['hall', 18.35, 6.54, 84, 1.15]] },
  shower: { name: 'מקלחת הורים', ids: ['shower'], at: [17.5, .62, 1.5], yaw: -62, pitch: -7, go: [['master', 17.16, 1.55, 52, 1.15]] },
  bath: { name: 'חדר רחצה', ids: ['bath'], at: [16.1, 6.75, 1.5], yaw: 30, pitch: -14, one: 1, go: [['hall', 16.07, 4.75, 84]] },
  powder: { name: 'שירותי אורחים', ids: ['powder'], at: [13.95, 5.15, 1.5], yaw: -95, pitch: -12, one: 1, go: [['hall', 14.13, 4.42, -84, 1.15]] },
};
const GROUPS = [['אירוח', ['living', 'kitchen', 'terrace', 'entry', 'hall']], ['שינה ועבודה', ['master', 'bed1', 'bed2', 'bed3', 'mamad']], ['רחצה', ['shower', 'bath', 'powder']]];
const root = $('#pano'), cv = $('#pc');
let gl, prog, U = {}, started = false, dirty = true, raf = 0;
const cam = { yaw: -128 * R, pitch: -6 * R, fov: 0, vy: 0, vp: 0 };
let cur = qs.get('room') in ST ? qs.get('room') : 'living', t = 1, tt = 1, hop = null, drift = !CALM, playing = null, zoom = 1, last = 0;
cam.yaw = ST[cur].yaw * R; cam.pitch = ST[cur].pitch * R;   // a link to a room opens on that room's own view

// ---------- textures ----------
let FULL = 4096;
const tex = new Map(), blobs = new Map(), busy = new Set(); let blank;
const key = (s, i, w) => `${s}_${TIMES[ST[s].one ? 2 : i]}_${w === 8192 ? ST[s].big || 6144 : w}`, large = k => !k.endsWith('_2048'), url = k => `assets/360/${k}.webp?v=${V}`;
// a dropped connection gets three more tries before the picture is given up
const grab = (k, n = 0) => fetch(url(k)).then(r => { if (!r.ok) throw new Error(k + ' ' + r.status); return r.blob(); }).catch(e => { if (n > 2) throw e; return new Promise(f => setTimeout(f, 500 * 2 ** n)).then(() => grab(k, n + 1)); });
const blobOf = k => { if (!blobs.has(k)) blobs.set(k, grab(k).catch(e => { blobs.delete(k); throw e; })); return blobs.get(k); };
async function load(k) {
  if (tex.has(k) || busy.has(k)) return; busy.add(k);
  try {
    const b = await blobOf(k), im = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).catch(() => createImageBitmap(b));
    if (!gl) return;
    const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, im);
    setTex(); im.close?.(); tex.set(k, { x, n: performance.now() }); dirty = true;
  } catch (e) { console.warn('360', e.message); } finally { busy.delete(k); }
}
function setTex() { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
const best = (s, i) => { const e = tex.get(key(s, i, FULL)) || tex.get(key(s, i, 2048)); if (e) e.n = performance.now(); return e; };
let running = false;
const near = s => ST[s].go.map(g => g[0]);
// one file at a time, nearest need first; looked up again after each file because the visitor may have moved on
async function feed() {
  if (running) return; running = true;
  for (;;) {
    const s = hop ? hop.to : cur, n = Math.round(tt), rest = [0, 1, 2].filter(i => i !== n).sort((a, b) => Math.abs(a - n) - Math.abs(b - n));
    const list = [key(s, n, 2048), key(s, n, FULL), ...rest.map(i => key(s, i, 2048)), ...rest.map(i => key(s, i, FULL))];
    const k = list.find(k => !tex.has(k) && !load.bad?.has(k));
    if (k && root.isConnected && open) { await load(k); if (!tex.has(k)) (load.bad ??= new Set()).add(k); continue; }
    // then the rooms one step away: small ones ready to draw, large ones kept compressed until someone goes there
    const by = near(s), far = open && [...by.map(o => key(o, n, 2048)), ...by.slice(0, TOUCH ? 2 : 3).map(o => key(o, n, FULL))].find(k => !tex.has(k) && !(large(k) && blobs.has(k)) && !load.bad?.has(k));
    if (far) { await (far.endsWith('2048') ? load(far) : blobOf(far).catch(() => (load.bad ??= new Set()).add(far))); if (far.endsWith('2048') && !tex.has(far)) (load.bad ??= new Set()).add(far); continue; }
    break;
  }
  running = false; trim();
}
function trim() {   // full-size images are heavy on the graphics card: only the room you are in keeps them, and small ones go when many pile up
  const s = hop ? hop.to : cur, mine = k => k.startsWith(s + '_') || (hop && k.startsWith(cur + '_')), drop = k => { gl.deleteTexture(tex.get(k).x); tex.delete(k); };
  for (const k of [...tex.keys()]) if (large(k) && !mine(k)) drop(k);
  const by = near(s), old = [...tex].filter(([k]) => !mine(k) && !by.includes(k.split('_')[0])).sort((a, b) => a[1].n - b[1].n);
  while (tex.size > (TOUCH ? 14 : 26) && old.length) drop(old.shift()[0]);
}

// ---------- picture ----------
const VS = `#version 300 es
in vec2 p; out vec2 q; void main(){ q = p; gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 q; out vec4 o;
uniform sampler2D a0, b0, a1, b1; uniform vec4 m; uniform vec3 f0, r0, u0, f1, r1, u1; uniform vec2 h0, h1; uniform vec3 c0, c1; uniform vec4 fire0, fire1, grade; uniform float time, dim, glow, lift;
const float PI = 3.14159265;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec2 at(vec3 d){ d = normalize(d); return vec2(.5 + atan(d.x, -d.z) / (2. * PI), .5 - asin(clamp(d.y, -1., 1.)) / PI); }
// fc: middle of the flames from the eye, fs: direction along the fire (x, z), half width, half height
vec3 look(sampler2D a, sampler2D b, float k, vec3 d, vec3 fc, vec4 fs){
  vec2 uv = at(d), u2 = uv; float in1 = 0., up = 0., room = 0.;
  if (fs.z > 0.) {   // the flames of the still sway and flicker, and only inside the opening
    vec3 n = vec3(-fs.y, 0., fs.x); float t = dot(fc, n) / dot(d, n);
    if (t > 0.) {
      vec3 p = d * t - fc; vec2 e = vec2(dot(p.xz, fs.xy), p.y), s = e / fs.zw;
      in1 = smoothstep(1., .9, abs(s.x)) * smoothstep(1., .75, abs(s.y)); up = clamp(.5 + s.y * .5, 0., 1.);
      vec2 w = vec2(ns(vec2(e.x * 9., e.y * 11. - time * 2.6)), ns(vec2(e.x * 12. + 7., e.y * 9. - time * 3.4))) - .5;
      if (in1 > 0.) { vec2 m = in1 * up * w * vec2(.10, .17); m.y = min(m.y, fs.w * .98 - e.y); u2 = at(d * t + vec3(fs.x * m.x, m.y, fs.y * m.x)); }
      room = .05 * (ns(vec2(time * 3.3, 3.)) - .5) * smoothstep(2.6, .2, length(e));
    }
  }
  vec3 c = mix(textureLod(a, uv, 0.).rgb, textureLod(b, uv, 0.).rgb, k); float hot = 0.;
  if (in1 > 0.) {   // only flame-coloured points move, so the frame, the stones and what is behind them stay still
    vec3 c2 = mix(textureLod(a, u2, 0.).rgb, textureLod(b, u2, 0.).rgb, k); float h0 = smoothstep(.12, .4, c.r - 1.45 * c.b) , h2 = smoothstep(.12, .4, c2.r - 1.45 * c2.b), wh = smoothstep(.75, .95, c.b); h0 = max(h0, wh); h2 = max(h2, wh * .0 + smoothstep(.75, .95, c2.b));
    c = mix(c, c2, max(h0, h2) * step(.001, in1)); hot = in1 * max(h0, h2);
  } c = mix(c, c * vec3(1.05, .74, .42), hot * (.35 + .65 * up)); return c * (1. + room + hot * .3 * (ns(vec2(time * 4.2, d.x * 30.)) - .5));
}
void main(){
  vec3 c = look(a0, b0, m.x, normalize(f0 + r0 * q.x * h0.x + u0 * q.y * h0.y), c0, fire0);
  if (m.z > 0.) c = mix(c, look(a1, b1, m.y, normalize(f1 + r1 * q.x * h1.x + u1 * q.y * h1.y), c1, fire1), m.z);
  float l = dot(c, vec3(.2126, .7152, .0722));
  if (glow > 0.) { vec3 d = normalize(mix(f0 + r0 * q.x * h0.x + u0 * q.y * h0.y, f1 + r1 * q.x * h1.x + u1 * q.y * h1.y, step(.5, m.z))); float s = glow * smoothstep(.35, .95, l) * smoothstep(-.05, .01, d.y) * smoothstep(.5, .02, d.y) * smoothstep(-.1, .9, dot(normalize(d.xz), vec2(-.8, -.6))); c *= mix(vec3(1.), vec3(1.02, .69, .47), s); }
  c = max(mix(vec3(l), c, grade.w) * grade.rgb, 0.) * (1. + lift / (1. + l * l * 60.));   // opens the shadows indoors and leaves the window alone

  c *= dim * (1. - .16 * dot(q, q) * .5);
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0031308)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  o = vec4(c + (hash(gl_FragCoord.xy + fract(time) * 61.) - .5) / 255., 1.);
}`;
function initGL() {
  gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return false;
  const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
  for (const n of ['a0', 'b0', 'a1', 'b1', 'm', 'f0', 'r0', 'u0', 'f1', 'r1', 'u1', 'h0', 'h1', 'c0', 'c1', 'fire0', 'fire1', 'grade', 'time', 'dim', 'glow', 'lift']) U[n] = gl.getUniformLocation(prog, n);
  ['a0', 'b0', 'a1', 'b1'].forEach((n, i) => gl.uniform1i(U[n], i));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([13, 12, 11, 255])); setTex();
  FULL = !TOUCH && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 8192 && (navigator.deviceMemory ?? 8) >= 8 ? 8192 : 4096;
  return true;
}
function size() { const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d); dirty = true; }
const baseFov = () => { const a = innerWidth / innerHeight; return (a > 1 ? 64 : 64 + 18 * Math.min(1, (1 - a) * 2)) * R; };
const basis = (y, p) => { const s = Math.sin(y), c = Math.cos(y), sp = Math.sin(p), cp = Math.cos(p); return { f: [-s * cp, sp, -c * cp], r: [c, 0, -s], u: [s * sp, cp, c * sp] }; };
const fireOf = s => { if (!ST[s].fire) return [[0, 0, 1], [1, 0, 0, 0]]; const [x, z, y, w, h] = ST[s].fire, [ax, az, ay] = ST[s].at, dx = x - ax, dz = z - az, d = Math.hypot(dx, dz), a = s === 'terrace' ? [dz / d, -dx / d] : [1, 0]; return [[dx, y - ay, dz], [...a, w, h]]; };   // a wall fire lies along x, the bowl always faces you
const GRADE = [[1.03, 1.03, 1.02, 1], [1.08, 1.17, 1.16, .88], [1.06, 1.06, 1.04, .97]];   // day, sunset, night: gain and saturation
const LIFT = [.95, .3, .12];
const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
function layer(n, s, fov, b) {
  const i = Math.min(1, Math.floor(t)), k = t - i, A = best(s, i), B = best(s, i + 1);
  let x = A?.x, y = B?.x, mix = k; if (k < .002) { y = x; mix = 0; } else if (k > .998) { x = y; mix = 0; } x ??= y; y ??= x;
  gl.activeTexture(gl.TEXTURE0 + n * 2); gl.bindTexture(gl.TEXTURE_2D, x || blank); gl.activeTexture(gl.TEXTURE1 + n * 2); gl.bindTexture(gl.TEXTURE_2D, y || blank);
  const th = Math.tan(fov / 2); gl.uniform2f(U['h' + n], th * cv.width / cv.height, th); gl.uniform3fv(U['f' + n], b.f); gl.uniform3fv(U['r' + n], b.r); gl.uniform3fv(U['u' + n], b.u); const F = fireOf(s); gl.uniform3fv(U['c' + n], F[0]); gl.uniform4fv(U['fire' + n], CALM ? [1, 0, 0, 0] : F[1]);
  return mix;
}
function frame(now) {
  if (!open) return; raf = requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  const fb = baseFov(); cam.fov += (fb * zoom - (cam.fov || fb * 1.28)) * (cam.fov ? 1 - Math.exp(-dt * 5) : 0) || 0; if (!cam.fov) cam.fov = fb * 1.28;
  if (held) { const k = Math.exp(-dt * 7), s = 1.5 * (cam.fov / fb); cam.vy = cam.vy * k + held[0] * s * (1 - k); cam.vp = cam.vp * k + held[1] * s * .7 * (1 - k); }
  if (!drag) { cam.yaw += cam.vy * dt; cam.pitch += cam.vp * dt; if (!held) { const k = Math.exp(-dt * 3.4); cam.vy *= k; cam.vp *= k; } if (drift) cam.yaw += dt * .026 * driftIn; }
  driftIn = Math.min(1, driftIn + dt * .6);
  cam.pitch = Math.max(-1.35, Math.min(1.35, cam.pitch));
  if (playing) { playing.k += dt / 9; const k = Math.min(1, playing.k); tt = playing.from + (2 - playing.from) * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2); t = tt; slider.value = tt; paintTime(); if (k >= 1) stopPlay(); }
  else t += (tt - t) * (1 - Math.exp(-dt * 6)); if (Math.abs(tt - t) < .002) t = tt;
  const B = basis(cam.yaw, cam.pitch); let m1 = 0, mz = 0, f0 = cam.fov, B0 = B;
  if (hop) {
    if (!hop.ready && load.bad?.has(key(hop.to, Math.round(t), 2048)) && !best(hop.to, Math.round(t))) { load.bad = null; hop = null; spots(); return place(B); }   // the picture would not come: stay here
    hop.k += dt / (CALM ? .35 : 1.25); const k = Math.min(1, hop.k), e = ease(k);
    if (!hop.ready && k > .35) { if (best(hop.to, Math.round(t))) { hop.ready = true; tabs(); } else hop.k = .35; }   // wait for the picture rather than fade to nothing
    cam.yaw = hop.y0 + hop.dy * Math.min(1, e * 1.6); cam.pitch = hop.p0 + (hop.p1 - hop.p0) * e; B0 = basis(cam.yaw, cam.pitch);
    f0 = cam.fov * (CALM ? 1 : 1 - .42 * e); const B1 = basis(hop.y1 + (CALM ? 0 : (1 - e) * .12), hop.p1);
    m1 = layer(1, hop.to, cam.fov * (CALM ? 1 : 1.22 - .22 * e), B1); mz = Math.max(0, Math.min(1, (k - .38) / .42)); mz = mz * mz * (3 - 2 * mz);
  }
  const m0 = layer(0, cur, f0, B0);
  gl.viewport(0, 0, cv.width, cv.height); gl.uniform4f(U.m, m0, m1, mz, 0); { const hr = s => ST[s].one ? 2 : t, h = hop ? hr(cur) + (hr(hop.to) - hr(cur)) * mz : hr(cur), i = Math.min(1, Math.floor(h)), k = h - i; gl.uniform1f(U.lift, LIFT[i] + (LIFT[i + 1] - LIFT[i]) * k); gl.uniform4fv(U.grade, GRADE[i].map((v, j) => v + (GRADE[i + 1][j] - v) * k)); } gl.uniform1f(U.time, now / 1000 % 1000); gl.uniform1f(U.glow, (ST[hop && mz > .5 ? hop.to : cur].glow || 0) * Math.max(0, 1 - Math.abs(t - 1) * 1.6) * (hop ? Math.abs(1 - 2 * mz) : 1)); gl.uniform1f(U.dim, root.classList.contains('in') ? 1 : .0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (hop && hop.k >= 1) { cam.yaw = hop.y1; cam.pitch = hop.p1; cur = hop.to; hop = null; spots(); trim(); feed(); }
  place(B); if (sheet) me();
}
// ---------- moving between rooms ----------
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
function go(to, via) {
  if (hop || to === cur) return; enter();
  const s = ST[to]; drift = false; cam.vy = cam.vp = 0;
  let aim = cam.yaw; if (via) { const a = ST[cur].at; aim = Math.atan2(-(via[1] - a[0]), -(via[2] - a[1])); }   // turn towards the marker while stepping to it
  hop = { to, k: 0, y0: cam.yaw, dy: wrap(aim - cam.yaw) * (via ? 1 : 0), p0: cam.pitch, p1: s.pitch * R, y1: (via ? via[3] : s.yaw) * R, ready: false };
  marks.replaceChildren(); tabs(); feed(); history.replaceState(null, '', to === 'living' ? location.pathname : '?room=' + to);
}
let marks, slider, driftIn = 1, drag = null, held = null, open = false;
function spots() {
  const a = ST[cur].at;
  marks.replaceChildren(...ST[cur].go.map(g => {
    const b = document.createElement('button'); b.className = g[4] > .5 ? 'mk door' : 'mk'; b.innerHTML = `<i></i><span>${ST[g[0]].name}</span>`; b.setAttribute('aria-label', 'מעבר: ' + ST[g[0]].name);
    const dx = g[1] - a[0], dz = g[2] - a[1], far = Math.hypot(dx, dz), q = g[4] ? 1 : Math.min(1, 3.1 / far); b._d = [dx * q, (g[4] || .02) - a[2], dz * q]; b.onpointerenter = b.onfocus = () => { drift = false; }; b.onclick = () => go(g[0], g); return b;
  }));
  tabs();
}
function place(b) {
  const th = Math.tan(cam.fov / 2), w = innerWidth, h = innerHeight, low = h - (w < 760 ? 215 : 120);   // a floor marker just under the bar rests on top of it
  for (const e of marks.children) {
    const d = e._d, z = d[0] * b.f[0] + d[1] * b.f[1] + d[2] * b.f[2], x = (d[0] * b.r[0] + d[2] * b.r[2]) / z / th, y = (d[0] * b.u[0] + d[1] * b.u[1] + d[2] * b.u[2]) / z / th, px = w / 2 + x * h / 2, y0 = h / 2 - y * h / 2, py = y0 > low && y0 < low + 150 ? low : y0, ok = z > .2 && px > 20 && px < w - 20 && py > 60 && py <= low;
    e.classList.toggle('off', !ok); e.tabIndex = ok ? 0 : -1; if (ok) e.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
  }
}
let P = null, sheet = false, shown = '';
const tabs = () => {
  const s = hop?.ready ? hop.to : cur, S = ST[s], box = root.querySelector('.now'), rs = P ? S.ids.map(id => P.rooms.find(r => r.id === id)) : [], m = rs[0];
  if (shown !== s) { shown = s; box.firstElementChild.textContent = S.name; }
  box.lastElementChild.textContent = !m ? '' : [S.note, /^\d/.test(m.dims) && !m.dims.includes('·') ? m.dims + ' מ׳' : '', m.area ? m.area + ' מ״ר' : ''].filter(Boolean).join(' · ');
  root.querySelector('.tl').classList.toggle('mute', !!S.one); root.querySelector('.tl').inert = !!S.one;
  root.querySelectorAll('[data-st]').forEach(b => { const on = b.dataset.st === s; b.classList.toggle('on', on); if (b.tagName === 'BUTTON') b.setAttribute('aria-current', on ? 'true' : 'false'); });
};
async function plan() {   // the drawing comes from the same numbers the model is built from
  if (P) return; const m = await import('./plan.js'); if (P) return; P = m;
  const rc = id => P.rooms.find(r => r.id === id).rects.map(([a, b, c, d]) => `M${a} ${b}H${c}V${d}H${a}Z`).join(''), shape = (d, at) => `<g${at}><path class="e" d="${d}"/><path class="f" d="${d}"/></g>`;
  root.querySelector('.map').innerHTML = `<svg viewBox="-5.7 -.8 28.1 16" aria-hidden="true">${shape(rc('service') + rc('laundry'), ' class="no"')}${Object.entries(ST).map(([k, v]) => shape(v.ids.map(rc).join(''), ` data-st="${k}"`)).join('')}${Object.values(ST).map(v => `<circle cx="${v.at[0]}" cy="${v.at[1]}" r=".17"/>`).join('')}<g class="me"><path d="M0 0L-1.5 -2.7A3.1 3.1 0 0 1 1.5 -2.7Z"/><circle r=".34"/></g></svg>`;
  root.querySelector('.ls').innerHTML = GROUPS.map(([h, l]) => `<div><h3>${h}</h3>${l.map(k => `<button data-st="${k}">${ST[k].name}</button>`).join('')}</div>`).join('');
  tabs();
}
function me() { const a = ST[hop && hop.k > .5 ? hop.to : cur].at; root.querySelector('.me')?.setAttribute('transform', `translate(${a[0]} ${a[1]}) rotate(${(-cam.yaw / R).toFixed(1)})`); }
async function rooms(on, back) {
  await plan(); sheet = on; root.classList.toggle('pick', on); const b = root.querySelector('.all'), p = root.querySelector('.sheet'); b.setAttribute('aria-expanded', on); p.inert = !on;
  if (on) { me(); (p.querySelector('button.on') || p.querySelector('button')).focus({ preventScroll: true }); } else if (back) b.focus({ preventScroll: true });
}
// ---------- hour ----------
function paintTime() { const v = +slider.value; slider.style.setProperty('--k', v / 2); root.querySelectorAll('[data-tm]').forEach(b => { const on = Math.round(v) === +b.dataset.tm; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); slider.setAttribute('aria-valuetext', ['יום', 'שקיעה', 'לילה'][Math.round(v)]); }
function setTime(v) { stopPlay(); tt = v; slider.value = v; paintTime(); feed(); }
function stopPlay() { if (!playing) return; playing = null; root.querySelector('.play').setAttribute('aria-pressed', false); feed(); }
function play() { if (playing) return stopPlay(); if (tt > 1.9) { tt = t = 0; } playing = { k: 0, from: tt }; root.querySelector('.play').setAttribute('aria-pressed', true); enter(); drift = !CALM; }
// ---------- opening ----------
function enter() { if (started) return; started = true; root.classList.add('go'); zoom = 1; root.querySelector('.ui').inert = false; root.querySelector('.hero').inert = true; }
function wire() {
  marks = root.querySelector('.marks'); slider = root.querySelector('.tl input');
  root.querySelector('.ui').inert = true; root.querySelector('.sheet').inert = true; (window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => plan().catch(() => { }));
  root.addEventListener('click', e => { const b = e.target.closest('button,[data-st]'); if (!b) return; if (b.dataset.st) { go(b.dataset.st); if (innerWidth < 1100 || innerHeight < 620) rooms(false, true); } else if (b.matches('.all')) rooms(!sheet, true); else if (b.matches('.shut')) rooms(false, true); else if (b.dataset.tm) setTime(+b.dataset.tm); else if (b.matches('.play')) play(); else if (b.matches('.enter')) enter(); else if (b.matches('.to3d')) { window.__start = 'orbit'; model(); } });
  slider.addEventListener('input', () => { stopPlay(); tt = t = +slider.value; paintTime(); feed(); });
  slider.addEventListener('change', () => { const n = Math.round(tt); if (Math.abs(tt - n) < .14) setTime(n); });
  root.querySelector('.sheet').addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const k = e.target.closest('[data-st]')?.dataset.st; root.querySelectorAll('.sheet [data-st]').forEach(b => b.classList.toggle('hv', b.dataset.st === k)); });
  root.querySelector('.sheet').addEventListener('pointerleave', () => root.querySelectorAll('.hv').forEach(b => b.classList.remove('hv')));
  const pts = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', e => { if (sheet && innerWidth < 1100) rooms(false); cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); drag = { x: e.clientX, y: e.clientY, n: performance.now() }; drift = false; cam.vy = cam.vp = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) * zoom; } root.classList.add('grab'); });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; zoom = Math.max(.45, Math.min(1.25, pinch / Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))); return; }
    if (!drag || hop) return; const n = performance.now(), dx = e.clientX - drag.x, dy = e.clientY - drag.y, k = cam.fov / innerHeight, dt = Math.max(.008, (n - drag.n) / 1000);
    cam.yaw += dx * k; cam.pitch += dy * k; cam.vy = cam.vy * .5 + dx * k / dt * .5; cam.vp = cam.vp * .5 + dy * k / dt * .5; drag = { x: e.clientX, y: e.clientY, n }; if (Math.abs(dx) + Math.abs(dy) > 2) enter();
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size) { const a = [...pts.values()][0]; drag = { x: a.clientX, y: a.clientY, n: performance.now() }; return; } if (drag && performance.now() - drag.n > 80) cam.vy = cam.vp = 0; drag = null; root.classList.remove('grab'); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); enter(); zoom = Math.max(.45, Math.min(1.25, zoom * Math.exp(e.deltaY * .0012))); }, { passive: false });
  const K = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }, down = new Set(), sum = () => { held = down.size ? [...down].reduce((a, k) => [a[0] + K[k][0], a[1] + K[k][1]], [0, 0]) : null; };
  addEventListener('keydown', e => { if (!open || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape' && sheet) return rooms(false, true); if (K[e.key] && e.target !== slider) { e.preventDefault(); enter(); drift = false; down.add(e.key); sum(); } else if (e.key === '+' || e.key === '=') zoom = Math.max(.45, zoom * .88); else if (e.key === '-') zoom = Math.min(1.25, zoom * 1.14); });
  addEventListener('keyup', e => { down.delete(e.key); sum(); }); addEventListener('blur', () => { down.clear(); held = null; });
  addEventListener('resize', () => open && size());
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; cancelAnimationFrame(raf); });
  cv.addEventListener('webglcontextrestored', () => { tex.clear(); busy.clear(); if (initGL() && open) { raf = requestAnimationFrame(frame); feed(); } });
}
// ---------- to the real-time model and back ----------
let loaded3d = false;
function model() {
  open = false; cancelAnimationFrame(raf); stopPlay(); document.body.classList.remove('pano'); root.hidden = true;
  if (gl) { for (const [k, e] of tex) if (large(k)) { gl.deleteTexture(e.x); tex.delete(k); } gl.finish(); }
  if (!loaded3d) { loaded3d = true; import('./main.js').catch(e => { console.error(e); $('#loadtxt').textContent = 'הטעינה נכשלה. כדאי לרענן את הדף.'; }); }
}
async function show() {
  root.hidden = false; document.body.classList.add('pano'); document.exitPointerLock?.();
  if (!gl) { wire(); if (!initGL()) return model(); spots(); paintTime(); }
  if (loaded3d) enter();
  open = true; size(); last = performance.now(); feed(); raf = requestAnimationFrame(frame);
  const n0 = performance.now(); while (!best(cur, Math.round(t)) && performance.now() - n0 < 20000) await new Promise(f => setTimeout(f, 60));
  root.classList.add('in');
}
window.__pano = { show, model, go, setTime, cam, get rooms() { return Object.fromEntries(Object.entries(ST).map(([k, v]) => [k, v.go.map(g => [g[0], Math.atan2(-(g[1] - v.at[0]), -(g[2] - v.at[1])) / R])])); }, get state() { return { cur, t, tt, hop: !!hop, FULL, tex: [...tex.keys()], open }; }, still: (s, time, yaw, pitch, z = 1) => { enter(); drift = false; cur = s; hop = null; t = tt = time; slider.value = time; paintTime(); cam.yaw = yaw * R; cam.pitch = pitch * R; cam.vy = cam.vp = 0; zoom = z; cam.fov = baseFov() * z; spots(); feed(); } };
if (DIRECT) model(); else show().catch(e => { console.error(e); model(); });
