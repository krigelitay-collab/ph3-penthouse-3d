import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildTower, towerNightMats, FLOOR } from './tower.js';

// ----- Geography: Kfar Azar, Ramat Gan (≈32.064N 34.840E), 22nd floor (≈72 m above street) -----
// Plan north arrow points to the upper-right of the sheet: plan "up" (-z) is rotated 45° from north.
const N = new THREE.Vector2(Math.SQRT1_2, -Math.SQRT1_2), E = new THREE.Vector2(Math.SQRT1_2, Math.SQRT1_2);
export const CENTER = new THREE.Vector2(10, 6);
export function geo(dE, dN) { return new THREE.Vector2(CENTER.x + dE * E.x + dN * N.x, CENTER.y + dE * E.y + dN * N.y); }
export const GROUND = -(21 * 3.27 + 0.45);
export const TWIN = { x1: 29.6, z1: -17.4, x2: 57.9, z2: -1.15 };   // diagonal to B1, as in the sales model's key plan   // 21 typical floors below the 22nd
const LAT = 32.064 * Math.PI / 180;

function seeded(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

function facadeTexture(kind) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d'), e = document.createElement('canvas'); e.width = 256; e.height = 512;
  const ge = e.getContext('2d'); const r = seeded(kind === 'glass' ? 11 : 5);
  g.fillStyle = kind === 'glass' ? '#5d6c78' : '#d9d3c8'; g.fillRect(0, 0, 256, 512);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, 256, 512);
  const rows = 16, cols = kind === 'glass' ? 8 : 6;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const w = 256 / cols, h = 512 / rows;
    if (kind === 'glass') { g.fillStyle = `hsl(205,14%,${30 + r() * 18}%)`; g.fillRect(x * w + 1, y * h + 2, w - 2, h - 4); }
    else { g.fillStyle = `hsl(210,10%,${22 + r() * 22}%)`; g.fillRect(x * w + w * .2, y * h + h * .25, w * .6, h * .55); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x * w, y * h + h * .82, w, h * .06); }
    if (r() < 0.38) { const l = 55 + r() * 25; ge.fillStyle = `hsl(${32 + r() * 14},${70 + r() * 25}%,${l}%)`; kind === 'glass' ? ge.fillRect(x * w + 1, y * h + 2, w - 2, h - 4) : ge.fillRect(x * w + w * .2, y * h + h * .25, w * .6, h * .55); }
  }
  const t = new THREE.CanvasTexture(c), te = new THREE.CanvasTexture(e);
  for (const x of [t, te]) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; }
  return [t, te];
}

