import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { foliageTexture } from './materials.js';

// The grounds of the two towers (curved driveway, plazas, dense planting, cars) and the low-rise
// neighbourhood around them. The neighbourhood is only shown from outside: it replaces the steep,
// blurry lower part of the photographic panorama. From inside the flat the photo itself is the view.

const LOW = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
function seeded(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(rx, ry); return t;
}
const speckle = (base, n, hsl, seed, sz = 2) => (g, w, h) => { const r = seeded(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = hsl(r); g.fillRect(r() * w, r() * h, sz * (0.5 + r()), sz * (0.5 + r())); } };

// ---------- ground shapes (uv in metres) ----------
function ribbon(pts, width, y, seg = 90) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, y, z)), false, 'centripetal'), L = c.getLength();
  const pos = [], uv = [], nor = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const p = c.getPointAt(i / seg), t = c.getTangentAt(i / seg), l = Math.hypot(t.x, t.z), nx = -t.z / l * width / 2, nz = t.x / l * width / 2;
    pos.push(p.x + nx, y, p.z + nz, p.x - nx, y, p.z - nz); uv.push(0, L * i / seg, width, L * i / seg); nor.push(0, 1, 0, 0, 1, 0);
    if (i < seg) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.userData.curve = c; return g;
}
function blob(pts, y) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), true, 'centripetal');
  const sh = new THREE.Shape(c.getPoints(70).map(p => new THREE.Vector2(p.x, -p.z)));
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); g.userData.poly = c.getPoints(40); return g;
}
const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].z > z) !== (P[j].z > z) && x < (P[j].x - P[i].x) * (z - P[i].z) / (P[j].z - P[i].z) + P[i].x) c = !c; return c; };

// ---------- planting ----------
// a crown built of leaf-cluster cards over a dark core: the cards break up the outline, their normals point away from
// the middle so the crown shades as one round mass. Unit radius, centred on the origin.
function crownGeo(cards, seed, { lobes = 5, flat = 0.82, size = 0.62, core = 1 } = {}) {
  const r = seeded(seed), pos = [], nor = [], uv = [], col = [], L = [[0, 0.22, 0, 0.62]]; for (let k = 1; k < lobes; k++) { const a = k * 2.4 + r(); L.push([Math.cos(a) * (0.38 + r() * 0.12), (r() - 0.55) * 0.42, Math.sin(a) * (0.38 + r() * 0.12), 0.44 + r() * 0.12]); }
  const push = (x, y, z, nx, ny, nz, u, v, s) => { pos.push(x, y * flat, z); const m = Math.hypot(nx, ny, nz) || 1; nor.push(nx / m, ny / m, nz / m); uv.push(u, v); col.push(s, s, s * 0.93); };
  { const g = new THREE.IcosahedronGeometry(1, core), p = g.attributes.position; for (const [cx, cy, cz, R] of L) for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); push(cx + x * R * 0.86, cy + y * R * 0.86, cz + z * R * 0.86, x, y + 0.2, z, 0.5 + 0.02 * (i % 3), 0.5, 0.5 + 0.2 * Math.max(0, y)); } }
  const n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < cards; i++) { const [cx, cy, cz, R] = L[i % L.length], y = 1 - 1.75 * ((i + 0.5) / cards), q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + r() * 0.5; n.set(Math.cos(a) * q, y, Math.sin(a) * q);
    const px = cx + n.x * R * 0.95, py = cy + n.y * R * 0.95, pz = cz + n.z * R * 0.95; n.x += (r() - 0.5) * 0.9; n.y += (r() - 0.35) * 0.9; n.z += (r() - 0.5) * 0.9; n.normalize(); t.set(-n.z, 0.001, n.x).normalize(); b.crossVectors(n, t); const w = r() * 6.283, c = Math.cos(w), d = Math.sin(w), h = size * (0.42 + r() * 0.22);
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const p = (u * c - v * d) * h, k = (u * d + v * c) * h; return [px + t.x * p + b.x * k, py + t.y * p + b.y * k, pz + t.z * p + b.z * k, u / 2 + 0.5, v / 2 + 0.5]; });
    for (const k of [0, 1, 2, 0, 2, 3]) { const [x, yy, z, u, v] = P[k], l = Math.hypot(x, yy, z); push(x, yy, z, x, yy + 0.75, z, u, v, 0.62 + 0.42 * THREE.MathUtils.smoothstep(yy + l * 0.35, -0.5, 1.15)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
// a sprig of about 150 small leaves, solid in the middle and loose at the rim
function leafMap() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = seeded(77);
  for (let i = 0; i < 520; i++) { const t = i / 520, a = r() * 6.283, d = Math.pow(r(), 0.62) * 116 * (0.72 + 0.28 * Math.sin(a * 5 + 1) * Math.sin(a * 3)), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, l = 9 + r() * 8;
    g.save(); g.translate(x, y); g.rotate(r() * 6.283); g.fillStyle = `hsl(${70 + r() * 24},${17 + r() * 15}%,${32 + t * 18 + r() * 12}%)`; g.beginPath(); g.ellipse(0, 0, l, l * 0.46, 0, 0, 7); g.fill(); g.restore(); }
  return foliageTexture(c);
}
function frondTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d'), r = seeded(8);
  g.strokeStyle = '#75723f'; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 0); g.stroke();
  for (let y = 500; y > 10; y -= 8) { const t = 1 - y / 512, L = 56 * Math.sin(Math.PI * Math.min(1, t * 1.08)) + 6;
    for (const sd of [-1, 1]) { g.strokeStyle = `hsl(${76 + r() * 16},${30 + r() * 16}%,${26 + r() * 14}%)`; g.lineWidth = 5; g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + sd * L * 0.6, y - 6, 64 + sd * L, y + 12); g.stroke(); } }
  return foliageTexture(c);
}

