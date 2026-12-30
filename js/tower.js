import * as THREE from 'three';

// CAZAR towers, after the developer's sales model: white frame grid, full-height glazing,
// a dark vertical core stripe with louvres, cantilevered timber balconies with glass rails,
// a stepped two-level penthouse crown with a ribbed white plant screen on top.
export const FLOOR = 3.27;
const TW = 9.6, TH = FLOOR * 4;           // facade texture tile: 3 bays x 4 floors

function seeded(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

function facadeTex() {
  const W = 512, Hh = Math.round(512 * TH / TW);
  const c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
  const e = document.createElement('canvas'); e.width = W; e.height = Hh; const ge = e.getContext('2d');
  const r = seeded(42), px = W / TW, fh = Hh / 4;
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, Hh);
  for (let f = 0; f < 4; f++) {
    const y0 = f * fh;
    for (let b = 0; b < 3; b++) {
      const x0 = b * 3.2 * px;
      // glazing with sky reflection gradient
      const gr = g.createLinearGradient(0, y0, 0, y0 + fh); gr.addColorStop(0, '#9fb0bd'); gr.addColorStop(0.55, '#7f909d'); gr.addColorStop(1, '#6c7b87');
      g.fillStyle = gr; g.fillRect(x0, y0, 3.2 * px, fh);
      // mullions
      g.fillStyle = '#e9e7e2'; for (const m of [1.07, 2.13]) g.fillRect(x0 + m * px - 1.5, y0, 3, fh);
      // lit / curtained panes (emissive)
      for (let k = 0; k < 3; k++) {
        const u = r(); if (u < 0.42) {
          const l = 58 + r() * 22; ge.fillStyle = `hsl(${30 + r() * 12},${55 + r() * 30}%,${l}%)`;
          ge.fillRect(x0 + (0.12 + k * 1.07) * px, y0 + 0.36 * px, 0.9 * px, fh - 0.75 * px);
        } else if (u < 0.6) { g.fillStyle = 'rgba(240,236,228,.55)'; g.fillRect(x0 + (0.1 + k * 1.07) * px, y0 + 0.36 * px, 0.92 * px, fh - 0.75 * px); }
      }
      // vertical white frame
      g.fillStyle = '#f2f0eb'; g.fillRect(x0, y0, 0.32 * px, fh);
      g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(x0 + 0.32 * px, y0, 2, fh);
    }
    // slab band
    g.fillStyle = '#f4f2ee'; g.fillRect(0, y0 + fh - 0.36 * px, W, 0.36 * px);
    g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, y0 + fh - 0.36 * px - 2, W, 2);
  }
  const t = new THREE.CanvasTexture(c), te = new THREE.CanvasTexture(e);
  for (const x of [t, te]) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; }
  return [t, te];
}
function louvreTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#2b2e32'; g.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 8) { g.fillStyle = '#3a3e43'; g.fillRect(0, y, 64, 4); }
  g.fillStyle = '#1e2124'; g.fillRect(0, 0, 64, 18);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function ribTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#f1efea'; g.fillRect(0, 0, 256, 64);
  for (let x = 0; x < 256; x += 32) { g.fillStyle = '#2a2c2f'; g.fillRect(x, 0, 2, 64); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(x + 2, 0, 10, 64); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// box whose UVs are in metres / tile (so textures keep a constant scale)
function mBox(w, h, d, tw, th) {
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv;
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * faces[f][0] / tw, uv.getY(i) * faces[f][1] / th); }
  return g;
}

