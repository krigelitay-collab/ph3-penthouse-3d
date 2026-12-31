import * as THREE from 'three';

// CAZAR towers, after the developer's sales model: white frame grid, full-height glazing,
// a dark vertical core stripe with louvres, cantilevered timber balconies with glass rails,
// a stepped two-level penthouse crown with a ribbed white plant screen on top.
export const FLOOR = 3.27;
const TW = 19.2, TH = FLOOR * 7;          // facade texture tile: 6 bays x 7 floors, so lit windows do not repeat visibly

function seeded(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

function facadeTex() {
  const W = 1024, Hh = Math.round(1024 * TH / TW);
  const c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
  const e = document.createElement('canvas'); e.width = W; e.height = Hh; const ge = e.getContext('2d');
  const r = seeded(42), px = W / TW, fh = Hh / 7;
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, Hh);
  for (let f = 0; f < 7; f++) {
    const y0 = f * fh;
    for (let b = 0; b < 6; b++) {
      const x0 = b * 3.2 * px, home = r() < 0.5, hue = 26 + r() * 16, glow = r();   // a home is lit as a whole, each in its own warmth
      // glazing with sky reflection gradient
      const gr = g.createLinearGradient(0, y0, 0, y0 + fh); gr.addColorStop(0, '#7d93a1'); gr.addColorStop(0.55, '#5d7380'); gr.addColorStop(1, '#465965');
      g.fillStyle = gr; g.fillRect(x0, y0, 3.2 * px, fh);
      // mullions
      g.fillStyle = '#e9e7e2'; for (const m of [1.07, 2.13]) g.fillRect(x0 + m * px - 1.5, y0, 3, fh);
      // lit / curtained panes (emissive)
      for (let k = 0; k < 3; k++) {
        const u = r(); if (u < (home ? 0.72 : 0.08)) {
          const l = 34 + glow * 34 + r() * 12; ge.fillStyle = `hsl(${hue + 4},${20 + (1 - glow) * 34}%,${l + 6}%)`;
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

// Panes mirror a simple sky, skyline and street of the current hour. Every pane hangs a hair off true, so each one
// catches a slightly different piece of the view: that is what makes a curtain wall read as glass from afar.
export const reflU = { rTop: { value: new THREE.Color('#7fa6cf') }, rHor: { value: new THREE.Color('#dfe8ee') }, rCity: { value: new THREE.Color('#6d757c') }, rSun: { value: new THREE.Color(0, 0, 0) }, rSunDir: { value: new THREE.Vector3(0, 1, 0) } };
function mirrorSky(m, mask, cells) {
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, reflU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRW, vRN;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 rw = vec4( transformed, 1.0 ); vec3 rn = objectNormal;
      #ifdef USE_INSTANCING
        rw = instanceMatrix * rw;
      #endif
      vRW = ( modelMatrix * rw ).xyz; vRN = mat3( modelMatrix ) * rn;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRW, vRN; uniform vec3 rTop, rHor, rCity, rSun, rSunDir;
      float rH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }`).replace('#include <opaque_fragment>', `
      { float pane = ${mask}; if ( pane > 0.01 ) {
        vec3 N = normalize( vRN ), V = normalize( vRW - cameraPosition ); vec2 cell = ${cells};
        N = normalize( N + vec3( rH( cell ) - 0.5, ( rH( cell + 7.3 ) - 0.5 ) * 0.8, rH( cell + 3.1 ) - 0.5 ) * 0.035 );
        vec3 R = reflect( V, N ); float az = atan( R.z, R.x ), sky = 0.03 + 0.075 * rH( vec2( floor( az * 26.0 ), 1.0 ) ) * rH( vec2( floor( az * 9.0 ), 5.0 ) );
        vec3 c = mix( rHor, rTop, smoothstep( 0.0, 0.55, R.y ) ); c += rSun * pow( max( 0.0, dot( R, rSunDir ) ), 60.0 );
        c = mix( rCity * ( 0.62 + 0.5 * rH( floor( vec2( az * 70.0, R.y * 60.0 ) ) ) ), c, smoothstep( sky - 0.006, sky + 0.006, R.y ) );
        float F = 0.34 + 0.66 * pow( 1.0 - abs( dot( V, N ) ), 4.0 );
        outgoingLight = mix( outgoingLight, ( outgoingLight - totalEmissiveRadiance ) * 0.45 + totalEmissiveRadiance * 1.15 + c * F, pane ); } }
      #include <opaque_fragment>`); };
  return m;
}

let shared = null;
function mats() {
  if (shared) return shared;
  const [ft, fe] = facadeTex();
  const rib = ribTex(), louv = louvreTex();
  shared = {
    facade: new THREE.MeshStandardMaterial({ map: ft, emissiveMap: fe, emissive: '#ffe6c6', emissiveIntensity: 0, roughness: 0.35, metalness: 0.15 }),
    white: new THREE.MeshStandardMaterial({ color: '#e9e6df', roughness: 0.7 }),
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
  mirrorSky(shared.facade, 'smoothstep( 0.015, 0.06, sampledDiffuseColor.b - sampledDiffuseColor.r )', 'floor( vMapUv * vec2( 18.0, 7.0 ) )');
  for (const k of ['glassPH', 'topGlass']) mirrorSky(shared[k], '0.9', 'floor( vec2( vRW.x + vRW.z, vRW.y ) / vec2( 1.05, 3.27 ) )');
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
export function buildTower({ x1, z1, x2, z2, y0, floors, stripe = [['pz', 0]], stacks = [], crown = true, mirror = false, castShadow = true }) {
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
  inst(slabs, M.white, castShadow); inst(piers, M.white, castShadow); inst(darks, M.dark); inst(decks, M.white, castShadow); inst(dtops, M.deck); inst(soffits, M.deck);
  const ri = inst(rails, M.rail); ri.renderOrder = 2;
  // double-height lobby: dark glazing band with a white canopy
  const lob = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, FLOOR * 2 - 0.4, d - 0.6), M.glassPH); lob.position.set(cx, y0 + FLOOR - 0.2, cz); grp.add(lob);
  const can = new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 0.4, d + 2.4), M.white); can.position.set(cx, y0 + FLOOR * 2 - 0.2, cz); grp.add(can);
  if (crown) grp.add(buildCrown({ x1, z1, x2, z2, y: y0 + h, mirror }));
  return grp;
}

// Penthouse crown after the sales model: two set-back storeys with planted wrap-around terraces and deep
// white eaves, a slatted pergola, and a tall white screen of vertical ribs around the plant on top.
export function buildCrown({ x1, z1, x2, z2, y, lower = true, mirror = false }) {
  const M = mats(); const g = new THREE.Group();
  const w = x2 - x1, d = z2 - z1, cx = (x1 + x2) / 2;
  const L = { white: [], deck: [], glassPH: [], dark: [], rail: [], plant: [] };
  // axis-aligned box from corner to corner; mirror swaps left/right (B2 is the mirror of B1 in the model)
  const bx = (k, ax, ay, az, bx_, by, bz) => { if (mirror) [ax, bx_] = [2 * cx - bx_, 2 * cx - ax]; L[k].push([(ax + bx_) / 2, (ay + by) / 2, (az + bz) / 2, bx_ - ax, by - ay, bz - az]); };
  let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const storey = (yy, V, T) => {          // V = glazed volume, T = terrace slab, both [x1,z1,x2,z2]
    bx('white', T[0], yy, T[1], T[2], yy + 0.36, T[3]); bx('deck', T[0] + 0.12, yy + 0.36, T[1] + 0.12, T[2] - 0.12, yy + 0.4, T[3] - 0.12);
    bx('glassPH', V[0], yy + 0.36, V[1], V[2], yy + FLOOR, V[3]);
    const top = yy + FLOOR, nx = Math.max(2, Math.round((V[2] - V[0]) / 3.1)), nz = Math.max(1, Math.round((V[3] - V[1]) / 3.1));
    for (let i = 0; i <= nx; i++) { const x = V[0] + (V[2] - V[0]) * i / nx; for (const z of [V[1], V[3]]) bx('white', x - 0.16, yy + 0.36, z - 0.14, x + 0.16, top, z + 0.14); if (i < nx) for (const k of [1, 2]) { const m = x + (V[2] - V[0]) / nx * k / 3; for (const z of [V[1], V[3]]) bx('dark', m - 0.03, yy + 0.4, z - 0.05, m + 0.03, top, z + 0.05); } }
    for (let i = 1; i < nz; i++) { const z = V[1] + (V[3] - V[1]) * i / nz; for (const x of [V[0], V[2]]) bx('white', x - 0.14, yy + 0.36, z - 0.16, x + 0.14, top, z + 0.16); }
    // deep eaves with a thin shadow gap
    bx('dark', V[0] - 0.05, top - 0.14, V[1] - 0.05, V[2] + 0.05, top, V[3] + 0.05); bx('white', V[0] - 1.1, top, V[1] - 0.5, V[2] + 1.1, top + 0.34, V[3] + 1.5);
    // glass rails and planters along the open edges
    const rail = (a, b, c, e) => { bx('rail', a, yy + 0.4, b, c, yy + 1.45, e); };
    rail(T[0], T[3] - 0.04, T[2], T[3]); rail(T[0], T[1], T[0] + 0.04, T[3]); rail(T[2] - 0.04, T[1], T[2], T[3]);
    for (let x = T[0] + 0.9; x < T[2] - 2.2; x += 3.4) { bx('white', x, yy + 0.4, T[3] - 0.95, x + 2.1, yy + 0.85, T[3] - 0.35); for (let i = 0; i < 4; i++) { const s = 0.5 + r() * 0.35; L.plant.push([mirror ? 2 * cx - (x + 0.3 + i * 0.5) : x + 0.3 + i * 0.5, yy + 0.95 + s * 0.3, T[3] - 0.65, s, s * 1.15, s * 0.9]); } }
  };
  let yy = y;
  if (lower) { storey(yy, [x1 + 0.4, z1 + 0.4, x1 + w * 0.8, z1 + d * 0.6], [x1, z1, x2, z2]); bx('white', x1 + w * 0.8, yy + 0.36, z1 + 0.4, x2 - 2.6, yy + FLOOR, z1 + d * 0.36); yy += FLOOR + 0.34; }
  const V = [x1 + w * 0.09, z1 + d * 0.06, x1 + w * 0.72, z1 + d * 0.56]; storey(yy, V, [x1 + 0.5, z1 + 0.3, x2 - w * 0.06, z1 + d * (lower ? 0.78 : 0.98)]);
  // slatted pergola over the open end of the upper terrace
  { const a = V[2] + 1.5, b = x2 - w * 0.08, c = V[1], e = V[3], t = yy + FLOOR - 0.25; for (const x of [a, b]) for (const z of [c, e]) bx('white', x - 0.1, yy + 0.4, z - 0.1, x + 0.1, t, z + 0.1);
    for (const z of [c, e]) bx('white', a - 0.2, t, z - 0.1, b + 0.2, t + 0.22, z + 0.1); for (let x = a; x < b; x += 0.45) bx('white', x - 0.05, t + 0.22, c - 0.3, x + 0.05, t + 0.38, e + 0.3); }
  yy += FLOOR + 0.34;
  // ribbed plant screen: dark recess, vertical white fins all round, two ring beams
  { const a = x1 + w * 0.14, b = x1 + w * 0.64, c = z1 + d * 0.1, e = z1 + d * 0.52, h = 6.2; bx('dark', a + 0.5, yy, c + 0.5, b - 0.5, yy + h - 0.7, e - 0.5);
    for (let x = a; x <= b + 0.01; x += 0.62) for (const z of [c, e]) bx('white', x - 0.08, yy, z - 0.22, x + 0.08, yy + h, z + 0.22);
    for (let z = c; z <= e + 0.01; z += 0.62) for (const x of [a, b]) bx('white', x - 0.22, yy, z - 0.08, x + 0.22, yy + h, z + 0.08);
    for (const t of [0, h - 0.3]) { bx('white', a - 0.24, yy + t, c - 0.24, b + 0.24, yy + t + 0.3, c + 0.1); bx('white', a - 0.24, yy + t, e - 0.1, b + 0.24, yy + t + 0.3, e + 0.24); bx('white', a - 0.24, yy + t, c, a + 0.1, yy + t + 0.3, e); bx('white', b - 0.1, yy + t, c, b + 0.24, yy + t + 0.3, e); } }
  const unit = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.IcosahedronGeometry(0.5, 1), m4 = new THREE.Matrix4(), Q = new THREE.Quaternion();
  for (const [k, list] of Object.entries(L)) { if (!list.length) continue; const im = new THREE.InstancedMesh(k === 'plant' ? ball : unit, M[k], list.length); list.forEach(([x, yk, z, sx, sy, sz], i) => im.setMatrixAt(i, m4.compose(new THREE.Vector3(x, yk, z), Q, new THREE.Vector3(sx, sy, sz)))); im.castShadow = k !== 'rail'; im.receiveShadow = true; if (k === 'rail') im.renderOrder = 2; im.computeBoundingSphere(); g.add(im); }
  return g;
}

// Penthouse levels that sit above OUR floor (seen from the terrace and in walk mode).
export function buildAbove({ x1, z1, x2, z2, y }) {
  return buildCrown({ x1, z1, x2, z2, y, lower: false });
}
