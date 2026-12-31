import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { H, walls, openings, floors, terraceEdges, terraceRoof, roomAt } from './plan.js';

// ---------- geometry batching (one draw call per material) ----------
const _m = new THREE.Matrix4();
// debug: every pushed piece records its world bounding box and the current section label
export const DEBUG = { label: '', boxes: [] };
export function section(l) { DEBUG.label = l; }
export class Batch {
  constructor() { this.g = {}; this.cur = new THREE.Matrix4(); this.keepUV = false; }
  // ox: optional x offset for a whole section (used when a wing of the plan shifts)
  at(x, z, rot = 0, y = 0) { this.cur.makeRotationY(rot); this.cur.setPosition(x + (this.ox || 0), y, z); return this; }
  reset() { this.cur.identity(); if (this.ox) this.cur.setPosition(this.ox, 0, 0); return this; }
  push(key, geo) {
    geo.applyMatrix4(this.cur);
    geo.computeBoundingBox(); DEBUG.boxes.push({ key, label: DEBUG.label, b: geo.boundingBox.clone() });
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (geo.index) { const b = geo.boundingBox; geo = geo.toNonIndexed(); geo.boundingBox = b; }
    if (!this.keepUV) worldUV(geo, GRAIN[key]);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    (this.g[key] ||= []).push(geo);
    return geo;
  }
  // axis aligned box in local coords
  box(key, x1, y1, z1, x2, y2, z2) {
    const g = new THREE.BoxGeometry(Math.abs(x2 - x1), Math.abs(y2 - y1), Math.abs(z2 - z1));
    g.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    return this.push(key, g);
  }
  rbox(key, x1, y1, z1, x2, y2, z2, r = 0.04, seg = 3) {
    const w = Math.abs(x2 - x1), h = Math.abs(y2 - y1), d = Math.abs(z2 - z1);
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    const g = new RoundedBoxGeometry(w, h, d, seg, r);
    g.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    return this.push(key, g);
  }
  cyl(key, x, y1, z, rt, rb, y2, seg = 24, open = false) {
    const g = new THREE.CylinderGeometry(rt, rb, y2 - y1, seg, 1, open);
    g.translate(x, (y1 + y2) / 2, z);
    return this.push(key, g);
  }
  sphere(key, x, y, z, r, sx = 1, sy = 1, sz = 1, seg = 20) {
    const g = new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.6 | 0));
    g.scale(sx, sy, sz); g.translate(x, y, z);
    return this.push(key, g);
  }
  geo(key, g, x = 0, y = 0, z = 0) { g.translate(x, y, z); return this.push(key, g); }
  build(mats, parent, { cast = true, receive = true, name } = {}) {
    const out = {};
    for (const [k, list] of Object.entries(this.g)) {
      if (!list.length) continue;
      const geo = mergeGeometries(list, false);
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mats[k] || mats.fallback);
      mesh.castShadow = cast && !k.startsWith('glass') && k !== 'sheer' && k !== 'emit';
      mesh.receiveShadow = receive;
      mesh.name = (name || '') + ':' + k;
      parent.add(mesh); out[k] = mesh;
    }
    this.g = {};
    return out;
  }
}

