// Bakes the light of the flat: node tools/bake_light.mjs [layouts=ab] [rays=400] [workers=6] [url=http://127.0.0.1:8080/]
// Needs a running copy of the site (tools/serve or any static server) and playwright. Writes assets/light_a.webp, assets/light_b.webp.
// Pass 0 finds the light that arrives directly (sky through every window, lamps, sun patches). Each later pass looks around from every pixel and
// collects what the other surfaces sent back in the pass before, so four passes give four bounces with little noise.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs'; import path from 'node:path';

const ALB = { wall: 0.74, wetWall: 0.62, accentWall: 0.5, facade: 0.66, ceiling: 0.84, floorMain: 0.5, floorBed: 0.5, floorWet: 0.4, deck: 0.36, wood: 0.45, wood2: 0.35, cabinet: 0.45, counter: 0.7, stone: 0.55, fabric: 0.42, fabric2: 0.35, cushion: 0.25,
  bedding: 0.7, duvet: 0.72, leather: 0.15, metal: 0.1, frame: 0.04, rug: 0.5, outdoor: 0.55, ceramic: 0.6, ceramicWhite: 0.82, skirting: 0.65, doorFrame: 0.45, roof: 0.5, slab: 0.5, neighbour: 0.5, mirror: 0.7, lampShade: 0.75, steelDoor: 0.4 };
const SUN = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180, q = Math.SQRT1_2, x = Math.sin(a) * q + Math.cos(a) * q, z = Math.sin(a) * q - Math.cos(a) * q; return [x * Math.cos(e), Math.sin(e), z * Math.cos(e)]; };
const SUNS = [SUN(265, 28), SUN(98, 30)];

// ---------------- bounding volume tree ----------------
function buildBVH(T, n) {
  const cen = new Float32Array(n * 3), idx = new Uint32Array(n), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { idx[i] = i; for (let k = 0; k < 3; k++) { const a = T[i * 9 + k], b = T[i * 9 + 3 + k], c = T[i * 9 + 6 + k]; lo[i * 3 + k] = Math.min(a, b, c); hi[i * 3 + k] = Math.max(a, b, c); cen[i * 3 + k] = (lo[i * 3 + k] + hi[i * 3 + k]) / 2; } }
  const box = new Float32Array(n * 2 * 6), info = new Int32Array(n * 2 * 2); let nodes = 1; const st = [[0, 0, n]];
  while (st.length) {
    const [id, a, b] = st.pop(), B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], CB = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let i = a; i < b; i++) for (let k = 0; k < 3; k++) { const t = idx[i] * 3 + k; if (lo[t] < B[k]) B[k] = lo[t]; if (hi[t] > B[k + 3]) B[k + 3] = hi[t]; if (cen[t] < CB[k]) CB[k] = cen[t]; if (cen[t] > CB[k + 3]) CB[k + 3] = cen[t]; }
    for (let k = 0; k < 6; k++) box[id * 6 + k] = B[k] + (k < 3 ? -1e-5 : 1e-5);
    if (b - a <= 4) { info[id * 2] = -a - 1; info[id * 2 + 1] = b - a; continue; }
    let best = 1e30, bk = -1, bs = 0; const NB = 14;
    for (let k = 0; k < 3; k++) { const w = CB[k + 3] - CB[k]; if (w < 1e-6) continue; const cnt = new Int32Array(NB), bl = Array.from({ length: NB }, () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
      for (let i = a; i < b; i++) { const t = idx[i], q = Math.min(NB - 1, (cen[t * 3 + k] - CB[k]) / w * NB | 0); cnt[q]++; const u = bl[q]; for (let j = 0; j < 3; j++) { if (lo[t * 3 + j] < u[j]) u[j] = lo[t * 3 + j]; if (hi[t * 3 + j] > u[j + 3]) u[j + 3] = hi[t * 3 + j]; } }
      const area = u => { const x = u[3] - u[0], y = u[4] - u[1], z = u[5] - u[2]; return x < 0 ? 0 : x * y + y * z + z * x; }, mer = (p, q) => [0, 1, 2].map(j => Math.min(p[j], q[j])).concat([3, 4, 5].map(j => Math.max(p[j], q[j])));
      const R = []; let acc = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], c = 0; for (let q = NB - 1; q > 0; q--) { acc = mer(acc, bl[q]); c += cnt[q]; R[q] = area(acc) * c; } acc = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; c = 0;
      for (let q = 0; q < NB - 1; q++) { acc = mer(acc, bl[q]); c += cnt[q]; const s = area(acc) * c + R[q + 1]; if (c && c < b - a && s < best) { best = s; bk = k; bs = CB[k] + w * (q + 1) / NB; } } }
    let m = a; if (bk < 0) m = (a + b) >> 1; else { let j = b - 1; while (m <= j) { if (cen[idx[m] * 3 + bk] < bs) m++; else { const t = idx[m]; idx[m] = idx[j]; idx[j--] = t; } } if (m === a || m === b) m = (a + b) >> 1; }
    const L = nodes; nodes += 2; info[id * 2] = L; info[id * 2 + 1] = 0; st.push([L, a, m], [L + 1, m, b]);
  }
  return { idx, box: box.slice(0, nodes * 6), info: info.slice(0, nodes * 2) };
}
const share = a => { const b = new a.constructor(new SharedArrayBuffer(a.byteLength)); b.set(a); return b; };