// ---------- neighbourhood facades: four floors by three bays, plaster + shutters + balconies ----------
function blockLights(seed) {   // the same grid at night: a scatter of warm windows
  return canvasTex(384, 384, (g, W, Hh) => { const r = seeded(seed), fh = Hh / 4, bw = W / 3; g.fillStyle = '#000'; g.fillRect(0, 0, W, Hh);
    for (let f = 0; f < 4; f++) for (let b = 0; b < 3; b++) { if (r() > 0.34) continue; g.fillStyle = `hsl(${32 + r() * 14},${50 + r() * 30}%,${38 + r() * 34}%)`; if (b === 1) g.fillRect(b * bw + 18, f * fh + 20, bw - 36, fh - 60); else g.fillRect(b * bw + bw * 0.27, f * fh + fh * 0.24, bw * 0.46, fh * 0.46); } });
}
function ribbonTex(base, seed, glassy) {   // newer blocks: long balconies or strip windows
  return canvasTex(384, 384, (g, W, Hh) => {
    const r = seeded(seed), fh = Hh / 4; g.fillStyle = base; g.fillRect(0, 0, W, Hh);
    for (let f = 0; f < 4; f++) { const y = f * fh;
      g.fillStyle = `hsl(207,${glassy ? 24 : 15}%,${glassy ? 34 : 27}%)`; g.fillRect(0, y + 14, W, fh - (glassy ? 26 : 46));
      for (let i = 0; i < 9; i++) { g.fillStyle = `hsla(206,18%,${24 + r() * 38}%,.75)`; g.fillRect(i * W / 9 + 2, y + 14, W / 9 - 5, fh - (glassy ? 26 : 46)); if (r() < 0.3) { g.fillStyle = 'rgba(226,219,205,.8)'; g.fillRect(i * W / 9 + 2, y + 14, W / 9 - 5, (fh - 50) * (0.3 + r() * 0.6)); } }
      if (!glassy) { g.fillStyle = 'rgba(255,255,255,.72)'; g.fillRect(0, y + fh - 38, W, 24); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y + fh - 14, W, 5); for (const x of [W * 0.02, W * 0.52]) { g.fillStyle = base; g.fillRect(x, y, 22, fh); } } else { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(0, y + fh - 12, W, 6); } }
  });
}
function blockTex(base, seed) {
  return canvasTex(384, 384, (g, W, Hh) => {
    const r = seeded(seed), fh = Hh / 4, bw = W / 3; g.fillStyle = base; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(60,40,20,.05)'; g.fillRect(r() * W, r() * Hh, 2, 10 + r() * 30); }
    for (let f = 0; f < 4; f++) for (let b = 0; b < 3; b++) {
      const x = b * bw, y = f * fh, balc = b === 1;
      if (balc) {
        g.fillStyle = '#5c5a56'; g.fillRect(x + 8, y + 12, bw - 16, fh - 26); g.fillStyle = `hsl(205,16%,${26 + r() * 16}%)`; g.fillRect(x + 18, y + 20, bw - 36, fh - 40);
        g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x + 2, y + fh - 40, bw - 4, 26); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 2, y + fh - 14, bw - 4, 5);
      } else {
        const w = bw * 0.46, h = fh * 0.46, wx = x + (bw - w) / 2, wy = y + fh * 0.24; g.fillStyle = '#efeae1'; g.fillRect(wx - 4, wy - 4, w + 8, h + 8);
        g.fillStyle = `hsl(208,20%,${20 + r() * 18}%)`; g.fillRect(wx, wy, w, h); if (r() < 0.55) { g.fillStyle = '#d9d2c4'; g.fillRect(wx, wy, w, h * (0.25 + r() * 0.5)); }
        g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(wx - 4, wy + h + 4, w + 8, 4); if (r() < 0.35) { g.fillStyle = '#e8e5de'; g.fillRect(wx + w * 0.55, wy + h + 9, 26, 15); g.strokeStyle = '#888'; g.strokeRect(wx + w * 0.55, wy + h + 9, 26, 15); }
      }
    }
  });
}
function metreBox(w, h, d, tw = 12, th = 12.4) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, F = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(F[f][0] / 4)) * 4 / tw, uv.getY(i) * F[f][1] / th); }
  return g;
}

