import * as THREE from 'three';
import { Batch, section } from './build.js';
import { H } from './plan.js';

// Furniture placed on the sales-plan geometry (metres). Two layouts:
//   'a'  classic   - lounge facing the terrace, dining in the west corner wing, four bedrooms
//   'b'  alternate - lounge turned to the west view, long dining table along the windows,
//                    piano + reading corner in the corner wing, study, guest room, TV den in the safe room
// Every piece is verified by tools/check_furniture.mjs (inside the flat, clear of walls and doors).
// Rotation convention of B.at(x, z, rot): rot = +PI/2 maps local +z to world +x and local +x to world -z;
// rot = -PI/2 maps local +z to world -x and local +x to world +z; rot = PI flips both.
export function buildFurniture(mats, parent, layout = 'a') {
  const B = new Batch();
  const col = [];               // walk-mode colliders [x1,z1,x2,z2]
  const lights = [];            // {p:[x,y,z], room, power}
  const variants = { lantern: new Batch(), rattan: new Batch(), linear: new Batch() };
  const C = (x1, z1, x2, z2) => { const o = B.ox || 0; col.push([Math.min(x1, x2) + o, Math.min(z1, z2), Math.max(x1, x2) + o, Math.max(z1, z2)]); };
  const addL = l => { l.p[0] += B.ox || 0; lights.push(l); };
  // shift a whole wing in x (the plan chain of rooms along the north façade)
  const shiftX = v => { B.ox = v; for (const b of Object.values(variants)) b.ox = v; B.reset(); };

  // ---------- primitives in local space (call B.at first) ----------
  function sofa(len, dep = 0.95, { arms = true, seatKey = 'fabric', cush = 3, back = true } = {}) {
    B.rbox(seatKey, 0, 0.06, 0, len, 0.26, dep, 0.05);                    // base
    B.box('metal', 0.08, 0, 0.08, 0.12, 0.06, 0.12); B.box('metal', len - 0.12, 0, 0.08, len - 0.08, 0.06, 0.12);
    B.box('metal', 0.08, 0, dep - 0.12, 0.12, 0.06, dep - 0.08); B.box('metal', len - 0.12, 0, dep - 0.12, len - 0.08, 0.06, dep - 0.08);
    const a = arms ? 0.16 : 0, n = cush, cw = (len - 2 * a) / n;
    for (let i = 0; i < n; i++) {
      B.rbox(seatKey, a + i * cw + 0.01, 0.26, 0.22, a + (i + 1) * cw - 0.01, 0.44, dep - 0.02, 0.07, 4);
      if (back) B.rbox(seatKey, a + i * cw + 0.015, 0.4, 0.03, a + (i + 1) * cw - 0.015, 0.82, 0.27, 0.09, 4);
    }
    if (arms) { B.rbox(seatKey, 0, 0.2, 0, a, 0.6, dep, 0.06); B.rbox(seatKey, len - a, 0.2, 0, len, 0.6, dep, 0.06); }
    if (back) { B.rbox('cushion', a + 0.1, 0.44, 0.24, a + 0.55, 0.86, 0.38, 0.08, 3); B.rbox('cushion', len - a - 0.55, 0.44, 0.24, len - a - 0.1, 0.86, 0.38, 0.08, 3); }
  }
  function armchair(seatKey = 'fabric2') {
    B.rbox(seatKey, 0, 0.18, 0, 0.78, 0.44, 0.8, 0.08, 4);
    B.rbox(seatKey, 0.02, 0.3, 0, 0.76, 0.8, 0.22, 0.1, 4);
    B.rbox(seatKey, 0, 0.3, 0, 0.14, 0.62, 0.78, 0.07); B.rbox(seatKey, 0.64, 0.3, 0, 0.78, 0.62, 0.78, 0.07);
    for (const [x, z] of [[0.06, 0.06], [0.72, 0.06], [0.06, 0.74], [0.72, 0.74]]) B.cyl('wood2', x, 0, z, 0.02, 0.016, 0.18, 8);
  }
  function chair(key = 'wood', seat = 'leather') {
    B.rbox(seat, 0, 0.43, 0, 0.46, 0.48, 0.46, 0.02);
    B.rbox(key, 0.02, 0.5, 0.0, 0.44, 0.86, 0.04, 0.015);
    for (const [x, z] of [[0.03, 0.03], [0.43, 0.03], [0.03, 0.43], [0.43, 0.43]]) B.box(key, x - 0.018, 0, z - 0.018, x + 0.018, 0.44, z + 0.018);
  }
  function stool(key = 'wood2', seat = 'leather') {
    B.cyl(seat, 0, 0.72, 0, 0.19, 0.19, 0.77, 20);
    for (const a of [0, 1, 2, 3]) { const x = Math.cos(a * Math.PI / 2 + .78) * .15, z = Math.sin(a * Math.PI / 2 + .78) * .15; B.cyl(key, x, 0, z, 0.016, 0.02, 0.72, 6); }
    B.geo(key, new THREE.TorusGeometry(0.15, 0.01, 6, 24).rotateX(Math.PI / 2), 0, 0.3, 0);
  }
  function table(l, w, h = 0.75, top = 'wood', leg = 'wood', th = 0.05) {
    B.rbox(top, 0, h - th, 0, l, h, w, 0.012);
    const i = 0.12;
    B.box(leg, i, 0, w / 2 - 0.05, i + 0.08, h - th, w / 2 + 0.05);
    B.box(leg, l - i - 0.08, 0, w / 2 - 0.05, l - i, h - th, w / 2 + 0.05);
    B.box(leg, i, 0, 0.12, i + 0.08, 0.04, w - 0.12); B.box(leg, l - i - 0.08, 0, 0.12, l - i, 0.04, w - 0.12);
  }
  function bed(w, l, { head = 'wood', linen = 'bedding', throwK = 'fabric2' } = {}) {
    // local: headboard at z=0, foot at z=l, width along x
    B.box('wood2', 0.05, 0, 0.1, w - 0.05, 0.12, l - 0.05);
    B.rbox(head, -0.04, 0.12, 0, w + 0.04, 0.32, l, 0.03);
    B.rbox(linen, 0.03, 0.32, 0.06, w - 0.03, 0.58, l - 0.02, 0.08, 4);
    B.rbox(throwK, 0.0, 0.5, l * 0.66, w, 0.6, l - 0.0, 0.05, 3);
    B.rbox(head, -0.06, 0.12, -0.08, w + 0.06, 1.15, 0.0, 0.03);
    const pw = w > 1.2 ? (w - 0.2) / 2 : w - 0.2;
    for (let x = 0.1; x + pw <= w - 0.05; x += pw + 0.02) B.rbox('bedding', x, 0.56, 0.1, x + pw - 0.02, 0.78, 0.36, 0.09, 4);
  }
  function night(key = 'wood') { B.rbox(key, 0, 0.0, 0, 0.48, 0.5, 0.4, 0.02); B.box('metal', 0.18, 0.36, 0.401, 0.3, 0.375, 0.41); }
  function wardrobe(len, dep = 0.6, h = H - 0.05, key = 'cabinet') {
    B.box(key, 0, 0, 0, len, h, dep);
    const n = Math.max(2, Math.round(len / 0.5));
    for (let i = 1; i < n; i++) B.box('skirting', i * len / n - 0.004, 0.06, dep, i * len / n + 0.004, h - 0.02, dep + 0.003);
    for (let i = 0; i < n; i++) B.box('metal', i * len / n + (i % 2 ? 0.04 : len / n - 0.06), 0.9, dep, i * len / n + (i % 2 ? 0.055 : len / n - 0.045), 1.4, dep + 0.025);
  }
  function desk(len, dep = 0.6) {
    B.box('wood', 0, 0.72, 0, len, 0.75, dep);
    B.box('metal', 0.03, 0, 0.03, 0.06, 0.72, dep - 0.03); B.box('metal', len - 0.06, 0, 0.03, len - 0.03, 0.72, dep - 0.03);
    B.box('frame', len * 0.35, 0.75, 0.08, len * 0.35 + 0.5, 0.77, 0.4);    // laptop
    B.cyl('lampShade', len - 0.2, 0.75, 0.15, 0.06, 0.08, 1.05, 16);
  }
  // foliage: alpha-tested leaf cards on real stems
  function card(key, x, y, z, w, h, yaw, tilt, roll = 0) {
    const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0);
    g.rotateZ(roll); g.rotateX(tilt); g.rotateY(yaw);
    B.keepUV = true; B.geo(key, g, x, y, z); B.keepUV = false;
  }
  function pot(x, z, rTop, rBot, h, key) {
    const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(rBot + (rTop - rBot) * t, t * h)); }
    pts.push(new THREE.Vector2(rTop - 0.015, h)); pts.push(new THREE.Vector2(rTop - 0.015, h - 0.03));
    B.geo(key, new THREE.LatheGeometry(pts, 28), x, 0, z);
    B.cyl('soil', x, h - 0.05, z, rTop - 0.02, rTop - 0.02, h - 0.03, 20);
  }
  function plant(x, z, s = 1, key = 'ceramic') {
    // fiddle-leaf fig in a tapered pot
    B.reset(); pot(x, z, 0.2 * s, 0.15 * s, 0.46 * s, key);
    const r = new rng(x * 13 + z * 7);
    for (let k = 0; k < 3; k++) {
      const a0 = k * 2.1 + r.n(), lean = 0.05 + r.n() * 0.1, top = (1.15 + r.n() * 0.5) * s;
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x + (k - 1) * 0.03 * s, 0.42 * s, z), new THREE.Vector3(x + Math.cos(a0) * lean * 0.5, top * 0.6, z + Math.sin(a0) * lean * 0.5), new THREE.Vector3(x + Math.cos(a0) * lean, top, z + Math.sin(a0) * lean)]);
      B.geo('trunk', new THREE.TubeGeometry(c, 10, 0.014 * s, 5));
      const n = 9 + Math.floor(r.n() * 4);
      for (let i = 0; i < n; i++) {
        const t = 0.35 + 0.65 * (i / n), p = c.getPoint(t);
        const L = (0.24 + r.n() * 0.1) * s * (1.1 - t * 0.35);
        card('leafCard', p.x, p.y, p.z, L * 0.72, L, i * 2.4 + a0, -0.5 - r.n() * 0.6, (r.n() - 0.5) * 0.4);
      }
    }
  }
  function olive(x, z, s = 1) {
    B.reset(); pot(x, z, 0.36 * s, 0.3 * s, 0.72 * s, 'ceramic');
    const r = new rng(x * 3 + z * 11);
    const base = new THREE.Vector3(x, 0.68 * s, z), trunkTop = new THREE.Vector3(x + 0.05 * s, 1.35 * s, z - 0.03 * s);
    B.geo('trunk', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([base, new THREE.Vector3(x - 0.06 * s, 1.0 * s, z + 0.04 * s), trunkTop]), 10, 0.065 * s, 7));
    for (let k = 0; k < 4; k++) {
      const a = k * 1.57 + r.n() * 0.6, d = (0.28 + r.n() * 0.18) * s, top = new THREE.Vector3(x + Math.cos(a) * d, (1.85 + r.n() * 0.4) * s, z + Math.sin(a) * d);
      const limb = new THREE.CatmullRomCurve3([trunkTop, trunkTop.clone().lerp(top, 0.5).add(new THREE.Vector3(0, 0.08 * s, 0)), top]);
      B.geo('trunk', new THREE.TubeGeometry(limb, 8, 0.03 * s, 5));
      for (let i = 0; i < 18; i++) {
        const t = 0.45 + r.n() * 0.55, p = limb.getPoint(t);
        const ox = (r.n() - 0.5) * 0.4 * s, oy = (r.n() - 0.2) * 0.3 * s, oz = (r.n() - 0.5) * 0.4 * s;
        card('oliveCard', p.x + ox, p.y + oy, p.z + oz, 0.3 * s, 0.38 * s, r.n() * 6.28, -0.3 - r.n() * 1.1, (r.n() - 0.5) * 1.2);
      }
    }
  }
  function rug(x1, z1, x2, z2, key = 'rug') { B.reset(); B.rbox(key, x1, 0.002, z1, x2, 0.018, z2, 0.008, 2); }
  function books(x, y, z, n = 6, along = 'x') {
    const r = new rng(x + y + z); let o = 0;
    for (let i = 0; i < n; i++) {
      const w = 0.025 + r.n() * 0.03, h = 0.18 + r.n() * 0.1, k = ['wood2', 'fabric2', 'cushion', 'ceramic', 'bedding'][i % 5];
      if (along === 'x') B.box(k, x + o, y, z, x + o + w, y + h, z + 0.18); else B.box(k, x, y, z + o, x + 0.18, y + h, z + o + w);
      o += w + 0.004;
    }
  }
  function vase(x, y, z, s = 1, key = 'ceramic') {
    B.reset();
    const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2((0.05 + 0.07 * Math.sin(t * Math.PI) ** 1.4 + (t > .85 ? -.02 : 0)) * s, t * 0.32 * s)); }
    B.geo(key, new THREE.LatheGeometry(pts, 18), x, y, z);
  }
  // framed canvas: (x,z) on the wall face, rot chosen so that local +z points into the room
  function art(x, y, z, w, h, rot, n) {
    B.at(x, z, rot, y);
    B.box('frame', -w / 2 - 0.035, -h / 2 - 0.035, 0.002, w / 2 + 0.035, h / 2 + 0.035, 0.04);
    B.keepUV = true; B.geo('art' + n, new THREE.PlaneGeometry(w, h), 0, 0, 0.0415); B.keepUV = false;
    B.reset();
  }
  // open shelving with books and objects; local: along +x, depth +z, back at z=0
  function shelf(len, dep = 0.35, h = 2.1, n = 5) {
    B.box('wood', 0, 0, 0, 0.03, h, dep); B.box('wood', len - 0.03, 0, 0, len, h, dep);
    const r = new rng(len * 7 + h);
    for (let i = 0; i <= n; i++) {
      const y = 0.06 + i * (h - 0.1) / n; B.box('wood', 0.03, y, 0, len - 0.03, y + 0.025, dep);
      if (i < n) { let x = 0.08; while (x < len - 0.35) { const w = 0.2 + r.n() * 0.4; if (r.n() < 0.7) bookRow(x, y + 0.025, 0.04, Math.floor(w / 0.034)); else B.cyl('ceramic', x + 0.1, y + 0.025, dep * 0.5, 0.06, 0.07, y + 0.2 + r.n() * 0.08, 16); x += w + 0.06; } }
    }
  }
  function bookRow(x, y, z, n) {
    const r = new rng(x * 31 + y * 17); let o = 0;
    for (let i = 0; i < n; i++) { const w = 0.022 + r.n() * 0.02, h = 0.2 + r.n() * 0.1, k = ['wood2', 'fabric2', 'cushion', 'leather', 'bedding', 'frame'][Math.floor(r.n() * 6)]; B.box(k, x + o, y, z, x + o + w, y + h, z + 0.2 + r.n() * 0.04); o += w + 0.002; }
  }
  // grand piano: keyboard along local +x at z<0, body extends +z, lid propped open
  function piano() {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1.48, 0); sh.lineTo(1.48, 0.55); sh.bezierCurveTo(1.48, 1.2, 1.05, 1.15, 0.85, 1.45); sh.bezierCurveTo(0.7, 1.68, 0.35, 1.78, 0.2, 1.75); sh.bezierCurveTo(0.05, 1.7, 0, 1.6, 0, 1.4); sh.lineTo(0, 0);
    const body = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 24 });
    body.rotateX(Math.PI / 2); body.translate(0, 1.0, 0); B.geo('frame', body);
    const lid = new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: false, curveSegments: 24 });
    lid.rotateX(Math.PI / 2); lid.rotateZ(0.55); lid.translate(0.02, 1.03, 0); B.geo('frame', lid);
    B.box('metal', 0.05, 1.0, 0.0, 0.07, 1.5, 0.02);                      // lid prop
    B.box('ceramicWhite', 0.06, 0.72, -0.16, 1.42, 0.745, 0.0);           // white keys
    for (let i = 0; i < 36; i++) if ([1, 3, 6, 8, 10].includes(i % 12)) B.box('frame', 0.06 + i * 0.038, 0.745, -0.16, 0.08 + i * 0.038, 0.765, -0.06);
    B.box('frame', 0.02, 0.66, -0.2, 1.46, 0.72, 0.0);                    // key bed
    for (const [lx, lz] of [[0.12, 0.08], [1.36, 0.08], [0.45, 1.5]]) B.cyl('frame', lx, 0, lz, 0.05, 0.04, 0.7, 12);
    B.box('metal', 0.6, 0.02, 0.4, 0.9, 0.07, 0.46);                     // pedals
    B.rbox('leather', 0.45, 0.45, -0.75, 1.05, 0.52, -0.42, 0.02);        // bench
    for (const [lx, lz] of [[0.48, -0.72], [1.02, -0.72], [0.48, -0.45], [1.02, -0.45]]) B.box('frame', lx - 0.015, 0, lz - 0.015, lx + 0.015, 0.45, lz + 0.015);
  }
  function floorLamp(x, z, key = 'metal') {
    B.reset(); B.cyl('stone', x, 0, z, 0.15, 0.16, 0.03, 24); B.cyl(key, x, 0.03, z, 0.012, 0.012, 1.45, 8);
    B.cyl('lampShade', x, 1.32, z, 0.17, 0.22, 1.62, 28, true);
    addL({ p: [x, 1.45, z], room: null, small: true });
  }
  // pendants: three style variants built at the same anchor; visibility toggled per style
  function pendant(x, z, y, room, kind = 'single', len = 1.6, axis = 'x') {
    addL({ p: [x, y - 0.25, z], room });
    const L = variants.lantern, R = variants.rattan, N = variants.linear;
    const ax = (a, b) => axis === 'x' ? [x + a, z + b] : [x + b, z + a];
    if (kind === 'linear') {
      L.reset(); for (let i = -1; i <= 1; i++) { const [px, pz] = ax(i * len / 3, 0); L.sphere('lampShade', px, y - 0.45, pz, 0.22, 1, 1, 1, 24); L.cyl('metal', px, y - 0.23, pz, 0.003, 0.003, H, 4); }
      R.reset(); for (let i = -1; i <= 1; i += 2) { const [px, pz] = ax(i * len / 4, 0); R.sphere('lampShade', px, y - 0.42, pz, 0.3, 1, 0.55, 1, 24); R.cyl('metal', px, y - 0.3, pz, 0.003, 0.003, H, 4); }
      N.reset(); const [a1, b1] = ax(-len / 2, -0.025), [a2, b2] = ax(len / 2, 0.025), [e1, f1] = ax(-len / 2 + 0.02, -0.015), [e2, f2] = ax(len / 2 - 0.02, 0.015);
      N.box('metal', Math.min(a1, a2), y - 0.62, Math.min(b1, b2), Math.max(a1, a2), y - 0.56, Math.max(b1, b2)); N.box('emit', Math.min(e1, e2), y - 0.625, Math.min(f1, f2), Math.max(e1, e2), y - 0.62, Math.max(f1, f2));
      for (const s of [-1, 1]) { const [px, pz] = ax(s * (len / 2 - 0.1), 0); N.cyl('metal', px, y - 0.56, pz, 0.003, 0.003, H, 4); }
    } else {
      L.reset(); L.sphere('lampShade', x, y - 0.5, z, 0.32, 1, 0.92, 1, 28); L.cyl('metal', x, y - 0.2, z, 0.003, 0.003, H, 4);
      R.reset(); R.sphere('lampShade', x, y - 0.45, z, 0.36, 1, 0.5, 1, 28); R.cyl('metal', x, y - 0.3, z, 0.004, 0.004, H, 4);
      N.reset(); N.sphere('emit', x, y - 0.55, z, 0.12, 1, 1, 1, 20); N.cyl('metal', x, y - 0.43, z, 0.02, 0.05, y - 0.38, 16); N.cyl('metal', x, y - 0.38, z, 0.003, 0.003, H, 4);
    }
  }
  function wardrobeAt(x1, z1, x2, z2, face) {
    // face = which side the doors face
    const len = face[0] === 'x' ? z2 - z1 : x2 - x1, dep = face[0] === 'x' ? x2 - x1 : z2 - z1;
    if (face === 'z+') B.at(x1, z1, 0); else if (face === 'z-') B.at(x2, z2, Math.PI);
    else if (face === 'x+') B.at(x1, z2, Math.PI / 2); else B.at(x2, z1, -Math.PI / 2);
    wardrobe(len, dep);
    B.reset();
  }
  function toilet(x, z, rot) {
    B.at(x, z, rot);
    B.rbox('ceramicWhite', -0.19, 0.3, -0.02, 0.19, 0.42, 0.12, 0.03);            // cistern (wall hung)
    const g = new THREE.CylinderGeometry(0.19, 0.16, 0.36, 24); g.scale(1, 1, 1.4); B.geo('ceramicWhite', g, 0, 0.2, 0.32);
    B.box('metal', -0.08, 0.9, -0.015, 0.08, 1.05, 0.0);
    B.reset();
  }

  // ======================= LIVING / DINING / CORNER WING =======================
  section('living / dining');
  if (layout === 'a') {
    rug(3.65, 5.3, 6.95, 7.6);
    B.at(4.32, 5.0); sofa(2.3, 0.95, { arms: false, cush: 3 });               // back row facing the terrace
    B.at(3.35, 7.62, Math.PI / 2); sofa(1.95, 0.95, { arms: true, cush: 2 }); // west leg facing east
    C(3.3, 4.95, 6.65, 5.98); C(3.3, 5.6, 4.3, 7.65);
    B.at(4.7, 6.3); B.rbox('stone', 0, 0, 0, 0.95, 0.36, 0.62, 0.03); B.rbox('stone', 0.55, 0, 0.35, 1.15, 0.28, 0.85, 0.03);
    vase(4.95, 0.36, 6.5, 0.6); books(5.3, 0.36, 6.45, 3, 'x');
    C(4.65, 6.25, 5.9, 7.2);
    B.at(7.42, 6.45, -Math.PI / 2); armchair(); B.at(7.42, 7.25, -Math.PI / 2); armchair();
    C(6.6, 6.4, 7.45, 8.05);
    // low sideboard + art on the south wall, east of the sliding door
    B.reset(); B.box('cabinet', 4.6, 0.04, 7.74, 6.3, 0.56, 8.12); B.box('frame', 4.62, 0, 7.76, 6.28, 0.04, 8.1);
    vase(5.0, 0.56, 7.93, 0.7); books(5.5, 0.56, 7.85, 5, 'x');
    C(4.55, 7.7, 6.35, 8.13);
    art(5.45, 1.45, 8.13, 1.3, 0.85, Math.PI, 1);
    // arc floor lamp
    B.reset(); B.cyl('stone', 6.15, 0, 6.4, 0.18, 0.18, 0.05, 24);
    { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(6.15, 0.05, 6.4), new THREE.Vector3(6.2, 1.6, 6.25), new THREE.Vector3(6.0, 2.15, 5.9), new THREE.Vector3(5.5, 2.1, 5.9)]);
      B.geo('metal', new THREE.TubeGeometry(c, 40, 0.012, 6)); B.cyl('lampShade', 5.5, 1.85, 5.9, 0.08, 0.2, 2.05, 24); addL({ p: [5.5, 1.8, 5.9], room: 'living', small: true }); }
    C(5.35, 5.7, 6.4, 6.6);   // the arc's sweep: keep cameras out of it
    // reading corner by the west windows
    B.at(1.2, 5.75, 0.5); armchair('fabric'); B.at(0.75, 6.95, 1.2); armchair('fabric');
    B.reset(); B.cyl('wood', 2.05, 0, 6.85, 0.22, 0.22, 0.5, 28); B.cyl('wood2', 2.05, 0, 6.85, 0.05, 0.08, 0.48, 12);
    B.rbox('fabric2', 0.35, 0, 5.0, 0.8, 0.4, 5.45, 0.1, 3);
    C(0.3, 4.95, 2.3, 7.85);
    plant(0.55, 4.45, 1.15);
    // dining for 10 in the corner wing
    B.at(0.8, 2.7); table(2.85, 0.95, 0.75, 'wood', 'wood2', 0.06);
    for (let i = 0; i < 5; i++) { const x = 0.95 + i * 0.55; B.at(x, 2.16); chair(); B.at(x + 0.46, 4.19, Math.PI); chair(); }   // backs away from the table
    C(0.65, 2.1, 3.75, 4.2);
    vase(1.6, 0.75, 3.1, 0.9); vase(2.5, 0.75, 3.2, 0.65);
    pendant(2.22, 3.17, H, 'dining', 'linear', 1.8);
    pendant(5.3, 6.45, H, 'living');
  } else {
    // --- B: lounge turned to the west view, long table along the west glazing ---
    rug(3.55, 4.9, 7.55, 7.55);
    B.at(7.93, 5.0, -Math.PI / 2); sofa(2.4, 0.95, { arms: true, cush: 3 });   // back to the entrance, facing west
    B.reset();
    C(6.95, 4.95, 7.98, 7.45);
    B.at(3.72, 5.95, Math.PI / 2); armchair('fabric'); B.at(3.72, 7.35, Math.PI / 2); armchair('fabric');   // pair facing east
    C(3.68, 5.1, 4.55, 7.4);
    B.reset(); B.cyl('stone', 5.75, 0, 6.25, 0.6, 0.6, 0.34, 48); B.cyl('stone', 5.75, 0, 6.25, 0.32, 0.36, 0.33, 32);
    vase(5.6, 0.34, 6.1, 0.55); books(5.8, 0.34, 6.3, 4, 'x');
    C(5.1, 5.6, 6.4, 6.9);
    B.reset(); B.cyl('wood', 6.55, 0, 7.75, 0.24, 0.24, 0.55, 28);
    floorLamp(7.6, 7.78);
    // media console + art on the south wall, east of the sliding door
    B.reset(); B.box('cabinet', 4.6, 0.04, 7.74, 6.25, 0.5, 8.12); B.box('frame', 4.62, 0, 7.76, 6.23, 0.04, 8.1);
    vase(4.95, 0.5, 7.93, 0.7);
    C(4.55, 7.7, 6.3, 8.13); C(6.25, 7.45, 6.85, 8.05);
    art(5.42, 1.5, 8.13, 1.5, 1.0, Math.PI, 1);
    // long dining table for 10 along the west windows
    B.at(1.75, 4.55, -Math.PI / 2); table(2.85, 0.95, 0.75, 'wood', 'wood2', 0.06);
    for (let i = 0; i < 5; i++) { const c = 4.9 + i * 0.55; B.at(2.27, c - 0.23, -Math.PI / 2); chair(); B.at(0.28, c + 0.23, Math.PI / 2); chair(); }
    C(0.25, 4.5, 2.3, 7.45);
    vase(1.3, 0.75, 5.4, 0.85); vase(1.25, 0.75, 6.6, 0.65);
    pendant(1.28, 5.98, H, 'dining', 'linear', 1.9, 'z');
    plant(3.35, 4.65, 0.9);
    // corner wing: grand piano facing the corner glazing, reading chair, lamp
    B.at(2.05, 3.6, Math.PI); piano();               // pianist faces the corner windows
    C(0.5, 1.75, 2.1, 4.4);
    B.at(3.05, 2.35, -Math.PI * 0.75); armchair('leather');
    B.reset(); B.cyl('wood2', 3.35, 0, 3.4, 0.2, 0.2, 0.52, 24);
    C(2.6, 1.85, 3.6, 3.65);
    floorLamp(2.95, 1.95);
    plant(0.45, 4.05, 1.15);
    pendant(5.75, 6.25, H, 'living');
  }

  // ================= KITCHEN =================
  section('kitchen');
  // back run along the north façade under the ribbon window
  B.reset();
  B.box('cabinet', 3.25, 0.1, 0.0, 8.3, 0.88, 0.62); B.box('skirting', 3.25, 0, 0.05, 8.3, 0.1, 0.6);
  B.box('counter', 3.22, 0.88, -0.01, 8.32, 0.92, 0.64);
  for (let x = 3.25; x < 8.3; x += 0.6) B.box('skirting', x, 0.12, 0.62, x + 0.004, 0.86, 0.625);
  B.box('metal', 6.4, 0.86, 0.12, 7.1, 0.9, 0.5);                       // sink
  B.cyl('metal', 6.75, 0.92, 0.07, 0.015, 0.015, 1.25, 8);
  { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(6.75, 1.25, 0.07), new THREE.Vector3(6.75, 1.34, 0.2), new THREE.Vector3(6.75, 1.2, 0.3)]); B.geo('metal', new THREE.TubeGeometry(c, 12, 0.012, 6)); }
  B.box('cabinet', 8.3, 0, 0.0, 9.44, H - 0.1, 0.65);                   // tall fridge / oven column
  B.box('frame', 8.42, 1.05, 0.651, 9.0, 1.6, 0.66);                     // oven glass
  B.box('skirting', 8.9, 0.05, 0.65, 8.905, H - 0.15, 0.655);
  C(3.2, -0.1, 9.5, 0.66);
  vase(4.0, 0.92, 0.3, 0.6); books(3.5, 0.92, 0.25, 4, 'x');
  // island with cooktop + four stools
  B.reset();
  B.box('cabinet', 6.25, 0, 1.78, 9.25, 0.9, 2.62);
  B.box('counter', 6.2, 0.9, 1.75, 9.3, 0.94, 2.92);
  B.box('frame', 8.45, 0.941, 1.95, 9.05, 0.945, 2.45);                   // induction
  for (let i = 0; i < 4; i++) { B.at(6.6 + i * 0.55, 3.1); stool(); }
  B.reset();
  C(6.2, 1.72, 9.3, 3.3);
  pendant(7.7, 2.3, H, 'kitchen', 'linear', 2.2);
  vase(6.8, 0.94, 2.2, 0.7); B.reset(); B.rbox('wood2', 7.3, 0.94, 2.0, 7.75, 0.97, 2.35, 0.01);
  B.cyl('ceramic', 7.52, 0.97, 2.18, 0.12, 0.06, 1.03, 20);             // fruit bowl

  // ================= ENTRANCE =================
  section('entrance');
  B.reset(); B.box('wood', 11.0, 0.0, 5.82, 12.8, 0.8, 6.25); B.box('stone', 10.98, 0.8, 5.8, 12.82, 0.83, 6.26);
  B.box('mirror', 11.3, 1.15, 6.24, 12.5, 2.25, 6.255);
  vase(11.4, 0.83, 6.05, 0.9); books(12.1, 0.83, 6.0, 4, 'x');
  C(10.95, 5.75, 12.85, 6.3);
  wardrobeAt(13.0, 4.44, 13.54, 6.24, 'x-');                               // coat closet opening west
  pendant(10.2, 5.2, H, 'entry');
  plant(8.4, 5.85, 0.9);
  art(16.4, 1.6, 4.30, 1.0, 0.7, Math.PI, 2);                              // corridor, on the wet-core wall facing north
  addL({ p: [16.5, H - 0.3, 3.85], room: 'corridor' });

  // ================= BEDROOM 1 (2.86 x 3.00) =================
  section('bedroom 1');
  if (layout === 'a') {
    B.at(9.72, 0.32); bed(0.95, 2.0); B.at(10.72, 0.27); night();
    B.at(12.46, 0.27, -Math.PI / 2); desk(1.3, 0.6); B.at(11.45, 0.85, Math.PI / 2); chair('wood', 'fabric2');
    wardrobeAt(9.63, 2.66, 11.25, 3.25, 'z+');
    rug(10.75, 1.0, 11.75, 2.4);
    C(9.6, 0.25, 10.7, 2.35); C(10.7, 0.2, 11.2, 0.65); C(11.4, 0.2, 12.5, 1.6); C(9.6, 2.6, 11.3, 3.3);
    art(9.63, 1.6, 1.35, 0.6, 0.8, Math.PI / 2, 3);
  } else {
    // B: study / home office
    B.at(10.7, 0.27); desk(1.7, 0.65); B.at(11.75, 1.4, Math.PI); chair('wood', 'leather');
    B.at(9.66, 2.55, Math.PI / 2); sofa(1.9, 0.88, { arms: true, cush: 2, seatKey: 'fabric2' });
    B.at(9.63, 2.88); shelf(1.75, 0.34, 2.2, 5); B.reset();
    rug(10.65, 1.2, 12.1, 2.6);
    C(10.65, 0.25, 12.45, 1.45); C(9.6, 0.6, 10.6, 2.6); C(9.6, 2.85, 11.4, 3.25);
    art(12.46, 1.55, 2.05, 0.7, 0.9, -Math.PI / 2, 3);
  }
  addL({ p: [11.0, H - 0.3, 1.7], room: 'bed1' });

  // ================= BEDROOM 2 (3.15 x 3.75) =================
  section('bedroom 2');
  shiftX(0.03);
  if (layout === 'a') {
    B.at(12.64, -0.4); bed(1.0, 2.0); B.at(13.72, -0.47); night();
    B.at(15.68, -0.47, -Math.PI / 2); desk(1.6, 0.6); B.at(14.62, 0.3, Math.PI / 2); chair('wood', 'fabric2');
    wardrobeAt(12.6, 2.65, 14.7, 3.25, 'z+');
    rug(13.75, 0.8, 14.95, 2.3);
    plant(12.95, 2.3, 0.8);
    C(12.55, -0.5, 13.7, 1.65); C(13.7, -0.5, 14.2, -0.05); C(15.0, -0.5, 15.72, 1.2); C(14.55, -0.2, 15.1, 0.35); C(12.55, 2.6, 14.75, 3.3);
  } else {
    // B: guest room with a double bed against the west wall
    B.at(12.66, 1.6, Math.PI / 2); bed(1.4, 1.95); B.at(12.62, -0.45); night();
    B.at(12.62, 1.65); night();
    B.at(15.68, -0.47, -Math.PI / 2); desk(1.4, 0.6); B.at(14.62, 0.2, Math.PI / 2); chair('wood', 'fabric2');
    wardrobeAt(12.6, 2.65, 14.7, 3.25, 'z+');
    rug(13.2, 0.0, 14.5, 1.85);
    plant(15.45, 1.6, 0.75);
    C(12.55, 0.15, 14.65, 1.65); C(12.55, -0.5, 13.15, 0.15); C(12.55, 1.6, 13.15, 2.1); C(15.0, -0.5, 15.72, 1.0); C(14.55, -0.3, 15.1, 0.25); C(12.55, 2.6, 14.75, 3.3); C(15.2, 1.35, 15.7, 1.85);
  }
  addL({ p: [14.1, H - 0.3, 1.4], room: 'bed2' });

  // ================= MASTER SUITE =================
  section('master suite');
  shiftX(0.06);
  B.at(19.66, -0.43); bed(1.6, 2.05, { head: 'wood' });
  B.at(19.1, -0.45); night(); B.at(21.33, -0.45); night();
  B.reset(); B.cyl('lampShade', 19.34, 0.5, -0.25, 0.1, 0.14, 0.82, 20); B.cyl('lampShade', 21.57, 0.5, -0.25, 0.1, 0.14, 0.82, 20);
  B.reset(); B.rbox('leather', 19.8, 0.0, 1.72, 21.1, 0.45, 2.1, 0.04);
  rug(19.2, 0.6, 21.8, 2.3);
  wardrobeAt(18.9, 2.68, 22.01, 3.25, 'z+');
  wardrobeAt(15.84, 1.68, 16.4, 3.25, 'x+');
  C(19.0, -0.5, 21.85, 1.65); C(18.85, 2.6, 22.05, 3.3); C(15.8, 1.6, 16.45, 3.3); C(19.7, 1.65, 21.15, 2.15);
  if (layout === 'a') { plant(21.62, 1.95, 1.0); C(21.35, 1.7, 22.03, 2.25); }
  else { B.at(22.0, 1.72, -Math.PI / 2); armchair('fabric'); floorLamp(21.75, 2.53); C(21.15, 1.7, 22.03, 2.6); }
  pendant(20.45, 1.1, H, 'master');
  addL({ p: [17.3, H - 0.3, 2.6], room: 'master', small: true });

  // en-suite shower room (2.94 x 2.05)
  section('ensuite');
  B.reset();
  B.box('glassShower', 16.74, 0.0, -0.5, 16.76, 2.1, 1.25);
  B.box('floorWet', 15.83, 0.0, -0.49, 16.73, 0.02, 1.54);
  B.cyl('metal', 16.1, 2.05, -0.2, 0.12, 0.12, 2.06, 24); B.box('metal', 16.08, 1.0, -0.5, 16.12, 2.06, -0.47);
  B.box('wood', 16.9, 0.45, -0.5, 18.72, 0.85, 0.02); B.box('counter', 16.88, 0.85, -0.5, 18.74, 0.88, 0.05);
  B.box('metal', 17.5, 0.88, -0.35, 17.7, 0.9, -0.15); B.box('mirror', 16.95, 1.1, -0.49, 18.7, 2.1, -0.475);
  toilet(18.28, 1.5, Math.PI);
  C(15.8, -0.5, 16.78, 1.3); C(16.85, -0.5, 18.8, 0.08); C(18.05, 0.95, 18.5, 1.55);
  addL({ p: [17.4, H - 0.3, 0.5], room: 'shower', small: true });

  // ================= BEDROOM 3 (3.10 x 2.88) =================
  section('bedroom 3');
  if (layout === 'a') {
    B.at(20.25, 3.42); desk(1.75, 0.55); B.at(20.9, 4.35, Math.PI); chair('wood', 'fabric2');
    B.at(21.95, 5.22, -Math.PI / 2); bed(0.95, 1.95);
    wardrobeAt(18.95, 4.62, 19.5, 6.22, 'x+');
    rug(20.2, 4.2, 21.6, 5.2);
    C(19.95, 5.25, 22.05, 6.3); C(20.2, 3.4, 22.05, 4.4); C(18.85, 4.6, 19.5, 6.25);
  } else {
    B.at(20.15, 3.45); bed(1.2, 1.95); B.at(19.62, 3.42); night(); B.at(21.4, 3.42); night();
    B.at(22.0, 6.2, Math.PI); armchair('fabric2');
    wardrobeAt(18.95, 4.62, 19.5, 6.22, 'x+');
    rug(19.7, 4.3, 21.5, 5.9);
    C(19.55, 3.37, 21.95, 5.45); C(21.2, 5.4, 22.05, 6.25); C(18.85, 4.6, 19.5, 6.25);
  }
  addL({ p: [20.45, H - 0.3, 4.8], room: 'bed3' });

  // ================= MAMAD (3.30 x 2.70) =================
  shiftX(0);
  section('mamad');
  if (layout === 'a') {
    B.at(21.02, 6.62, -Math.PI / 2); bed(0.95, 1.95);
    B.at(19.35, 8.66); desk(1.72, 0.55); B.at(19.98, 8.15); chair('wood', 'fabric2');
    wardrobeAt(17.82, 7.55, 18.38, 9.2, 'x+');
    C(19.0, 6.55, 21.1, 7.6); C(19.3, 8.05, 21.1, 9.24); C(17.8, 7.5, 18.4, 9.24);
  } else {
    // B: TV den - sofa on the west wall, media unit + screen on the east wall
    B.at(17.82, 9.21, Math.PI / 2); sofa(2.0, 0.9, { arms: true, cush: 2, seatKey: 'fabric2' });
    B.reset(); B.box('cabinet', 20.68, 0.05, 7.9, 21.1, 0.5, 9.2); B.box('frame', 21.07, 1.0, 8.0, 21.09, 1.75, 9.1);
    B.reset(); B.rbox('wood', 19.15, 0, 7.85, 19.95, 0.38, 8.7, 0.03);
    rug(18.9, 7.4, 20.5, 9.1);
    plant(20.85, 6.85, 0.8);
    C(17.8, 7.2, 18.75, 9.24); C(20.6, 7.85, 21.1, 9.24); C(19.1, 7.8, 20.0, 8.75); C(20.6, 6.6, 21.1, 7.1);
  }
  addL({ p: [19.45, H - 0.3, 7.9], room: 'mamad' });

  // ================= WET CORE =================
  shiftX(0);
  section('wet core');
  // powder room
  // concealed cistern ledge (8 cm): the plan's 1.76 m clear depth is measured to its face
  B.reset(); B.box('stone', 13.63, 0, 6.18, 14.73, 1.05, 6.26); B.box('counter', 13.63, 1.05, 6.15, 14.73, 1.08, 6.26);
  toilet(14.2, 6.16, Math.PI);
  B.box('counter', 14.38, 0.8, 4.44, 14.74, 0.84, 4.8); B.box('metal', 14.46, 0.84, 4.5, 14.68, 0.86, 4.74);
  B.box('mirror', 14.735, 1.05, 4.46, 14.75, 1.85, 4.82);
  C(13.65, 5.75, 14.75, 6.25); C(14.35, 4.4, 14.76, 4.85);
  // bathroom: tub along the west wall, toilet, long vanity on the east wall
  B.reset();
  B.rbox('ceramicWhite', 14.88, 0, 4.45, 15.62, 0.58, 6.22, 0.06, 4);
  B.rbox('water', 14.96, 0.4, 4.53, 15.54, 0.5, 6.14, 0.04, 2);
  B.cyl('metal', 15.25, 0.58, 4.5, 0.012, 0.012, 0.82, 8);
  B.box('glassShower', 15.62, 0.58, 5.2, 15.64, 2.0, 6.22);
  toilet(14.88, 6.75, Math.PI / 2);
  B.box('wood', 16.55, 0.45, 4.55, 17.08, 0.85, 6.3); B.box('counter', 16.52, 0.85, 4.5, 17.09, 0.88, 6.35);
  B.box('ceramicWhite', 16.62, 0.88, 4.85, 16.98, 0.98, 5.35); B.box('ceramicWhite', 16.62, 0.88, 5.6, 16.98, 0.98, 6.1);
  B.box('mirror', 17.075, 1.05, 4.6, 17.09, 2.15, 6.25);
  C(14.85, 4.4, 15.65, 6.25); C(14.85, 6.4, 15.6, 7.1); C(16.5, 4.45, 17.1, 6.36);
  addL({ p: [15.97, H - 0.3, 5.9], room: 'bath', small: true });
  // service room: washer + dryer, utility counter
  B.reset();
  for (const z of [7.6, 8.25]) { B.rbox('ceramicWhite', 14.88, 0, z, 15.5, 0.85, z + 0.6, 0.03); B.cyl('frame', 15.505, 0.42, z + 0.3, 0.2, 0.2, 0.435, 24); B.geo('glass', new THREE.CylinderGeometry(0.19, 0.19, 0.02, 24).rotateZ(Math.PI / 2), 15.51, 0.42, z + 0.3); }
  B.box('cabinet', 16.5, 0, 7.55, 17.07, 0.88, 9.26); B.box('counter', 16.48, 0.88, 7.55, 17.09, 0.92, 9.26);
  C(14.85, 7.55, 15.52, 8.9); C(16.45, 7.55, 17.1, 9.3);
  // laundry balcony: drying lines, boiler, A/C
  B.reset();
  for (let i = 0; i < 6; i++) { const g = new THREE.CylinderGeometry(0.004, 0.004, 2.6, 4); g.rotateZ(Math.PI / 2); B.geo('metal', g, 16.1, 2.2, 9.75 + i * 0.13); }
  B.cyl('ceramicWhite', 17.95, 1.2, 10.4, 0.28, 0.28, 2.4, 24);
  B.box('ceramicWhite', 17.6, 0, 10.95, 18.35, 0.75, 11.38);
  C(17.6, 10.1, 18.4, 11.45);

  // ================= TERRACE (83 m²) =================
  section('terrace');
  olive(-4.55, 7.65, 0.9); olive(-4.35, 13.75, 1.05);
  C(-5.0, 7.2, -4.1, 8.1); C(-5.1, 13.45, -4.1, 14.45);
  // lounge: outdoor sofa + coffee table + two lounge chairs
  B.at(-3.2, 10.3, Math.PI); sofa(2.1, 0.9, { seatKey: 'outdoor', arms: true, cush: 3 });
  B.reset();
  B.box('wood', -3.5, 0, 8.75, -1.7, 0.08, 9.6);
  B.box('wood', -3.45, 0.08, 8.8, -1.75, 0.36, 9.55);
  B.at(-2.55, 7.6, 0); armchair('outdoor'); B.at(-1.55, 7.6, 0); armchair('outdoor');
  B.reset();
  C(-5.35, 9.35, -3.15, 10.35); C(-3.55, 8.7, -1.65, 9.65); C(-2.6, 7.55, -0.7, 8.45);
  // round daybed with canopy hood
  B.cyl('wood', 4.8, 0, 9.85, 0.85, 0.8, 0.35, 40); B.cyl('outdoor', 4.8, 0.35, 9.85, 0.8, 0.8, 0.52, 40);
  { const g = new THREE.SphereGeometry(0.88, 32, 16, 0, Math.PI * 1.1, 0, Math.PI / 2); g.scale(1, 1.1, 1); g.rotateY(Math.PI * 0.5);
    const gi = g.clone(); B.geo('wood2', g, 4.8, 0.52, 9.85); gi.scale(0.985, 0.985, 0.985); const ix = gi.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } gi.computeVertexNormals(); B.geo('wood2', gi, 4.8, 0.52, 9.85); }   // inner face
  B.cyl('stone', 5.45, 0, 10.95, 0.25, 0.25, 0.45, 24);
  C(3.9, 8.95, 5.7, 10.75); C(5.2, 10.7, 5.7, 11.2);
  // sun loungers under a parasol
  for (const x of [-2.9, -1.9]) { B.reset(); B.rbox('wood', x, 0.0, 11.7, x + 0.7, 0.3, 13.6, 0.04); B.rbox('outdoor', x + 0.03, 0.3, 11.75, x + 0.67, 0.38, 13.55, 0.04); B.at(x, 11.7); B.rbox('outdoor', 0.03, 0.3, 0.0, 0.67, 0.75, 0.55, 0.04); }
  B.reset(); B.cyl('metal', -2.15, 0, 12.65, 0.03, 0.03, 2.45, 8); B.cyl('stone', -2.15, 0, 12.65, 0.3, 0.3, 0.06, 20);
  { const g = new THREE.ConeGeometry(1.5, 0.45, 4, 1, true); g.rotateY(Math.PI / 4); B.geo('outdoor', g, -2.15, 2.4, 12.65); }
  C(-3.0, 11.65, -1.1, 13.65);
  // outdoor dining for 8
  B.at(0.6, 11.75); table(2.9, 1.0, 0.75, 'wood', 'metal', 0.05);
  for (let i = 0; i < 4; i++) { const x = 0.85 + i * 0.66; B.at(x, 11.21); chair('metal', 'outdoor'); B.at(x + 0.46, 13.29, Math.PI); chair('metal', 'outdoor'); }
  B.reset();
  C(0.5, 11.15, 3.6, 13.35);
  for (const x of [1.3, 2.0, 2.7]) { B.cyl('glassRail', x, 0.75, 12.25, 0.06, 0.06, 0.95, 12); B.cyl('emit', x, 0.75, 12.25, 0.015, 0.015, 0.83, 8); }
  addL({ p: [2.0, 1.0, 12.25], room: 'terrace', outdoor: true });
  // outdoor kitchen: L along the east and south parapets
  B.box('cabinet', 5.25, 0, 11.5, 5.86, 0.88, 14.77); B.box('counter', 5.2, 0.88, 11.45, 5.86, 0.93, 14.77);
  B.box('cabinet', 1.9, 0, 14.15, 5.25, 0.88, 14.77); B.box('counter', 1.85, 0.88, 14.1, 5.25, 0.93, 14.77);
  B.box('metal', 5.35, 0.93, 12.6, 5.8, 0.96, 13.4); B.box('metal', 3.75, 0.86, 14.3, 4.35, 0.92, 14.7);
  B.box('metal', 2.0, 0.93, 14.2, 2.8, 1.2, 14.74);
  C(1.85, 14.05, 5.95, 14.9); C(5.15, 11.4, 5.95, 14.9);
  plant(-0.4, 14.45, 1.2); plant(-4.95, 10.95, 1.25); plant(5.55, 11.15, 0.8);
  C(-0.7, 14.15, -0.1, 14.75); C(-5.25, 10.65, -4.65, 11.25);
  addL({ p: [-2.2, 1.6, 9.4], room: 'terrace', outdoor: true });
  addL({ p: [4.8, 1.4, 9.85], room: 'terrace', outdoor: true });

  const mesh = B.build(mats, parent, { name: 'furn' });
  const vg = {};
  for (const [k, b] of Object.entries(variants)) { vg[k] = new THREE.Group(); b.build(mats, vg[k], { cast: false, name: k }); parent.add(vg[k]); }
  return { colliders: col, lights, variants: vg, mesh };
}

class rng { constructor(s) { this.s = Math.abs(Math.floor(s * 9301 + 49297)) % 233280 || 1; } n() { this.s = (this.s * 9301 + 49297) % 233280; return this.s / 233280; } }