let shared = null;
function mats() {
  if (shared) return shared;
  const [ft, fe] = facadeTex();
  const rib = ribTex(), louv = louvreTex();
  shared = {
    facade: new THREE.MeshStandardMaterial({ map: ft, emissiveMap: fe, emissive: '#ffdcae', emissiveIntensity: 0, roughness: 0.35, metalness: 0.15 }),
    white: new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.7 }),
    roof: new THREE.MeshStandardMaterial({ color: '#cfcac2', roughness: 0.9 }),
    dark: new THREE.MeshStandardMaterial({ map: louv, color: '#ffffff', roughness: 0.6 }),
    deck: new THREE.MeshStandardMaterial({ color: '#b48d68', roughness: 0.8 }),
    rail: new THREE.MeshPhysicalMaterial({ color: '#cfe0e6', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }),
    rib: new THREE.MeshStandardMaterial({ map: rib, roughness: 0.6 }),
    glassPH: new THREE.MeshStandardMaterial({ color: '#8797a3', roughness: 0.12, metalness: 0.4, emissive: '#ffd9a8', emissiveIntensity: 0 }),
    plant: new THREE.MeshStandardMaterial({ color: '#3f5a2c', roughness: 1, flatShading: true }),
    // dark reflective glass of the rooftop pavilion (developer renders)
    topGlass: new THREE.MeshStandardMaterial({ color: '#2a3138', roughness: 0.06, metalness: 0.75, emissive: '#ffd9a8', emissiveIntensity: 0 }),
  };
  shared.rib.map.repeat.set(1, 1);
  return shared;
}
export function towerNightMats() { const m = mats(); m.topGlass.userData.nightK = 0.25; return [m.facade, m.glassPH, m.topGlass]; }

/**
 * Builds a tower shaft after the sales model photos (B1 / B2):
 *  - continuous white floor slabs projecting from the glazing on every floor
 *  - white piers dividing each face into bays
 *  - a full-height charcoal stripe (stair core) with small windows, interrupting the slabs
 *  - stacked balcony columns (timber decks, white edge, glass rail) at fixed bays
 * opts.stripe: [[face, offset]]  offset from the face centre (m), seen from outside left(-) / right(+) in plan axis
 * opts.stacks: [[face, offset, width]] balcony columns
 */