if (!isMainThread) {
  const { T, A, UV, box, info, jobs, E, DS, D0, out, bad, counter, LAMPS, PORTALS, C } = workerData, st = new Int32Array(96), J = 8;
  let seed = 1; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let hT = 0, hI = -1, hU = 0, hV = 0;
  function hit(ox, oy, oz, dx, dy, dz, far, any) {
    const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let sp = 0, best = far; hI = -1; st[sp++] = 0;
    while (sp) { const id = st[--sp], b = id * 6; let t1 = (box[b] - ox) * ix, t2 = (box[b + 3] - ox) * ix, a = t1 < t2 ? t1 : t2, c = t1 < t2 ? t2 : t1; t1 = (box[b + 1] - oy) * iy; t2 = (box[b + 4] - oy) * iy; a = Math.max(a, t1 < t2 ? t1 : t2); c = Math.min(c, t1 < t2 ? t2 : t1); t1 = (box[b + 2] - oz) * iz; t2 = (box[b + 5] - oz) * iz; a = Math.max(a, t1 < t2 ? t1 : t2); c = Math.min(c, t1 < t2 ? t2 : t1);
      if (c < 0 || a > c || a > best) continue; const L = info[id * 2];
      if (L >= 0) { st[sp++] = L; st[sp++] = L + 1; continue; }
      for (let i = -L - 1, e = i + info[id * 2 + 1]; i < e; i++) { const p = i * 9, e1x = T[p + 3], e1y = T[p + 4], e1z = T[p + 5], e2x = T[p + 6], e2y = T[p + 7], e2z = T[p + 8], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-12 && det < 1e-12) continue; const inv = 1 / det, tx = ox - T[p], ty = oy - T[p + 1], tz = oz - T[p + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue; const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t > 1e-4 && t < best) { best = t; hI = i; hU = u; hV = v; if (any) return true; } } }
    hT = best; return hI >= 0;
  }
  const { LM, VOL } = C, base = LM * LM;
  // light on a point of the furniture: the nearest probe of the last pass, seen from its side
  function probe(x, y, z, nx, ny, nz, o) {
    o[0] = o[1] = o[2] = o[3] = 0; const i = Math.round((x + nx * 0.12 - VOL.x0) / VOL.s), j = Math.round((z + nz * 0.12 - VOL.z0) / VOL.s); if (i < 0 || j < 0 || i >= VOL.w || j >= VOL.d || y < -0.2 || y > 3.1) return false;
    let l = 0; for (let q = 1; q < 6; q++) if (Math.abs(VOL.ys[q] - y - ny * 0.1) < Math.abs(VOL.ys[l] - y - ny * 0.1)) l = q; const row = base + (l * VOL.d + j) * VOL.w * 6 + i; if (bad[row]) return false;
    for (const [w, f] of [[nx * nx, nx > 0 ? 0 : 1], [ny * ny, ny > 0 ? 2 : 3], [nz * nz, nz > 0 ? 4 : 5]]) { const k = (row + f * VOL.w) * 4; for (let m = 0; m < 4; m++) o[m] += w * E[k + m]; } return true;
  }
  const sky = dy => dy > 0 ? 0.8 + 0.4 * dy : 0.2, gnd = dy => dy > 0 ? 0 : 0.12, tmp = [0, 0, 0, 0];
  function direct(o) {
    const nx = jobs[o + 3], ny = jobs[o + 4], nz = jobs[o + 5], k = jobs[o + 6] * 4, x = jobs[o] + nx * 0.006, y = jobs[o + 1] + ny * 0.006, z = jobs[o + 2] + nz * 0.006; let s0 = 0, g0 = 0, lamp = 0;
    if (jobs[o + 7]) for (const [a, u0, u1, v0, v1, c] of PORTALS) {      // a: axis of the window's normal
      const wu = u1 - u0, wv = v1 - v0, mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, cx = a ? mu : c, cz = a ? c : mu, dd = (cx - x) ** 2 + (mv - y) ** 2 + (cz - z) ** 2; if (dd > 500) continue;
      const n = dd > 60 ? 4 : dd > 16 ? 6 : 9, ar = wu * wv / (n * n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const pu = u0 + wu * (i + rnd()) / n, py = v0 + wv * (j + rnd()) / n; let dx = (a ? pu : c) - x, dy = py - y, dz = (a ? c : pu) - z; const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2); dx /= d; dy /= d; dz /= d; const cs = dx * nx + dy * ny + dz * nz; if (cs <= 0) continue; const cp = Math.abs(a ? dz : dx), w = cs * cp * ar / (3.14159265 * Math.max(d2, 0.05)); if (w < 1e-7 || hit(x, y, z, dx, dy, dz, 200, true)) continue; s0 += w * sky(dy); g0 += w * gnd(dy); } }
    for (const L of LAMPS) { const far = (L[0] - x) ** 2 + (L[1] - y) ** 2 + (L[2] - z) ** 2; if (far > 64) continue; const n = far < 4 ? 28 : 12; let s = 0;
      for (let q = 0; q < n; q++) { const r = L[4], dx = L[0] + ((q * 0.8191725 + 0.5) % 1 - 0.5) * r - x, dy = L[1] - ((q * 0.6710436 + 0.5) % 1) * r * 0.4 - y, dz = L[2] + ((q * 0.5497005 + 0.5) % 1 - 0.5) * r - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), cs = (dx * nx + dy * ny + dz * nz) / d; if (cs <= 0) continue; let g = L[3] * cs / (d2 + 0.05); if (L[5]) { const c = Math.max(0, dy / d); g *= Math.pow(c, L[5]); } if (g < 0.0008) continue; if (!hit(x, y, z, dx / d, dy / d, dz / d, d - 0.03, true)) s += g; } lamp += s / n; }
    D0[k] = s0; D0[k + 1] = g0; D0[k + 2] = g0; D0[k + 3] = lamp;
    for (let s = 0; s < 2; s++) { const S = SUNS[s], cs = nx * S[0] + ny * S[1] + nz * S[2]; DS[k / 2 + s] = cs > 0.01 && !hit(x, y, z, S[0], S[1], S[2], 200, true) ? cs : 0; }
    let back = 0; for (let q = 0; q < 32; q++) { const r1 = (q % 8 + rnd()) * 0.7853982, r2 = ((q >> 3) + rnd()) / 4, sr = Math.sqrt(r2), cz = Math.sqrt(1 - r2), [dx, dy, dz] = frame(nx, ny, nz, Math.cos(r1) * sr, Math.sin(r1) * sr, cz); if (!hit(x, y, z, dx, dy, dz, 200, false)) continue; const p = hI * 9; if ((T[p + 4] * T[p + 8] - T[p + 5] * T[p + 7]) * dx + (T[p + 5] * T[p + 6] - T[p + 3] * T[p + 8]) * dy + (T[p + 3] * T[p + 7] - T[p + 4] * T[p + 6]) * dz > 0) back++; }
    out[k + 3] = back > 9 ? 1 : 0;
  }
  const fr = [0, 0, 0]; function frame(nx, ny, nz, cx, cy, cz) { const sg = nz >= 0 ? 1 : -1, aa = -1 / (sg + nz), bb = nx * ny * aa; fr[0] = (1 + sg * nx * nx * aa) * cx + bb * cy + nx * cz; fr[1] = sg * bb * cx + (sg + ny * ny * aa) * cy + ny * cz; fr[2] = -sg * nx * cx - ny * cy + nz * cz; return fr; }
  function gather(o, RAYS) {
    const nx = jobs[o + 3], ny = jobs[o + 4], nz = jobs[o + 5], k = jobs[o + 6] * 4, x = jobs[o] + nx * 0.006, y = jobs[o + 1] + ny * 0.006, z = jobs[o + 2] + nz * 0.006, open = !jobs[o + 7], n1 = Math.ceil(Math.sqrt(RAYS)), N = n1 * n1; let r0 = 0, r1 = 0, r2 = 0, r3 = 0;
    for (let q = 0; q < N; q++) {
      const ph = 6.2831853 * ((q % n1) + rnd()) / n1, u = ((q / n1 | 0) + rnd()) / n1, sr = Math.sqrt(u), d = frame(nx, ny, nz, Math.cos(ph) * sr, Math.sin(ph) * sr, Math.sqrt(1 - u)), dx = d[0], dy = d[1], dz = d[2];
      if (!hit(x, y, z, dx, dy, dz, 200, false)) { if (open) { r0 += sky(dy); r1 += gnd(dy); r2 += gnd(dy); } continue; }
      const i = hI, a = A[i], p = i * 9, uv = i * 6;
      if (UV[uv] >= 0) { const w = 1 - hU - hV, X = Math.round(UV[uv] * w + UV[uv + 2] * hU + UV[uv + 4] * hV), Y = Math.round(UV[uv + 1] * w + UV[uv + 3] * hU + UV[uv + 5] * hV), c = Y * LM + X; r0 += a * E[c * 4]; r1 += a * (E[c * 4 + 1] + DS[c * 2]); r2 += a * (E[c * 4 + 2] + DS[c * 2 + 1]); r3 += a * E[c * 4 + 3]; continue; }
      let gx = T[p + 4] * T[p + 8] - T[p + 5] * T[p + 7], gy = T[p + 5] * T[p + 6] - T[p + 3] * T[p + 8], gz = T[p + 3] * T[p + 7] - T[p + 4] * T[p + 6]; const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl; if (gx * dx + gy * dy + gz * dz > 0) { gx = -gx; gy = -gy; gz = -gz; }
      const hx = x + dx * hT + gx * 0.004, hy = y + dy * hT + gy * 0.004, hz = z + dz * hT + gz * 0.004;
      if (probe(hx, hy, hz, gx, gy, gz, tmp)) { r0 += a * tmp[0]; r1 += a * tmp[1]; r2 += a * tmp[2]; r3 += a * tmp[3]; } else if (hy > 3 || hy < -0.2) r0 += a * 0.5;
      for (let s = 0; s < 2; s++) { const S = SUNS[s], cs = gx * S[0] + gy * S[1] + gz * S[2]; if (cs > 0.01 && !hit(hx, hy, hz, S[0], S[1], S[2], 200, true)) { if (s) r2 += a * cs; else r1 += a * cs; } }
    }
    out[k] = D0[k] + r0 / N; out[k + 1] = D0[k + 1] + r1 / N; out[k + 2] = D0[k + 2] + r2 / N; out[k + 3] = D0[k + 3] + r3 / N;
  }
  parentPort.on('message', ({ pass, rays }) => { for (;;) { const c = Atomics.add(counter, 0, 64); if (c * J >= jobs.length) break; for (let j = c; j < Math.min(c + 64, jobs.length / J); j++) { seed = (j * 7919 + pass * 104729) | 0; if (pass) gather(j * J, rays); else direct(j * J); } } parentPort.postMessage('done'); });
} else {
  const [lays = 'ab', rays = '400', workers = '6', url = 'http://127.0.0.1:8080/'] = process.argv.slice(2), root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const { chromium } = await import('playwright'), br = await chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
  for (const lay of lays) {
    const t0 = Date.now(), pg = await br.newPage({ viewport: { width: 640, height: 400 } }); await pg.goto(url + '?shot&layout=' + lay); await pg.waitForFunction(() => window.__app, null, { timeout: 90000 }); await pg.waitForTimeout(500);
    // the model as plain triangles, without glass, curtains, leaves and door leaves
    const D = await pg.evaluate(async lay => { const A = window.__app, out = [], uvs = [], keys = [], names = []; A.scene.updateMatrixWorld(true);
      const skip = /glass|sheer|leaf|olive|water|emit|led|art/; const keyOf = new Map(Object.entries(A.mats).map(([k, m]) => [m, k])), doors = new Set(A.shell.doors.map(d => d.pivot).filter(Boolean));
      const walk = o => { if (doors.has(o)) return; if (o.isMesh && !o.isInstancedMesh) { const k = keyOf.get(o.material); if (k && !skip.test(k)) { const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, v = A.camera.position.clone(); let ki = names.indexOf(k); if (ki < 0) { ki = names.length; names.push(k); } for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld); out.push(v.x, v.y, v.z); const L = o.geometry.attributes.lmUv, q = ix ? ix.getX(i) : i; if (L && L.getX(q) > 0) uvs.push(L.getX(q) * A.LMC.FILE_W - 0.5, (1 - L.getY(q)) * A.LMC.FILE_H - 0.5); else uvs.push(-1, -1); if (i % 3 === 0) keys.push(ki); } } } for (const c of o.children) walk(c); };
      for (const k of ['shell', 'ceiling', 'roof', 'building']) walk(A.groups[k]); walk(A.furnGroups[lay]);
      const f = new Float32Array(out), uv0 = 0; const b64 = a => { const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
      const { openings, walls, rooms, roomAt } = await import('./js/plan.js'), V0 = A.LMC.VOL, roomIds = rooms.map(r => r.id), roomOf = Array.from({ length: V0.w * V0.d }, (_, k) => { const r = roomAt(V0.x0 + (k % V0.w) * V0.s, V0.z0 + (k / V0.w | 0) * V0.s); return r ? roomIds.indexOf(r.id) : -1; }), portals = openings.filter(o => o[3] === 'win' || o[3] === 'slide').map(o => { const w = walls[o[0]], hor = Math.abs(w[1] - w[3]) < 1e-6; return [hor ? 1 : 0, o[1], o[2], Math.max(0.02, o[4]), o[5], hor ? w[1] : w[0]]; });
      return { tri: b64(f), uv: b64(new Float32Array(uvs)), portals, roomIds, roomOf, keys, names, charts: A.shell.light, LM: A.LMC, lamps: [...A.furnSets[lay].lights.map(l => [...l.p, l.strip ? 0.07 : l.small ? 0.4 : l.outdoor ? 0.5 : 0.7, 0.22, 0]), ...A.LMC.spots.map(([x, z]) => [x, 2.86, z, 0.5, 0.05, 2])] }; }, lay);
    await pg.close();
    const raw = Buffer.from(D.tri, 'base64'), V = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), rw2 = Buffer.from(D.uv, 'base64'), U = new Float32Array(rw2.buffer.slice(rw2.byteOffset, rw2.byteOffset + rw2.length)), n = V.length / 9 | 0, B = buildBVH(V, n);
    const T = new Float32Array(n * 9), A = new Float32Array(n), UV = new Float32Array(n * 6); for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) UV[i * 6 + k] = U[B.idx[i] * 6 + k];
    // sky comes in through the windows only, except on the terrace and right next to the glass, where looking around is more exact
    const inside = (x, z) => !(z > 6.86 && x < -0.2) && !(z > 8.3 && x < 6.05) && !(z > 9.45 && x > 14.6 && x < 18.5), near = (x, y, z) => D.portals.some(([a, u0, u1, v0, v1, c]) => { const u = a ? x : z, w = a ? z : x; return Math.hypot(Math.max(u0 - u, 0, u - u1), Math.max(v0 - y, 0, y - v1), w - c) < 0.75; }), mode = (x, y, z) => inside(x, z) && !near(x, y, z) ? 1 : 0;
    for (let i = 0; i < n; i++) { const s = B.idx[i] * 9, d = i * 9; for (let k = 0; k < 3; k++) { T[d + k] = V[s + k]; T[d + 3 + k] = V[s + 3 + k] - V[s + k]; T[d + 6 + k] = V[s + 6 + k] - V[s + k]; } A[i] = ALB[D.names[D.keys[B.idx[i]]]] ?? 0.5; }
    const { LM, VOL, FILE_W, FILE_H } = D.LM, jobs = [], cells = LM * LM + VOL.w * 6 * VOL.d * 6, at = (x, y) => y * LM + x, vat = (i, j, l, f) => LM * LM + (l * VOL.d + j) * VOL.w * 6 + f * VOL.w + i;
    for (const c of D.charts.charts) for (let j = 0; j < c.nv; j++) for (let i = 0; i < c.nu; i++) { const p = c.o.slice(), m = [0, 0, 0]; m[c.a] = c.s; p[c.u] += Math.min(c.su - 0.012, Math.max(0.012, c.su * i / (c.nu - 1))); p[c.v] += Math.min(c.sv - 0.012, Math.max(0.012, c.sv * j / (c.nv - 1))); jobs.push(...p, ...m, at(c.x + i, c.y + j), mode(...p)); }
    const map = jobs.length / 8, F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (let l = 0; l < 6; l++) for (let j = 0; j < VOL.d; j++) for (let i = 0; i < VOL.w; i++) { const x = VOL.x0 + i * VOL.s, z = VOL.z0 + j * VOL.s; if (!D.LM.inside[j * VOL.w + i]) continue; F.forEach((m, f) => jobs.push(x, VOL.ys[l], z, ...m, vat(i, j, l, f), mode(x, VOL.ys[l], z))); }
    console.log(lay, 'triangles', n, 'map pixels', map, 'probe faces', jobs.length / 8 - map, 'rows used', D.charts.used, 'prepared in', Date.now() - t0, 'ms');
    const F4 = () => new Float32Array(new SharedArrayBuffer(cells * 16)), out = F4(), E = F4(), D0 = F4(), DS = new Float32Array(new SharedArrayBuffer(cells * 8)), solid = new Uint8Array(new SharedArrayBuffer(cells)), bad = new Uint8Array(cells), counter = new Int32Array(new SharedArrayBuffer(4));
    const wd = { T: share(T), A: share(A), UV: share(UV), box: share(B.box), info: share(B.info), jobs: share(new Float32Array(jobs)), E, DS, D0, out, bad: solid, counter, LAMPS: D.lamps, PORTALS: D.portals, C: D.LM };
    const team = Array.from({ length: +workers }, () => new Worker(fileURLToPath(import.meta.url), { workerData: wd })), run = async (pass, rays) => { counter[0] = 0; await Promise.all(team.map(w => new Promise((ok, no) => { w.once('message', ok); w.once('error', no); w.postMessage({ pass, rays }); }))); };
    await run(0, 0); solid.fill(1); for (let o = 0; o < jobs.length; o += 8) { const k = jobs[o + 6]; solid[k] = out[k * 4 + 3] > 0.5 ? 1 : 0; } out.set(D0);
    // pixels inside a solid take the value of their neighbours, then a light smoothing within each rectangle
    const fillIn = (w, h, get) => { for (let it = 0; it < 24; it++) { const add = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = get(i, j); if (!bad[k]) continue; const s = [0, 0, 0, 0]; let c = 0; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= w || v >= h) continue; const q = get(u, v); if (bad[q]) continue; for (let m = 0; m < 4; m++) s[m] += out[q * 4 + m]; c++; } if (c) add.push([k, s.map(v => v / c)]); } if (!add.length) break; for (const [k, s] of add) { bad[k] = 0; out.set(s, k * 4); } } };
    const smooth = (times, tol) => { for (const c of D.charts.charts) { const get = (i, j) => at(c.x + i, c.y + j); fillIn(c.nu, c.nv, get);
      for (let t = 0; t < times; t++) for (const dir of [0, 1]) { const st = 1 << t, tmp = new Float32Array(c.nu * c.nv * 4); for (let j = 0; j < c.nv; j++) for (let i = 0; i < c.nu; i++) { const k0 = get(i, j), s = [0, 0, 0, 0], W = [0, 0, 0, 0]; for (let g = -2; g <= 2; g++) { const u = dir ? i : i + g * st, v = dir ? j + g * st : j; if (u < 0 || v < 0 || u >= c.nu || v >= c.nv) continue; const q = get(u, v); for (let m = 0; m < 4; m++) { const a = out[k0 * 4 + m], b = out[q * 4 + m], wt = [1, 4, 6, 4, 1][g + 2] * Math.exp(-((a - b) ** 2) / (tol * (a + b) ** 2 + 1e-7)); s[m] += b * wt; W[m] += wt; } } for (let m = 0; m < 4; m++) tmp[(j * c.nu + i) * 4 + m] = s[m] / W[m]; }
        for (let j = 0; j < c.nv; j++) for (let i = 0; i < c.nu; i++) out.set(tmp.subarray((j * c.nu + i) * 4, (j * c.nu + i) * 4 + 4), get(i, j) * 4); } }
      for (let l = 0; l < 6; l++) for (let f = 0; f < 6; f++) fillIn(VOL.w, VOL.d, (i, j) => vat(i, j, l, f)); };
    bad.set(solid); smooth(2, 0.02); E.set(out);
    for (const [pass, r] of [[1, rays / 4], [2, rays / 4], [3, rays / 3], [4, +rays]]) { const t = Date.now(); await run(pass, r); bad.set(solid); smooth(2, pass === 4 ? 0.004 : 0.02); E.set(out); process.stdout.write(` pass ${pass}: ${((Date.now() - t) / 1000).toFixed(0)} s`); }
    team.forEach(w => w.terminate());
    // picture: fourth-root coded, so dark corners keep their steps; one pixel of margin around every rectangle
    const img = Buffer.alloc(FILE_W * FILE_H * 4, 255), enc = (v, top) => Math.max(0, Math.min(255, Math.round(Math.pow(Math.max(0, v) / top, 0.25) * 255 + Math.random() * 0.8 - 0.4)));
    const px = (X, Y, k) => { const a = (Y * FILE_W + X) * 4, b = (Y * FILE_W + X + LM) * 4; img[a] = enc(out[k * 4], 1.4); img[a + 1] = enc(out[k * 4 + 1], 0.7); img[a + 2] = enc(out[k * 4 + 2], 0.7); img[b] = img[b + 1] = img[b + 2] = enc(out[k * 4 + 3], 3); };
    for (let i = 0; i < img.length; i += 4) img[i] = img[i + 1] = img[i + 2] = 0;
    for (const c of D.charts.charts) for (let j = -1; j <= c.nv; j++) for (let i = -1; i <= c.nu; i++) { const X = c.x + i, Y = c.y + j; if (X < 0 || Y < 0 || X >= LM || Y >= LM) continue; px(X, Y, at(c.x + Math.max(0, Math.min(c.nu - 1, i)), c.y + Math.max(0, Math.min(c.nv - 1, j)))); }
    for (let l = 0; l < 6; l++) for (let j = 0; j < VOL.d; j++) for (let f = 0; f < 6; f++) for (let i = 0; i < VOL.w; i++) px(f * VOL.w + i, LM + l * VOL.d + j, vat(i, j, l, f));
    // average light of every room, for the eye that gets used to it
    const rooms = {}; D.roomIds.forEach((id, q) => { let s = 0, w = 0, l = 0, c = 0; for (let j = 0; j < VOL.d; j++) for (let i = 0; i < VOL.w; i++) if (D.LM.inside[j * VOL.w + i] && D.roomOf[j * VOL.w + i] === q) for (const h of [2, 3, 4]) for (let f = 0; f < 6; f++) { const k = vat(i, j, h, f) * 4; s += out[k]; w += out[k + 1]; l += out[k + 3]; c++; } if (c) rooms[id] = [s / c, w / c, l / c].map(v => +v.toFixed(4)); }); console.log('\n' + JSON.stringify(rooms));
    const p2 = await br.newPage(), url2 = await p2.evaluate(async ([b64, w, h]) => { const s = atob(b64), d = new Uint8ClampedArray(s.length); for (let i = 0; i < s.length; i++) d[i] = s.charCodeAt(i); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(d, w, h), 0, 0); return c.toDataURL('image/webp', 0.96); }, [img.toString('base64'), FILE_W, FILE_H]); await p2.close();
    const f = path.join(root, 'assets', `light_${lay}.webp`); fs.writeFileSync(f, Buffer.from(url2.split(',')[1], 'base64')); fs.writeFileSync(path.join(root, 'assets', `light_${lay}.json`), JSON.stringify({ hash: D.charts.hash, rooms }));
    console.log(`\n${lay}: ${path.basename(f)} ${(fs.statSync(f).size / 1024).toFixed(0)} KB, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  await br.close();
}