function lawnTexture() {
  const s = 512, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); const r = seeded(13);
  g.fillStyle = '#6f7f4e'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 26000; i++) { g.fillStyle = `hsla(${76 + r() * 22},${25 + r() * 20}%,${26 + r() * 18}%,.35)`; g.fillRect(r() * s, r() * s, 1.5, 3 + r() * 3); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `hsla(80,25%,${r() > .5 ? 22 : 40}%,.08)`; g.beginPath(); g.arc(r() * s, r() * s, 20 + r() * 60, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(18, 18);
  return t;
}
function canopyTexture() {
  // irregular crown silhouette built from leaf clumps, lit from above
  const s = 256, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); const r = seeded(31);
  const clumps = []; for (let i = 0; i < 9; i++) { const a = r() * 6.283, d = r() * s * 0.24; clumps.push([s / 2 + Math.cos(a) * d, s * 0.5 + Math.sin(a) * d * 0.85, s * (0.12 + r() * 0.1)]); }
  for (const [cx, cy, R] of clumps) for (let i = 0; i < 260; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * R, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    const l = 18 + r() * 16 + Math.max(0, (cy - y) / R) * 16;
    g.fillStyle = `hsl(${84 + r() * 26},${28 + r() * 18}%,${l}%)`; g.beginPath(); g.ellipse(x, y, 2 + r() * 3.5, 1.5 + r() * 2.5, r() * 3, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function frondTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d');
  g.strokeStyle = '#6b6a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 0); g.stroke();
  for (let y = 500; y > 10; y -= 9) {
    const t = 1 - y / 512, L = 58 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + 6;
    for (const sd of [-1, 1]) { g.strokeStyle = `hsl(${78 + Math.random() * 14},${32 + Math.random() * 14}%,${24 + Math.random() * 12}%)`; g.lineWidth = 5; g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + sd * L * 0.6, y - 6, 64 + sd * L, y + 10); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function groundTexture() {
  const s = 2048, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); const r = seeded(3);
  g.fillStyle = '#8b8a72'; g.fillRect(0, 0, s, s);
  // plots / roofs seen from far away
  for (let i = 0; i < 14000; i++) { const l = 48 + r() * 30; g.fillStyle = `hsla(${28 + r() * 40},${8 + r() * 14}%,${l}%,.55)`; const w = 3 + r() * 14; g.fillRect(r() * s, r() * s, w, w * (0.6 + r() * 0.8)); }
  // gardens and street trees
  for (let i = 0; i < 9000; i++) { g.fillStyle = `hsla(${78 + r() * 35},${22 + r() * 22}%,${20 + r() * 16}%,.8)`; g.beginPath(); g.arc(r() * s, r() * s, 1.5 + r() * 5, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(96,96,98,.75)'; g.lineWidth = 2.2;
  for (let i = 0; i < 70; i++) { g.beginPath(); const y = r() * s; g.moveTo(0, y); g.bezierCurveTo(s * .3, y + (r() - .5) * 160, s * .7, y + (r() - .5) * 160, s, y + (r() - .5) * 120); g.stroke(); g.beginPath(); const x = r() * s; g.moveTo(x, 0); g.bezierCurveTo(x + (r() - .5) * 160, s * .3, x + (r() - .5) * 160, s * .7, x + (r() - .5) * 120, s); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function buildEnvironment(scene, sun) {
  const root = new THREE.Group(); root.name = 'env'; scene.add(root);
  const night = [];  // materials whose emissive follows the night factor

  // --- sky ---
  const sky = new Sky(); sky.scale.setScalar(45000); root.add(sky);
  const su = sky.material.uniforms; su.turbidity.value = 6; su.rayleigh.value = 1.6; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.85;
  // stars
  const sg = new THREE.BufferGeometry(); const sp = []; const rr = seeded(9);
  for (let i = 0; i < 2500; i++) { const th = rr() * 6.283, ph = Math.acos(rr() * 0.95); const R = 20000; sp.push(R * Math.sin(ph) * Math.cos(th), R * Math.cos(ph), R * Math.sin(ph) * Math.sin(th)); }
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  root.add(new THREE.Points(sg, starMat));

  // --- photographic backdrop: 360° aerial panorama of the real surroundings (Ramat Gan / Kfar Azar),
  //     taken at the flat's height. Sky keyed out so the live sky + time of day show through.
  const TL = new THREE.TextureLoader();
  const pano = TL.load('assets/pano_city.webp'); pano.colorSpace = THREE.SRGBColorSpace;
  const plights = TL.load('assets/pano_lights.webp');
  for (const t of [pano, plights]) { t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; }
  const bdU = {
    map: { value: pano }, lights: { value: plights },
    top: { value: 6.33 * Math.PI / 180 }, bot: { value: -45 * Math.PI / 180 },
    N2: { value: N.clone() }, E2: { value: E.clone() },
    tint: { value: new THREE.Color(1, 1, 1) }, haze: { value: new THREE.Color('#c9d3dc') }, hazeK: { value: 0.25 }, night: { value: 0 },
  };
  const backdrop = new THREE.Mesh(new THREE.SphereGeometry(16000, 48, 24), new THREE.ShaderMaterial({
    uniforms: bdU, side: THREE.BackSide, transparent: true, depthWrite: false, toneMapped: false, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map, lights; uniform float top, bot, hazeK, night; uniform vec2 N2, E2; uniform vec3 tint, haze; varying vec3 vW;
      void main(){
        vec3 d = normalize(vW - cameraPosition);
        float el = asin(clamp(d.y, -1.0, 1.0));
        if (el > top || el < bot) discard;
        float az = atan(dot(d.xz, E2), dot(d.xz, N2));
        vec2 uv = vec2(fract(az / 6.2831853 - 0.75), (el - bot) / (top - bot));
        vec4 c = texture2D(map, uv);
        if (c.a < 0.02) discard;
        float k = hazeK * (1.0 - smoothstep(0.0, 0.16, abs(el)));
        vec3 col = mix(c.rgb * tint, haze, k);
        col = col * (1.0 - night * 0.94) + texture2D(lights, uv).r * smoothstep(0.7, 0.98, c.a) * vec3(1.0, 0.72, 0.42) * night * 1.25 + vec3(0.06, 0.035, 0.02) * night * (1.0 - smoothstep(0.0, 0.08, abs(el)));
        gl_FragColor = vec4(col, c.a);
        #include <colorspace_fragment>
      }`,
  }));
  backdrop.renderOrder = -10; backdrop.frustumCulled = false; backdrop.name = 'backdrop'; root.add(backdrop);
  backdrop.onBeforeRender = (r, s, cam) => backdrop.position.copy(cam.position);

  // --- local ground around the two towers (gardens, paths, streets) fading into the photo ---
  const gt = groundTexture(); gt.repeat.set(1.6, 1.6);
  const GC = new THREE.Vector2(30, -4), GR = 105;
  const groundMat = new THREE.MeshStandardMaterial({ map: gt, roughness: 1, color: '#8f907c', transparent: true });
  groundMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvGP = (modelMatrix * vec4(transformed,1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vGP;`).replace('#include <dithering_fragment>', `#include <dithering_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(${(GR * 0.4).toFixed(1)}, ${(GR * 0.92).toFixed(1)}, distance(vGP, vec2(${GC.x.toFixed(1)}, ${GC.y.toFixed(1)})));`);
  };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(GR, 96), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.set(GC.x, GROUND, GC.y); ground.receiveShadow = true; ground.renderOrder = -5; root.add(ground);
  // CAZAR B1 (ours, shaft below the flat) and B2 (twin), after the sales model
  night.push(...towerNightMats());
  {
    // B1 front (+z, terrace side): balcony column on the left, charcoal stripe left of centre, glazed grid, corner balconies right
    const own = buildTower({ x1: -5.7, z1: -1.1, x2: 22.6, z2: 15.15, y0: GROUND, floors: 21, stripe: [['pz', -3.2], ['nz', 2.5], ['px', -4.2]], stacks: [['pz', -10.4, 6.6], ['pz', 12.0, 3.6], ['nx', 4.4, 6.2], ['px', 5.2, 4.2], ['nz', -10.8, 5.2]], crown: false });
    root.add(own);
    // B2: mirror image of B1, to its right (+x) and set back (-z), as in the sales model
    const T2 = TWIN;
    const twin = buildTower({ x1: T2.x1, z1: T2.z1, x2: T2.x2, z2: T2.z2, y0: GROUND, floors: 21, stripe: [['pz', 3.2], ['nz', -2.5], ['nx', -4.2]], stacks: [['pz', 10.4, 6.6], ['pz', -12.0, 3.6], ['px', 4.4, 6.2], ['nx', 5.2, 4.2], ['nz', 10.8, 5.2]], crown: true, mirror: true });
    twin.name = 'twinTower'; root.add(twin);
    // garden podium between the towers: lawn, paths, pool, pergola, palms and trees
    const lawn = new THREE.MeshStandardMaterial({ map: lawnTexture(), roughness: 1 });
    const pave = new THREE.MeshStandardMaterial({ color: '#d8d2c6', roughness: 0.9 });
    const pool = new THREE.MeshStandardMaterial({ color: '#2f4a4c', roughness: 0.04, metalness: 0.35 });   // shallow reflecting pond
    const lav = new THREE.MeshStandardMaterial({ map: lawnTexture(), color: '#b7a6d6', roughness: 1 });
    // soften the outer border of the site into the photo
    const fadeRect = (m, x1, z1, x2, z2, w) => { m.transparent = true; m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvGP = (modelMatrix * vec4(transformed,1.0)).xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGP;').replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float dE = min(min(vGP.x - (${x1.toFixed(1)}), (${x2.toFixed(1)}) - vGP.x), min(vGP.y - (${z1.toFixed(1)}), (${z2.toFixed(1)}) - vGP.y));
        gl_FragColor.a *= smoothstep(0.0, ${w.toFixed(1)}, dE);`); }; };
    const flat = (x1, z1, x2, z2, m, y) => { const g = new THREE.PlaneGeometry(x2 - x1, z2 - z1); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.set((x1 + x2) / 2, GROUND + y, (z1 + z2) / 2); o.receiveShadow = true; root.add(o); return o; };
    const outer = new THREE.MeshStandardMaterial({ map: lawnTexture(), color: '#9a9a86', roughness: 1 });
    fadeRect(outer, -40, -50, 110, 46, 14);
    flat(-40, -50, 110, 46, outer, 0.1).renderOrder = -4;
    flat(-22, -36, 92, 32, pave, 0.15);
    flat(-18, -32, 88, 28, lawn, 0.25);
    flat(22.6, -16, 29.6, 16, pave, 0.3);       // narrow plaza between the towers (7 m, as in the sales model)
    // garden between the towers: reflecting pond with stepping stones, lavender beds, glass entrance pavilion
    flat(38, 10, 42, 22, pool, 0.36);
    { const st = new THREE.BoxGeometry(1.6, 0.12, 0.9); for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(st, pave); o.position.set(40 + (i % 2 ? 0.5 : -0.4), GROUND + 0.4, 10.6 + i * 1.35); root.add(o); } }
    for (const [a, b, c, e] of [[33, 10, 36.5, 17], [44, 9.5, 51, 14], [53, 9.5, 58, 16]]) flat(a, b, c, e, lav, 0.34);
    { const pf = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.7 }), pg = new THREE.MeshPhysicalMaterial({ color: '#b9cdd3', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.45 });
      night.push(pg); pg.emissive = new THREE.Color('#ffd9a8'); pg.userData.nightK = 0.6;
      const b = new THREE.Mesh(new THREE.BoxGeometry(6, 5.2, 6), pg); b.position.set(27.1, GROUND + 2.9, 12); root.add(b);
      const r = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.4, 6.6), pf); r.position.set(27.1, GROUND + 5.7, 12); r.castShadow = true; root.add(r);
      for (let i = 0; i <= 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 5.2, 0.12), pf); m.position.set(24.1 + i * 1.0, GROUND + 2.9, 15); root.add(m); } }
    flat(-12, 18.8, 30, 24, pave, 0.3);         // entrance forecourt
    for (const [a, b] of [[-46, -38], [34, 42]]) { const sm = new THREE.MeshStandardMaterial({ color: '#5d5e62', roughness: 0.95 }); fadeRect(sm, -40, a - 50, 110, b + 50, 22); flat(-40, a, 110, b, sm, 0.2).renderOrder = -3; }   // streets
    // palms
    const trunk = new THREE.CylinderGeometry(0.22, 0.32, 9, 6); trunk.translate(0, 4.5, 0);
    // crown of 14 drooping frond cards
    const fronds = [];
    for (let k = 0; k < 14; k++) {
      const g = new THREE.PlaneGeometry(1.1, 3.6, 1, 6); g.translate(0, 1.8, 0);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, -0.06 * y * y); }   // arch
      g.rotateX(-(0.35 + (k % 3) * 0.35)); g.rotateY(k * 2.4); g.translate(0, 9.0, 0); fronds.push(g);
    }
    const crownG = mergeGeometries(fronds); crownG.computeVertexNormals();
    const tm = new THREE.MeshStandardMaterial({ color: '#8a7357', roughness: 1 }), cm = new THREE.MeshStandardMaterial({ map: frondTexture(), alphaTest: 0.4, roughness: 0.85, side: THREE.DoubleSide });
    const palms = [[-8, 20.5], [2, 21.5], [12, 21.5], [22, 20.5], [50, 19], [60, 19]];   // a few palms on the street front only
    const it = new THREE.InstancedMesh(trunk, tm, palms.length), ic = new THREE.InstancedMesh(crownG, cm, palms.length); const m4 = new THREE.Matrix4(); const rr = seeded(4);
    palms.forEach(([x, z], i) => { const sc = 0.85 + rr() * 0.4; m4.compose(new THREE.Vector3(x, GROUND + 0.3, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rr() * 6), new THREE.Vector3(sc, sc, sc)); it.setMatrixAt(i, m4); ic.setMatrixAt(i, m4); });
    root.add(it, ic);
    // deciduous garden trees (as in the developer's landscape renders): trunk + crossed canopy cards
    { const tg = [];
      const tr = new THREE.CylinderGeometry(0.12, 0.2, 5, 6); tr.translate(0, 2.5, 0);
      for (let k = 0; k < 5; k++) { const g = new THREE.PlaneGeometry(4.6, 5.2); g.translate(0, 2.6, 0); g.rotateX((k % 2 ? 1 : -1) * 0.18); g.rotateY(k * Math.PI / 5); g.translate(0, 3.6, 0); tg.push(g); }
      const cg = mergeGeometries(tg);
      const cmat = new THREE.MeshStandardMaterial({ map: canopyTexture(), alphaTest: 0.45, roughness: 0.9, side: THREE.DoubleSide });
      const spots = []; const rq = seeded(21);
      for (let i = 0; i < 7; i++) spots.push([23.8 + rq() * 1.5, -15 + i * 3.2]);
      for (let i = 0; i < 9; i++) spots.push([62.5 + rq() * 2, -15 + i * 3.0]);
      for (let i = 0; i < 16; i++) spots.push([-14 + i * 6.5, 25 + rq() * 4]);
      for (let i = 0; i < 12; i++) spots.push([-16 + rq() * 4, -30 + i * 4.5]);
      for (let i = 0; i < 12; i++) spots.push([80 + rq() * 5, -30 + i * 4.5]);
      for (let i = 0; i < 18; i++) spots.push([-14 + i * 5.8, -26 - rq() * 5]);
      const ti = new THREE.InstancedMesh(tr, tm, spots.length), tc = new THREE.InstancedMesh(cg, cmat, spots.length);
      spots.forEach(([x, z], i) => { const sc = 0.8 + rq() * 0.5; m4.compose(new THREE.Vector3(x, GROUND + 0.3, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rq() * 6), new THREE.Vector3(sc, sc, sc)); ti.setMatrixAt(i, m4); tc.setMatrixAt(i, m4); });
      tc.castShadow = true; root.add(ti, tc); }
  }

  const cars = [];
  // aircraft on approach to Ben Gurion (blinks at night)
  const plane = new THREE.Group();
  { const m = new THREE.MeshStandardMaterial({ color: '#e9ecef', roughness: .4 }); const f = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 36, 10), m); f.rotation.x = Math.PI / 2; const w = new THREE.Mesh(new THREE.BoxGeometry(34, 0.6, 5), m);
    const l = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3b2f', fog: false })); l.position.set(0, -2, 0); l.userData.blink = true;
    plane.add(f, w, l); root.add(plane); }

  // ----- time of day -----
  const sunDir = new THREE.Vector3();
  const state = { night: 0 };
  function setTime(hour, season = 'summer') {
    const doy = season === 'summer' ? 172 : 355;
    const decl = 23.44 * Math.PI / 180 * Math.sin(2 * Math.PI * (284 + doy) / 365);
    const solar = hour - (season === 'summer' ? 0.72 : -0.28); // Israel daylight-saving vs solar time
    const ha = (solar - 12) * 15 * Math.PI / 180;
    const el = Math.asin(Math.sin(LAT) * Math.sin(decl) + Math.cos(LAT) * Math.cos(decl) * Math.cos(ha));
    let az = Math.acos(Math.min(1, Math.max(-1, (Math.sin(decl) - Math.sin(el) * Math.sin(LAT)) / (Math.cos(el) * Math.cos(LAT)))));
    if (ha > 0) az = 2 * Math.PI - az;  // azimuth from north, clockwise
    const h2 = new THREE.Vector2(Math.sin(az) * E.x + Math.cos(az) * N.x, Math.sin(az) * E.y + Math.cos(az) * N.y);
    sunDir.set(h2.x * Math.cos(el), Math.sin(el), h2.y * Math.cos(el)).normalize();
    su.sunPosition.value.copy(sunDir);
    const elD = el * 180 / Math.PI;
    const nf = THREE.MathUtils.smoothstep(-elD, -2, 9);           // 0 day .. 1 night
    const golden = THREE.MathUtils.smoothstep(elD, -4, 2) * (1 - THREE.MathUtils.smoothstep(elD, 6, 22));
    state.night = nf; state.golden = golden; state.el = elD; state.sunDir = sunDir;
    su.rayleigh.value = 1.2 + golden * 1.8; su.turbidity.value = 5 + golden * 6;
    starMat.opacity = 0;   // no visible stars over a lit metro area
    for (const m of night) m.emissiveIntensity = nf * (m.userData.nightK ?? 1.3);
    bdU.night.value = nf;
    bdU.tint.value.setRGB(1, 1 - golden * 0.16, 1 - golden * 0.32).multiplyScalar(1 - golden * 0.12);
    bdU.haze.value.set(golden > 0.3 ? '#e6c7a8' : '#c9d3dc').lerp(new THREE.Color('#141a28'), nf);
    return state;
  }
  function update(dt, t) {
    for (const c of cars) {
      const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), c.ang);
      const dir = new THREE.Vector2(c.b.x - c.a.x, c.b.y - c.a.y); const len = dir.length(); dir.normalize(); const perp = new THREE.Vector2(dir.y, -dir.x);
      c.st.forEach((s, i) => { s.t = (s.t + c.dir * s.v * dt * 0.05 + 1) % 1; const x = c.a.x + dir.x * len * s.t + perp.x * s.lane, z = c.a.y + dir.y * len * s.t + perp.y * s.lane; m.compose(new THREE.Vector3(x, GROUND + 1.3, z), q, new THREE.Vector3(1, 1, 1)); c.inst.setMatrixAt(i, m); });
      c.inst.instanceMatrix.needsUpdate = true;
    }
    // plane: descending from north-west towards the airport in the south-east, loop 90 s
    const k = (t / 90) % 1; const p0 = geo(-3000, 5200), p1 = geo(5200, -6800);
    plane.position.set(p0.x + (p1.x - p0.x) * k, 520 - k * 420, p0.y + (p1.y - p0.y) * k);
    plane.lookAt(p1.x, 100, p1.y);
    root.traverse(o => { if (o.userData.blink) o.visible = (Math.floor(t * 1.1 + o.id) % 2) === 0 && state.night > 0.3; });
  }
  return { root, setTime, update, state, sunDir, backdrop, twin: TWIN };
}
