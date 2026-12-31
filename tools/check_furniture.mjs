// Geometry QA: every furniture piece must stay inside the flat and must not cut into a wall or block a door.
// usage (from apartment3d/): node tools/check_furniture.mjs   (needs node_modules/three)
import * as THREE from 'three';
import { DEBUG, setMats } from '../js/build.js';
import { buildFurniture } from '../js/furniture.js';
import { walls, openings, floors, H } from '../js/plan.js';

const dummy = new THREE.MeshBasicMaterial();
const mats = new Proxy({}, { get: () => dummy });
setMats(mats);
const layout = process.argv[2] || 'a';
buildFurniture(mats, new THREE.Group(), layout);

const TOL = 0.025;
const wallBoxes = walls.map(([x1, z1, x2, z2, t, kind], i) => {
  const hor = Math.abs(z1 - z2) < 1e-6;
  return { i, kind, top: kind === 'low' ? 1.1 : H, x1: hor ? Math.min(x1, x2) : x1 - t / 2, x2: hor ? Math.max(x1, x2) : x1 + t / 2, z1: hor ? z1 - t / 2 : Math.min(z1, z2), z2: hor ? z1 + t / 2 : Math.max(z1, z2), hor };
});
// door swing / passage zones (0.8 m deep on both sides of every door opening)
const doorZones = openings.filter(o => o[3] !== 'win').map(([wi, f, to, type]) => {
  const w = walls[wi], hor = Math.abs(w[1] - w[3]) < 1e-6, c = hor ? w[1] : w[0], d = type === 'slide' ? 0.6 : 0.75;
  return { wi, type, x1: hor ? f : c - d, x2: hor ? to : c + d, z1: hor ? c - d : f, z2: hor ? c + d : to };
});
const inFloor = (x, z) => floors.some(([a, b, c, d]) => x >= a - TOL && x <= c + TOL && z >= b - TOL && z <= d + TOL)
  || wallBoxes.some(w => x >= w.x1 - TOL && x <= w.x2 + TOL && z >= w.z1 - TOL && z <= w.z2 + TOL);
const ov = (a, b) => Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) > TOL && Math.min(a.z2, b.z2) - Math.max(a.z1, b.z1) > TOL;

const issues = [];
const SKIP = new Set(['leafCard', 'oliveCard', 'trunk', 'soil']);
for (const { key, label, b } of DEBUG.boxes) {
  const B = { x1: b.min.x, x2: b.max.x, z1: b.min.z, z2: b.max.z };
  const thin = (B.x2 - B.x1) < 0.02 && (B.z2 - B.z1) < 0.02;           // pendant cords etc.
  if (SKIP.has(key) && b.min.y > 0.5) { const out2 = [[B.x1, B.z1], [B.x2, B.z2], [B.x1, B.z2], [B.x2, B.z1]].filter(([x, z]) => !inFloor(x, z)); if (out2.length) issues.push(`FOLIAGE OUT [${label}] ${key} x ${B.x1.toFixed(2)}..${B.x2.toFixed(2)} z ${B.z1.toFixed(2)}..${B.z2.toFixed(2)}`); continue; }
  if (thin) continue;
  // outside the flat
  const corners = [[B.x1, B.z1], [B.x2, B.z1], [B.x1, B.z2], [B.x2, B.z2]];
  const out = corners.filter(([x, z]) => !inFloor(x, z));
  if (out.length) issues.push(`OUTSIDE  [${label}] ${key} x ${B.x1.toFixed(2)}..${B.x2.toFixed(2)} z ${B.z1.toFixed(2)}..${B.z2.toFixed(2)} y ${b.min.y.toFixed(2)}..${b.max.y.toFixed(2)}`);
  // cutting into a wall (wall-mounted items may touch: allowed overlap 2.5 cm)
  for (const w of wallBoxes) if (b.min.y < w.top - 0.01 && ov(B, w)) {
    const dx = Math.min(B.x2, w.x2) - Math.max(B.x1, w.x1), dz = Math.min(B.z2, w.z2) - Math.max(B.z1, w.z1);
    issues.push(`IN WALL  [${label}] ${key} wall#${w.i} by ${Math.min(dx, dz).toFixed(2)} m  x ${B.x1.toFixed(2)}..${B.x2.toFixed(2)} z ${B.z1.toFixed(2)}..${B.z2.toFixed(2)}`);
  }
  // blocking a door (floor-standing pieces only)
  if (b.min.y < 0.3 && b.max.y > 0.1) for (const d of doorZones) if (ov(B, d) && !['rug'].includes(key))
    issues.push(`DOORWAY  [${label}] ${key} near door on wall#${d.wi} (${d.type})  x ${B.x1.toFixed(2)}..${B.x2.toFixed(2)} z ${B.z1.toFixed(2)}..${B.z2.toFixed(2)}`);
  // hung across a door opening (pictures, shelves, wall lamps)
  if (b.min.y >= 0.3 && b.min.y < 2.05) for (const [wi, f, to, type] of openings.filter(o => o[3] !== 'win')) {
    const w = walls[wi], hor = Math.abs(w[1] - w[3]) < 1e-6, c = hor ? w[1] : w[0], t = w[4] / 2 + 0.12, u1 = hor ? B.x1 : B.z1, u2 = hor ? B.x2 : B.z2, v1 = hor ? B.z1 : B.x1, v2 = hor ? B.z2 : B.x2;
    if (Math.min(u2, to) - Math.max(u1, f) > 0.02 && v2 > c - t && v1 < c + t) issues.push(`OVER DOOR [${label}] ${key} on wall#${wi} (${type})  x ${B.x1.toFixed(2)}..${B.x2.toFixed(2)} z ${B.z1.toFixed(2)}..${B.z2.toFixed(2)} y ${b.min.y.toFixed(2)}..${b.max.y.toFixed(2)}`);
  }
}
const uniq = [...new Set(issues)];
console.log(uniq.length ? uniq.join('\n') : 'no issues');
console.log(`${DEBUG.boxes.length} pieces checked, ${uniq.length} issues`);
