import * as THREE from 'three';
import { H, roomAt } from './plan.js';

// Baked light. tools/bake_light.mjs traces the paths of daylight, sun bounce and lamps through the finished model and
// stores them in one image per layout: a light map for the walls, floors and ceilings (5 cm a pixel) and a coarse
// volume of light (25 cm) for the furniture. This module lays out the light map; the baker and the page must agree on it.
export const LM = 1024, RES = 0.05;
export const VOL = { x0: -5.75, z0: -0.875, s: 0.25, w: 114, d: 64, ys: [0.06, 0.45, 0.85, 1.3, 1.9, 2.7] };   // probes; six directions side by side, six heights stacked
export const FILE_W = LM * 2, FILE_H = LM + VOL.d * 6;                                                           // left half: sky, sun from the west, sun from the east. right half: lamps
const MAPPED = new Set(['wall', 'wetWall', 'accentWall', 'facade', 'floorMain', 'floorBed', 'floorWet', 'deck', 'ceiling']);

// every flat face of the shell that can be seen from a room gets its own rectangle in the map
export function layoutCharts(groups) {
  const faces = [], P = [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3()), box = new THREE.Box3(), size = new THREE.Vector3(), n = new THREE.Vector3();
  for (const g of groups) g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || !MAPPED.has((o.name || '').split(':')[1])) return;
    const p = o.geometry.attributes.position, nn = o.geometry.attributes.normal, uv = new Float32Array(p.count * 2); o.geometry.setAttribute('lmUv', new THREE.BufferAttribute(uv, 2));
    for (let i = 0; i + 5 < p.count; i += 6) {
      for (let k = 0; k < 6; k++) P[k].fromBufferAttribute(p, i + k); box.setFromPoints(P); box.getSize(size); n.fromBufferAttribute(nn, i);
      const a = Math.abs(n.x) > 0.9 ? 0 : Math.abs(n.y) > 0.9 ? 1 : 2, u = a === 0 ? 2 : 0, v = a === 1 ? 2 : 1, S = size.toArray(), L = box.min.toArray();
      if (S[u] < 0.08 || S[v] < 0.08) continue;
      let seen = false; for (const f of [0.08, 0.35, 0.65, 0.92]) for (const h of [0.08, 0.5, 0.92]) { const q = L.slice(); q[u] += S[u] * f; q[v] += S[v] * h; q[a] += n.getComponent(a) * 0.05; if (q[1] > -0.1 && q[1] < H + 0.02) { const r = roomAt(q[0], q[2]); if (r && r.id !== 'core' && r.id !== 'laundry') seen = true; } }
      if (!seen) continue;
      faces.push({ uv, i, p, u, v, a, s: Math.sign(n.getComponent(a)), o: L, su: S[u], sv: S[v], nu: Math.max(2, Math.ceil(S[u] / RES) + 1), nv: Math.max(2, Math.ceil(S[v] / RES) + 1) });
    }
  });
  // shelves, tallest first; long low faces are turned nowhere, the map is wide enough for the longest
  const order = faces.map((f, i) => i).sort((a, b) => faces[b].nv - faces[a].nv || a - b); let x = 1, y = 1, row = 0;
  for (const i of order) { const f = faces[i]; if (x + f.nu + 1 > LM) { x = 1; y += row + 1; row = 0; } f.x = x; f.y = y; x += f.nu + 1; row = Math.max(row, f.nv); }
  const used = y + row; if (used > LM) console.error('light map overflow', used);
  for (const f of faces) for (let k = 0; k < 6; k++) { const c = [f.p.getX(f.i + k), f.p.getY(f.i + k), f.p.getZ(f.i + k)];
    f.uv[(f.i + k) * 2] = (f.x + 0.5 + (c[f.u] - f.o[f.u]) / f.su * (f.nu - 1)) / FILE_W; f.uv[(f.i + k) * 2 + 1] = 1 - (f.y + 0.5 + (c[f.v] - f.o[f.v]) / f.sv * (f.nv - 1)) / FILE_H; }
  const charts = faces.map(({ u, v, a, s, o, su, sv, nu, nv, x, y }) => ({ u, v, a, s, o, su, sv, nu, nv, x, y }));
  let h = 7; for (const c of charts) for (const q of [c.x, c.y, c.nu, c.nv, c.o[0] * 100, c.o[2] * 100]) h = (h * 31 + Math.round(q)) >>> 0;   // changes when the shell changes: time to bake again
  return { charts, used, hash: h };
}
