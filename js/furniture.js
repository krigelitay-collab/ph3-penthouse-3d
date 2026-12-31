import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Batch, section } from './build.js';
import { H } from './plan.js';
import * as soft from './soft.js';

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
  // stuffed pillow standing on its lower edge at (x, y, z), leaning back by `tilt`
  let sd = 1;                    // every pillow, cushion and sheet gets its own folds
  function pillow(key, x, y, z, w, h, th, tilt = -0.35, turn = 0) { const g = soft.pillow(w, h, th * 1.12, ++sd); if (turn) { g.translate(0, -h / 2, 0); g.rotateZ(turn); g.translate(0, h / 2, 0); } g.rotateX(tilt); B.geo(key, g, x, y, z); }
  const cushion = (key, x, y, z, w, h, d, o = {}) => { B.geo(key, soft.cushion(w, h, d, { seed: ++sd, ...o }), x, y, z); if (o.welt !== false) B.geo(key, soft.piping(w, h, d, o.r ?? 0.04), x, y, z); };
  const cloth = (key, x1, x2, z1, z2, y, drop, o = {}) => B.geo(key, soft.cloth(x1, x2, z1, z2, y, drop, { seed: ++sd, ...o }));
  // open vessel with a rounded-rectangle plan: basins and the bathtub
  function vessel(key, x1, z1, x2, z2, y0, y1, th, r) {
    const rr = (P, a, b, c, d, q) => { P.moveTo(a + q, b); P.lineTo(c - q, b); P.quadraticCurveTo(c, b, c, b + q); P.lineTo(c, d - q); P.quadraticCurveTo(c, d, c - q, d); P.lineTo(a + q, d); P.quadraticCurveTo(a, d, a, d - q); P.lineTo(a, b + q); P.quadraticCurveTo(a, b, a + q, b); return P; };
    const sh = rr(new THREE.Shape(), x1, z1, x2, z2, r); sh.holes.push(rr(new THREE.Path(), x1 + th, z1 + th, x2 - th, z2 - th, Math.max(0.01, r - th)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 8 }); g.rotateX(Math.PI / 2); g.translate(0, y1, 0); B.geo(key, g);
    B.box(key, x1 + th * 0.6, y0, z1 + th * 0.6, x2 - th * 0.6, y0 + 0.02, z2 - th * 0.6);
  }
  function tap(x, y, z, h, dx, dz) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x, y, z), new THREE.Vector3(x, y + h * 0.85, z), new THREE.Vector3(x + dx * 0.35, y + h, z + dz * 0.35), new THREE.Vector3(x + dx, y + h * 0.92, z + dz), new THREE.Vector3(x + dx, y + h * 0.8, z + dz)]); B.geo('metal', new THREE.TubeGeometry(c, 20, 0.011, 8)); }
  // gathered curtain panel hanging from a ceiling track; (x, z) is its start on the wall face
  function drape(x, z, len, axis, off) {
    const g = new THREE.PlaneGeometry(len, H - 0.1, Math.round(len * 60), 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + len / 2, w = Math.sin(u * 52) * 0.032 + Math.sin(u * 23) * 0.012, y = p.getY(i) + (H - 0.1) / 2 + 0.02; if (axis === 'x') p.setXYZ(i, x + u, y, z + off + w); else p.setXYZ(i, x + off + w, y, z + u); }
    g.computeVertexNormals(); B.reset(); B.geo('sheer', g);
  }
  // roman shade, half raised: soft horizontal folds in the window head
  function shade(a, b, c, axis, s) {
    B.reset(); for (let i = 0; i < 4; i++) { const y = 2.62 - i * 0.085, d0 = 0.012, d1 = 0.05 + (i % 2) * 0.018 + i * 0.006, lo = c + Math.min(s * d0, s * d1), hi = c + Math.max(s * d0, s * d1); if (axis === 'x') B.rbox('sheer', a, y - 0.12, lo, b, y, hi, 0.018, 2); else B.rbox('sheer', lo, y - 0.12, a, hi, y, b, 0.018, 2); }
  }
  // folded towels
  function towels(x, y, z, n = 3) { B.reset(); for (let i = 0; i < n; i++) B.rbox(['bedding', 'fabric2', 'bedding'][i % 3], x + i * 0.006, y + i * 0.062, z, x + 0.3 - i * 0.006, y + i * 0.062 + 0.058, z + 0.22, 0.026, 3); }
  function sofa(len, dep = 0.95, { arms = true, seatKey = 'fabric', cush = 3, back = true, look = 0, throwOn = '' } = {}) {
    const a = arms ? 0.15 : 0, n = cush, cw = (len - 2 * a) / n;
    for (const [x, z] of [[0.09, 0.09], [len - 0.09, 0.09], [0.09, dep - 0.09], [len - 0.09, dep - 0.09]]) B.cyl('metal', x, 0, z, 0.014, 0.011, 0.12, 10);
    B.rbox(seatKey, 0.01, 0.11, 0.02, len - 0.01, 0.265, dep - 0.03, 0.03, 3);                                              // base
    if (back) B.rbox(seatKey, a ? a - 0.01 : 0, 0.12, 0, len - (a ? a - 0.01 : 0), 0.66, 0.13, 0.04, 3);                    // back frame
    for (let i = 0; i < n; i++) {
      const x = a + i * cw + 0.004, w = cw - 0.008; cushion(seatKey, x, 0.262, 0.12, w, 0.165, dep - 0.13, { r: 0.045, crown: 0.024, dent: 0.006 });
      if (!back) continue;
      const g = soft.cushion(w - 0.012, 0.16, 0.43, { r: 0.05, crown: 0.05, seed: ++sd }); g.rotateX(Math.PI / 2); g.translate(0, 0.43, 0); g.rotateX(-0.13); B.geo(seatKey, g, x + 0.006, 0.425, 0.17);         // loose back cushion, leaning
    }
    if (arms) for (const x of [0, len - a]) { B.rbox(seatKey, x, 0.1, 0.0, x + a, 0.585, dep, 0.035, 4); B.geo(seatKey, soft.piping(a, 0.585, dep, 0.035, 0.0035), x, 0, 0); }
    if (back) {
      const L = a + 0.27, R = len - a - 0.27, z = 0.42;
      pillow('cushion', L, 0.425, z, 0.5, 0.47, 0.17, -0.34, 0.05); pillow('bedding', L + 0.3, 0.42, z + 0.1, 0.42, 0.4, 0.15, -0.42, -0.09);
      if (look !== 1) pillow(seatKey === 'fabric2' ? 'cushion' : 'fabric2', R, 0.425, z, 0.5, 0.46, 0.17, -0.32, -0.06);
      if (look === 2) pillow('cushion', R - 0.28, 0.42, z + 0.1, 0.5, 0.3, 0.14, -0.45, 0.04);
    }
    if (throwOn) { const x = throwOn === 'l' ? 0 : len - a; cloth('duvet', x - 0.012, x + a + 0.012, dep * 0.42, dep * 0.82, 0.592, [0.3, 0.24, 0, 0], { R: 0.03, amp: 0.012, wave: 0.014, skew: 0.05, scale: 5, step: 0.035 }); }
  }
  // tub chair on slim legs
  function armchair(seatKey = 'fabric2', extra = '') {
    const r = 0.375; B.geo(seatKey, soft.tub(r, 0.1, 0.2, 0.74, 0.57), 0.39, 0, 0.4); B.geo(seatKey, new THREE.LatheGeometry([[0, 0.17], [r - 0.05, 0.17], [r - 0.012, 0.19], [r - 0.004, 0.23], [r - 0.012, 0.285], [r - 0.04, 0.3], [0, 0.3]].map(p => new THREE.Vector2(...p)), 44), 0.39, 0, 0.4);
    B.geo(seatKey, soft.pad(0.292, 0.13, 0.022), 0.39, 0.3, 0.45);
    for (const [x, z] of [[0.17, 0.18], [0.61, 0.18], [0.17, 0.62], [0.61, 0.62]]) B.cyl('wood2', x, 0, z, 0.017, 0.012, 0.18, 10);
    if (extra) pillow(extra, 0.39, 0.42, 0.24, 0.42, 0.32, 0.14, -0.3, 0.04);
  }
  function chair(key = 'wood', seat = 'leather') {
    B.rbox(seat, 0.01, 0.435, 0.03, 0.45, 0.485, 0.46, 0.022, 3); B.box(key, 0.035, 0.4, 0.05, 0.425, 0.436, 0.435);
    for (const [x, z] of [[0.035, 0.05], [0.425, 0.05], [0.045, 0.43], [0.415, 0.43]]) B.cyl(key, x, 0, z, 0.017, 0.011, 0.42, 10);
    for (const x of [0.035, 0.425]) B.cyl(key, x, 0.42, 0.045, 0.012, 0.016, 0.8, 10);
    // back rest: a bent panel that wraps the sitter
    const sh = new THREE.Shape(), n = 12, zf = t => 0.1 * Math.pow(Math.abs(t * 2 - 1), 2.2); for (let i = 0; i <= n; i++) sh[i ? 'lineTo' : 'moveTo'](0.46 * i / n, zf(i / n)); for (let i = n; i >= 0; i--) sh.lineTo(0.46 * i / n, zf(i / n) + 0.022);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.19, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.006, bevelSegments: 2 }); g.rotateX(Math.PI / 2); g.translate(0, 0.83, 0); B.geo(key, g);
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
  function bed(w, l, { head = 'fabric', linen = 'bedding', throwK = 'fabric2', look = 0 } = {}) {
    // local: headboard at z=0, foot at z=l, width along x. look: 0 throw across the foot, 1 folded blanket, 2 duvet turned half open, 3 plain
    B.box('frame', 0.12, 0, 0.2, w - 0.12, 0.1, l - 0.15); B.rbox('wood', -0.04, 0.1, 0, w + 0.04, 0.27, l, 0.012);      // recessed plinth + frame
    B.geo(linen, soft.cushion(w - 0.03, 0.235, l - 0.05, { r: 0.06, crown: 0.008, seed: ++sd }), 0.015, 0.268, 0.03); B.geo(linen, soft.piping(w - 0.03, 0.235, l - 0.05, 0.06, 0.004), 0.015, 0.268, 0.03);   // mattress in its sheet
    const t = l * (look === 2 ? 0.44 : 0.3), e = -0.022;
    const U = { x1: e, x2: w - e, z1: t, z2: l, scale: 2.7, seed: ++sd, amp: 0.02, puff: 0.022, wave: 0.012 };
    B.geo('duvet', soft.cloth(e, w - e, t, l, 0.56, [0.245, 0.245, 0, 0.245], { R: 0.075, ...U }));                                                    // duvet, hanging on three sides
    cloth(look === 1 ? 'fabric2' : linen, e - 0.012, w - e + 0.012, t - 0.012, t + 0.27, 0.572, [0.222, 0.222, 0.06, 0], { R: 0.075, amp: 0.004, wave: 0.003, under: U });      // turned-down edge
    if (look === 0) cloth(throwK, e - 0.012, w - e + 0.012, l * 0.7, l * 0.7 + 0.42, 0.573, [0.235, 0.2, 0, 0], { R: 0.075, amp: 0.008, wave: 0.004, scale: 4.2, skew: 0.09, under: U });
    if (look === 1) for (let i = 0; i < 3; i++) B.geo(throwK, soft.cushion(w * 0.74 - i * 0.012, 0.035, 0.36 - i * 0.01, { r: 0.016, crown: 0.006, seed: ++sd }), w * 0.13 + i * 0.006, 0.592 + i * 0.033, l * 0.72 + i * 0.005);
    const n = Math.max(4, Math.round((w + 0.1) / 0.21)), cw = (w + 0.1) / n; for (let i = 0; i < n; i++) B.rbox(head, -0.05 + i * cw + 0.002, 0.24, -0.08, -0.05 + (i + 1) * cw - 0.002, 1.12, 0.0, 0.035, 3);   // channelled headboard
    const two = w > 1.15, pw = two ? (w - 0.08) / 2 : w - 0.12;
    for (let i = 0; i < (two ? 2 : 1); i++) { const x = (two ? 0.04 : 0.06) + pw / 2 + i * pw; pillow(linen, x, 0.485, 0.165, pw * 0.97, 0.45, 0.19, -0.42, i ? -0.02 : 0.02); pillow('duvet', x + (i ? -0.02 : 0.015), 0.49, 0.27, pw * 0.88, 0.4, 0.17, -0.62, i ? 0.03 : -0.03); }
    if (look !== 2) pillow('cushion', w / 2 + (two ? 0.05 : 0), 0.5, 0.42, Math.min(0.55, w * 0.52), 0.3, 0.14, -0.68, 0.03);
    if (look === 0 && two) pillow('fabric2', w / 2 - 0.34, 0.5, 0.37, 0.4, 0.38, 0.14, -0.62, -0.06);
  }
  // small lit things on a bedside table: lamp, book, glass
  function bedside(x, y, z, flip = 1) { B.reset(); B.cyl('ceramic', x - 0.07 * flip, y, z, 0.035, 0.055, y + 0.16, 24); B.cyl('metal', x - 0.07 * flip, y + 0.16, z, 0.006, 0.006, y + 0.2, 8); B.cyl('lampShade', x - 0.07 * flip, y + 0.18, z, 0.075, 0.105, y + 0.33, 28, true); addL({ p: [x - 0.07 * flip, y + 0.25, z], small: true });
    B.at(x + 0.1 * flip, z + 0.05, 0.3 * flip, y); B.box('wood2', -0.07, 0, -0.1, 0.07, 0.022, 0.1); B.box('bedding', -0.068, 0.003, -0.098, 0.072, 0.019, 0.098); B.reset(); B.cyl('glassRail', x + 0.11 * flip, y, z - 0.1, 0.03, 0.026, y + 0.11, 18); }
  function openBook(x, y, z, rot = 0.3) { B.at(x, z, rot, y); B.box('wood2', -0.178, 0, -0.004, 0.178, 0.004, 0.244); B.geo('ceramicWhite', soft.book(), 0, 0.003, 0); B.reset(); }
  // low bowl
  function bowl(x, y, z, r = 0.13, key = 'ceramic') { B.reset(); B.geo(key, new THREE.LatheGeometry([[0, 0.006], [r * 0.4, 0], [r * 0.45, 0.006], [r * 0.8, r * 0.24], [r, r * 0.5], [r - 0.006, r * 0.5], [r * 0.76, r * 0.27], [r * 0.4, 0.016], [0, 0.014]].map(p => new THREE.Vector2(...p)), 40), x, y, z); }
  function cup(x, y, z, key = 'ceramicWhite') { B.reset(); B.geo(key, new THREE.LatheGeometry([[0, 0.012], [0.024, 0.01], [0.026, 0.012], [0.036, 0.04], [0.038, 0.066], [0.0355, 0.066], [0.033, 0.04], [0, 0.02]].map(p => new THREE.Vector2(...p)), 24), x, y, z); B.cyl(key, x, y, z, 0.066, 0.05, y + 0.008, 28); }
  // linen runner with bowls and candles along a dining table of size l x w at height y (current B.at frame)
  function setTable(l, w, y) { B.geo('fabric2', soft.cloth(l * 0.1, l * 0.9, w / 2 - 0.17, w / 2 + 0.17, y + 0.0035, [0, 0, 0, 0], { amp: 0.002, seed: ++sd, step: 0.06 }));
    for (const [d, h] of [[0.0, 0.24], [0.085, 0.17]]) { B.cyl('metal', l * 0.72 + d, y + 0.003, w / 2 - 0.03 + d * 0.8, 0.032, 0.034, y + 0.012, 24); B.cyl('metal', l * 0.72 + d, y + 0.012, w / 2 - 0.03 + d * 0.8, 0.007, 0.007, y + h * 0.45, 10); B.cyl('bedding', l * 0.72 + d, y + h * 0.45, w / 2 - 0.03 + d * 0.8, 0.0105, 0.0115, y + h + 0.06, 14); } }
  function night(key = 'wood') { B.rbox(key, 0, 0.0, 0, 0.48, 0.5, 0.4, 0.02); B.box('metal', 0.18, 0.36, 0.401, 0.3, 0.375, 0.41); }
  function wardrobe(len, dep = 0.6, h = H - 0.05, key = 'cabinet') {
    B.box('frame', 0.004, 0, 0.002, len - 0.004, h - 0.002, dep - 0.022); B.box(key, 0, 0, 0, 0.018, h, dep); B.box(key, len - 0.018, 0, 0, len, h, dep); B.box(key, 0.018, h - 0.03, 0.01, len - 0.018, h, dep);
    const n = Math.max(2, Math.round(len / 0.5));
    for (let i = 0; i < n; i++) B.box(key, Math.max(0.02, i * len / n + 0.0025), 0.07, dep - 0.021, Math.min(len - 0.02, (i + 1) * len / n - 0.0025), h - 0.034, dep);
    for (let i = 0; i < n; i++) B.box('metal', i * len / n + (i % 2 ? 0.04 : len / n - 0.06), 0.9, dep, i * len / n + (i % 2 ? 0.055 : len / n - 0.045), 1.4, dep + 0.025);
  }
  function desk(len, dep = 0.6) {
    B.rbox('wood', 0, 0.715, 0, len, 0.75, dep, 0.006, 2);
    for (const x of [0.035, len - 0.06]) { B.box('metal', x, 0, 0.04, x + 0.025, 0.715, 0.065); B.box('metal', x, 0, dep - 0.075, x + 0.025, 0.715, dep - 0.05); B.box('metal', x, 0, 0.065, x + 0.025, 0.02, dep - 0.075); }
    const x = len * 0.5 - 0.16; B.rbox('steel', x, 0.75, 0.2, x + 0.32, 0.762, 0.42, 0.005, 2); B.box('metal', x + 0.02, 0.762, 0.225, x + 0.3, 0.7628, 0.32);                                           // laptop, open
    { const g = new RoundedBoxGeometry(0.32, 0.215, 0.007, 2, 0.003), q = new THREE.PlaneGeometry(0.306, 0.196); for (const m of [g, q]) { m.translate(0, 0.1075, 0); if (m === q) m.translate(0, 0, 0.0038); m.rotateX(-0.28); } B.geo('steel', g, x + 0.16, 0.76, 0.2); B.geo('mirrorDark', q, x + 0.16, 0.76, 0.2); }
    B.cyl('ceramic', 0.16, 0.75, 0.14, 0.036, 0.034, 0.85, 20); for (const [a, b] of [[0.01, 0.12], [-0.012, 0.3], [0.004, -0.2]]) B.geo('wood2', new THREE.CylinderGeometry(0.0035, 0.0035, 0.16, 6).rotateZ(b), 0.16 + a, 0.86, 0.14);     // pencils
    B.box('fabric2', 0.12, 0.75, 0.28, 0.27, 0.762, 0.49); B.box('bedding', 0.122, 0.762, 0.283, 0.267, 0.766, 0.487);                                                                        // notebooks
    B.cyl('metal', len - 0.17, 0.75, 0.14, 0.06, 0.065, 0.765, 28); B.cyl('metal', len - 0.17, 0.765, 0.14, 0.006, 0.006, 1.06, 8); B.cyl('lampShade', len - 0.17, 1.0, 0.14, 0.07, 0.105, 1.14, 28, true);
  }
  // foliage: alpha-tested leaf cards on real stems
  function card(key, x, y, z, w, h, yaw, tilt, roll = 0, spin = 0) {
    const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0); if (spin) g.rotateY(spin);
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
    for (let k = 0; k < 4; k++) {
      const a0 = k * 1.65 + r.n() * 0.8, lean = (0.09 + r.n() * 0.13) * s, top = (1.0 + r.n() * 0.62) * s, cx = Math.cos(a0), cz = Math.sin(a0);
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x + cx * 0.03 * s, 0.42 * s, z + cz * 0.03 * s), new THREE.Vector3(x + cx * lean * 0.45, top * 0.66, z + cz * lean * 0.45), new THREE.Vector3(x + cx * lean, top, z + cz * lean)]);
      limb('trunk', c, 0.0125 * s, 0.004 * s, 12, 6);
      // leaves spiral up the stem: long and drooping below, small and upright at the tip
      const n = 13 + Math.floor(r.n() * 4);
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), t = 0.4 + 0.6 * u, p = c.getPoint(t), L = (0.25 + r.n() * 0.09) * s * (1.1 - u * 0.42);
        leaf(p.x, p.y, p.z, L * 0.7, L, i * 2.4 + a0, -(1.2 - Math.pow(u, 3) * 0.85) - (r.n() - 0.5) * 0.4, 0.45 + r.n() * 0.75 - u * 0.25, r);
      }
    }
  }
  // a stem or branch that gets thinner towards its end
  function limb(key, curve, r0, r1, n = 10, m = 6) {
    const g = new THREE.TubeGeometry(curve, n, 1, m), q = g.attributes.position, c = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, c); const R = r0 + (r1 - r0) * (i / n); for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; q.setXYZ(k, c.x + (q.getX(k) - c.x) * R, c.y + (q.getY(k) - c.y) * R, c.z + (q.getZ(k) - c.z) * R); } }
    B.geo(key, g);
  }
  // one real leaf: folded along its rib, drooping towards the tip, with a slightly wavy edge
  function leaf(x, y, z, w, h, yaw, tilt, droop, r) {
    const g = new THREE.PlaneGeometry(w, h, 4, 7), q = g.attributes.position, ph = r.n() * 6; g.translate(0, h / 2, 0);
    for (let i = 0; i < q.count; i++) {
      const px = q.getX(i), v = q.getY(i) / h, e = Math.abs(px) / (w / 2), an = droop * v * v; let yy = 0, zz = 0;
      yy = h * (v - an * an * v * 0.18); zz = -h * an * v * 0.42;
      q.setXYZ(i, px * (1 - 0.1 * e), yy, zz + e * e * w * 0.16 + Math.sin(v * 9 + ph + (px > 0 ? 1.4 : 0)) * e * w * 0.035);
    }
    g.computeVertexNormals(); g.translate(0, 0.02 * h, 0); g.rotateX(tilt); g.rotateY(yaw);
    B.keepUV = true; B.geo('leafCard', g, x, y, z); B.keepUV = false;
  }
  function olive(x, z, s = 1) {
    B.reset(); pot(x, z, 0.36 * s, 0.3 * s, 0.72 * s, 'ceramic');
    const r = new rng(x * 3 + z * 11);
    const base = new THREE.Vector3(x, 0.66 * s, z), mid = new THREE.Vector3(x - 0.05 * s, 0.98 * s, z + 0.035 * s), fork = new THREE.Vector3(x + 0.03 * s, 1.3 * s, z - 0.02 * s), core = new THREE.Vector3(x, 1.92 * s, z);
    limb('trunk', new THREE.CatmullRomCurve3([base, mid, fork, new THREE.Vector3(x + 0.01 * s, 1.62 * s, z)]), 0.062 * s, 0.026 * s, 14, 9);
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + r.n() * 0.5, d = (0.3 + r.n() * 0.2) * s, top = new THREE.Vector3(x + Math.cos(a) * d, (1.75 + r.n() * 0.5) * s, z + Math.sin(a) * d), from = new THREE.Vector3().lerpVectors(mid, fork, 0.75 + r.n() * 0.25);
      const cv = new THREE.CatmullRomCurve3([from, from.clone().lerp(top, 0.5).add(new THREE.Vector3(Math.cos(a) * 0.05 * s, -0.03 * s, Math.sin(a) * 0.05 * s)), top]);
      limb('trunk', cv, 0.026 * s, 0.006 * s, 9, 6);
    }
    // the crown: small sprays all over a loose round head, each growing outwards
    for (let i = 0; i < 260; i++) {
      const v = 1 - 2 * (i + 0.5) / 260, ph = i * 2.39996, rad = (0.5 + 0.5 * Math.cbrt(r.n())) * (0.94 + 0.12 * Math.sin(ph * 1.7 + v * 5)), q = Math.sqrt(1 - v * v);
      const nx = Math.cos(ph) * q, ny = v, nz = Math.sin(ph) * q, px = core.x + nx * 0.55 * s * rad * 0.8, py = core.y + ny * 0.42 * s * rad * 0.8, pz = core.z + nz * 0.55 * s * rad * 0.8;
      card('oliveCard', px, py, pz, (0.17 + r.n() * 0.06) * s, (0.23 + r.n() * 0.08) * s, Math.atan2(nx, nz) + (r.n() - 0.5) * 1.1, Math.acos(Math.max(-1, Math.min(1, ny))) * 0.85 + (r.n() - 0.5) * 0.7, (r.n() - 0.5) * 0.9, r.n() * 3.14);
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
  // small vase with an olive branch
  function sprig(x, y, z, s = 1) {
    vase(x, y, z, 0.8 * s); const r = new rng(x * 17 + z * 5);
    for (let i = 0; i < 6; i++) card('oliveCard', x, y + 0.2 * s, z, 0.26 * s, 0.46 * s, i * 1.05 + r.n(), 0.2 + r.n() * 0.45, (r.n() - 0.5) * 0.3);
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
  // wall-hung toilet: a lofted D-shaped bowl, thin seat and lid, flush plate; the cistern is in the wall
  function toilet(x, z, rot) {
    const D = (w, l, q) => { const o = []; for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2, c = Math.cos(t), n = Math.sin(t), e = n < 0 ? 0.42 : 0.86; o.push([Math.sign(c) * Math.pow(Math.abs(c), n < 0 ? 0.35 : 0.9) * w / 2, q + (n < 0 ? -1 : 1) * Math.pow(Math.abs(n), e) * (n < 0 ? 0.16 : l - 0.16)]); } return o; };
    const loft = rows => { const pos = [], idx = [], m = 40; rows.forEach(([y, w, l]) => D(w, l, 0.16).forEach(([px, pz]) => pos.push(px, y, pz))); for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < m; i++) { const a0 = k * m + i, a1 = k * m + (i + 1) % m, b0 = a0 + m, b1 = a1 + m; idx.push(a0, b0, a1, a1, b0, b1); }
      const top = rows.length - 1, cy = rows[top][0], ci = pos.length / 3; pos.push(0, cy, 0.24); for (let i = 0; i < m; i++) idx.push(ci, top * m + (i + 1) % m, top * m + i); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    B.at(x, z, rot);
    B.geo('ceramicWhite', loft([[0.09, 0.16, 0.3], [0.1, 0.2, 0.33], [0.17, 0.26, 0.4], [0.26, 0.32, 0.47], [0.34, 0.352, 0.51], [0.395, 0.36, 0.52]]));
    B.geo('ceramicWhite', loft([[0.399, 0.362, 0.524], [0.415, 0.368, 0.53], [0.4165, 0.366, 0.529]])); B.geo('ceramicWhite', loft([[0.42, 0.362, 0.524], [0.434, 0.364, 0.526], [0.44, 0.35, 0.512]]));   // seat, lid
    B.box('metal', -0.115, 0.86, -0.012, 0.115, 1.0, 0.0); B.box('steel', -0.1, 0.875, 0.0, -0.005, 0.985, 0.004); B.box('steel', 0.005, 0.875, 0.0, 0.1, 0.985, 0.004);
    B.reset();
  }
  // shower set: thermostatic bar, riser, rain head and a hand shower on a hose; the wall is at z, facing +z
  function showerSet(x, z) {
    B.reset(); const T = (pts, rad) => B.geo('steel', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 40, rad, 8));
    B.geo('steel', new THREE.CylinderGeometry(0.02, 0.02, 0.3, 16).rotateZ(Math.PI / 2), x, 1.08, z + 0.05); for (const d of [-0.165, 0.165]) B.geo('metal', new THREE.CylinderGeometry(0.024, 0.024, 0.04, 16).rotateZ(Math.PI / 2), x + d, 1.08, z + 0.05);
    T([[x, 1.09, z + 0.045], [x, 1.7, z + 0.045], [x, 2.13, z + 0.045], [x, 2.2, z + 0.12], [x, 2.2, z + 0.4]], 0.0095);
    B.cyl('steel', x, 2.17, z + 0.4, 0.13, 0.135, 2.18, 40); B.cyl('steel', x, 2.18, z + 0.4, 0.02, 0.03, 2.2, 16);
    B.box('steel', x - 0.02, 1.62, z + 0.03, x + 0.02, 1.66, z + 0.08); T([[x, 1.6, z + 0.09], [x, 1.7, z + 0.1], [x, 1.76, z + 0.14]], 0.011); B.geo('steel', new THREE.CylinderGeometry(0.045, 0.035, 0.02, 24).rotateX(-0.9), x, 1.775, z + 0.155);
    T([[x + 0.1, 1.07, z + 0.05], [x + 0.13, 0.72, z + 0.09], [x + 0.07, 0.62, z + 0.1], [x + 0.03, 0.95, z + 0.1], [x, 1.6, z + 0.09]], 0.006);
  }

  // ======================= LIVING / DINING / CORNER WING =======================
  section('living / dining');
  if (layout === 'a') {
    rug(3.65, 5.3, 6.95, 7.6);
    B.at(4.32, 5.0); sofa(2.3, 0.95, { arms: false, cush: 3, look: 2 });               // back row facing the terrace
    B.at(3.35, 7.62, Math.PI / 2); sofa(1.95, 0.95, { arms: true, cush: 2, look: 1, throwOn: 'l' }); // west leg facing east
    C(3.3, 4.95, 6.65, 5.98); C(3.3, 5.6, 4.3, 7.65);
    B.at(4.7, 6.3); B.rbox('stone', 0, 0, 0, 0.95, 0.36, 0.62, 0.03); B.rbox('stone', 0.55, 0, 0.35, 1.15, 0.28, 0.85, 0.03);
    sprig(4.92, 0.36, 6.46, 0.6); openBook(5.32, 0.36, 6.42, 0.35); bowl(5.5, 0.28, 6.95, 0.12); cup(5.08, 0.36, 6.72); B.reset();
    C(4.65, 6.25, 5.9, 7.2);
    B.at(7.42, 6.45, -Math.PI / 2); armchair('fabric2', 'cushion'); B.at(7.42, 7.25, -Math.PI / 2); armchair('fabric2');
    C(6.6, 6.4, 7.45, 8.05);
    // low sideboard + art on the south wall, east of the sliding door
    B.reset(); B.box('cabinet', 4.6, 0.04, 7.74, 6.3, 0.56, 8.12); B.box('frame', 4.62, 0, 7.76, 6.28, 0.04, 8.1);
    vase(5.0, 0.56, 7.93, 0.7); books(5.5, 0.56, 7.85, 5, 'x');
    C(4.55, 7.7, 6.35, 8.13);
    art(5.45, 1.45, 8.13, 1.3, 0.85, Math.PI, 1);
    // arc floor lamp
    // it stands behind the sofa corner, so the view from the entrance to the windows stays open
    B.reset(); B.cyl('stone', 3.08, 0, 5.3, 0.17, 0.17, 0.05, 24);
    { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(3.08, 0.05, 5.3), new THREE.Vector3(3.04, 1.5, 5.32), new THREE.Vector3(3.3, 2.1, 5.62), new THREE.Vector3(3.95, 2.02, 6.1)]);
      B.geo('metal', new THREE.TubeGeometry(c, 40, 0.012, 8)); B.cyl('lampShade', 3.95, 1.78, 6.1, 0.08, 0.2, 1.98, 24); addL({ p: [3.95, 1.74, 6.1], room: 'living', small: true }); }
    C(2.88, 5.1, 3.32, 5.55);
    // reading corner by the west windows
    B.at(1.2, 5.75, 0.5); armchair('fabric', 'cushion'); B.at(0.75, 6.95, 1.2); armchair('fabric');
    B.reset(); B.cyl('wood', 2.05, 0, 6.85, 0.22, 0.22, 0.5, 28); B.cyl('wood2', 2.05, 0, 6.85, 0.05, 0.08, 0.48, 12);
    openBook(2.05, 0.5, 6.76, -0.5); cup(2.16, 0.5, 6.95); B.at(0.6, 5.22); B.geo('fabric2', soft.pad(0.26, 0.38, 0.02)); B.geo('fabric2', new THREE.TorusGeometry(0.249, 0.005, 6, 40).rotateX(Math.PI / 2), 0, 0.31, 0); B.reset();   // side table, pouf
    C(0.3, 4.95, 2.3, 7.85);
    plant(0.55, 4.45, 1.15);
    // dining for 10 in the corner wing
    B.at(0.8, 2.7); table(2.85, 0.95, 0.75, 'wood', 'wood2', 0.06); setTable(2.85, 0.95, 0.75);
    for (let i = 0; i < 5; i++) { const x = 0.95 + i * 0.55; B.at(x, 2.16); chair(); B.at(x + 0.46, 4.19, Math.PI); chair(); }   // backs away from the table
    C(0.65, 2.1, 3.75, 4.2);
    sprig(1.95, 0.755, 3.17, 1.15); bowl(1.42, 0.755, 3.17, 0.15);
    pendant(2.22, 3.17, H, 'dining', 'linear', 1.8);
    pendant(5.3, 6.45, H, 'living');
  } else {
    // --- B: lounge turned to the west view, long table along the west glazing ---
    rug(3.55, 4.9, 7.55, 7.55);
    B.at(7.93, 5.0, -Math.PI / 2); sofa(2.4, 0.95, { arms: true, cush: 3, look: 2, throwOn: 'r' });   // back to the entrance, facing west
    B.reset();
    C(6.95, 4.95, 7.98, 7.45);
    B.at(3.72, 5.95, Math.PI / 2); armchair('fabric', 'cushion'); B.at(3.72, 7.35, Math.PI / 2); armchair('fabric');   // pair facing east
    C(3.68, 5.1, 4.55, 7.4);
    B.reset(); B.cyl('stone', 5.75, 0, 6.25, 0.6, 0.6, 0.34, 48); B.cyl('stone', 5.75, 0, 6.25, 0.32, 0.36, 0.33, 32);
    sprig(5.5, 0.34, 6.1, 0.62); openBook(5.92, 0.34, 6.12, 0.6); bowl(5.7, 0.34, 6.52, 0.12); B.reset();
    C(5.1, 5.6, 6.4, 6.9);
    B.reset(); B.cyl('wood', 6.55, 0, 7.75, 0.24, 0.24, 0.55, 28);
    floorLamp(7.6, 7.78);
    // media console + art on the south wall, east of the sliding door
    B.reset(); B.box('cabinet', 4.6, 0.04, 7.74, 6.25, 0.5, 8.12); B.box('frame', 4.62, 0, 7.76, 6.23, 0.04, 8.1);
    vase(4.95, 0.5, 7.93, 0.7);
    C(4.55, 7.7, 6.3, 8.13); C(6.25, 7.45, 6.85, 8.05);
    art(5.42, 1.5, 8.13, 1.5, 1.0, Math.PI, 1);
    // long dining table for 10 along the west windows
    B.at(1.75, 4.55, -Math.PI / 2); table(2.85, 0.95, 0.75, 'wood', 'wood2', 0.06); setTable(2.85, 0.95, 0.75);
    for (let i = 0; i < 5; i++) { const c = 4.9 + i * 0.55; B.at(2.27, c - 0.23, -Math.PI / 2); chair(); B.at(0.28, c + 0.23, Math.PI / 2); chair(); }
    C(0.25, 4.5, 2.3, 7.45);
    sprig(1.28, 0.755, 5.7, 1.15); bowl(1.28, 0.755, 5.18, 0.15);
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

  // light coves, on in the evening
  B.reset(); B.box('ceiling', 4.45, H - 0.1, 7.98, 7.95, H - 0.085, 8.13); B.box('led', 4.5, H - 0.083, 8.0, 7.9, H - 0.076, 8.1); B.box('ceiling', 13.1, H - 0.1, 3.375, 18.8, H - 0.085, 3.46); B.box('led', 13.15, H - 0.083, 3.385, 18.75, H - 0.076, 3.44);
  // curtains on the full-height glazing (both layouts)
  drape(0, 2.72, 0.7, 'z', 0.07); drape(0, 6.62, 0.55, 'z', 0.07); drape(2.42, 1.64, 0.42, 'x', 0.07);
  B.reset(); B.box('metal', 0.05, H - 0.05, 1.75, 0.085, H - 0.02, 7.3); B.box('metal', 0.1, H - 0.05, 1.695, 2.95, H - 0.02, 1.73);
  shade(10.94, 12.06, 0.25, 'x', 1); shade(12.84, 15.36, -0.5, 'x', 1); shade(19.2, 21.02, -0.5, 'x', 1); shade(1.84, 2.56, 22.09, 'z', -1); shade(4.14, 5.21, 22.09, 'z', -1);

  // ================= KITCHEN =================
  section('kitchen');
  // back run along the north façade under the ribbon window
  B.reset();
  B.box('frame', 3.27, 0.1, 0.0, 6.36, 0.88, 0.598); B.box('frame', 7.14, 0.1, 0.0, 8.3, 0.88, 0.598); B.box('frame', 6.36, 0.1, 0.0, 7.14, 0.68, 0.598); B.box('cabinet', 3.25, 0.1, 0.0, 3.27, 0.88, 0.62);
  B.box('frame', 3.25, 0, 0.05, 8.3, 0.1, 0.56); B.box('led', 3.3, 0.085, 0.561, 8.26, 0.095, 0.57);
  // fronts: drawers, doors under the sink and a dishwasher front; a shadow gap replaces the handles
  { const w = 0.63125; for (let i = 0; i < 8; i++) { const x = 3.27 + i * 0.62875, a = x + 0.002, b = x + w - 0.004; if (i % 3 === 0) for (const [y0, y1] of [[0.105, 0.38], [0.385, 0.63], [0.635, 0.845]]) B.box('cabinet', a, y0, 0.6, b, y1, 0.62); else B.box('cabinet', a, 0.105, 0.6, b, 0.845, 0.62); } }
  // worktop with an undermounted sink
  B.box('counter', 3.22, 0.88, -0.01, 6.4, 0.92, 0.64); B.box('counter', 7.1, 0.88, -0.01, 8.32, 0.92, 0.64); B.box('counter', 6.4, 0.88, -0.01, 7.1, 0.92, 0.11); B.box('counter', 6.4, 0.88, 0.52, 7.1, 0.92, 0.64);
  vessel('steel', 6.385, 0.095, 7.115, 0.535, 0.7, 0.879, 0.016, 0.05); B.cyl('metal', 6.75, 0.72, 0.31, 0.035, 0.035, 0.724, 20);
  B.cyl('metal', 6.75, 0.92, 0.055, 0.026, 0.028, 0.935, 20); { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(6.75, 0.93, 0.055), new THREE.Vector3(6.75, 1.2, 0.055), new THREE.Vector3(6.75, 1.33, 0.11), new THREE.Vector3(6.75, 1.33, 0.22), new THREE.Vector3(6.75, 1.24, 0.28), new THREE.Vector3(6.75, 1.17, 0.285)]); B.geo('metal', new THREE.TubeGeometry(c, 32, 0.0125, 10)); }
  B.geo('metal', new THREE.CylinderGeometry(0.006, 0.006, 0.09, 8).rotateZ(1.1), 6.81, 0.99, 0.055);
  B.cyl('glassRail', 7.32, 0.92, 0.16, 0.035, 0.035, 1.1, 16); B.cyl('ceramic', 7.44, 0.92, 0.14, 0.04, 0.045, 1.07, 18);
  // tall column: oven with a steam oven above it, integrated fridge next to them
  B.box('frame', 8.302, 0, 0.0, 9.438, H - 0.1, 0.628); B.box('cabinet', 8.3, 0, 0, 8.318, H - 0.1, 0.65); B.box('cabinet', 9.422, 0, 0, 9.44, H - 0.1, 0.65);
  B.box('cabinet', 8.32, 0.1, 0.63, 8.878, 0.665, 0.65); B.box('cabinet', 8.32, 1.755, 0.63, 8.878, H - 0.104, 0.65); B.box('cabinet', 8.884, 0.1, 0.63, 9.42, 0.86, 0.65); B.box('cabinet', 8.884, 0.866, 0.63, 9.42, H - 0.104, 0.65);
  for (const [y, h, w] of [[0.67, 0.6, 0.36], [1.275, 0.475, 0.26]]) {
    B.box('steel', 8.32, y, 0.63, 8.878, y + h, 0.652); B.box('metal', 8.326, y + 0.006, 0.652, 8.872, y + h - 0.006, 0.655);            // steel edge, black glass front
    B.box('steel', 8.36, y + h - 0.125, 0.69, 8.838, y + h - 0.108, 0.705); for (const x of [8.385, 8.8]) B.box('steel', x, y + h - 0.123, 0.655, x + 0.014, y + h - 0.11, 0.692);   // bar handle
    B.box('mirrorDark', 8.39, y + 0.07, 0.655, 8.808, y + 0.07 + w, 0.6565); B.box('emit', 8.565, y + h - 0.062, 0.655, 8.633, y + h - 0.036, 0.6562);   // window and clock
    for (const x of [8.45, 8.748]) B.geo('steel', new THREE.CylinderGeometry(0.017, 0.019, 0.02, 20).rotateX(Math.PI / 2), x, y + h - 0.05, 0.664); }
  B.box('metal', 8.9, 0.95, 0.65, 8.912, 1.75, 0.676);
  C(3.2, -0.1, 9.5, 0.66);
  vase(4.0, 0.92, 0.3, 0.6); books(3.5, 0.92, 0.25, 4, 'x');
  // island with cooktop + four stools
  B.reset();
  B.box('frame', 6.24, 0.1, 1.8, 9.26, 0.9, 2.6); B.box('frame', 6.26, 0, 1.86, 9.24, 0.1, 2.54); B.box('led', 6.3, 0.085, 1.85, 9.2, 0.095, 1.859); B.box('led', 6.3, 0.085, 2.541, 9.2, 0.095, 2.55);
  for (let i = 0; i < 5; i++) { const a = 6.242 + i * 0.6035, b = a + 0.5995; B.box('cabinet', a, 0.105, 2.6, b, 0.896, 2.62); if (i === 1 || i === 4) for (const [y0, y1] of [[0.105, 0.36], [0.365, 0.62], [0.625, 0.86]]) B.box('cabinet', a, y0, 1.78, b, y1, 1.8); else B.box('cabinet', a, 0.105, 1.78, b, 0.86, 1.8); }
  B.box('counter', 6.2, 0.9, 1.75, 9.3, 0.94, 2.92); B.box('counter', 6.2, 0, 1.75, 6.24, 0.9, 2.92); B.box('counter', 9.26, 0, 1.75, 9.3, 0.9, 2.92);     // waterfall ends
  B.box('metal', 8.45, 0.94, 1.93, 9.05, 0.944, 2.45); for (const [x, z, q] of [[8.6, 2.08, 0.085], [8.9, 2.08, 0.07], [8.6, 2.31, 0.07], [8.9, 2.31, 0.095]]) B.geo('steel', new THREE.RingGeometry(q - 0.0025, q, 40).rotateX(-Math.PI / 2), x, 0.9446, z);   // induction
  for (let i = 0; i < 4; i++) { B.at(6.6 + i * 0.55, 3.1); stool(); }
  B.reset();
  C(6.2, 1.72, 9.3, 3.3);
  pendant(7.7, 2.3, H, 'kitchen', 'linear', 2.2);
  sprig(6.75, 0.94, 2.2, 0.95); B.reset(); B.rbox('wood2', 7.3, 0.94, 2.0, 7.75, 0.97, 2.35, 0.01);
  B.cyl('ceramic', 7.52, 0.97, 2.18, 0.12, 0.06, 1.03, 20);             // fruit bowl

  // ================= ENTRANCE =================
  section('entrance');
  B.reset(); B.box('led', 11.05, 0.168, 5.9, 12.75, 0.178, 6.2); for (let i = 0; i < 3; i++) B.box('cabinet', 11.0 + i * 0.6 + 0.002, 0.2, 5.82, 11.598 + i * 0.6, 0.796, 5.84); B.box('wood', 11.0, 0.18, 5.841, 12.8, 0.8, 6.25); B.box('stone', 10.98, 0.8, 5.8, 12.82, 0.83, 6.26);   // floating console
  B.box('mirror', 11.3, 1.15, 6.24, 12.5, 2.25, 6.255);
  vase(11.4, 0.83, 6.05, 0.9); books(12.1, 0.83, 6.0, 4, 'x');
  C(10.95, 5.75, 12.85, 6.3);
  wardrobeAt(13.0, 4.44, 13.54, 6.24, 'x-');                               // coat closet opening west
  pendant(10.2, 5.2, H, 'entry');
  plant(8.4, 5.85, 0.9);
  art(15.06, 1.6, 4.30, 0.95, 0.68, Math.PI, 2);                              // corridor, on the wet-core wall facing north
  addL({ p: [16.5, H - 0.3, 3.85], room: 'corridor' });

  // ================= BEDROOM 1 (2.86 x 3.00) =================
  section('bedroom 1');
  if (layout === 'a') {
    B.at(9.72, 0.32); bed(0.95, 2.0, { look: 1 }); B.at(10.72, 0.27); night(); bedside(10.96, 0.5, 0.45);
    B.at(12.46, 0.27, -Math.PI / 2); desk(1.3, 0.6); B.at(11.45, 0.85, Math.PI / 2); chair('wood', 'fabric2');
    wardrobeAt(9.63, 2.66, 11.25, 3.25, 'z+');
    rug(10.75, 1.0, 11.75, 2.4);
    C(9.6, 0.25, 10.7, 2.35); C(10.7, 0.2, 11.2, 0.65); C(11.4, 0.2, 12.5, 1.6); C(9.6, 2.6, 11.3, 3.3);
    art(9.63, 1.6, 1.35, 0.6, 0.8, Math.PI / 2, 3);
  } else {
    // B: study / home office
    B.at(10.7, 0.27); desk(1.7, 0.65); B.at(11.75, 1.4, Math.PI); chair('wood', 'leather');
    B.at(9.66, 2.55, Math.PI / 2); sofa(1.9, 0.88, { arms: true, cush: 2, seatKey: 'fabric2', look: 1, throwOn: 'l' });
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
    B.at(12.64, -0.4); bed(1.0, 2.0, { linen: 'fabric2', throwK: 'cushion', look: 0 }); B.at(13.72, -0.47); night(); bedside(13.96, 0.5, -0.28);
    B.at(15.68, -0.47, -Math.PI / 2); desk(1.6, 0.6); B.at(14.62, 0.3, Math.PI / 2); chair('wood', 'fabric2');
    wardrobeAt(12.6, 2.65, 14.7, 3.25, 'z+');
    rug(13.75, 0.8, 14.95, 2.3);
    plant(12.95, 2.3, 0.8);
    C(12.55, -0.5, 13.7, 1.65); C(13.7, -0.5, 14.2, -0.05); C(15.0, -0.5, 15.72, 1.2); C(14.55, -0.2, 15.1, 0.35); C(12.55, 2.6, 14.75, 3.3);
  } else {
    // B: guest room with a double bed against the west wall
    B.at(12.66, 1.6, Math.PI / 2); bed(1.4, 1.95, { throwK: 'cushion', look: 2 }); B.at(12.62, -0.45); night(); bedside(12.86, 0.5, -0.25);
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
  B.at(19.66, -0.43); bed(1.6, 2.05, { look: 0 });
  B.at(19.1, -0.45); night(); B.at(21.33, -0.45); night();
  bedside(19.34, 0.5, -0.26); bedside(21.57, 0.5, -0.26, -1); B.reset();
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
  showerSet(16.28, -0.485); B.reset();
  B.box('wood', 16.9, 0.45, -0.5, 18.72, 0.85, 0.02); B.box('counter', 16.88, 0.85, -0.5, 18.74, 0.88, 0.05);
  vessel('ceramicWhite', 16.99, -0.42, 17.51, -0.06, 0.88, 0.99, 0.022, 0.09); tap(17.25, 0.88, -0.46, 0.26, 0, 0.16);
  for (let i = 0; i < 24; i++) B.box('wood2', 16.92 + i * 0.076, 0.47, 0.02, 16.925 + i * 0.076, 0.84, 0.024);      // fluted drawer front
  B.box('frame', 16.735, 0, -0.5, 16.765, 0.03, 1.25); B.box('frame', 16.735, 2.09, -0.5, 16.765, 2.115, 1.25); B.box('frame', 16.735, 0, 1.235, 16.765, 2.115, 1.265);   // black shower profile
  B.box('stone', 15.83, 0.0, -0.5, 15.845, 2.9, 1.54);                                                                 // travertine feature wall in the shower
  B.box('emit', 16.9, 1.1, -0.488, 16.912, 2.1, -0.476); B.box('emit', 17.588, 1.1, -0.488, 17.6, 2.1, -0.476);
  towels(18.36, 0.88, -0.4); sprig(17.82, 0.88, -0.25, 0.62); B.reset();
  B.box('mirror', 16.92, 1.1, -0.49, 17.58, 2.1, -0.475);
  toilet(18.28, 1.5, Math.PI);
  C(15.8, -0.5, 16.78, 1.3); C(16.85, -0.5, 18.8, 0.08); C(18.05, 0.95, 18.5, 1.55);
  addL({ p: [17.4, H - 0.3, 0.5], room: 'shower', small: true });

  // ================= BEDROOM 3 (3.10 x 2.88) =================
  section('bedroom 3');
  if (layout === 'a') {
    B.at(20.25, 3.42); desk(1.75, 0.55); B.at(20.9, 4.35, Math.PI); chair('wood', 'fabric2');
    B.at(21.95, 5.22, -Math.PI / 2); bed(0.95, 1.95, { look: 2, head: 'fabric2' }); art(20.75, 1.6, 6.25, 0.95, 0.7, Math.PI, 2);
    wardrobeAt(18.95, 4.62, 19.5, 6.22, 'x+');
    rug(20.2, 4.2, 21.6, 5.2);
    C(19.95, 5.25, 22.05, 6.3); C(20.2, 3.4, 22.05, 4.4); C(18.85, 4.6, 19.5, 6.25);
  } else {
    B.at(20.15, 3.45); bed(1.2, 1.95, { look: 1, head: 'fabric2' }); B.at(19.62, 3.42); night(); B.at(21.4, 3.42); night(); bedside(19.86, 0.5, 3.6); bedside(21.64, 0.5, 3.6, -1);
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
    B.at(21.02, 6.62, -Math.PI / 2); bed(0.95, 1.95, { look: 3, linen: 'fabric2' }); art(20.05, 1.6, 6.54, 1.05, 0.7, 0, 4);
    B.at(19.35, 8.66); desk(1.72, 0.55); B.at(19.98, 8.15); chair('wood', 'fabric2');
    wardrobeAt(17.82, 7.55, 18.38, 9.2, 'x+');
    C(19.0, 6.55, 21.1, 7.6); C(19.3, 8.05, 21.1, 9.24); C(17.8, 7.5, 18.4, 9.24);
  } else {
    // B: TV den - sofa on the west wall, media unit + screen on the east wall
    B.at(17.82, 9.21, Math.PI / 2); sofa(2.0, 0.9, { arms: true, cush: 2, seatKey: 'fabric2', look: 0, throwOn: 'l' });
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
  B.box('counter', 14.445, 0.8, 4.44, 14.74, 0.84, 4.88); vessel('ceramicWhite', 14.47, 4.5, 14.7, 4.82, 0.84, 0.93, 0.018, 0.06);
  tap(14.725, 0.84, 4.66, 0.2, -0.1, 0); B.reset(); B.box('cabinet', 14.46, 0.42, 4.46, 14.74, 0.8, 4.86); B.box('emit', 14.732, 1.862, 4.46, 14.74, 1.872, 4.82);
  B.box('mirror', 14.735, 1.05, 4.46, 14.75, 1.85, 4.82);
  C(13.65, 5.75, 14.75, 6.25); C(14.42, 4.4, 14.76, 4.9);
  addL({ p: [14.15, H - 0.35, 5.3], room: 'powder', small: true });
  // bathroom: tub along the west wall, toilet, long vanity on the east wall
  B.reset();
  vessel('ceramicWhite', 14.88, 4.45, 15.62, 6.22, 0.0, 0.58, 0.05, 0.16); B.box('ceramicWhite', 14.92, 0.02, 4.5, 15.58, 0.16, 6.18);
  { const g = new THREE.PlaneGeometry(0.62, 1.64); g.rotateX(-Math.PI / 2); B.geo('water', g, 15.25, 0.42, 5.335); }
  tap(14.95, 0.58, 4.62, 0.24, 0.18, 0); towels(14.93, 0.585, 5.9, 2); B.reset();
  B.box('glassShower', 15.62, 0.58, 5.2, 15.64, 2.0, 6.22);
  toilet(14.88, 6.75, Math.PI / 2);
  B.box('wood', 16.55, 0.45, 4.55, 17.08, 0.85, 6.3); B.box('counter', 16.52, 0.85, 4.5, 17.09, 0.88, 6.35);
  vessel('ceramicWhite', 16.6, 4.72, 16.96, 5.2, 0.88, 0.99, 0.022, 0.09); vessel('ceramicWhite', 16.6, 5.62, 16.96, 6.1, 0.88, 0.99, 0.022, 0.09); tap(17.02, 0.88, 4.96, 0.26, -0.18, 0); tap(17.02, 0.88, 5.86, 0.26, -0.18, 0);
  for (let i = 0; i < 24; i++) B.box('wood2', 16.546, 0.47, 4.57 + i * 0.073, 16.55, 0.84, 4.575 + i * 0.073);
  B.box('emit', 17.078, 1.025, 4.6, 17.088, 1.04, 6.25); B.box('emit', 17.078, 2.16, 4.6, 17.088, 2.175, 6.25);
  sprig(16.8, 0.88, 5.41, 0.5); B.reset();
  B.box('mirror', 17.075, 1.05, 4.6, 17.09, 2.15, 6.25);
  C(14.85, 4.4, 15.65, 6.25); C(14.85, 6.4, 15.6, 7.1); C(16.5, 4.45, 17.1, 6.36);
  addL({ p: [15.97, H - 0.3, 5.9], room: 'bath', small: true });
  // service room: washer + dryer, utility counter
  B.reset();
  for (const z of [7.6, 8.25]) { B.rbox('ceramicWhite', 14.88, 0, z, 15.5, 0.85, z + 0.6, 0.03); B.cyl('frame', 15.505, 0.42, z + 0.3, 0.2, 0.2, 0.435, 24); B.geo('glass', new THREE.CylinderGeometry(0.19, 0.19, 0.02, 24).rotateZ(Math.PI / 2), 15.51, 0.42, z + 0.3); }
  B.box('cabinet', 16.5, 0, 7.55, 17.07, 0.88, 9.26); B.box('counter', 16.48, 0.88, 7.55, 17.09, 0.92, 9.26);
  B.box('counter', 14.86, 0.87, 7.55, 15.54, 0.905, 8.9); for (const y of [1.4, 1.78]) B.rbox('wood', 14.862, y, 7.55, 15.16, y + 0.035, 8.9, 0.008);   // folding top and shelves over the machines
  towels(14.88, 1.435, 7.62); towels(14.88, 1.435, 7.95, 2); towels(14.88, 1.815, 8.55, 2); B.reset();
  for (const [z, h] of [[8.3, 0.24], [8.42, 0.19], [8.53, 0.27]]) { B.cyl('ceramic', 15.0, 1.435, z, 0.045, 0.05, 1.435 + h, 16); B.cyl('wood2', 15.0, 1.435 + h, z, 0.03, 0.03, 1.455 + h, 12); }
  B.rbox('ceramic', 14.9, 1.815, 7.65, 15.12, 2.02, 8.0, 0.03); B.geo('rug', new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.145, 0.01], [0.172, 0.21], [0.178, 0.225], [0.166, 0.225], [0.16, 0.2], [0.13, 0.02], [0, 0.02]].map(p => new THREE.Vector2(...p)), 36), 15.18, 0.905, 8.66); cloth('bedding', 15.06, 15.3, 8.54, 8.78, 1.13, [0.02, 0.1, 0.02, 0.02], { amp: 0.03, scale: 6, R: 0.03, step: 0.03 });   // laundry basket
  B.box('cabinet', 16.74, 1.45, 7.55, 17.07, 2.25, 9.26); for (const z of [7.97, 8.4, 8.83]) { B.box('frame', 16.736, 1.45, z - 0.002, 16.742, 2.25, z + 0.002); B.box('frame', 16.496, 0.02, z - 0.002, 16.502, 0.88, z + 0.002); }
  C(14.85, 7.55, 15.52, 8.9); C(16.45, 7.55, 17.1, 9.3);
  B.reset(); B.box('led', 15.12, 1.392, 7.6, 15.134, 1.4, 8.85); for (const z of [7.8, 8.2, 8.6]) addL({ p: [15.127, 1.38, z], room: 'service', small: true, strip: true });   // light under the shelf (baked only)
  addL({ p: [15.97, H - 0.3, 8.4], room: 'service', small: true });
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
  B.at(-3.2, 10.3, Math.PI); sofa(2.1, 0.9, { seatKey: 'outdoor', arms: true, cush: 3, look: 2 });
  B.reset();
  B.box('wood', -3.5, 0, 8.75, -1.7, 0.08, 9.6);
  B.box('wood', -3.45, 0.08, 8.8, -1.75, 0.36, 9.55);
  B.at(-2.55, 7.6, 0); armchair('outdoor', 'cushion'); B.at(-1.55, 7.6, 0); armchair('outdoor');
  B.reset();
  C(-5.35, 9.35, -3.15, 10.35); C(-3.55, 8.7, -1.65, 9.65); C(-2.6, 7.55, -0.7, 8.45);
  // round daybed with canopy hood
  B.cyl('wood', 4.8, 0, 9.85, 0.85, 0.8, 0.35, 40); B.cyl('outdoor', 4.8, 0.35, 9.85, 0.8, 0.8, 0.52, 40);
  { const g = new THREE.SphereGeometry(0.88, 32, 16, 0, Math.PI * 1.1, 0, Math.PI / 2); g.scale(1, 1.1, 1); g.rotateY(Math.PI * 0.5);
    const gi = g.clone(); B.geo('wood2', g, 4.8, 0.52, 9.85); gi.scale(0.985, 0.985, 0.985); const ix = gi.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } gi.computeVertexNormals(); B.geo('wood2', gi, 4.8, 0.52, 9.85); }   // inner face
  B.cyl('stone', 5.45, 0, 10.95, 0.25, 0.25, 0.45, 24);
  C(3.9, 8.95, 5.7, 10.75); C(5.2, 10.7, 5.7, 11.2);
  // sun loungers under a parasol
  for (const x of [-2.9, -1.9]) {
    B.reset(); B.rbox('wood', x, 0.2, 11.7, x + 0.7, 0.27, 13.6, 0.02); for (const [lx, lz] of [[0.06, 0.1], [0.64, 0.1], [0.06, 1.8], [0.64, 1.8]]) B.box('wood', x + lx - 0.025, 0, 11.7 + lz - 0.025, x + lx + 0.025, 0.2, 11.7 + lz + 0.025);
    B.rbox('outdoor', x + 0.02, 0.27, 12.36, x + 0.68, 0.37, 13.57, 0.045, 4);
    { const g = new RoundedBoxGeometry(0.66, 0.1, 0.78, 4, 0.045); g.translate(0, 0.05, -0.39); g.rotateX(0.72); B.geo('outdoor', g, x + 0.35, 0.27, 12.4); }        // raised back
    B.at(x + 0.35, 12.0); pillow('cushion', 0, 0.62, -0.02, 0.44, 0.2, 0.12, -0.8); }
  B.reset(); B.cyl('wood', -2.05, 0, 12.65, 0.024, 0.024, 2.62, 12); B.cyl('stone', -2.05, 0, 12.65, 0.26, 0.28, 0.07, 28);
  { const g = new THREE.ConeGeometry(1.5, 0.42, 8, 1, true), gi = g.clone(); const top = g.toNonIndexed(); top.computeVertexNormals(); top.translate(-2.05, 2.42, 12.65); const u = gi.toNonIndexed(), q = u.attributes.position; for (let i = 0; i < q.count; i += 3) { const a = [q.getX(i), q.getY(i), q.getZ(i)]; q.setXYZ(i, q.getX(i + 2), q.getY(i + 2), q.getZ(i + 2)); q.setXYZ(i + 2, ...a); } u.computeVertexNormals(); u.translate(-2.05, 2.41, 12.65); B.geo('outdoor', top); B.geo('outdoor', u);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const c = new THREE.LineCurve3(new THREE.Vector3(-2.05, 2.58, 12.65), new THREE.Vector3(-2.05 + Math.sin(a) * 1.47, 2.2, 12.65 + Math.cos(a) * 1.47)); B.geo('wood', new THREE.TubeGeometry(c, 1, 0.011, 5)); } }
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
  // built-in grill with a domed lid
  B.box('frame', 2.0, 0.93, 14.2, 2.8, 1.02, 14.72); { const g = new THREE.CylinderGeometry(0.25, 0.25, 0.78, 28, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.scale(1, 0.85, 1); B.geo('steelDoor', g, 2.4, 1.02, 14.46); } B.cyl('metal', 2.12, 1.12, 14.17, 0.01, 0.01, 1.121, 6); B.box('metal', 2.12, 1.1, 14.165, 2.68, 1.118, 14.183);
  // the covered loggia is lined: oak slats behind the daybed, travertine over the outdoor kitchen, shelf and wall lights
  for (let z = 8.5; z < 11.35; z += 0.085) B.box('wood', 5.855, 0.02, z, 5.888, 2.6, z + 0.045);
  B.box('frame', 5.885, 0.0, 8.42, 5.889, 2.62, 11.42);
  B.box('stone', 5.87, 0.94, 11.44, 5.8895, 2.62, 14.79); B.box('stone', -0.72, 0, 14.779, 5.865, 2.62, 14.7985);     // the joints show stone, not the dark behind it
  for (let z = 11.44; z < 14.75; z += 0.84) for (const [y0, y1] of [[0.94, 1.76], [1.766, 2.62]]) B.box('stone', 5.866, y0, z, 5.889, y1, Math.min(14.79, z + 0.834));
  for (let x = -0.72; x < 5.85; x += 0.94) for (const [y0, y1] of [[0.0, 0.93], [0.936, 1.76], [1.766, 2.62]]) B.box('stone', x, y0, 14.775, Math.min(5.865, x + 0.934), y1, 14.798);
  B.rbox('wood', 3.0, 1.62, 14.55, 5.1, 1.66, 14.775, 0.01); books(3.15, 1.66, 14.57, 4, 'x'); for (const [x, h] of [[4.0, 0.24], [4.12, 0.3], [4.24, 0.21]]) B.cyl('glassRail', x, 1.66, 14.66, 0.03, 0.035, 1.66 + h, 12);
  B.box('emit', 3.0, 1.612, 14.76, 5.1, 1.62, 14.772); for (const x of [0.35, 1.45]) { B.box('metal', x - 0.05, 1.7, 14.73, x + 0.05, 1.95, 14.775); B.box('emit', x - 0.04, 1.695, 14.735, x + 0.04, 1.7, 14.77); B.box('emit', x - 0.04, 1.95, 14.735, x + 0.04, 1.955, 14.77); }
  sprig(4.75, 1.66, 14.66, 0.7); B.reset();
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