export function buildTower({ x1, z1, x2, z2, y0, floors, stripe = [['pz', 0]], stacks = [], crown = true, mirror = false, castShadow = false }) {
  const M = mats(); const grp = new THREE.Group();
  const w = x2 - x1, d = z2 - z1, h = floors * FLOOR, cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  const core = new THREE.Mesh(mBox(w, h, d, TW, TH), [M.facade, M.facade, M.roof, M.white, M.facade, M.facade]); core.position.set(cx, y0 + h / 2, cz); core.castShadow = castShadow; core.receiveShadow = true; grp.add(core);
  const faceInfo = {
    pz: { n: [0, 1], o: [cx, z2], len: w, axis: 'x' }, nz: { n: [0, -1], o: [cx, z1], len: w, axis: 'x' },
    px: { n: [1, 0], o: [x2, cz], len: d, axis: 'z' }, nx: { n: [-1, 0], o: [x1, cz], len: d, axis: 'z' },
  };
  const along = (f, s, out) => { const F = faceInfo[f]; return F.axis === 'x' ? [F.o[0] + s, F.o[1] + F.n[1] * out] : [F.o[0] + F.n[0] * out, F.o[1] + s]; };
  const unit = new THREE.BoxGeometry(1, 1, 1); const m4 = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const inst = (list, mat, cast = false) => { const im = new THREE.InstancedMesh(unit, mat, Math.max(1, list.length)); list.forEach(([x, y, z, sx, sy, sz], i) => { m4.compose(new THREE.Vector3(x, y, z), Q, new THREE.Vector3(sx, sy, sz)); im.setMatrixAt(i, m4); }); im.count = list.length; im.castShadow = cast; im.receiveShadow = true; grp.add(im); return im; };
  const SW = 3.6;                                   // stripe width
  const stripeAt = {}; for (const [f, off] of stripe) (stripeAt[f] ||= []).push(off);
  const stackAt = {}; for (const [f, off, bw] of stacks) (stackAt[f] ||= []).push([off, bw]);
  const inStripe = (f, s, pad = 0) => (stripeAt[f] || []).some(o => Math.abs(s - o) < SW / 2 + pad);
  // slabs: per face, split around stripes; every floor from the 2nd (lobby is double height)
  const slabs = [], piers = [], darks = [], decks = [], dtops = [], rails = [], soffits = [];
  for (const [f, F] of Object.entries(faceInfo)) {
    // segments of the face not covered by a stripe
    const cuts = (stripeAt[f] || []).map(o => [o - SW / 2, o + SW / 2]).sort((a, b) => a[0] - b[0]);
    const segs = []; let s0 = -F.len / 2 - 0.3;
    for (const [a, b] of cuts) { segs.push([s0, a]); s0 = b; } segs.push([s0, F.len / 2 + 0.3]);
    for (let k = 2; k <= floors; k++) {
      const y = y0 + k * FLOOR - 0.16;
      for (const [a, b] of segs) { if (b - a < 0.2) continue; const [px, pz] = along(f, (a + b) / 2, 0.14); slabs.push(F.axis === 'x' ? [px, y, pz, b - a, 0.34, 0.3] : [px, y, pz, 0.3, 0.34, b - a]); }
    }
    // piers every ~5.4 m (and at the corners)
    const nb = Math.max(2, Math.round(F.len / 5.4));
    for (let i = 0; i <= nb; i++) {
      const s = -F.len / 2 + i * F.len / nb; if (inStripe(f, s, 0.6)) continue;
      const [px, pz] = along(f, s, 0.2); piers.push(F.axis === 'x' ? [px, y0 + h / 2 + FLOOR / 2, pz, 0.55, h - FLOOR + 0.1, 0.4] : [px, y0 + h / 2 + FLOOR / 2, pz, 0.4, h - FLOOR + 0.1, 0.55]);
    }
    // charcoal core stripes
    for (const o of stripeAt[f] || []) { const [px, pz] = along(f, o, 0.2); darks.push(F.axis === 'x' ? [px, y0 + h / 2 + 0.3, pz, SW, h + 0.6, 0.42] : [px, y0 + h / 2 + 0.3, pz, 0.42, h + 0.6, SW]); }
    // balcony columns
    for (const [o, bw] of stackAt[f] || []) {
      const dep = 1.7;
      for (let k = 2; k < floors; k++) {
        const y = y0 + k * FLOOR;
        const [px, pz] = along(f, o, dep / 2 + 0.15), [rx, rz] = along(f, o, dep + 0.15);
        const A = F.axis === 'x';
        decks.push(A ? [px, y - 0.13, pz, bw, 0.26, dep] : [px, y - 0.13, pz, dep, 0.26, bw]);
        dtops.push(A ? [px, y + 0.012, pz, bw - 0.12, 0.03, dep - 0.12] : [px, y + 0.012, pz, dep - 0.12, 0.03, bw - 0.12]);
        soffits.push(A ? [px, y - 0.27, pz, bw - 0.12, 0.02, dep - 0.12] : [px, y - 0.27, pz, dep - 0.12, 0.02, bw - 0.12]);
        rails.push(A ? [rx, y + 0.55, rz, bw, 1.05, 0.02] : [rx, y + 0.55, rz, 0.02, 1.05, bw]);
        // side glass returns
        for (const e of [-1, 1]) { const [sx, sz] = along(f, o + e * bw / 2, dep / 2 + 0.15); rails.push(A ? [sx, y + 0.55, sz, 0.02, 1.05, dep] : [sx, y + 0.55, sz, dep, 1.05, 0.02]); }
      }
    }
  }
  inst(slabs, M.white); inst(piers, M.white); inst(darks, M.dark); inst(decks, M.white); inst(dtops, M.deck); inst(soffits, M.deck);
  const ri = inst(rails, M.rail); ri.renderOrder = 2;
  // double-height lobby: dark glazing band with a white canopy
  const lob = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, FLOOR * 2 - 0.4, d - 0.6), M.glassPH); lob.position.set(cx, y0 + FLOOR - 0.2, cz); grp.add(lob);
  const can = new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 0.4, d + 2.4), M.white); can.position.set(cx, y0 + FLOOR * 2 - 0.2, cz); grp.add(can);
  if (crown) grp.add(buildCrown({ x1, z1, x2, z2, y: y0 + h, mirror }));
  return grp;
}