export function buildSite(root, { GROUND, B1, B2, night }) {
  const site = new THREE.Group(); site.name = 'site'; root.add(site);
  const city = new THREE.Group(); city.name = 'city'; root.add(city);
  const streets = new THREE.Group(); streets.name = 'streets'; root.add(streets);
  const Y = GROUND, r = seeded(21), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = V(0, 1, 0);
  const S = o => new THREE.MeshStandardMaterial(o);
  const M = {
    lawn: S({ map: canvasTex(512, 512, speckle('#71834a', 16000, k => `hsla(${74 + k() * 24},${28 + k() * 20}%,${27 + k() * 18}%,.4)`, 13, 4), 1 / 9, 1 / 9), roughness: 1 }),
    bed: S({ color: '#4d5a33', roughness: 1 }),
    pave: S({ map: canvasTex(256, 256, (g, w) => { speckle('#d8d0c2', 2600, k => `hsla(34,14%,${66 + k() * 22}%,.4)`, 6, 3)(g, w, w); g.strokeStyle = 'rgba(110,98,82,.38)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(k * 128 + (i % 2) * 64, i * 64); g.lineTo(k * 128 + (i % 2) * 64, i * 64 + 64); g.stroke(); } } }, 1 / 4, 1 / 4), roughness: 0.9 }),
    deck: S({ map: canvasTex(128, 128, (g) => { g.fillStyle = '#a77c55'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(28,34%,${44 + (i * 7) % 12}%)`; g.fillRect(0, i * 16, 128, 14); } }, 1 / 1.6, 1 / 1.6), roughness: 0.8 }),
    kerb: S({ color: '#e6e1d7', roughness: 0.9 }),
    road: S({ map: canvasTex(256, 256, speckle('#55565a', 7000, k => `hsla(220,3%,${26 + k() * 26}%,.4)`, 9, 3), 1 / 8, 1 / 8), roughness: 0.95 }),
    line: S({ color: '#eceae4', roughness: 0.9 }),
    water: S({ color: '#3d6c74', roughness: 0.05, metalness: 0.35 }),
    white: S({ color: '#f3f1ec', roughness: 0.7 }),
    trunk: S({ color: '#6d5a46', roughness: 1 }),
    leaf: S({ map: leafMap(), vertexColors: true, roughness: 1, alphaTest: 0.42, side: THREE.DoubleSide }),
    frond: S({ map: frondTexture(), alphaTest: 0.4, roughness: 0.85, side: THREE.DoubleSide }),
  };
  const add = (g, m, parent = site) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; parent.add(o); return o; };
  const rect = (x1, z1, x2, z2, y, m, parent) => { const g = new THREE.PlaneGeometry(x2 - x1, z2 - z1); g.rotateX(-Math.PI / 2); g.translate((x1 + x2) / 2, Y + y, (z1 + z2) / 2); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, p.getX(i), p.getZ(i)); return add(g, m, parent); };
  const planUV = g => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getZ(i)); return g; };
  const inst = (geo, mat, list, parent = site, cast = true) => {   // list: [x, y, z, sx, sy, sz, rotY, color?]
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); im.count = list.length; const c = new THREE.Color();
    list.forEach(([x, y, z, sx, sy, sz, a = 0, col], i) => { m4.compose(V(x, y, z), q.setFromAxisAngle(UP, a), V(sx, sy, sz)); im.setMatrixAt(i, m4); if (col) im.setColorAt(i, c.set(col)); });
    im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; parent.add(im); return im;
  };

  // ===== grounds =====
  const X1 = -30, X2 = 84, Z1 = -40, Z2 = 34;                       // the plot, inside its four streets
  rect(X1, Z1, X2, Z2, 0.18, M.pave); rect(X1 + 3, Z1 + 3, X2 - 3, Z2 - 3, 0.24, M.lawn);
  // forecourts hugging both towers
  rect(B1.x1 - 3.4, B1.z1 - 3.4, B1.x2 + 3.4, B1.z2 + 5.2, 0.3, M.pave); rect(B2.x1 - 3.4, B2.z1 - 3.4, B2.x2 + 3.4, B2.z2 + 5.2, 0.3, M.pave);
  // curved driveway: off the front street, past both lobbies, back to the street
  const drive = [[-19, 40], [-17, 30.5], [-7, 25.6], [10, 25], [26, 22.5], [36, 13.5], [47, 8.6], [60, 10.5], [69, 19], [71, 30], [72, 40]];
  add(ribbon(drive, 8.2, Y + 0.31, 160), M.kerb); const road = ribbon(drive, 6.6, Y + 0.36, 160); add(road, M.road);
  { const c = road.userData.curve, d = []; for (let i = 6; i < 74; i++) { const p = c.getPointAt(i / 80), t = c.getTangentAt(i / 80); if (i % 2) d.push([p.x, Y + 0.38, p.z, 0.14, 0.02, 1.5, Math.atan2(t.x, t.z)]); } inst(new THREE.BoxGeometry(1, 1, 1), M.line, d, site, false); }
  // round arrival plaza with a pond and a sculptural ring, garden plaza behind B1, timber deck with a pool behind B2
  const disc = (x, z, R, y, m) => add(planUV(new THREE.CircleGeometry(R, 56).rotateX(-Math.PI / 2).translate(x, Y + y, z)), m);
  disc(43, 21.5, 9.6, 0.33, M.kerb); disc(43, 21.5, 9.2, 0.37, M.pave); disc(43, 21.5, 4.6, 0.45, M.kerb); disc(43, 21.5, 4.2, 0.5, M.water);
  disc(6, -20, 9.4, 0.33, M.kerb); disc(6, -20, 9, 0.37, M.pave); disc(6, -20, 3.2, 0.44, M.bed);
  { const p = blob([[36, -33], [52, -34.5], [66, -32], [68, -25.5], [54, -23.4], [39, -24.6]], Y + 0.34); add(planUV(p), M.deck);
    const w = blob([[42, -31], [53, -32], [62, -30], [62.6, -27.4], [52, -26.2], [43, -27.2]], Y + 0.4); add(planUV(w), S({ color: '#5fb4bf', roughness: 0.04, metalness: 0.1 })); }
  // winding garden paths
  for (const [pts, w] of [
    [[[26.2, 22], [26, 8], [26.4, -8], [22, -16], [14, -20]], 3.2], [[[-2.5, -20], [-12, -18], [-18, -6], [-17, 10], [-14, 22]], 2.4],
    [[[14, -24], [24, -30], [36, -29]], 2.4], [[[66, -27], [74, -16], [75, 0], [70, 12]], 2.4], [[[52, 21.5], [60, 24], [66, 23]], 2.2], [[[34, 24], [20, 29], [0, 29.4], [-12, 28.6]], 2.0]]) { add(ribbon(pts, w + 0.5, Y + 0.29, 70), M.kerb); add(ribbon(pts, w, Y + 0.33, 70), M.pave); }
  // entrance pavilion between the towers
  { const pg = new THREE.MeshPhysicalMaterial({ color: '#a9bfc6', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.5, emissive: '#ffd9a8', emissiveIntensity: 0 }); pg.userData.nightK = 0.6; night.push(pg);
    const b = add(new THREE.BoxGeometry(5.4, 4, 5), pg); b.position.set(26.1, Y + 2.3, 3); const c = add(new THREE.BoxGeometry(6.6, 0.35, 6.4), M.white); c.position.set(26.1, Y + 4.5, 3); c.castShadow = true;
    inst(new THREE.BoxGeometry(0.12, 4, 0.12), M.white, [0, 1, 2, 3, 4, 5].map(i => [23.5 + i * 1.04, Y + 2.3, 5.5, 1, 1, 1])); }
  // planting beds: organic shapes packed with shrubs
  const beds = [
    [[-13, 14], [-9.6, 5], [-9.8, -5], [-14, -4], [-15, 8]], [[-6, 21.4], [4, 21.8], [16, 21.2], [23, 19.4], [22, 21.4], [10, 22.8], [-4, 23]],
    [[27.8, 18], [29.6, 10], [33, 5], [37, 6], [33, 13], [30.4, 18.4]], [[47, 4.8], [58, 4.6], [66, 9], [70, 16], [66.6, 13.6], [58, 7.6], [48, 6.4]],
    [[62, 1], [66, -8], [65, -18], [71, -16], [72, -4], [68.6, 3]], [[-22, 27], [-24, 12], [-25, -8], [-21.6, -8], [-20.6, 12], [-19.6, 24]],
    [[-20, -34], [-4, -35.4], [14, -34.6], [18, -32], [2, -31.6], [-18, -30.4]], [[14, -8], [22, -6.6], [22.4, -11], [16, -14]], [[36, 29.6], [48, 30.4], [62, 29], [60, 26.6], [50, 28.6], [40, 28]],
    [[-16, 32], [0, 31.8], [16, 32], [30, 31.6], [30, 29.8], [16, 31], [-2, 31]], [[74, -36], [80, -20], [80, 4], [78.4, 24], [77, 6], [76.8, -18]], [[30, -21.5], [44, -21.4], [58, -21.4], [58, -22.8], [44, -23], [30, -23]]];
  const shrubs = [], greens = ['#c9d0a8', '#dcdfba', '#aebd8c', '#bcc99a', '#d8c6dd', '#e6d6b0', '#c6d2a6'];
  for (const b of beds) { const g = blob(b, Y + 0.37); add(g, M.bed); const P = g.userData.poly; let x1 = 1e9, x2 = -1e9, z1 = 1e9, z2 = -1e9; for (const p of P) { x1 = Math.min(x1, p.x); x2 = Math.max(x2, p.x); z1 = Math.min(z1, p.z); z2 = Math.max(z2, p.z); }
    const n = Math.min(420, (x2 - x1) * (z2 - z1) * 1.5); for (let i = 0; i < n; i++) { const x = x1 + r() * (x2 - x1), z = z1 + r() * (z2 - z1); if (!inPoly(x, z, P)) continue; const s = 0.42 + r() * 0.5; shrubs.push([x, Y + 0.4 + s * 0.45, z, s, s * (0.8 + r() * 0.5), s, r() * 6, greens[Math.floor(r() * greens.length)]]); } }
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; shrubs.push([6 + Math.cos(a) * 2.6 * r(), Y + 0.8, -20 + Math.sin(a) * 2.6 * r(), 0.6, 0.6, 0.6, a, greens[i % 5]]); }
  inst(crownGeo(9, 5, { lobes: 3, size: 0.95, core: 0 }), M.leaf, shrubs);
  // hedges along the plot line
  { const h = []; for (let x = X1 + 2; x < X2 - 2; x += 1.5) { h.push([x, Y + 0.8, Z1 + 2, 1, 0.75, 0.75, r() * 6, '#b9c795']); if (Math.abs(x + 18) > 5.5 && Math.abs(x - 71.5) > 5.5) h.push([x, Y + 0.75, Z2 - 1.6, 1, 0.65, 0.7, r() * 6, '#c2cc9e']); } for (let z = Z1 + 3; z < Z2 - 2; z += 1.5) { h.push([X1 + 2, Y + 0.8, z, 0.75, 0.75, 1, r() * 6, '#b9c795'], [X2 - 2, Y + 0.8, z, 0.75, 0.75, 1, r() * 6, '#b9c795']); } inst(crownGeo(10, 9, { lobes: 3, size: 0.95, core: 0 }), M.leaf, h); }

  // trees: groves inside the plot (kept off roads, towers and paths), an even row along the streets
  const free = (x, z, m = 2) => !(x > B1.x1 - 3.4 - m && x < B1.x2 + 3.4 + m && z > B1.z1 - 3.4 - m && z < B1.z2 + 4 + m) && !(x > B2.x1 - 3.4 - m && x < B2.x2 + 3.4 + m && z > B2.z1 - 3.4 - m && z < B2.z2 + 4 + m)
    && Math.hypot(x - 43, z - 21.5) > 9 && Math.hypot(x - 6, z + 20) > 9.5 && !(x > 34 && x < 69 && z < -22 && z > -36) && driveD(x, z) > 5.4;
  const DP = road.userData.curve.getSpacedPoints(80), driveD = (x, z) => Math.min(...DP.map(p => Math.hypot(p.x - x, p.z - z)));
  const trees = [];
  for (let i = 0; i < 900 && trees.length < 92; i++) { const x = X1 + 4 + r() * (X2 - X1 - 8), z = Z1 + 4 + r() * (Z2 - Z1 - 8); if (free(x, z) && trees.every(t => Math.hypot(t[0] - x, t[1] - z) > 3.6)) trees.push([x, z, 0.75 + r() * 0.65]); }
  for (let x = X1; x <= X2; x += 7.6) { trees.push([x, Z1 - 1.2, 0.95 + r() * 0.3]); if (Math.abs(x + 18) > 6 && Math.abs(x - 71.5) > 6) trees.push([x, Z2 + 0.9, 0.9 + r() * 0.3]); }
  const trunk = new THREE.CylinderGeometry(0.13, 0.22, 3.4, 7); trunk.translate(0, 1.7, 0);
  const greensT = ['#d3d6b4', '#bcc79c', '#e0dcb8', '#a9b98e', '#c8ceb0', '#dbcfa6', '#b3c3a2'];
  inst(trunk, M.trunk, trees.map(([x, z, s]) => [x, Y + 0.2, z, s, s, s, r() * 6]));
  for (let v = 0; v < 3; v++) inst(crownGeo(LOW ? 44 : 84, 40 + v * 7, { lobes: 7, size: 0.56 }), M.leaf, trees.filter((_, i) => i % 3 === v).map(([x, z, s], i) => [x, Y + 0.2 + 4.6 * s, z, 2.5 * s, 2.35 * s, 2.5 * s, r() * 6, greensT[i * 3 % 7]]));
  // palms: a formal row on the arrival side
  { const tk = new THREE.CylinderGeometry(0.2, 0.3, 9, 8); tk.translate(0, 4.5, 0); const fr = [];
    for (let k = 0; k < 18; k++) { const g = new THREE.PlaneGeometry(1.15, 3.7, 1, 7); g.translate(0, 1.85, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, -0.07 * y * y); } g.rotateX(-(0.25 + (k % 3) * 0.42)); g.rotateY(k * 2.4); g.translate(0, 9, 0); fr.push(g); }
    const cr = mergeGeometries(fr); cr.computeVertexNormals(); const list = [[-10.5, 19.6], [-3.6, 19.4], [3.6, 19.4], [10.8, 19.4], [18, 19.4], [33.6, 3.6], [41, 3.2], [49, 3.2], [57, 3.2], [36.4, 27], [49.6, 27.2]].map(([x, z]) => { const s = 0.85 + r() * 0.3; return [x, Y + 0.3, z, s, s, s, r() * 6]; });
    inst(tk, M.trunk, list); inst(cr, M.frond, list); }
  // lamp posts and benches
  { const lm = new THREE.MeshStandardMaterial({ color: '#fff3df', emissive: '#ffd9a0', emissiveIntensity: 0 }); lm.userData.nightK = 3; night.push(lm); const L = []; for (let i = 2; i < 15; i++) { const p = road.userData.curve.getPointAt(i / 16), t = road.userData.curve.getTangentAt(i / 16); L.push([p.x - t.z * 4.6, Y, p.z + t.x * 4.6]); }
    inst(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 6).translate(0, 2.1, 0), S({ color: '#33363a', roughness: 0.6 }), L.map(([x, y, z]) => [x, y + 0.3, z, 1, 1, 1])); inst(new THREE.SphereGeometry(0.24, 10, 8).translate(0, 4.3, 0), lm, L.map(([x, y, z]) => [x, y + 0.3, z, 1, 1, 1]), site, false);
    inst(new THREE.BoxGeometry(2, 0.45, 0.55), M.deck, [0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * 6.283 + 0.4; return [43 + Math.cos(a) * 6.9, Y + 0.6, 21.5 + Math.sin(a) * 6.9, 1, 1, 1, -a + Math.PI / 2]; })); }

  // ===== streets around the plot =====
  const st = (x1, z1, x2, z2) => { rect(x1, z1, x2, z2, 0.12, M.road, streets); const hor = x2 - x1 > z2 - z1, c = hor ? (z1 + z2) / 2 : (x1 + x2) / 2, d = []; for (let a = (hor ? x1 : z1) + 2; a < (hor ? x2 : z2) - 2; a += 5) d.push(hor ? [a, Y + 0.15, c, 2.2, 0.02, 0.14] : [c, Y + 0.15, a, 0.14, 0.02, 2.2]); inst(new THREE.BoxGeometry(1, 1, 1), M.line, d, streets, false); };
  st(-150, Z2 + 3, 205, Z2 + 12); st(-150, Z1 - 12, 205, Z1 - 3); st(X1 - 11, -150, X1 - 3, 150); st(X2 + 3, -150, X2 + 11, 150);
  // cars: rounded two-box bodies, parked along the kerbs and a few on the move
  let carBody, carCab;
  { const body = carBody = mergeGeometries([new THREE.BoxGeometry(4.3, 0.62, 1.78).translate(0, 0.62, 0), new THREE.BoxGeometry(4.0, 0.2, 1.7).translate(0, 1.0, 0)]), cab = carCab = new THREE.CylinderGeometry(0.98, 1.42, 0.62, 4, 1).rotateY(Math.PI / 4).scale(1.28, 1, 0.86).translate(-0.15, 1.36, 0);
    const wh = mergeGeometries([[-1.35, 0.8], [1.35, 0.8], [-1.35, -0.8], [1.35, -0.8]].map(([x, z]) => new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12).rotateX(Math.PI / 2).translate(x, 0.34, z)));
    const cols = ['#f2f2f0', '#d6d8da', '#2b2d31', '#8d9399', '#f2f2f0', '#7a1f22', '#2f4a68', '#b9b3a6'], cars = [];
    for (let x = X1 + 4; x < X2; x += 6.1) { if (Math.abs(x + 18) > 7 && Math.abs(x - 71.5) > 7 && r() < 0.62) cars.push([x, Z2 + 4.2, 0]); if (r() < 0.6) cars.push([x, Z1 - 4.2, 0]); if (r() < 0.5) cars.push([x, Z2 + 10.8, Math.PI]); }
    for (let z = Z1 + 4; z < Z2; z += 6.1) { if (r() < 0.55) cars.push([X1 - 4.2, z, Math.PI / 2]); if (r() < 0.55) cars.push([X2 + 4.2, z, Math.PI / 2]); }
    for (const u of [0.3, 0.52, 0.71]) { const p = road.userData.curve.getPointAt(u), t = road.userData.curve.getTangentAt(u); cars.push([p.x - t.z * 1.6, p.z + t.x * 1.6, Math.atan2(-t.z, t.x), 0.24]); }
    const L = cars.map(([x, z, a, dy = 0], i) => [x, Y + 0.13 + dy, z, 1, 1, 1, a, cols[Math.floor(r() * cols.length)]]);
    inst(body, S({ color: '#ffffff', roughness: 0.3, metalness: 0.35 }), L, streets); const dark = L.map(l => l.slice(0, 7)); inst(cab, S({ color: '#1d2328', roughness: 0.12, metalness: 0.5 }), dark, streets); inst(wh, S({ color: '#17181a', roughness: 0.9 }), dark, streets); }

  // ===== neighbourhood: low-rise blocks out to ~300 m, dissolving into the panorama =====
  const CX = 27, CZ = -3, R0 = 235, R1 = 330;
  const dissolve = (m, hz = 0.5) => { m.transparent = true; m.onBeforeCompile = sh => {
    sh.uniforms.uHaze = haze; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGP;').replace('#include <project_vertex>', `#include <project_vertex>\n vec4 gp = vec4(transformed,1.0);\n#ifdef USE_INSTANCING\n gp = instanceMatrix * gp;\n#endif\n vGP = (modelMatrix * gp).xz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGP; uniform vec3 uHaze;').replace('#include <opaque_fragment>', `float dR = distance(vGP, vec2(${CX.toFixed(1)}, ${CZ.toFixed(1)}));\n diffuseColor.a *= 1.0 - smoothstep(${R0.toFixed(1)}, ${R1.toFixed(1)}, dR); if (diffuseColor.a < 0.01) discard;\n outgoingLight = mix(outgoingLight, uHaze, ${hz.toFixed(2)} * smoothstep(60.0, ${R1.toFixed(1)}, dR));\n#include <opaque_fragment>`); }; return m; };
  const haze = { value: new THREE.Color('#c3cbd0') };
  const cityGround = dissolve(S({ map: canvasTex(1024, 1024, (g, w) => { speckle('#8d8b78', 9000, k => `hsla(${30 + k() * 60},${10 + k() * 16}%,${36 + k() * 26}%,.5)`, 3, 9)(g, w, w); const k = seeded(12); for (let i = 0; i < 2600; i++) { g.fillStyle = `hsla(${78 + k() * 26},${24 + k() * 18}%,${24 + k() * 12}%,.4)`; g.beginPath(); g.arc(k() * w, k() * w, 2 + k() * 6, 0, 7); g.fill(); } }, 6, 6), roughness: 1 }));
  { const g = new THREE.CircleGeometry(R1, 80); g.rotateX(-Math.PI / 2); g.translate(CX, Y + 0.02, CZ); add(g, cityGround, city); }
  const kinds = [blockTex('#e2e0db', 5), blockTex('#eae9e5', 17), blockTex('#d8d3c9', 29), ribbonTex('#e8e7e3', 41), ribbonTex('#cfd0d0', 53, true)].map((t, i) => { const m = dissolve(S({ map: t, color: '#e4e5e6', vertexColors: true, roughness: 0.92, emissive: '#ffffff', emissiveMap: blockLights(50 + i), emissiveIntensity: 0 })); m.userData.nightK = 0.5; night.push(m); return m; });
  const roofM = dissolve(S({ map: canvasTex(256, 256, (g, w) => { speckle('#c9c3b8', 1600, k => `hsla(34,8%,${58 + k() * 30}%,.35)`, 61, 5)(g, w, w); const k = seeded(19); for (let i = 0; i < 7; i++) { g.fillStyle = `hsla(30,10%,${34 + k() * 40}%,.35)`; g.fillRect(k() * 200, k() * 200, 30 + k() * 70, 20 + k() * 60); } g.strokeStyle = 'rgba(60,54,46,.5)'; g.lineWidth = 9; g.strokeRect(0, 0, w, w); g.lineWidth = 2; for (const q of [84, 170]) { g.beginPath(); g.moveTo(q, 0); g.lineTo(q, w); g.stroke(); } }), color: '#c4bdb1', roughness: 0.95 })), whiteM = dissolve(S({ color: '#b9b4aa', roughness: 0.8 })), panelM = dissolve(S({ color: '#26303c', roughness: 0.2, metalness: 0.4 })), roadM = dissolve(S({ color: '#6a6a6c', roughness: 1 })), treeM = dissolve(S({ map: M.leaf.map, vertexColors: true, roughness: 1, alphaTest: 0.42, side: THREE.DoubleSide, color: '#f2f0e4' }));
  const tileM = dissolve(S({ color: '#a8674a', roughness: 0.95 })), darkM = dissolve(S({ color: '#4d4a46', roughness: 1 })), hips = [], bases = [];
  const tones = ['#ffffff', '#f4f1ea', '#ebe6dc', '#fbfaf8', '#d9d5cd', '#e2e7ea', '#efe5da', '#cdcdca', '#ffffff', '#eef0f0'].map(c => new THREE.Color(c));
  const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); const p = g.attributes.position; g.computeBoundingBox(); const lo = g.boundingBox.min.y, hi = g.boundingBox.max.y; for (let i = 0; i < n; i++) { const k = 0.62 + 0.38 * Math.min(1, (p.getY(i) - lo) / Math.max(1, hi - lo) * 1.2); a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const walls = [[], [], [], [], []], roofs = [], tanks = [], panels = [], cityTrees = [], roads = [];
  const outside = (x, z, m) => x < X1 - 12 - m || x > X2 + 12 + m || z < Z1 - 13 - m || z > Z2 + 13 + m;
  const put = (g, x, y, z) => { g.translate(x, y, z); return g; };
  const PX = 58, PZ = 46;
  // each block is painted from above: pavement round the edge, four plots with gardens or paved yards, a shared parking lane with cars, soft shade where the houses stand
  const blockGround = seed => canvasTex(1024, 780, (g, w, h) => { const k = seeded(seed), m = w / 50.5, R = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x * m, y * m, a * m, b * m); }, W = 50.5, D = 38.5;
    const dots = (x, y, a, b, n, f, s0, s1) => { for (let i = 0; i < n; i++) { g.fillStyle = f(k); g.beginPath(); g.arc((x + k() * a) * m, (y + k() * b) * m, (s0 + k() * (s1 - s0)) * m, 0, 7); g.fill(); } };
    R(0, 0, W, D, '#b9b2a6'); dots(0, 0, W, D, 2600, q => `hsla(34,8%,${56 + q() * 26}%,.35)`, 0.05, 0.22); g.strokeStyle = 'rgba(80,74,64,.22)'; g.lineWidth = 1; for (let i = 0; i < W; i += 1.2) { g.beginPath(); g.moveTo(i * m, 0); g.lineTo(i * m, h); g.stroke(); } for (let i = 0; i < D; i += 1.2) { g.beginPath(); g.moveTo(0, i * m); g.lineTo(w, i * m); g.stroke(); }
    g.strokeStyle = '#d9d4c9'; g.lineWidth = 0.35 * m; g.strokeRect(0.15 * m, 0.15 * m, w - 0.3 * m, h - 0.3 * m);
    for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = sx ? 28.3 : 2.4, y = sy ? 19.7 : 2.4, a = 19.8, b = 16.4, t = k();
      if (t < 0.62) { R(x, y, a, b, `hsl(${70 + k() * 22},${18 + k() * 12}%,${33 + k() * 9}%)`); dots(x, y, a, b, 900, q => `hsla(${66 + q() * 34},${18 + q() * 18}%,${24 + q() * 24}%,.4)`, 0.08, 0.4); if (k() < 0.6) dots(x, y, a, b, 9, q => `hsla(36,24%,${52 + q() * 12}%,.35)`, 0.8, 2.2); }
      else { R(x, y, a, b, t < 0.8 ? '#a79d8c' : '#8f8b84'); dots(x, y, a, b, 500, q => `hsla(30,8%,${40 + q() * 34}%,.3)`, 0.06, 0.3); }
      const cx = W / 2 + (sx ? 1 : -1) * 13, cy = D / 2 + (sy ? 1 : -1) * 10.2; R(cx - 1, sy ? cy : 0, 2, D / 2 - 9, '#c4bcae'); R(sx ? 26.6 : 13, cy - 0.7, 11, 1.4, '#bdb5a7');                                   // paths to the door
      g.save(); g.shadowColor = 'rgba(28,24,20,.4)'; g.shadowBlur = 3.4 * m; g.fillStyle = 'rgba(90,84,74,.42)'; g.fillRect((cx - 9.4) * m, (cy - 6.2) * m, 18.8 * m, 12.4 * m); g.restore();                          // shade at the foot of the house
      for (const [px, py, pa, pb] of [[x, y, a, 0.5], [x, y + b - 0.5, a, 0.5], [x, y, 0.5, b], [x + a - 0.5, y, 0.5, b]]) { if (k() < 0.7) { R(px, py + 0.25, pa, pb, 'rgba(20,24,12,.4)'); dots(px, py, pa, pb, 90, q => `hsl(${80 + q() * 20},${24 + q() * 16}%,${20 + q() * 13}%)`, 0.25, 0.5); } else { R(px, py + 0.2, pa, pb, 'rgba(0,0,0,.28)'); R(px, py, Math.min(pa, 0.28) === 0.28 && pa < 1 ? 0.28 : pa, pb < 1 ? 0.28 : pb, '#d6cfc2'); } }
      dots(x + 1, y + 1, a - 2, b - 2, 26, q => `hsl(${76 + q() * 24},${24 + q() * 16}%,${19 + q() * 16}%)`, 0.3, 0.9); }
    R(22.6, 0, 5.4, D, '#66666a'); dots(22.6, 0, 5.4, D, 700, q => `hsla(220,3%,${28 + q() * 26}%,.4)`, 0.05, 0.25);                                                                                       // parking lane
    for (let y = 3; y < D - 4; y += 2.55) { for (const x of [18.2, 28.0]) { R(x, y, 4.5, 2.5, '#77767a'); R(x, y, 4.5, 0.1, '#dedbd4'); if (k() < 0.62) { const c = ['#e9e9e7', '#cfd2d4', '#2b2d31', '#8d9399', '#e4e2dc', '#6d2326', '#31465f'][Math.floor(k() * 7)]; R(x + 0.28, y + 0.5, 4.1, 1.85, 'rgba(0,0,0,.45)'); g.fillStyle = c; g.beginPath(); g.roundRect((x + 0.2) * m, (y + 0.4) * m, 4.1 * m, 1.7 * m, 0.5 * m); g.fill(); R(x + 1.1, y + 0.55, 0.7, 1.4, '#20252b'); R(x + 3.0, y + 0.55, 0.55, 1.4, '#20252b'); } } }
  });
  const blockM = [31, 47, 59, 83].map(q => dissolve(S({ map: blockGround(q), roughness: 1 }))), blocks = [[], [], [], []];
  for (let bx = -7; bx <= 7; bx++) for (let bz = -8; bz <= 8; bz++) {
    const ox = CX + bx * PX + (bz % 2) * 9, oz = CZ + bz * PZ; if (Math.hypot(ox - CX, oz - CZ) > R1 + 20) continue;
    blocks[(bx * 3 + bz * 5 + 400) % 4].push([ox, Y + 0.1, oz, 1, 1, 1, (bx + bz) % 2 ? Math.PI : 0]);
    if (outside(ox - PX / 2, oz, -2) ) roads.push([ox - PX / 2, Y + 0.06, oz, 7.5, 0.04, PZ]); if (outside(ox, oz - PZ / 2, -2)) roads.push([ox, Y + 0.05, oz - PZ / 2, PX, 0.04, 7.5]);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const w = 15 + r() * 8, d = 11 + r() * 4, x = ox + sx * (12 + r() * 2), z = oz + sz * (9.6 + r() * 1.2), fl = r() < 0.07 ? 11 + Math.floor(r() * 5) : 3 + Math.floor(r() * 5), h = fl * 3.1;
      if (r() < 0.1 || !outside(x, z, Math.max(w, d) / 2)) { if (outside(x, z, 3)) for (let i = 0; i < 7; i++) cityTrees.push([x + (r() - 0.5) * 18, z + (r() - 0.5) * 14, 0.9 + r() * 0.7]); continue; }
      const kind = fl > 9 ? 3 + Math.floor(r() * 2) : Math.floor(r() * 3.7), tone = tones[Math.floor(r() * tones.length)], lift = fl > 3 && r() < 0.45 ? 2.9 : 0;   // on pilotis
      const mass = (mx, mz, mw, md, mh, y0) => {
        walls[kind].push(tint(put(metreBox(mw, mh - y0, md), mx, Y + y0 + (mh - y0) / 2, mz), tone)); if (y0) bases.push([mx, Y + y0 / 2, mz, mw * 0.72, y0, md * 0.7]);
        roofs.push([mx, Y + mh + 0.05, mz, mw - 0.6, 0.12, md - 0.6]); for (const [a, b, c, e] of [[0, md / 2, mw, 0.3], [0, -md / 2, mw, 0.3], [mw / 2, 0, 0.3, md], [-mw / 2, 0, 0.3, md]]) tanks.push([mx + a, Y + mh + 0.35, mz + b, c, 0.8, e]); };
      if (fl <= 4 && r() < 0.4) { walls[kind].push(tint(put(metreBox(w * 0.8, h, d), x, Y + h / 2, z), tone)); hips.push([x, Y + h, z, w * 0.8 + 1, 2.6, d + 1]); }   // old houses with a tiled hip roof
      else {
        const plan = r(); mass(x, z, w, d, h, lift);
        if (plan < 0.4) { const ww = w * 0.42, sd = r() < 0.5 ? -1 : 1, h2 = Math.max(6.2, h - 3.1 * (1 + Math.floor(r() * 2))); mass(x + sd * (w - ww) / 2, z - sz * (d / 2 + 2.1), ww, 4.4, h2, 0); }               // a lower wing
        else if (plan < 0.65 && fl > 4) mass(x + (r() - 0.5) * w * 0.3, z, w * 0.52, d * 0.62, h + 3.1, h);                                                                                                       // setback top floor
        tanks.push([x + (r() - 0.5) * w * 0.4, Y + h + 1.3, z + (r() - 0.5) * d * 0.3, 3.4, 2.5, 3]);
        const n = 2 + Math.floor(r() * 4), gs = r() < 0.5 ? 1 : -1; for (let i = 0; i < n; i++) { const tx = x - w * 0.36 + i * w * 0.18, tz = z + gs * d * 0.26; tanks.push([tx, Y + h + 1.1, tz, 1.3, 0.55, 0.55]); panels.push([tx, Y + h + 0.6, tz + 0.95, 1.2, 0.08, 1.5]); }
      }
      for (let i = 0; i < 3; i++) { const a = r() * 6.283; const tx = x + Math.cos(a) * (w / 2 + 2.6), tz = z + Math.sin(a) * (d / 2 + 2.4); if (outside(tx, tz, 2)) cityTrees.push([tx, tz, 0.8 + r() * 0.7]); }
    }
  }
  walls.forEach((l, i) => { if (!l.length) return; const m = add(mergeGeometries(l), kinds[i], city); m.castShadow = true; });
  blocks.forEach((l, i) => inst(new THREE.PlaneGeometry(PX - 7.5, PZ - 7.5).rotateX(-Math.PI / 2), blockM[i], l, city, false));
  // lane lines, crossings and parked cars on the neighbourhood's streets
  { const ln = [], pc = [], hue = ['#e9e9e7', '#cfd2d4', '#26282c', '#8d9399', '#e4e2dc', '#6d2326', '#31465f', '#a9a294'];
    for (const [x, , z, sx, , sz] of roads) { const hor = sx > sz, L = hor ? sx : sz, near = Math.hypot(x - CX, z - CZ) < 190; if (Math.hypot(x - CX, z - CZ) > 270) continue;
      for (let a = -L / 2 + 6; a < L / 2 - 5; a += 4.4) ln.push(hor ? [x + a, Y + 0.085, z, 2, 0.01, 0.13] : [x, Y + 0.085, z + a, 0.13, 0.01, 2]);
      for (const e of [-1, 1]) for (let q = -2.8; q <= 2.8; q += 0.8) ln.push(hor ? [x + e * (L / 2 - 5), Y + 0.085, z + q, 2.2, 0.01, 0.42] : [x + q, Y + 0.085, z + e * (L / 2 - 5), 0.42, 0.01, 2.2]);
      if (near) for (const e of [-1, 1]) for (let a = -L / 2 + 9; a < L / 2 - 8; a += 5.4) if (r() < 0.55) pc.push(hor ? [x + a, Y + 0.08, z + e * 2.75, 1, 1, 1, e > 0 ? 0 : Math.PI, hue[Math.floor(r() * 8)]] : [x + e * 2.75, Y + 0.08, z + a, 1, 1, 1, Math.PI / 2 * e, hue[Math.floor(r() * 8)]]); }
    inst(new THREE.BoxGeometry(1, 1, 1), dissolve(S({ color: '#d8d5cc', roughness: 1 })), ln, city, false); inst(carBody, dissolve(S({ color: '#ffffff', roughness: 0.35, metalness: 0.2 })), pc, city, true); inst(carCab, dissolve(S({ color: '#1d2328', roughness: 0.2, metalness: 0.3 })), pc.map(l => l.slice(0, 7)), city, false); }
  const ub = new THREE.BoxGeometry(1, 1, 1), hip = new THREE.CylinderGeometry(0.28, 0.7071, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0).toNonIndexed(); hip.computeVertexNormals();
  inst(hip, tileM, hips, city, true); inst(ub, darkM, bases, city, false);
  inst(ub, roofM, roofs, city, false); inst(ub, whiteM, tanks, city, true); inst(ub, panelM, panels, city, false); inst(ub, roadM, roads, city, false);
  // full crowns next to the plot, light ones further away
  const ct = cityTrees.map(([x, z, s], i) => [x, Y + 3.6 * s, z, 3 * s, 2.7 * s, 3 * s, r() * 6, greensT[i * 3 % 7]]), nearT = t => Math.hypot(t[0] - CX, t[2] - CZ) < 105;
  inst(crownGeo(LOW ? 20 : 34, 63, { lobes: 5, size: 0.7 }), treeM, ct.filter(nearT), city, true); inst(crownGeo(9, 63, { lobes: 4, size: 0.9, core: 0 }), treeM, ct.filter(t => !nearT(t)), city, false);

  return { site, city, streets, haze };
}
