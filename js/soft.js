import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Upholstery and textiles: cushions with a crown and a sewn edge, knife-edge pillows, cloth that hangs over an edge.
const hash = (i, j, s) => { const h = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
export function noise(x, y, s = 0) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b; }
// long soft folds, 0..1
const crease = (x, y, s) => { const w = noise(x * 0.6, y * 0.6, s + 5) * 1.8, n = 1 - Math.abs(2 * noise(x + w, y * 0.5 + w, s) - 1); return n * n; };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const weld = g => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-5); m.computeVertexNormals(); return m; };

// box cushion filling 0..w, 0..h, 0..d: rounded edges, the top swells in the middle, faint pull marks along the seams
export function cushion(w, h, d, { r = 0.04, crown = 0.022, seed = 1, dent = 0 } = {}) {
  r = Math.min(r, h / 2.05); const cut = L => { const n = Math.max(3, Math.round((L - 2 * r) / 0.055)), a = [0, r * 0.35, r * 0.7]; for (let i = 0; i <= n; i++) a.push(r + (L - 2 * r) * i / n); a.push(L - r * 0.7, L - r * 0.35, L); return a; };
  const X = cut(w), Y = h < 0.26 ? [0, r * 0.4, r, h - r, h - r * 0.4, h] : cut(h), Z = cut(d), g = new THREE.BoxGeometry(1, 1, 1, X.length - 1, Y.length - 1, Z.length - 1), p = g.attributes.position, q = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    q.set(X[Math.round((p.getX(i) + 0.5) * (X.length - 1))], Y[Math.round((p.getY(i) + 0.5) * (Y.length - 1))], Z[Math.round((p.getZ(i) + 0.5) * (Z.length - 1))]);
    const u = q.x / w * 2 - 1, v = q.z / d * 2 - 1, t = q.y / h; c.set(Math.min(w - r, Math.max(r, q.x)), Math.min(h - r, Math.max(r, q.y)), Math.min(d - r, Math.max(r, q.z)));
    q.sub(c); if (q.lengthSq() > 1e-9) q.setLength(r); q.add(c);
    const swell = (1 - u ** 4) * (1 - v ** 4), top = smooth(0.55, 0.95, t);
    q.y += top * (crown * swell - dent * Math.exp(-(u * u + v * v) * 3) - 0.006 * crease(q.x * 7, q.z * 7, seed) * smooth(0.35, 0.9, Math.max(Math.abs(u), Math.abs(v))));
    const mid = Math.sin(Math.PI * t); q.z += Math.sign(v) * smooth(0.9, 1, Math.abs(v)) * 0.008 * mid * (1 - u ** 4); q.x += Math.sign(u) * smooth(0.9, 1, Math.abs(u)) * 0.004 * mid;
    p.setXYZ(i, q.x, q.y, q.z);
  }
  return weld(g);
}
// piping around the upper edge of a cushion
export function piping(w, h, d, r = 0.04, rad = 0.0045) {
  const P = [], k = r * 0.3, a = r * 0.29, R = r * 1.1; for (const [cx, cz, s] of [[w - R, R, -0.5], [w - R, d - R, 0], [R, d - R, 0.5], [R, R, 1]]) for (let i = 0; i <= 4; i++) { const t = (s + i / 8) * Math.PI; P.push(new THREE.Vector3(cx + Math.cos(t) * (R - k * 0.3), h - a, cz + Math.sin(t) * (R - k * 0.3))); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true, 'catmullrom', 0.1), 72, rad, 5, true);
}
// knife-edge pillow standing on its lower edge: thin seam, full middle, slightly hollow sides, heavier at the bottom
export function pillow(w, h, th, seed = 1) {
  const N = 15, S = i => Math.sin((i / (N - 1) - 0.5) * Math.PI), pos = [], idx = [];
  for (const side of [1, -1]) { const base = pos.length / 3;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = S(i), v = S(j), f = Math.pow((1 - u * u) * (1 - v * v), 0.4), edge = Math.max(Math.abs(u), Math.abs(v));
      const x = u * w / 2 * (1 - 0.075 * (1 - v * v) * u * u), y = v * h / 2 * (1 - 0.075 * (1 - u * u) * v * v), z = side * (th / 2 * f * (1 - 0.16 * v) - 0.011 * crease(u * 2.6 + side * 3, v * 2.6, seed) * f * smooth(0.2, 0.8, edge)); pos.push(x, y + h / 2, z); }
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = base + j * N + i, b = a + 1, c = a + N, e = c + 1; if (side > 0) idx.push(a, b, c, b, e, c); else idx.push(a, c, b, b, c, e); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// cloth lying on the rectangle x1..x2, z1..z2 at height y and hanging over its edges by drop = [left, right, back, front]
export function cloth(x1, x2, z1, z2, y, drop = [0, 0, 0, 0], { R = 0.045, amp = 0.012, wave = 0.012, puff = 0, seed = 1, step = 0.045, scale = 3.2, skew = 0, under = null } = {}) {
  const [l, r, b, f] = drop, A = [x1 - l, x2 + r], B = [z1 - b, z2 + f], nx = Math.max(4, Math.ceil((A[1] - A[0]) / step)), nz = Math.max(3, Math.ceil((B[1] - B[0]) / step)), pos = [], idx = [];
  const fold = (t, lo, hi, a, c) => { const over = c > 0 && t > hi - R ? t - hi + R : a > 0 && t < lo + R ? lo + R - t : 0, s = t > (lo + hi) / 2 ? 1 : -1; if (!over) return [t, 0, 0]; const e = s > 0 ? hi : lo; if (over < R * 1.5708) return [e - s * R + s * R * Math.sin(over / R), R * (1 - Math.cos(over / R)), s]; return [e, R + over - R * 1.5708, s]; };
  // height of the cloth above its plane; a cloth lying on another one (under) follows its folds
  const bump = (o, a, c, px, pz, dx, dz) => { const down = Math.max(dx, dz), ed = Math.min(1, Math.max(0, Math.min(px - o.x1, o.x2 - px, pz - o.z1, o.z2 - pz)) / 0.16 + 0.05), cr = crease(a * o.scale, c * o.scale, o.seed) * 0.75 + crease(c * o.scale * 1.7 + 9, a * o.scale * 1.3, o.seed + 3) * 0.25, hang = smooth(0.02, 0.25, down);
    return [(1 - smooth(0, 0.06, down)) * (o.amp * cr + o.puff * Math.sqrt(ed) + 0.004 * noise(a * 9, c * 9, o.seed)), o.wave * hang * (Math.sin((dx > dz ? c : a) * 21 + o.seed * 2.1 + noise(a * 3, c * 3, o.seed) * 4) + 1) + o.amp * 0.5 * cr * smooth(0, 0.05, down)]; };
  const me = { x1, x2, z1, z2, scale, seed, amp, puff, wave };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const a = A[0] + (A[1] - A[0]) * i / nx, c = B[0] + (B[1] - B[0]) * j / nz + skew * (i / nx - 0.5), [px, dx, sx] = fold(a, x1, x2, l, r), [pz, dz, sz] = fold(c, z1, z2, b, f), down = Math.max(dx, dz);
    let [up, out] = bump(me, a, c, px, pz, dx, dz); if (under) { const [u2, o2] = bump(under, a, c, px, pz, dx, dz); up += u2; out += o2; }
    pos.push(px + (dx >= dz ? sx * out : 0), y - down + up, pz + (dz > dx ? sz * out : 0));
  }
  const m = nx + 1; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const p = j * m + i, q = p + 1, s = p + m, t = s + 1; idx.push(p, s, q, q, s, t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// curved back of a tub chair: a padded wall around (0, 0), open towards +z
export function tub(R, th, y0, yBack, yArm, open = 0.95) {
  const N = 34, M = 16, pos = [], idx = [];
  for (let i = 0; i <= N; i++) { const t = -1 + 2 * i / N, a = -Math.PI / 2 + t * (Math.PI - open), k = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 14)), 0.5), top = yArm + (yBack - yArm) * smooth(1, 0.3, Math.abs(t)), hy = (top - y0) / 2, cy = y0 + hy;
    for (let j = 0; j < M; j++) { const q = j / M * Math.PI * 2, e = v => Math.sign(v) * Math.pow(Math.abs(v), 0.42), rr = R - th / 2 + e(Math.cos(q)) * th / 2 * (0.35 + 0.65 * k), yy = cy + e(Math.sin(q)) * hy * (0.93 + 0.07 * k); pos.push(Math.cos(a) * rr, yy, Math.sin(a) * rr); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
  for (const i of [0, N]) { const c = pos.length / 3, o = i * M; let x = 0, y = 0, z = 0; for (let j = 0; j < M; j++) { x += pos[(o + j) * 3] / M; y += pos[(o + j) * 3 + 1] / M; z += pos[(o + j) * 3 + 2] / M; } pos.push(x, y, z + 0.012); for (let j = 0; j < M; j++) { const a = o + j, b = o + (j + 1) % M; if (i) idx.push(c, a, b); else idx.push(c, b, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// round seat pad
export function pad(R, h, crown = 0.02) { const P = [[0, 0], [R - h * 0.35, 0], [R - 0.012, h * 0.16], [R, h * 0.42], [R - 0.004, h * 0.62], [R - 0.022, h * 0.82], [R - 0.06, h * 0.94]]; for (let i = 1; i <= 6; i++) { const t = 1 - i / 6; P.push([(R - 0.06) * t, h * 0.94 + (crown + h * 0.06) * (1 - t * t)]); } return new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), 40); }
// open book lying on a table
export function book(w = 0.17, d = 0.24) { const s = new THREE.Shape(), n = 10, y = t => 0.004 + 0.016 * Math.pow(Math.sin(Math.min(1, t * 1.25) * Math.PI / 2 + (t > 0.8 ? 0 : 0)), 0.6) * (1 - 0.55 * t); s.moveTo(-w, 0); for (let i = n; i >= 0; i--) s.lineTo(-w * i / n, i ? y(i / n) : 0.004); for (let i = 1; i <= n; i++) s.lineTo(w * i / n, y(i / n)); s.lineTo(w, 0); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); return g; }