// Two stepped penthouse floors (lower one with a wrap-around terrace) and the ribbed plant screen.
export function buildCrown({ x1, z1, x2, z2, y, lower = true, mirror = false }) {
  const M = mats(); const g = new THREE.Group();
  const w = x2 - x1, d = z2 - z1, cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  // mirror swaps the crown left/right (B2 is the mirror of B1 in the model)
  const add = (geo, mat, x, yy, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(mirror ? 2 * cx - x : x, yy, z); g.add(m); return m; };
  let yy = y;
  if (lower) {
    // PH level 1: terrace deck on the corner + set-back glass volume
    add(new THREE.BoxGeometry(w, 0.35, d), M.white, cx, yy + 0.17, cz);
    add(new THREE.BoxGeometry(w - 0.3, 0.04, d - 0.3), M.deck, cx, yy + 0.36, cz);
    add(new THREE.BoxGeometry(w * 0.66, FLOOR - 0.35, d * 0.62), M.glassPH, x1 + w * 0.36, yy + 0.35 + (FLOOR - 0.35) / 2, z1 + d * 0.33);
    add(new THREE.BoxGeometry(w * 0.5, FLOOR - 0.35, d * 0.3), M.glassPH, x1 + w * 0.72, yy + 0.35 + (FLOOR - 0.35) / 2, z1 + d * 0.5);
    for (const [a, b, c, e] of [[x1, z2, x2, z2], [x1, z1, x1, z2], [x2, z1, x2, z2]]) {
      const len = Math.hypot(c - a, e - b); const rl = add(new THREE.BoxGeometry(c === a ? 0.03 : len, 1.05, c === a ? len : 0.03), M.rail, (a + c) / 2, yy + 0.9, (b + e) / 2);
      rl.renderOrder = 2;
    }
    yy += FLOOR;
  }
  // PH level 2 (smaller) + its roof slab overhang
  add(new THREE.BoxGeometry(w * 0.92, 0.4, d * 0.86), M.white, cx, yy + 0.2, cz - d * 0.04);
  add(new THREE.BoxGeometry(w * 0.6, FLOOR - 0.4, d * 0.58), M.glassPH, x1 + w * 0.38, yy + 0.4 + (FLOOR - 0.4) / 2, z1 + d * 0.32);
  add(new THREE.BoxGeometry(w * 0.3, FLOOR - 0.4, d * 0.3), M.glassPH, x1 + w * 0.8, yy + 0.4 + (FLOOR - 0.4) / 2, z1 + d * 0.3);
  yy += FLOOR;
  add(new THREE.BoxGeometry(w * 0.82, 0.45, d * 0.72), M.white, x1 + w * 0.47, yy + 0.22, z1 + d * 0.4);
  // thin white roof fins over the upper terrace edge
  add(new THREE.BoxGeometry(w * 0.86, 0.22, 0.3), M.white, x1 + w * 0.49, yy + 0.5, z1 + d * 1.0 - 0.15);
  // rooftop pavilion: two dark-glass boxes with thin white caps (as in the developer renders)
  add(new THREE.BoxGeometry(w * 0.52, 3.4, d * 0.46), M.topGlass, x1 + w * 0.5, yy + 0.45 + 1.7, z1 + d * 0.34);
  add(new THREE.BoxGeometry(w * 0.52 + 0.25, 0.18, d * 0.46 + 0.25), M.white, x1 + w * 0.5, yy + 0.45 + 3.45, z1 + d * 0.34);
  add(new THREE.BoxGeometry(w * 0.2, 2.6, d * 0.3), M.topGlass, x1 + w * 0.17, yy + 0.45 + 1.3, z1 + d * 0.3);
  add(new THREE.BoxGeometry(w * 0.2 + 0.2, 0.15, d * 0.3 + 0.2), M.white, x1 + w * 0.17, yy + 0.45 + 2.66, z1 + d * 0.3);
  // planters on the terraces
  const box = new THREE.BoxGeometry(0.9, 0.5, 0.5), sh = new THREE.IcosahedronGeometry(0.38, 1); sh.scale(1.1, 0.8, 0.8);
  for (let i = 0; i < 7; i++) { const t = i / 6, px = x1 + 1.2 + t * (w - 2.4); add(box, M.dark, px, y + 0.6, z2 - 0.6); add(sh, M.plant, px, y + 1.05, z2 - 0.6); }
  return g;
}

// Penthouse levels that sit above OUR floor (seen from the terrace and in walk mode).
export function buildAbove({ x1, z1, x2, z2, y }) {
  return buildCrown({ x1, z1, x2, z2, y, lower: false });
}