// box-projected world UVs in metres (materials set repeat = 1/size). Wood: the grain (texture u) runs up doors and
// cabinet fronts and along the length of everything else, and every piece is cut from a different part of the board.
const GRAIN = { cabinet: 'up', door: 'up', entryDoor: 'up', accentWall: 'up', doorFrame: 'long', wood: 'long', wood2: 'long' };
const _s = new THREE.Vector3();
export function worldUV(geo, grain) {
  const p = geo.attributes.position; if (!geo.attributes.normal) geo.computeVertexNormals();
  const nn = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  let g = -1, ou = 0, ov = 0;
  if (grain) {
    const b = geo.boundingBox; b.getSize(_s); g = _s.x >= _s.y && _s.x >= _s.z ? 0 : _s.y >= _s.z ? 1 : 2; if (grain === 'up' && _s.y > 0.12) g = 1;
    const h = Math.sin(b.min.x * 12.98 + b.min.y * 41.3 + b.min.z * 78.23) * 43758.5; ou = (h - Math.floor(h)) * 5; ov = (h * 7.3 - Math.floor(h * 7.3)) * 5;
  }
  const c = [0, 0, 0]; let ax = 0, ay = 0, az = 0;
  for (let i = 0; i < p.count; i++) {
    if (i % 3 === 0) { ax = ay = az = 0; for (let q = i; q < i + 3; q++) { ax += nn.getX(q); ay += nn.getY(q); az += nn.getZ(q); } ax = Math.abs(ax); ay = Math.abs(ay); az = Math.abs(az); }   // one projection for the whole triangle, or the weave smears
     c[0] = p.getX(i); c[1] = p.getY(i); c[2] = p.getZ(i);
    const k = ay >= ax && ay >= az ? 1 : ax >= az ? 0 : 2; let u = k === 0 ? 2 : 0, v = k === 1 ? 2 : 1;
    if (g >= 0 && v === g) { const t = u; u = v; v = t; }
    uv[i * 2] = c[u] + ou; uv[i * 2 + 1] = c[v] + ov;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// ---------- side classification ----------
const WET = new Set(['shower', 'powder', 'bath', 'service']);
function sideKey(x, z, wi) {
  const r = roomAt(x, z);
  if (!r) return 'facade';
  if (r.id === 'terrace' || r.id === 'laundry') return 'facade';
  if (WET.has(r.id)) return 'wetWall';
  if (wi === 9 && r.id === 'living') return 'accentWall';
  if (wi === 12 && r.id === 'bed2') return 'accentWall';
  return 'wall';
}

// ---------- shell: walls, windows, doors, floors, ceilings ----------
export function buildShell(mats, groups) {
  const B = new Batch();       // walls + floors (shell)
  const C = new Batch();       // ceilings
  const G = new Batch();       // glass + frames
  const colliders = [];        // [x1,z1,x2,z2]
  const doors = [];
  const skirt = new Batch();

  walls.forEach((w, wi) => {
    const [x1, z1, x2, z2, t, kind] = w;
    const hor = Math.abs(z1 - z2) < 1e-6;
    let a0 = hor ? Math.min(x1, x2) : Math.min(z1, z2), a1 = hor ? Math.max(x1, x2) : Math.max(z1, z2);
    const c = hor ? z1 : x1;
    // walls meeting this one at a right angle: [position along this wall, half thickness]
    const cross = walls.filter((v, vi) => { if (vi === wi || (Math.abs(v[1] - v[3]) < 1e-6) === hor) return false; const lo = hor ? Math.min(v[1], v[3]) : Math.min(v[0], v[2]), hi = hor ? Math.max(v[1], v[3]) : Math.max(v[0], v[2]); return lo <= c + t / 2 + 0.03 && hi >= c - t / 2 - 0.03; }).map(v => [hor ? v[0] : v[1], v[4] / 2]);
    // an end lying in the plane of the other wall's face flickers: tuck it 4 mm in
    if (cross.some(([p, h]) => Math.abs(a0 - (p - h)) < 0.002)) a0 += 0.004;
    if (cross.some(([p, h]) => Math.abs(a1 - (p + h)) < 0.002)) a1 -= 0.004;
    const top = kind === 'low' ? 1.1 : H;
    const ops = openings.filter(o => o[0] === wi).sort((a, b) => a[1] - b[1]);
    // each room gets its own finish on its own stretch of a shared wall: cut at every partition
    const seg = (a, b, y0, y1) => { let p = a; for (const q of [...cross.map(k => k[0]).filter(k => k > a + 0.06 && k < b - 0.06).sort((m, n) => m - n), b]) { part(p, q, y0, y1); p = q; } };
    const part = (a, b, y0, y1) => {
      if (b - a < 0.005 || y1 - y0 < 0.005) return;
      const mid = (a + b) / 2;
      // two half-thickness slabs so each side gets its own finish
      for (const s of [-1, 1]) {
        const px = hor ? mid : c + s * (t / 2 + 0.2), pz = hor ? c + s * (t / 2 + 0.2) : mid;
        const key = kind === 'low' ? 'facade' : sideKey(px, pz, wi);
        const lo = s < 0 ? c - t / 2 : c, hi = s < 0 ? c : c + t / 2;
        if (hor) B.box(key, a, y0, lo, b, y1, hi); else B.box(key, lo, y0, a, hi, y1, b);
        // skirting on interior faces
        if (y0 < 0.01 && (key === 'wall' || key === 'accentWall')) {
          const f = s < 0 ? c - t / 2 - 0.012 : c + t / 2, g2 = f + 0.012;
          if (hor) skirt.box('skirting', a, 0, f, b, 0.08, g2); else skirt.box('skirting', f, 0, a, g2, 0.08, b);
        }
      }
    };
    const coll = (a, b) => { if (b - a > 0.01) colliders.push(hor ? [a, c - t / 2, b, c + t / 2] : [c - t / 2, a, c + t / 2, b]); };
    let cur = a0;
    for (const o of ops) {
      const [, f, to, type, sill, head] = o;
      seg(cur, f, 0, top); coll(cur, f);
      seg(f, to, 0, sill); seg(f, to, Math.min(head, top), top);
      if (type === 'win') coll(f, to);
      if (type === 'win') addWindow(G, hor, c, t, f, to, sill, head);
      else doors.push(addDoor(hor, c, t, f, to, head, type, wi));
      cur = to;
    }
    seg(cur, a1, 0, top); coll(cur, a1);
  });

  // terrace edges
  for (const [x1, z1, x2, z2, kind] of terraceEdges) {
    const hor = Math.abs(z1 - z2) < 1e-6, t = kind === 'glass' ? 0.03 : 0.2;
    const lo = (hor ? z1 : x1) - t / 2, hi = lo + t;
    const A = hor ? Math.min(x1, x2) : Math.min(z1, z2), Z = hor ? Math.max(x1, x2) : Math.max(z1, z2);
    if (kind === 'glass') {
      if (hor) { G.box('glassRail', A, 0.05, lo, Z, 1.1, hi); G.box('frame', A, 1.08, lo - 0.02, Z, 1.12, hi + 0.02); G.box('frame', A, 0, lo - .03, Z, .06, hi + .03); }
      else { G.box('glassRail', lo, 0.05, A, hi, 1.1, Z); G.box('frame', lo - 0.02, 1.08, A, hi + 0.02, 1.12, Z); G.box('frame', lo - .03, 0, A, hi + .03, .06, Z); }
    } else {
      if (hor) B.box('facade', A, 0, lo, Z, H, hi); else B.box('facade', lo, 0, A, hi, H, Z);
    }
    colliders.push(hor ? [A, lo - .1, Z, hi + .1] : [lo - .1, A, hi + .1, Z]);
  }
  // laundry louvres (outer side of the laundry balcony)
  for (let z = 9.7; z < 10.85; z += 0.09) G.box('frame', 18.38, 1.1, z, 18.5, 2.7, z + 0.03);

  // floors
  const fkey = { main: 'floorMain', bed: 'floorBed', suite: 'floorBed', wet: 'floorWet', out: 'floorWet', deck: 'deck' };
  for (const [x1, z1, x2, z2, m] of floors) {
    const g = new THREE.PlaneGeometry(x2 - x1, z2 - z1); g.rotateX(-Math.PI / 2); g.translate((x1 + x2) / 2, m === 'deck' ? -0.02 : 0, (z1 + z2) / 2);
    B.push(fkey[m], g);
    if (m !== 'deck' && m !== 'out') {
      const cg = new THREE.PlaneGeometry(x2 - x1 + .3, z2 - z1 + .3); cg.rotateX(Math.PI / 2); cg.translate((x1 + x2) / 2, H - 0.012, (z1 + z2) / 2);   // just below the roof slab, no z-fight
      C.push('ceiling', cg);
    }
  }
  // building mass: slab, roof, tower below, neighbouring units on the same floor
  const S = new Batch();
  const slabs = [[-0.3, 1.3, 22.3, 9.65], [2.9, -0.3, 9.7, 1.4], [9.4, -0.05, 12.6, 0.3], [12.3, -0.8, 22.3, 0], [14.55, 9.5, 18.55, 11.55], [-5.5, 6.85, 6.05, 14.95]];
  for (const [x1, z1, x2, z2] of slabs) S.box('slab', x1, -0.42, z1, x2, -0.03, z2);
  const R = new Batch();
  for (const [x1, z1, x2, z2] of slabs.slice(0, 5)) R.box('roof', x1, H, z1, x2, H + 0.45, z2);
  R.box('roof', -0.35, H + 0.45, 1.25, 22.35, H + 0.6, 9.7);
  // the rest of floor 22: a floor lobby in front of the entrance (lifts + stair door),
  // then the building core and the neighbouring flats as one closed, light mass with a flat top
  for (const [a, b, c, d] of [[6.05, 8.4, 14.6, 15.15], [14.6, 11.6, 22.3, 15.15]]) { S.box('neighbour', a, -0.42, b, c, 1.1, d); R.box('neighbour', a, 1.1, b, c, H + 0.6, d); }
  S.box('slab', 8.2, -0.42, 6.46, 14.6, -0.03, 8.4);
  S.box('lobbyFloor', 8.23, -0.03, 6.46, 14.6, 0.004, 8.4);
  for (const x of [11.0, 12.45]) {                                   // two lift doors in a steel frame
    S.box('metal', x - 0.08, 0, 8.37, x + 1.08, 2.28, 8.4);
    S.box('steelDoor', x, 0, 8.36, x + 1.0, 2.2, 8.37);
    S.box('frame', x + 0.495, 0.02, 8.355, x + 0.505, 2.18, 8.36);
  }
  S.box('metal', 12.2, 1.05, 8.36, 12.27, 1.2, 8.37);                 // call button
  S.box('door', 8.65, 0, 8.36, 9.6, 2.15, 8.4); S.box('doorFrame', 8.6, 0, 8.355, 9.65, 2.2, 8.36);   // stair door
  { const cg = new THREE.PlaneGeometry(14.6 - 8.23, 8.4 - 6.46); cg.rotateX(Math.PI / 2); cg.translate((8.23 + 14.6) / 2, H - 0.012, (6.46 + 8.4) / 2); C.push('ceiling', cg); }
  R.box('roof', 8.2, H, 6.4, 14.6, H + 0.6, 8.4);
  colliders.push([6.05, 8.38, 14.6, 15.15], [14.6, 11.6, 22.3, 15.15]);

  // covered loggia: slatted timber soffit + slab + edge beam where the roof stops
  { const [x1, z1, x2, z2] = terraceRoof;
    const cg = new THREE.PlaneGeometry(x2 - x1, z2 - z1); cg.rotateX(Math.PI / 2); cg.translate((x1 + x2) / 2, H - 0.012, (z1 + z2) / 2); C.push('ceiling', cg);
    // boards on a timber backing: a pale gap between thin slats turns into moire from a few metres away
    C.box('wood', x1 + 0.05, H - 0.03, z1 + 0.05, x2 - 0.05, H - 0.014, z2 - 0.05);
    for (let x = x1 + 0.06; x < x2 - 0.13; x += 0.16) C.box('wood', x, H - 0.06, z1 + 0.05, x + 0.135, H - 0.03, z2 - 0.05);
    R.box('roof', x1 - 0.12, H, z1, x2 + 0.1, H + 0.45, z2 + 0.1);
    R.box('facade', x1 - 0.14, H - 0.32, z1, x1, H + 0.45, z2 + 0.1);
    R.box('facade', x1 - 0.14, H - 0.32, z2 - 0.05, x2, H + 0.45, z2 + 0.12);
  }
  const shell = B.build(mats, groups.shell, { name: 'shell' });
  skirt.build(mats, groups.shell, { cast: false });
  C.build(mats, groups.ceiling, { cast: false, name: 'ceil' });
  G.build(mats, groups.shell, { cast: false, name: 'glass' });
  S.build(mats, groups.building, { name: 'bldg' });
  R.build(mats, groups.roof, { name: 'roof' });
  for (const d of doors) groups.shell.add(d.root);
  return { colliders, doors, shell };

  function addWindow(G, hor, c, t, f, to, sill, head) {
    const ft = 0.06;
    const put = (key, a, y0, b, y1, o0, o1) => hor ? G.box(key, a, y0, c + o0, b, y1, c + o1) : G.box(key, c + o0, y0, a, c + o1, y1, b);
    put('glass', f, sill, to, head, -0.012, 0.012);
    put('frame', f, sill, to, sill + ft, -0.05, 0.05);
    put('frame', f, head - ft, to, head, -0.05, 0.05);
    put('frame', f, sill, f + ft, head, -0.05, 0.05);
    put('frame', to - ft, sill, to, head, -0.05, 0.05);
    const n = Math.max(1, Math.round((to - f) / 1.35));
    for (let i = 1; i < n; i++) { const a = f + (to - f) * i / n; put('frame', a - 0.025, sill, a + 0.025, head, -0.045, 0.045); }
    // interior sill ledge
    if (sill > 0.3) for (const s of [-1, 1]) {
      const px = hor ? (f + to) / 2 : c + s * (t / 2 + .3), pz = hor ? c + s * (t / 2 + .3) : (f + to) / 2;
      if (roomAt(px, pz) && !['terrace', 'laundry'].includes(roomAt(px, pz).id)) {
        if (hor) G.box('stone', f, sill - 0.03, s < 0 ? c - t / 2 - 0.04 : c, to, sill, s < 0 ? c : c + t / 2 + 0.04);
        else G.box('stone', s < 0 ? c - t / 2 - .04 : c, sill - 0.03, f, s < 0 ? c : c + t / 2 + .04, sill, to);
      }
    }
  }
}

// doors are separate meshes so they can swing / slide
function addDoor(hor, c, t, f, to, head, type, wi) {
  const root = new THREE.Group();
  const w = to - f;
  const d = { type, root, open: 0, target: 0, center: hor ? [(f + to) / 2, c] : [c, (f + to) / 2], wi };
  const key = type === 'steel' ? 'steelDoor' : type === 'entry' ? 'entryDoor' : 'door';
  // frame/jambs
  const jb = new Batch();
  const jamb = (a, b, y0, y1) => hor ? jb.box('doorFrame', a, y0, c - t / 2 - .01, b, y1, c + t / 2 + .01) : jb.box('doorFrame', c - t / 2 - .01, y0, a, c + t / 2 + .01, y1, b);
  if (type !== 'slide') { jamb(f, f + 0.025, 0, head); jamb(to - 0.025, to, 0, head); jamb(f, to, head - 0.025, head); }
  jb.build(MATS, root, { cast: false });
  if (type === 'slide') {
    // two sliding glass panels; the inner one slides over the outer one
    const pw = w / 2 + 0.05;
    for (let i = 0; i < 2; i++) {
      const panel = new THREE.Group();
      const pb = new Batch();
      pb.box('glass', 0, 0.04, -0.01, pw, head - 0.04, 0.01);
      pb.box('frame', 0, 0, -0.03, pw, 0.06, 0.03); pb.box('frame', 0, head - 0.06, -0.03, pw, head, 0.03);
      pb.box('frame', 0, 0, -0.03, 0.06, head, 0.03); pb.box('frame', pw - 0.06, 0, -0.03, pw, head, 0.03);
      pb.build(MATS, panel, { cast: false });
      panel.position.set(f + i * (w / 2 - 0.05), 0, c + (i ? 0.05 : -0.05));
      root.add(panel);
      if (i === 1) { d.panel = panel; d.closedX = panel.position.x; d.openX = f + 0.05; }
    }
    return d;
  }
  const pivot = new THREE.Group();
  const lb = new Batch();
  const lw = w - 0.05, th = type === 'steel' ? 0.07 : 0.045;
  lb.box(key, 0, 0.01, -th / 2, lw, head - 0.03, th / 2);
  // handle
  const hx = lw - 0.08;
  lb.box('metal', hx - 0.006, 1.0, -th / 2 - 0.07, hx + 0.006, 1.02, th / 2 + 0.07);
  lb.box('metal', hx - 0.14, 1.0, -th / 2 - 0.07, hx, 1.016, -th / 2 - 0.055);
  lb.box('metal', hx - 0.14, 1.0, th / 2 + 0.055, hx, 1.016, th / 2 + 0.07);
  if (type === 'entry') lb.box('metal', hx - 0.02, 0.6, -th / 2 - 0.05, hx, 1.6, -th / 2 - 0.03);
  lb.build(MATS, pivot);
  pivot.position.set(...(hor ? [f + 0.025, 0, c] : [c, 0, f + 0.025]));
  pivot.rotation.y = hor ? 0 : -Math.PI / 2;
  // swing towards the private room side
  const probe = s => { const r = hor ? roomAt((f + to) / 2, c + s * 0.6) : roomAt(c + s * 0.6, (f + to) / 2); return r && !['corridor', 'entry', 'living', 'kitchen', 'dining'].includes(r.id) ? 1 : 0; };
  const into = probe(-1) >= probe(1) ? -1 : 1;
  d.priv = hor ? roomAt((f + to) / 2, c + into * 0.6) : roomAt(c + into * 0.6, (f + to) / 2);   // the private room it closes
  // rotation about y: +angle swings local +x toward -z (horizontal walls) / toward -x... (vertical, base -90deg)
  d.base = pivot.rotation.y;
  d.dir = hor ? (into < 0 ? 1 : -1) : (into < 0 ? -1 : 1);
  if (type === 'entry') d.dir = 1; // entrance swings into the flat (north)
  d.pivot = pivot;
  root.add(pivot);
  return d;
}

export let MATS = null;
export function setMats(m) { MATS = m; }
