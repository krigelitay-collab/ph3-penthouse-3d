import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { H, rooms, roomAt, tour, floors, walls, terraceRoof } from './plan.js';
import { STYLES, RENDER_CAPTIONS } from './styles.js';
import { createMaterials, applyStyle, preload, setNight, setAniso } from './materials.js';
import { buildShell, setMats } from './build.js';
import { buildFurniture } from './furniture.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { buildEnvironment, GROUND, TWIN } from './env.js';
import { buildAbove } from './tower.js';
import { layoutCharts, LM, VOL, FILE_W, FILE_H } from './lightmap.js';
import { bakeDaylight, lightWithDay, dayAt, dayU, setCut } from './daylight.js';

const $ = s => document.querySelector(s);
const qs = new URLSearchParams(location.search);
const isTouch = matchMedia('(pointer: coarse)').matches;
const LOW = isTouch || qs.has('low');
const EYE = 1.62;
const FAST = qs.has('shot') || qs.has('rec');
const REC = qs.has('rec');
const ORBIT_TGT = new THREE.Vector3(8.4, 0, 7.6), ORBIT_POS = new THREE.Vector3(4.2, 27.5, 23.4);
const WIDE = matchMedia('(min-width: 901px)');

// ---------------- renderer ----------------
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW, powerPreference: 'high-performance', preserveDrawingBuffer: qs.has('shot') });
const DPR = [Math.min(devicePixelRatio, LOW ? 2 : 1.75), Math.min(devicePixelRatio, 1.4), 1, 0.85].filter((v, i, a) => !i || v < a[i - 1]);
renderer.setPixelRatio(DPR[0]);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;   // redrawn only when the sun, a door or the furniture moved
const reshadow = () => { renderer.shadowMap.needsUpdate = true; };
setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 60000);
const labelRenderer = new CSS2DRenderer(); labelRenderer.setSize(innerWidth, innerHeight);
labelRenderer.domElement.className = 'labels'; document.body.appendChild(labelRenderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;
const softEnv = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128); [[0, '#b9c8d8'], [0.42, '#e3e6e6'], [0.52, '#cfc6b8'], [1, '#7d7061']].forEach(([a, k]) => gr.addColorStop(a, k)); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return pmrem.fromEquirectangular(t).texture; })();

// lights
const sun = new THREE.DirectionalLight('#fff2df', 3);
sun.castShadow = true;
sun.shadow.mapSize.set(LOW ? 2048 : 4096, LOW ? 2048 : 4096);
const sc = sun.shadow.camera; sc.left = -19; sc.right = 19; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 120;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
scene.add(sun, sun.target); sun.target.position.set(9, 0, 6.5);
const hemi = new THREE.HemisphereLight('#cfe2ff', '#8a7a66', 0.6); scene.add(hemi);
const fill = new THREE.AmbientLight('#ffffff', 0.05); scene.add(fill);

// groups
const groups = { shell: new THREE.Group(), ceiling: new THREE.Group(), roof: new THREE.Group(), building: new THREE.Group(), furn: new THREE.Group() };
for (const g of Object.values(groups)) scene.add(g);

const mats = createMaterials(renderer); setMats(mats);
bakeDaylight(); lightWithDay(mats);
for (const k of ['glass', 'glassRail', 'glassShower']) mats[k].envMap = softEnv;

// ---------------- loading ----------------
const allTex = [...new Set(STYLES.flatMap(s => Object.values(s.m).filter(d => d.tex).map(d => d.tex[0])))];
const bar = $('#loadbar i'), loadTxt = $('#loadtxt');
let loaded = 0;
const startStyle = Math.max(0, STYLES.findIndex(s => s.id === (qs.get('style') || 'japandi')));

const env = buildEnvironment(scene, sun);
const shell = buildShell(mats, groups);
shell.light = layoutCharts([groups.shell, groups.ceiling]);
const furnGroups = { a: new THREE.Group(), b: new THREE.Group() };
groups.furn.add(furnGroups.a, furnGroups.b);
const furnSets = { a: buildFurniture(mats, furnGroups.a, 'a'), b: buildFurniture(mats, furnGroups.b, 'b') };
let furn = furnSets.a; furnGroups.b.visible = false;
groups.roof.add(buildAbove({ x1: -0.3, z1: -0.8, x2: 22.3, z2: 9.7, y: H + 0.6 }));
let colliders = [...shell.colliders, ...furn.colliders];
const wallColliders = shell.colliders;

// interior point lights (warm, no shadows)
const pls = [];
for (let i = 0; i < (LOW ? 8 : 18); i++) { const p = new THREE.PointLight('#ffd6a0', 0, 6.5, 1.6); p.visible = false; scene.add(p); pls.push(p); }
function placeLights() {
  const L = furn.lights.filter(l => !l.strip && (!LOW || !l.small)).slice(0, pls.length);
  pls.forEach((p, i) => { const l = L[i]; p.visible = !!l; if (!l) return; p.position.set(...l.p); p.userData = l; l.dark = THREE.MathUtils.clamp((0.72 - dayAt(l.p[0], l.p[2])) / 0.4, 0, 1);   // by day only the windowless rooms keep their lamps on
    p.distance = l.outdoor ? 7 : 6.5; });
  if (typeof applyTime === 'function' && S) applyTime();
}
// baked light of the current layout (tools/bake_light.mjs)
const lightTex = {}, texLoad = new THREE.TextureLoader();
async function loadLight(l) {
  const v = shell.light.hash;   // files from another version of the model would paint the rooms with the wrong light: better none at all
  lightTex[l] ??= texLoad.loadAsync(`assets/light_${l}.webp?v=${v}`).then(t => { t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; return t; });
  roomLight[l] ??= fetch(`assets/light_${l}.json?v=${v}`).then(r => r.json()).then(j => { if (j.hash !== v) { console.warn('light map is older than the model, run tools/bake_light.mjs'); return null; } return j.rooms; }).catch(() => null);
  const t = await lightTex[l].catch(() => null), r = await roomLight[l]; if (S.layout === l) { dayU.lmMap.value = r && t; eye.rooms = r; applyTime(); }
}
// The eye gets used to a room: a dim one opens it up, a bright one closes it a little. Rooms without a window have their lamps on by day.
const roomLight = {}, eye = { rooms: null, gain: 1, on: 0, exp: 1, lamp: new THREE.Color(), dusk: 0, k: 1, want: 1.75, noir: 0 };
function adapt(dt, inside) {
  const r = inside && dayU.lmMap.value && eye.rooms && roomAt(camera.position.x, camera.position.z), a = r && eye.rooms[r.id]; let gain = 1, on = 0;
  if (a) { on = a[0] < 0.03 ? 1 : 0; const l = c => c.r * 0.3 + c.g * 0.6 + c.b * 0.1, lp = Math.max(eye.dusk, on ? 0.75 : 0.08) * eye.k, A = l(dayU.skyE.value) * 1.32 * a[0] / (a[0] + 0.075) + l(dayU.sunW.value) * a[1] + l(eye.lamp) * lp * a[2]; gain = r.id === 'terrace' ? 1 - 0.36 * THREE.MathUtils.smoothstep(l(dayU.skyE.value), 0.6, 2.4) : THREE.MathUtils.clamp(Math.pow(eye.want / Math.max(A, 0.05), 0.5), 0.85, 1.9 + eye.noir * 0.7); }
  const f = dt < 0 ? 1 : 1 - Math.exp(-dt * 2.4); eye.gain += (gain - eye.gain) * f; eye.on += (on - eye.on) * f;
  // the baked light already holds the broad corner shade, so the live contact shadows are lighter there
  renderer.toneMappingExposure = eye.exp * eye.gain; env.skyLevel(renderer.toneMappingExposure); bloom.threshold = (1.05 + 0.9 * (1 - eye.dusk)) / renderer.toneMappingExposure;   // by day only lamps glow, not the sky around leaves and railings
  if (gtao) gtao.blendIntensity = dayU.lmK.value > 0 ? 0.5 : 0.85; dayU.lampC.value.copy(eye.lamp).multiplyScalar(Math.max(eye.dusk, 0.08 + 0.67 * eye.on) * eye.k);
}
// recessed downlights (emissive discs) in every ceiling zone
const spots = [];
{
  const g = new THREE.CircleGeometry(0.045, 16); g.rotateX(Math.PI / 2);
  const pos = [];
  for (const [x1, z1, x2, z2, m] of floors) {
    if (m === 'deck' || m === 'out') continue;
    for (let x = x1 + 0.6; x < x2 - 0.3; x += 1.25) for (let z = z1 + 0.6; z < z2 - 0.3; z += 1.25) pos.push([x, z]);
  }
  for (let x = -0.3; x < 5.8; x += 1.3) for (let z = 9.0; z < 14.6; z += 1.4) pos.push([x, z]);
  spots.push(...pos);
  const im = new THREE.InstancedMesh(g, mats.emit, pos.length); const m4 = new THREE.Matrix4();
  pos.forEach(([x, z], i) => { m4.makeTranslation(x, H - 0.065, z); im.setMatrixAt(i, m4); });
  groups.ceiling.add(im);
}

// ---------------- mirrors ----------------
// real planar reflections, switched on only for the mirror of the room you are in (or next to)
const MIRROR = { name: 'PlainMirror', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
  vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; void main(){ vUv = textureMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform sampler2D tDiffuse; varying vec4 vUv; void main(){ gl_FragColor = vec4(texture2DProj(tDiffuse, vUv).rgb * vec3(0.93, 0.95, 0.94), 1.0); }' };
const mirrors = [[11.9, 1.7, 6.236, 1.2, 1.1, Math.PI], [17.25, 1.6, -0.47, 0.66, 1.0, 0], [14.73, 1.45, 4.64, 0.36, 0.8, -Math.PI / 2], [17.07, 1.6, 5.425, 1.65, 1.1, -Math.PI / 2]].map(([x, y, z, w, h, rot]) => {
  const m = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: LOW ? 512 : 1280, textureHeight: LOW ? 512 : 1280 * h / w | 0, clipBias: 0.002, multisample: LOW ? 0 : 4, shader: MIRROR });
  const obr = m.onBeforeRender; m.onBeforeRender = (r, sn, cam) => { if (!sn.overrideMaterial) obr.call(m, r, sn, cam); };
  m.position.set(x, y, z); m.rotation.y = rot; m.visible = false; scene.add(m); return m;
});
const _mv = new THREE.Vector3(), _mn = new THREE.Vector3();
function updateMirrors(inside) {
  let best = null, bd = 5.2; if (inside) for (const m of mirrors) {
    _mv.copy(camera.position).sub(m.position); const d = _mv.length(); if (d >= bd) continue;
    if (_mv.dot(m.getWorldDirection(_mn)) < 0.03 || _mv.dot(camera.getWorldDirection(_mn)) > 0.6) continue;   // seen from behind, or behind the viewer
    bd = d; best = m; }
  for (const m of mirrors) m.visible = m === best;
}

// ---------------- post ----------------
// multisampled target: the composer bypasses the canvas' own antialiasing
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: LOW ? 2 : 4 }));
composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
let gtao = null;
if (!LOW) {
  gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
  gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.5, thickness: 1.2, scale: 1.15, samples: 12 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  gtao.blendIntensity = 0.85;
  // the AO pre-pass draws everything as solid polygons: leaf cards would leave a grey box around every plant, and glass would hide the room behind it
  const see = m => m.alphaTest > 0 || m.transparent, ov = gtao.overrideVisibility;
  gtao.overrideVisibility = function () { ov.call(this); this.scene.traverse(o => { if (o.isMesh && (Array.isArray(o.material) ? o.material.some(see) : see(o.material))) o.visible = false; }); };
  composer.addPass(gtao);
}
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.22, 0.5, 0.92);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------------- state ----------------
const S = { layout: 'a', mode: 'orbit', style: startStyle, hour: +(qs.get('t') || 17.3), season: 'summer', timelapse: false, furniture: true, flying: null };
const controls = new OrbitControls(camera, labelRenderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.07; controls.target.set(8.5, 0, 5.5);
controls.maxPolarAngle = 1.38; controls.minDistance = 4; controls.maxDistance = 220;
controls.screenSpacePanning = false;
// leftover damping from the previous view would tilt or turn the next one
const stopInertia = () => { controls._sphericalDelta.set(0, 0, 0); controls._panOffset.set(0, 0, 0); controls._scale = 1; };
const PLAN_FOV = 9;   // the plan is seen through a very long lens, so walls stand straight as on a drawing

// shadow frustum: tight around the flat, or wide over both towers and the grounds
function shadowScope(k) {
  if (S.scope === k) return; S.scope = k; const site = k === 'site';
  Object.assign(sc, site ? { left: -105, right: 105, top: 95, bottom: -95, far: 420 } : { left: -19, right: 19, top: 14, bottom: -14, far: 120 }); sc.updateProjectionMatrix();
  sun.target.position.set(...(site ? [27, -38, -3] : [9, 0, 6.5])); sun.target.updateMatrixWorld();
  sun.shadow.bias = site ? -0.0006 : -0.0004; sun.shadow.normalBias = site ? 0.22 : 0.025;
}
// ---------------- time of day ----------------
function applyTime() {
  const plan = S.mode === 'plan', st = plan ? env.setTime(14.6, 'summer') : env.setTime(S.hour, S.season);   // a drawing keeps one light at every hour
  renderer.shadowMap.needsUpdate = true;
  const d = st.sunDir;
  sun.position.copy(sun.target.position).addScaledVector(d, S.scope === 'site' ? 190 : 60);
  const up = THREE.MathUtils.smoothstep(st.el, -3, 12);
  const warm = new THREE.Color('#ffb070').lerp(new THREE.Color('#fff3e2'), THREE.MathUtils.smoothstep(st.el, 4, 35));
  sun.color.copy(warm); sun.intensity = 3.4 * up;
  sun.castShadow = up > 0.02;
  // indoors the bounce light comes off oak and plaster, not off the sky
  const inn = S.indoor;
  const noir = STYLES[S.style].id === 'noir' ? 1 : 0;   // dark finishes swallow light: the scheme gets more of it
  const nf = st.night, dusk = Math.max(nf, st.twi * 0.75);
  const amb = inn && !(dayU.lmMap.value && !qs.has('nolm'));   // baked rooms do not use this light, so it is set for what is outside the window
  hemi.intensity = (amb ? 0.62 + noir * 0.75 : 0.15) + (amb ? 0.72 + noir * 0.3 : 0.42) * up; hemi.color.set(amb ? (st.night > 0.5 ? '#ffe0b8' : '#fff1de') : st.night > 0.5 ? '#3a4a78' : '#cfe2ff'); if (!amb && st.night < 0.5) hemi.color.lerp(new THREE.Color('#d9a58c'), st.golden * 0.75); hemi.groundColor.set(amb ? '#c9a57c' : '#8a7a66');
  scene.environmentIntensity = 0.12 + (inn ? 0.42 : 0.33) * up;

  eye.exp = (S.scope === 'site' ? 1 - 0.2 * st.day : 1) * THREE.MathUtils.lerp(1.0, inn ? 1.08 : 0.9, nf) + st.golden * (S.scope === 'site' ? 0.14 : 0.08) + (inn ? noir * 0.12 : 0);
  // lamps stay on low while you are inside by day, as in a styled show flat
  setNight(mats, dusk, inn ? 1 : 0);
  for (const k of ['glass', 'glassRail', 'glassShower']) mats[k].envMapIntensity = (inn ? 0.4 : 0.9) * (1 - nf) * (0.3 + 0.7 * up) + 0.03;   // panes mirror the sky, which is dark at night
  dayU.cutCol.value.set('#6b5f53').multiplyScalar(0.12 + 0.88 * st.day);
  if (dayU.lmMap.value) {
    dayU.lmK.value = inn && !qs.has('nolm') ? 1 : 0; const sk = (0.05 + 2.75 * up) * (1 + noir * 0.35), hs = Math.hypot(d.x, d.z) || 1, sunK = 3.4 * up * 2.2;
    dayU.skyE.value.set('#ffffff').lerp(new THREE.Color('#ffd9b0'), st.golden * 0.5).lerp(new THREE.Color('#8fa4d8'), nf).multiplyScalar(sk);
    dayU.sunW.value.copy(warm).multiplyScalar(sunK * Math.max(0, (d.x * -0.766 + d.z * -0.643) / hs) * Math.cos(d.y)); dayU.sunE.value.copy(warm).multiplyScalar(sunK * Math.max(0, (d.x * 0.602 + d.z * 0.799) / hs) * Math.cos(d.y));
    eye.lamp.set(STYLES[S.style].light).lerp(new THREE.Color('#ffffff'), 0.45); dayU.outK.value = 1 - 0.93 * nf; eye.dusk = dusk; eye.k = 3.1 + noir * 1.6; eye.noir = noir; eye.want = 1.75 + noir * 2.9;
  } else dayU.lmK.value = 0;
  adapt(-1, S.mode === 'walk' || S.mode === 'tour');
  dayU.dayK.value = inn ? (1 - nf) * 0.95 : 0;
  pls.forEach(p => p.intensity = p.visible ? dusk * (p.userData.outdoor ? 4.5 : p.userData.small ? 2.6 : 5) * (inn ? 1.25 + noir * 0.55 : 1) + (inn && !p.userData.outdoor ? (1 - dusk) * p.userData.dark * (p.userData.small ? 3 : 2.8) : 0) : 0);
  if (dayU.lmK.value) pls.forEach(p => { p.intensity = 0; });
  scene.fog = scene.fog || new THREE.FogExp2('#c9d6df', 0.00011);
  scene.fog.color.set(nf > 0.5 ? '#1a2133' : '#c9d6df').lerp(new THREE.Color('#dcb489'), nf > 0.5 ? 0 : THREE.MathUtils.smoothstep(st.golden, 0.05, 0.8)).lerp(new THREE.Color('#776e84'), st.twi * 0.7).lerp(new THREE.Color('#0d1220'), nf * 0.6);
  scene.fog.density = 0.00009 + st.golden * 0.00005;
  $('#tval').textContent = fmtHour(S.hour);
  $('#tslider').value = S.hour;
  document.body.dataset.night = nf > 0.55 ? '1' : '0';
  const ap = activePreset(); document.querySelectorAll('#tpre button').forEach(b => { const on = b.dataset.p === ap; if (b.classList.contains('on') !== on) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } });
}
// sunrise and sunset follow the real height of the sun in each season
const presetHour = p => p === 'rise' ? env.hourAt(5, false, S.season) : p === 'set' ? env.hourAt(3.2, true, S.season) : p === 'noon' ? 12.5 : 21.8;
const activePreset = () => ['rise', 'noon', 'set', 'night'].find(p => Math.abs(presetHour(p) - S.hour) < 0.06);
const fmtHour = h => { const hh = Math.floor(h), mm = Math.round((h - hh) * 60); return `${String(hh).padStart(2, '0')}:${String(mm === 60 ? 0 : mm).padStart(2, '0')}`; };

// ---------------- styles UI ----------------
function renderStyleCards() {
  $('#styles').innerHTML = STYLES.map((s, i) => `
    <button class="card${i === S.style ? ' on' : ''}" data-i="${i}" aria-pressed="${i === S.style}">
      <img alt="" src="assets/renders/${s.renders[0]}.jpg">
      <span class="cn">${s.name}</span><span class="ce">${s.en}</span>
      <span class="sw">${s.palette.map(c => `<i style="background:${c}"></i>`).join('')}</span>
    </button>`).join('');
}
async function setStyle(i, animate = true) {
  S.style = i; const s = STYLES[i];
  document.documentElement.style.setProperty('--accent', s.accent);
  if (animate) {
    const w = $('#wipe'); w.querySelector('img').src = `assets/renders/${s.renders[0]}.jpg`; w.querySelector('b').textContent = s.name; w.querySelector('small').textContent = s.tagline;
    w.classList.remove('go'); void w.offsetWidth; w.classList.add('go');
    await new Promise(r => setTimeout(r, 650));
  }
  await applyStyle(mats, s);
  for (const [k, g] of Object.entries(furn.variants)) g.visible = k === s.lamp;
  for (const set of Object.values(furnSets)) if (set !== furn) for (const g of Object.values(set.variants)) g.visible = false;
  pls.forEach(p => p.color.set(s.light));
  renderStyleCards(); renderMood(); reshadow();
}
function renderMood() {
  const s = STYLES[S.style];
  $('#mood .mt').textContent = `${s.name} · ${s.en}`;
  $('#mood .md').textContent = s.tagline;
  $('#mood .gal').innerHTML = s.renders.map((r, i) => `<figure><img alt="${RENDER_CAPTIONS[i]} בסגנון ${s.name}" src="assets/renders/${r}.jpg" loading="lazy"><figcaption>${RENDER_CAPTIONS[i]}</figcaption></figure>`).join('');
  $('#mood .pins').innerHTML = s.pins.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join('');
  $('#mood .pal').innerHTML = s.palette.map(c => `<i style="background:${c}" title="${c}"></i>`).join('');
}

// ---------------- labels (plan view) ----------------
const labels = [];
const NAMES_B = { living: 'סלון ופינת אוכל', dining: 'פינת מוזיקה וקריאה', bed1: 'חדר עבודה', bed2: 'חדר אירוח', mamad: 'ממ״ד / חדר משפחה' };
const nameOf = r => (S.layout === 'b' && NAMES_B[r.id]) || r.name;
const SAY_B = { dining: 'פינה מזוגגת לפסנתר כנף ולכורסת קריאה', living: 'סלון שפונה למערב ושולחן לעשרה סועדים לאורך החלונות', bed1: 'חדר עבודה עם ספה, 2.86 × 3.00', bed2: 'חדר אירוח עם מיטה זוגית, 3.15 × 3.75', bed3: 'חדר שינה עם מיטה זוגית, 3.10 × 2.88', mamad: 'ממ״ד שמשמש כחדר משפחה, 3.30 × 2.70' };
// OrbitControls captures the pointer on pointerdown, which would retarget the click away from an HTML tag: keep it from seeing the press
const clickable = (el, fn) => { el.addEventListener('pointerdown', e => e.stopPropagation()); el.addEventListener('click', e => { e.stopPropagation(); fn(); }); };
const TWO = { powder: 'שירותי\nאורחים', service: 'חדר\nשירות' };
const SHORT_B = { living: 'סלון ואוכל', dining: 'מוזיקה', bed1: 'עבודה', bed2: 'אירוח' };
const SHORT = { mamad: 'ממ״ד', powder: 'שירותים', bath: 'רחצה', service: 'שירות', entry: 'כניסה', shower: 'מקלחת', core: 'ליבה ושכנים', bed1: 'חדר 1', bed2: 'חדר 2', bed3: 'חדר 3', master: 'הורים', laundry: 'מרפסת שירות' };
// Hebrew text with measurements inside: keep each measurement left-to-right within the right-to-left line
const bidi = t => t.replace(/[\d.]+(\s*×\s*[\d.]+)?/g, m => `<bdi dir="ltr">${m}</bdi>`);
for (const r of rooms) {
  const shared = r.id === 'core' || r.id === 'lobby';   // not part of the flat: a caption, not a button
  const el = document.createElement(shared ? 'div' : 'button'); el.className = shared ? 'rl info' : 'rl'; if (!shared) el.setAttribute('aria-label', `כניסה אל ${r.name}`);
  el.innerHTML = `<b data-full="${TWO[r.id] || r.name}" data-short="${SHORT[r.id] || r.name}">${WIDE.matches ? TWO[r.id] || r.name : SHORT[r.id] || r.name}</b>${r.area ? `<span>${r.area} מ״ר</span>` : ''}${r.dims && r.id !== 'dining' && (r.area == null || r.area >= 6) ? r.dims.split(r.id === 'master' ? ' · ' : '\n').map(t => `<small>${bidi(t)}</small>`).join('') : ''}`;
  if (r.area && r.area < 6) el.classList.add('sm');
  if (!shared) clickable(el, () => enterWalk(r.label[0], r.label[1]));
  const o = new CSS2DObject(el); o.position.set(r.label[0], 0.3, r.label[1]); o.visible = false; scene.add(o); labels.push(o);
}

// composed viewpoints inside a larger room
const SPOTS = { table: { name: 'פינת אוכל', room: 'living', x: 3.05, z: 4.75, yaw: 0.98, pitch: -0.12, only: 'b' },  loggia: { name: 'מרפסת מקורה', room: 'terrace', x: -0.45, z: 9.15, yaw: -2.42, pitch: -0.1 }, closets: { name: 'מעבר ארונות', room: 'master', x: 21.2, z: 2.35, yaw: 1.6, pitch: -0.1 } };
const spotAt = (x, z) => x > terraceRoof[0] + 0.6 && x < terraceRoof[2] && z > terraceRoof[1] && z < terraceRoof[3] ? SPOTS.loggia : x > 15.88 && x < 18.5 && z > 1.7 && z < 3.25 ? SPOTS.closets : null;
// ---------------- room list (panel) ----------------
function renameRooms() {
  labels.forEach((o, i) => { const r = rooms[i], b = o.element.querySelector('b'), sh = (S.layout === 'b' && SHORT_B[r.id]) || SHORT[r.id] || nameOf(r); const full = TWO[r.id] || nameOf(r); b.dataset.full = full; b.dataset.short = sh; b.textContent = WIDE.matches ? full : sh; });
  document.querySelectorAll('#rooms button').forEach(b => { const v = b.dataset.v && SPOTS[b.dataset.v]; if (v) b.hidden = !!v.only && v.only !== S.layout; else b.textContent = nameOf(rooms.find(r => r.id === b.dataset.r)); }); lastRoom = null;
  if (S.mode === 'tour') tourCard();
}
$('#rooms').innerHTML = rooms.filter(r => !['lobby', 'core', 'laundry', 'corridor'].includes(r.id)).map(r => `<button class="chip" data-r="${r.id}">${r.name}</button>` + Object.entries(SPOTS).filter(([, v]) => v.room === r.id).map(([k, v]) => `<button class="chip" data-r="${r.id}" data-v="${k}"${v.only && v.only !== 'a' ? ' hidden' : ''}>${v.name}</button>`).join('')).join('');
$('#rooms').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const r = rooms.find(r => r.id === b.dataset.r); if (b.dataset.v) { const v = SPOTS[b.dataset.v]; enterWalk(v.x, v.z, v.yaw, v.pitch); } else enterWalk(r.label[0], r.label[1]); });

// ---------------- modes ----------------
const look = { yaw: 0, pitch: 0 };
const player = new THREE.Vector3(10.05, 0, 5.8);
const vel = new THREE.Vector3();
const keys = {};
// from outside the 3D neighbourhood stands in for the photo's blurry foreground; from inside the photo is all you see
let cityOn = true;
function showCity(v) { cityOn = v; env.city.visible = env.streets.visible = v; env.low.value = v ? 1 : 0; }
function setMode(m) {
  if (S.mode === 'tour' && m !== 'tour') stopTour();
  stopInertia(); S.flat = null; const was = S.mode;
  if (S.mode === 'plan' && camera.fov < 49) {   // back to a normal lens at the same picture size
    camera.position.y = controls.target.y + (camera.position.y - controls.target.y) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(25)); camera.fov = 50; camera.updateProjectionMatrix();
  }
  S.mode = m;
  document.body.dataset.mode = m;
  document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  const inside = m === 'walk' || m === 'tour';
  // ceilings stay hidden while the camera dives in; they are switched on once it is below the ceiling (see frame())
  if (!inside) { groups.ceiling.visible = false; groups.roof.visible = false; }
  labels.forEach(l => l.visible = m === 'plan');
  // the plan is drawn on plain paper; the 3D neighbourhood replaces the photo's blurry foreground from outside only
  env.towers.visible = env.site.visible = env.backdrop.visible = env.plane.visible = m !== 'plan'; paper.visible = hatch.visible = m === 'plan'; hatch.visible = !inside; caps.visible = m === 'plan';
  setCut(m === 'orbit', mats, [groups.shell, groups.furn], gtao);
  showCity(m === 'towers' || m === 'orbit' || (inside && was !== 'plan' && !(was === 'walk' || was === 'tour')));
  shadowScope(m === 'towers' ? 'site' : 'flat'); S.indoor = inside; applyTime();
  floorPick.visible = m === 'towers'; if (m !== 'towers') labelRenderer.domElement.style.cursor = '';
  controls.enabled = m === 'orbit' || m === 'plan' || m === 'towers';
  controls.maxDistance = m === 'towers' ? 420 : m === 'plan' ? 460 : 220; controls.minDistance = m === 'plan' ? 45 : 4;
  // the plan pans and zooms but never turns
  if (m === 'plan') $('#nrot').setAttribute('transform', `rotate(${planTurned() ? -45 : 45} 30 30)`);
  controls.enableRotate = m !== 'plan'; controls.mouseButtons.LEFT = m === 'plan' ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE; controls.touches.ONE = m === 'plan' ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
  dimLines.visible = m === 'plan'; dimLines.children.forEach(o => { if (o.isCSS2DObject) o.visible = m === 'plan'; });
  controls.maxPolarAngle = m === 'towers' ? 1.5 : 1.38;
  if (m !== 'walk' && document.pointerLockElement) document.exitPointerLock();
  shell.doors.forEach(d => d.target = inside ? 0 : 1);
  if (WIDE.matches) document.body.classList.toggle('panel-closed', inside); else if (inside || m === 'plan') document.body.classList.add('panel-closed');
}
// mid (optional): bezier control point. Used to dive into a room from straight above so the
// camera never passes through a wall, the ceiling or the roof.
function flyTo(pos, target, dur = 1.6, done, mid = null) {
  if (FAST) dur = 0.01;
  S.flying = { t: 0, dur, p0: camera.position.clone(), p1: pos.clone(), q0: camera.quaternion.clone(), t1: target.clone(), done, c0: controls.target.clone(), mid };
}
const isInside = () => (S.mode === 'walk' || S.mode === 'tour') && camera.position.y < H - 0.1 && !!roomAt(camera.position.x, camera.position.z);
// a short fade to black for moves inside the flat (minimap jumps, layout switch)
function fadeMove(fn) {
  if (FAST) { fn(); return; }
  const f = $('#fade'); f.classList.add('on');
  setTimeout(() => { fn(); requestAnimationFrame(() => f.classList.remove('on')); }, 300);
}
// nearest walkable point (not inside furniture, not in a wall)
function freeSpot(x, z) {
  const ok = (px, pz) => { if (!roomAt(px, pz)) return false; for (const [x1, z1, x2, z2] of colliders) if (px > x1 - 0.3 && px < x2 + 0.3 && pz > z1 - 0.3 && pz < z2 + 0.3) return false; return true; };
  if (ok(x, z)) return [x, z];
  for (let r = 0.1; r < 2.5; r += 0.1) for (let a = 0; a < 6.283; a += 0.3) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (ok(px, pz)) return [px, pz]; }
  return [x, z];
}
// enter a point of the flat: dive from above when outside, fade when already inside
function goInside(x, z, yaw, pitch, done, cut = false) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
  const p1 = new THREE.Vector3(x, EYE, z), tgt = p1.clone().add(new THREE.Vector3(0, 0, -1).applyQuaternion(q));
  if (cut) { S.flying = null; camera.position.copy(p1); camera.quaternion.copy(q); camera.fov = lensFor(areaOf(roomAt(x, z))); camera.updateProjectionMatrix(); done && done(); return; }
  if (isInside()) { fadeMove(() => { camera.position.copy(p1); camera.quaternion.copy(q); done && done(); }); return; }
  const top = Math.max(camera.position.y, H + 6);
  flyTo(p1, tgt, 2.0, done, new THREE.Vector3(x, top, z));
}
// Lens shift, as on an architect's camera: a small tilt moves the picture instead of leaning the walls, and outside the
// panel the subject sits in the middle of the free part of the screen. The true camera is put back after the frame.
const _trueQ = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'); let _shift = 0;
function shiftLens(inside) {
  _trueQ.copy(camera.quaternion); let sy = 0;
  if (inside && !REC && camera.position.y < H) { _e.setFromQuaternion(camera.quaternion, 'YXZ'); const k = THREE.MathUtils.clamp(_e.x, -0.3, 0.3); sy = Math.tan(k); _e.x -= k; _e.z = 0; camera.quaternion.setFromEuler(_e); }
  const want = !REC && WIDE.matches && (S.mode === 'orbit' || S.mode === 'towers') && !document.body.classList.contains('panel-closed') ? 318 / innerWidth : 0;
  _shift = FAST ? want : _shift + (want - _shift) * 0.08; if (Math.abs(_shift - want) < 1e-4) _shift = want;
  camera.updateProjectionMatrix(); const P = camera.projectionMatrix.elements; P[8] -= _shift; P[9] += sy * P[5]; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
// natural lens; a portrait phone needs a taller field of view to see as much of the room
const lensFor = a => innerWidth < innerHeight ? 76 : a < 7.5 ? 66 : a < 14 ? 60 : 55;
function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
// a phone held upright looks along the flat, so its long side fills the tall screen
const orbitPose = () => { if (innerWidth >= innerHeight) return [ORBIT_POS.clone(), ORBIT_TGT.clone()]; const t = new THREE.Vector3(7.6, 0, 7.4), a = innerWidth / innerHeight; return [t.clone().add(new THREE.Vector3(-0.56, 0.83, 0.06).normalize().multiplyScalar(26.5 / Math.min(1, a) * 0.92)), t]; };
function toOrbit() {
  const wasIn = isInside();
  setMode('orbit');
  // leave through the ceiling: rise straight up first
  flyTo(...orbitPose(), 2.0, null, wasIn ? new THREE.Vector3(camera.position.x, H + 10, camera.position.z) : null);
}
// both CAZAR towers side by side, framed from the street (front, +z side)
const TOWERS_TGT = new THREE.Vector3((-5.7 + TWIN.x2) / 2, -26, ((-1.1 + 15.15) / 2 + (TWIN.z1 + TWIN.z2) / 2) / 2);
function towersPose() {
  const a = innerWidth / innerHeight, dist = a < 1 ? 190 / Math.max(0.5, a) * 0.62 : 139;
  return TOWERS_TGT.clone().add(new THREE.Vector3(0.3, 0.2, 0.93).normalize().multiplyScalar(dist));
}
function toTowers(dur = 2.6) {
  const wasIn = isInside();
  setMode('towers');
  flyTo(towersPose(), TOWERS_TGT.clone(), dur, null, wasIn ? new THREE.Vector3(camera.position.x, H + 12, camera.position.z) : null);
}
// floor 22 of B1, highlighted in the two-towers view: click it (or its tag) to go into the floor
const floorPick = new THREE.Group(); floorPick.name = 'floorPick';
{ const x1 = -5.95, x2 = 22.85, z1 = -1.35, z2 = 15.4, y1 = -0.5, y2 = H + 0.75;
  const g = new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1); g.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  const band = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#f0a840', transparent: true, opacity: 0.3, depthWrite: false, fog: false, toneMapped: false }));
  band.renderOrder = 5; band.name = 'floorBand';
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: '#ffe0ad', transparent: true, opacity: 0.95, fog: false }));
  floorPick.add(band, edge);
  // solid gold bands on the slab edges, readable by day from 130 m
  const gm = new THREE.MeshBasicMaterial({ color: '#f2a23a', fog: false, toneMapped: false });
  for (const y of [y1, y2]) for (const [a, b, c, d] of [[x1, z1, x2, z1 + 0.6], [x1, z2 - 0.6, x2, z2], [x1, z1, x1 + 0.6, z2], [x2 - 0.6, z1, x2, z2]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(c - a, 0.6, d - b), gm); m.position.set((a + c) / 2, y, (b + d) / 2); floorPick.add(m);
  }
  const el = document.createElement('button'); el.className = 'floortag'; el.type = 'button';
  el.innerHTML = '<b>PH3 · קומה 22</b><span>לחצו כדי להיכנס לקומה</span>';
  clickable(el, () => enterFloor());
  const top = new THREE.Box3().setFromObject(groups.roof).max.y + 2.2, tag = new CSS2DObject(el); tag.position.set(8.4, top, z2); floorPick.add(tag);
  floorPick.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, top - y2, 0.16).translate(8.4, (top + y2) / 2, z2 + 0.1), gm));
  floorPick.userData = { band, edge, tag };
  floorPick.visible = false; scene.add(floorPick);
}
function enterFloor() { if (S.mode === 'towers' && !S.flying) toOrbit(); }
{ const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
  const hit = e => { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObject(floorPick.userData.band, false).length > 0; };
  labelRenderer.domElement.addEventListener('pointerdown', e => { down = S.mode === 'towers' ? { x: e.clientX, y: e.clientY } : null; });
  labelRenderer.domElement.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && hit(e)) enterFloor(); down = null; });
  labelRenderer.domElement.addEventListener('pointermove', e => { if (S.mode !== 'towers' || e.buttons) return; const h = hit(e); floorPick.userData.hover = h; labelRenderer.domElement.style.cursor = h ? 'pointer' : ''; });
}
// plan backdrop and the hatch that marks everything on floor 22 that is not part of the flat
const paper = new THREE.Mesh(new THREE.CircleGeometry(160, 48).rotateX(-Math.PI / 2).translate(8, -0.6, 6), new THREE.MeshStandardMaterial({ color: '#cfc7b9', roughness: 1 })); paper.receiveShadow = true; paper.visible = false; scene.add(paper);
const hatch = new THREE.Group(); scene.add(hatch);
{ const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(92,84,74,.3)'; g.lineWidth = 3; for (let i = -128; i < 256; i += 32) { g.beginPath(); g.moveTo(i, 128); g.lineTo(i + 128, 0); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const hm = new THREE.MeshStandardMaterial({ map: t, roughness: 1 });
  for (const [x1, z1, x2, z2] of [[6.1, 8.45, 14.6, 15.1], [14.6, 11.65, 22.25, 15.1]]) { const p = new THREE.PlaneGeometry(x2 - x1, z2 - z1); p.rotateX(-Math.PI / 2); p.translate((x1 + x2) / 2, 1.115, (z1 + z2) / 2); const a = p.attributes; for (let i = 0; i < 4; i++) a.uv.setXY(i, a.position.getX(i) / 1.6, a.position.getZ(i) / 1.6); const o = new THREE.Mesh(p, hm); o.receiveShadow = true; hatch.add(o); } }
// open plan view: every cut wall gets a dark cap, as on an architect's section; the neighbouring roof is gravel
const caps = new THREE.Group(); scene.add(caps);
{ const g = []; for (const [x1, z1, x2, z2, th, kind] of walls) { if (kind === 'low') continue; const hor = Math.abs(z1 - z2) < 1e-6; g.push(new THREE.BoxGeometry(hor ? Math.abs(x2 - x1) : th, 0.02, hor ? th : Math.abs(z2 - z1)).translate((x1 + x2) / 2, H + 0.008, (z1 + z2) / 2)); }
  caps.add(new THREE.Mesh(mergeGeometries(g), new THREE.MeshStandardMaterial({ color: '#6f665b', roughness: 1 })));
  const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.fillStyle = '#b9b1a4'; q.fillRect(0, 0, 256, 256); let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5200; i++) { q.fillStyle = `hsla(34,${6 + r() * 12}%,${48 + r() * 36}%,.7)`; q.beginPath(); q.arc(r() * 256, r() * 256, 1 + r() * 2.2, 0, 7); q.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const gm = new THREE.MeshStandardMaterial({ map: t, roughness: 1 });
  for (const [x1, z1, x2, z2] of [[-5.45, -0.85, -0.27, 6.8], [-0.27, -0.85, 2.92, 1.38]]) { const p = new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-Math.PI / 2).translate((x1 + x2) / 2, -0.35, (z1 + z2) / 2), a = p.attributes; for (let i = 0; i < 4; i++) a.uv.setXY(i, a.position.getX(i) / 2.4, a.position.getZ(i) / 2.4); const o = new THREE.Mesh(p, gm); o.receiveShadow = true; scene.add(o); } }
// dimension chains, with the figures printed on the sales plan
const dimLines = new THREE.Group(); scene.add(dimLines);
{ const y = H + 0.72, bars = [], bar = (x1, z1, x2, z2) => bars.push(new THREE.BoxGeometry(Math.max(0.035, x2 - x1), 0.01, Math.max(0.035, z2 - z1)).translate((x1 + x2) / 2, y, (z1 + z2) / 2));
  const chain = (axis, c, parts) => { for (const [a, b, t] of parts) {
    if (axis === 'x') { bar(a, c, b, c); for (const e of [a, b]) bar(e, c - 0.16, e, c + 0.16); } else { bar(c, a, c, b); for (const e of [a, b]) bar(c - 0.16, e, c + 0.16, e); }
    const el = document.createElement('div'); el.className = 'dim'; el.textContent = t; const o = new CSS2DObject(el); o.position.set(axis === 'x' ? (a + b) / 2 : c, y, axis === 'x' ? c : (a + b) / 2); dimLines.add(o); } };
  chain('x', -1.35, [[3.2, 9.51, '6.31'], [9.63, 12.49, '2.86'], [12.61, 15.76, '3.15'], [15.88, 18.82, '2.94'], [18.94, 22.09, '3.15']]);
  chain('z', 22.95, [[-0.5, 3.25, '3.75'], [3.37, 6.25, '2.88'], [6.54, 9.24, '2.70']]);
  chain('z', -0.85, [[1.64, 8.13, '6.49']]); chain('x', 8.85, [[0, 7.98, '7.98']]);
  chain('x', 15.65, [[-5.46, 5.99, '11.45']]); chain('z', -6.15, [[6.9, 14.9, '8.00']]);   // the terrace, measured on the model
  dimLines.add(new THREE.Mesh(mergeGeometries(bars), new THREE.MeshBasicMaterial({ color: '#4a4238', fog: false, toneMapped: false }))); dimLines.visible = false; }
// a narrow portrait screen turns the plan a quarter: the flat's long side runs down the phone
const planTurned = () => !WIDE.matches && innerHeight > innerWidth;
function planPose(fov = 50) {
  // fit the whole floor (28 m wide) on screen, also on a narrow portrait phone
  const a = innerWidth / innerHeight, t = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  if (planTurned()) { const h = Math.max(10.6 / (t * a), 18.6 / t); return [new THREE.Vector3(7.3, h, 7), new THREE.Vector3(7.35, 0, 7)]; }
  const cx = WIDE.matches ? 5.2 : 8.4, h = WIDE.matches ? Math.max(13.2 / t, 21.5 / (t * a)) : Math.max(9.6 / t, 15.5 / (t * a));
  const cz = WIDE.matches ? 6.05 : 6.7; return [new THREE.Vector3(cx, h, cz + 0.05), new THREE.Vector3(cx, 0, cz)];
}
function toPlan() {
  const wasIn = isInside();
  setMode('plan');
  const [p, t] = planPose();
  // arrive with a normal lens, then flatten into a drawing: the lens gets longer while the picture size stays put
  const flat = () => { S.flat = { t: 0 }; };
  if (wasIn) { flyTo(p, t, 1.8, flat, new THREE.Vector3(camera.position.x, 24, camera.position.z)); return; }
  flyTo(p, t, 1.6, flat);
}
function flatten(dt) {
  const F = S.flat; F.t = Math.min(1, F.t + dt / (FAST ? 0.01 : 0.7)); const e = ease(F.t);
  camera.fov = THREE.MathUtils.lerp(50, PLAN_FOV, e); camera.near = 1 + 9 * e; camera.updateProjectionMatrix();
  const [p, t] = planPose(camera.fov); camera.position.copy(p); controls.target.copy(t); stopInertia(); controls.update(); if (F.t >= 1) S.flat = null;
}
// plan labels: hide the ones that would overlap a larger room's label
let lblT = 0;
function declutterLabels() {
  labels.forEach(o => { o.element.classList.remove('mini'); o.element.style.marginTop = ''; });
  const items = labels.map((o, i) => ({ el: o.element, r: rooms[i], b: o.element.getBoundingClientRect() })).filter(x => x.b.width);
  items.sort((p, q) => (q.r.area ?? 0.5) - (p.r.area ?? 0.5));
  const kept = [], over = b => kept.some(k => b.left < k.right - 2 && b.right > k.left + 2 && b.top < k.bottom - 2 && b.bottom > k.top + 2);
  for (const it of items) {
    // a crowded label first shrinks to its name only, and hides only if even that collides
    if (over(it.b)) { it.el.classList.add('mini'); it.b = it.el.getBoundingClientRect(); }
    // then it slides a little up or down inside its own room
    for (const dy of [15, -15, 28, -28]) { if (!over(it.b)) break; it.el.style.marginTop = dy + 'px'; it.b = it.el.getBoundingClientRect(); }
    const hit = over(it.b);
    it.el.style.visibility = hit ? 'hidden' : ''; if (!hit) kept.push(it.b);
  }
}
// ---------------- camera director ----------------
// One composed view per room and layout: [x, z, yaw, pitch], standing where a photographer would (by the door, facing the
// window). Used for the plan labels, the room list and the tour.
const VIEWS = {
  living: [7.6, 6.9, 1.42, -0.06], dining: [5.0, 4.12, 0.98, -0.1], kitchen: [8.9, 3.3, 1.02, -0.08], entry: [11.6, 5.5, 1.25, -0.08],
  bed1: [12, 2.86, 0.55, -0.14], bed2: [15.2, 2.88, 0.34, -0.14], bed3: [19.42, 3.8, -1.95, -0.16], mamad: [18.4, 6.95, -2.0, -0.16], master: [19.22, 2.4, -0.58, -0.14], closets: [21.2, 2.35, 1.6, -0.1],
  shower: [17.45, 1.3, 0.22, -0.16], bath: [16.3, 7.1, 0.1, -0.12], powder: [13.7, 6.0, -0.5, -0.36], service: [16.25, 9.02, 0.8, -0.34],
};
const VIEWS_B = { living: [7.72, 4.5, 1.95, -0.08], dining: [5.5, 3.9, 1.2, -0.1], bed2: [15.2, 2.88, 0.36, -0.14], bed3: [19.86, 5.9, -0.72, -0.14], mamad: [18.3, 6.92, -2.2, -0.14] };
const roomViews = {};
function applyViews() {
  for (const [id, [x, z, yaw, pitch]] of Object.entries(S.layout === 'b' ? { ...VIEWS, ...VIEWS_B } : VIEWS)) roomViews[id] = { x, z, yaw, pitch };
  for (const s of tour) { const v = roomViews[s.view || s.room]; if (!v) continue;
    s.p = [v.x, v.z]; s.t = [v.x - Math.sin(v.yaw) * 3, v.z - Math.cos(v.yaw) * 3]; s.y = EYE + 3 * Math.tan(v.pitch); }
}
// the direction with the longest clear line of sight from (x, z): no facing a wardrobe at 30 cm
function openYaw(x, z) {
  const home = roomAt(x, z);
  const blocked = (px, pz) => { const r = roomAt(px, pz); if (!r || (home && r.id !== home.id)) return true; for (const [x1, z1, x2, z2] of colliders) if (px > x1 && px < x2 && pz > z1 && pz < z2) return true; return false; };
  let best = 0, bestD = -1;
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2, fx = -Math.sin(a), fz = -Math.cos(a); let d = 0;
    while (d < 9 && !blocked(x + fx * (d + 0.1), z + fz * (d + 0.1))) d += 0.1;
    // a window or glazing at the end of the ray counts extra (the view is the point of the flat)
    if (d > bestD + 0.05) { bestD = d; best = a; }
  }
  return best;
}
// small rooms are framed looking slightly down, so the floor and the furniture fill the picture
const areaOf = r => r ? r.rects.reduce((s, q) => s + (q[2] - q[0]) * (q[3] - q[1]), 0) : 99;
const tallScreen = () => innerWidth < innerHeight;   // a portrait phone would show mostly ceiling: tilt down
const pitchFor = r => (tallScreen() ? -0.12 : 0) + pitchBase(r);
const pitchBase = r => r && r.id !== 'master' && areaOf(r) < 14 ? -0.2 : r && r.id === 'terrace' ? -0.04 : -0.1;
function enterWalk(x = 10.05, z = 5.6, yaw = null, tilt = null) {
  const spot = yaw === null && spotAt(x, z); if (spot) { x = spot.x; z = spot.z; yaw = spot.yaw; tilt = spot.pitch; }
  [x, z] = freeSpot(x, z);
  if (yaw === null) {
    // a room picked from the plan: stand where the tour stands for that room (a composed view), else look along the longest open line
    const r = roomAt(x, z), v = r && roomViews[r.id], st = r && tour.find(s => s.room === r.id);
    if (v) { x = v.x; z = v.z; yaw = v.yaw; }
    else if (st) { [x, z] = st.p; yaw = Math.atan2(-(st.t[0] - x), -(st.t[1] - z)); } else yaw = openYaw(x, z);
  }
  const pr = roomAt(x, z), pv = pr && roomViews[pr.id], pitch = tilt !== null ? tilt : pv && pv.pitch && pv.x === x && pv.z === z ? pv.pitch : pitchFor(pr);
  const hint = () => { if (S.hinted) return; S.hinted = true; $('#walkhint').classList.add('show'); setTimeout(() => $('#walkhint').classList.remove('show'), 6000); };
  const place = () => { player.set(x, 0, z); vel.set(0, 0, 0); look.yaw = yaw; look.pitch = pitch; };
  if (S.mode === 'plan') { fadeMove(() => { setMode('walk'); place(); goInside(x, z, yaw, pitch, hint, true); }); return; }   // from the drawing straight into the room
  goInside(x, z, yaw, pitch, hint);
  setMode('walk'); place();
}

// pointer lock + drag look
let drag = null;
labelRenderer.domElement.addEventListener('pointerdown', e => {
  if (S.mode !== 'walk') return;
  drag = { x: e.clientX, y: e.clientY };
  if (!isTouch && !document.pointerLockElement && e.button === 0) {
    try { const p = labelRenderer.domElement.requestPointerLock(); p && p.catch && p.catch(() => {}); } catch (_) {}
  }
});
addEventListener('pointerup', () => drag = null);
addEventListener('pointermove', e => {
  if (S.mode !== 'walk' || S.flying) return;
  let dx = 0, dy = 0;
  if (document.pointerLockElement) { dx = e.movementX; dy = e.movementY; if (Math.abs(dx) > 160 || Math.abs(dy) > 160) return; /* browser pointer-lock spike */ }
  else if (drag) { dx = e.clientX - drag.x; dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; if (isTouch && e.pointerType === 'touch' && joy.id === e.pointerId) return; dx *= -1.4; dy *= -1.4; }
  else return;
  look.yaw -= dx * 0.0022; look.pitch = THREE.MathUtils.clamp(look.pitch - dy * 0.0022, -1.35, 1.35);
});
addEventListener('keydown', e => {
  if (document.body.classList.contains('pano')) return;
  keys[e.code] = true;
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Digit1') toOrbit(); if (e.code === 'Digit2') toPlan(); if (e.code === 'Digit3') enterWalk(); if (e.code === 'Digit4') startTour(); if (e.code === 'Digit5') toTowers();
  if (e.code === 'KeyT') setStyle((S.style + 1) % STYLES.length);
  if (S.mode === 'tour' && e.code === 'ArrowLeft') tourStep(1); if (S.mode === 'tour' && e.code === 'ArrowRight') tourStep(-1);
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

// touch joystick
const joy = { id: null, x: 0, y: 0, ox: 0, oy: 0 };
{
  const pad = $('#joy'), knob = pad.querySelector('i');
  pad.addEventListener('pointerdown', e => { joy.id = e.pointerId; const r = pad.getBoundingClientRect(); joy.ox = r.left + r.width / 2; joy.oy = r.top + r.height / 2; pad.setPointerCapture(e.pointerId); e.stopPropagation(); });
  pad.addEventListener('pointermove', e => { if (e.pointerId !== joy.id) return; let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const l = Math.hypot(dx, dy), m = 44; if (l > m) { dx *= m / l; dy *= m / l; } joy.x = dx / m; joy.y = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; });
  const end = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
}

function collide(p, r, list) {
  for (const [x1, z1, x2, z2] of list) {
    const cx = Math.max(x1, Math.min(p.x, x2)), cz = Math.max(z1, Math.min(p.z, z2));
    const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < r * r) {
      if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x += dx / d * (r - d); p.z += dz / d * (r - d); }
      else { // inside a box (only possible after a layout switch): glide out along the shortest axis
        const l = p.x - x1, rr = x2 - p.x, t = p.z - z1, b = z2 - p.z, m = Math.min(l, rr, t, b), k = 0.08;
        if (m === l) p.x -= Math.min(k, l + r); else if (m === rr) p.x += Math.min(k, rr + r); else if (m === t) p.z -= Math.min(k, t + r); else p.z += Math.min(k, b + r);
      }
    }
  }
}

let bob = 0;
function updateWalk(dt) {
  const f = new THREE.Vector3(-Math.sin(look.yaw), 0, -Math.cos(look.yaw)), rgt = new THREE.Vector3(-f.z, 0, f.x);
  const wish = new THREE.Vector3();
  if (keys.KeyW || keys.ArrowUp) wish.add(f); if (keys.KeyS || keys.ArrowDown) wish.sub(f);
  if (keys.KeyD || keys.ArrowRight) wish.add(rgt); if (keys.KeyA || keys.ArrowLeft) wish.sub(rgt);
  if (joy.id !== null) { wish.addScaledVector(f, -joy.y); wish.addScaledVector(rgt, joy.x); }
  const speed = (keys.ShiftLeft || keys.ShiftRight) ? 3.6 : 1.7;
  if (wish.lengthSq() > 1) wish.normalize();
  vel.lerp(wish.multiplyScalar(speed), 1 - Math.exp(-dt * 10));
  const step = vel.clone().multiplyScalar(dt);
  const n = Math.ceil(step.length() / 0.05) || 1;
  for (let i = 0; i < n; i++) { player.addScaledVector(step, 1 / n); collide(player, 0.26, S.furniture ? colliders : wallColliders); }
  const sp = vel.length(); bob += dt * sp * 5.2;
  camera.position.set(player.x, EYE + Math.sin(bob) * 0.018 * Math.min(1, sp / 1.7), player.z);
  camera.quaternion.setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ'));
}

// ---------------- tour: grid A* through doorways ----------------
const GRID = { x0: -6, z0: -1.2, s: 0.1, w: 300, h: 168 };
const block = new Uint8Array(GRID.w * GRID.h);
function buildGrid() {
  for (let j = 0; j < GRID.h; j++) for (let i = 0; i < GRID.w; i++) {
    const x = GRID.x0 + i * GRID.s, z = GRID.z0 + j * GRID.s; let b = 0;
    for (const [x1, z1, x2, z2] of colliders) if (x > x1 - 0.32 && x < x2 + 0.32 && z > z1 - 0.32 && z < z2 + 0.32) { b = 1; break; }
    if (!b && !roomAt(x, z)) b = 1;
    block[j * GRID.w + i] = b;
  }
}
buildGrid();
function astar(ax, az, bx, bz) {
  const id = (x, z) => [Math.round((x - GRID.x0) / GRID.s), Math.round((z - GRID.z0) / GRID.s)];
  const free = (i, j) => i >= 0 && j >= 0 && i < GRID.w && j < GRID.h && !block[j * GRID.w + i];
  let [si, sj] = id(ax, az), [ei, ej] = id(bx, bz);
  const near = (i, j) => { if (free(i, j)) return [i, j]; for (let r = 1; r < 12; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (free(i + di, j + dj)) return [i + di, j + dj]; return [i, j]; };
  [si, sj] = near(si, sj); [ei, ej] = near(ei, ej);
  const N = GRID.w * GRID.h, g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const open = [[0, si, sj]]; g[sj * GRID.w + si] = 0;
  const hfn = (i, j) => Math.hypot(i - ei, j - ej);
  while (open.length) {
    let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
    const [, i, j] = open.splice(bi, 1)[0]; const c = j * GRID.w + i; if (closed[c]) continue; closed[c] = 1;
    if (i === ei && j === ej) break;
    for (const [di, dj, w] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]) {
      const ni = i + di, nj = j + dj; if (!free(ni, nj)) continue; const n2 = nj * GRID.w + ni; const ng = g[c] + w;
      if (ng < g[n2]) { g[n2] = ng; from[n2] = c; open.push([ng + hfn(ni, nj), ni, nj]); }
    }
  }
  const path = []; let c = ej * GRID.w + ei; if (from[c] < 0) return [new THREE.Vector3(ax, 0, az), new THREE.Vector3(bx, 0, bz)];
  while (c >= 0) { path.push(new THREE.Vector3(GRID.x0 + (c % GRID.w) * GRID.s, 0, GRID.z0 + Math.floor(c / GRID.w) * GRID.s)); c = from[c]; }
  path.reverse();
  // string pulling
  const los = (a, b) => { const n = Math.ceil(a.distanceTo(b) / 0.05); for (let k = 0; k <= n; k++) { const p = a.clone().lerp(b, k / n); const [i, j] = id(p.x, p.z); if (!free(i, j)) return false; } return true; };
  const out = [path[0]]; let k = 0;
  while (k < path.length - 1) { let m = path.length - 1; while (m > k + 1 && !los(path[k], path[m])) m--; out.push(path[m]); k = m; }
  return out;
}
const T = { i: 0, phase: 'move', t: 0, curve: null, len: 1, paused: false };
function startTour() {
  if (S.mode === 'plan' && !FAST) { fadeMove(() => { setMode('orbit'); camera.position.set(tour[0].p[0], EYE, tour[0].p[1]); S.mode = 'walk'; camera.fov = 60; camera.updateProjectionMatrix(); startTour(); }); return; }
  setMode('tour'); T.i = 0; T.phase = 'fly'; setPaused(false); $('#tourbar').classList.add('show');
  const s = tour[0];
  player.set(s.p[0], 0, s.p[1]);
  const go = () => { if (T.phase === 'fly') arrive(); };
  tourCard();
  if (isInside()) {
    // already in the flat: cut to the first stop, framed (walking there would start on whatever is in front of you)
    tourCut(); return;
  }
  flyTo(new THREE.Vector3(s.p[0], EYE, s.p[1]), tourAim(s), 2.4, go, new THREE.Vector3(s.p[0], Math.max(camera.position.y, H + 6), s.p[1]));
}
function stopTour() { $('#tourbar').classList.remove('show'); $('#caption').classList.remove('show'); }
// the card and the dots always show where the tour is heading, from the moment the button is pressed
function tourCard() {
  const s = tour[T.i], r = rooms.find(r => r.id === s.room), c = $('#caption');
  c.querySelector('.cnum').textContent = `${String(T.i + 1).padStart(2, '0')} / ${tour.length}`;
  c.querySelector('h2').textContent = s.name || nameOf(r);
  c.querySelector('.carea').textContent = r.area && !s.name ? `${r.area} מ״ר` : '';
  c.querySelector('.cdim').innerHTML = s.name || r.id === 'dining' ? '' : bidi(r.dims || '');
  c.querySelector('p').textContent = (S.layout === 'b' && SAY_B[s.room]) || s.say;
  c.classList.remove('show'); void c.offsetWidth; c.classList.add('show');
  renderTourDots();
}
function arrive() { T.phase = 'dwell'; T.t = 0; T.go = false; }
const setPaused = v => { T.paused = v; T.go = false; $('#tpause').textContent = v ? 'המשך' : 'עצירה'; };
const tourAim = s => new THREE.Vector3(s.t[0], (s.y ?? 1.35) - (tallScreen() ? 0.5 : 0), s.t[1]);
function tourCut() { T.phase = 'cut'; fadeMove(() => { const s = tour[T.i]; camera.position.set(s.p[0], EYE, s.p[1]); camera.quaternion.copy(lookQuat(camera.position, tourAim(s))); arrive(); }); }
function tourStep(d = 1) {
  const moving = T.phase !== 'dwell';
  T.i = (T.i + d + tour.length) % tour.length; T.go = true;   // a paused tour still walks to the next stop, and waits there
  const to = tour[T.i];
  tourCard();
  if (moving) { S.flying = null; tourCut(); return; }          // a second press while on the way jumps straight there
  const pts = astar(camera.position.x, camera.position.z, to.p[0], to.p[1]).map(p => p.setY(EYE));
  if (pts.length < 2) pts.push(new THREE.Vector3(to.p[0], EYE, to.p[1]));
  pts[0].copy(camera.position);
  T.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.3);
  T.len = T.curve.getLength(); T.phase = 'move'; T.t = 0;
  if (T.len > 14) tourCut();                                   // no long walks back through rooms already seen
}
function renderTourDots() { $('#tdots').innerHTML = tour.map((s, i) => `<i class="${i === T.i ? 'on' : ''}"></i>`).join(''); }
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion();
function lookQuat(from, to) { _m4.lookAt(from, to, new THREE.Vector3(0, 1, 0)); return new THREE.Quaternion().setFromRotationMatrix(_m4); }
function updateTour(dt) {
  if ((T.paused && !T.go) || T.phase === 'fly' || T.phase === 'cut') return;
  if (T.phase === 'dwell') {
    T.t += dt;
    // slow cinematic drift while dwelling
    const s = tour[T.i];
    const target = tourAim(s);
    const yawOff = Math.sin(T.t * 0.35) * 0.12;
    const dir = target.clone().sub(camera.position); dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), yawOff);
    camera.quaternion.slerp(lookQuat(camera.position, camera.position.clone().add(dir)), 1 - Math.exp(-dt * 2.5));
    if (T.t > 5.5) tourStep(1);
    return;
  }
  T.t += dt / THREE.MathUtils.clamp(T.len / 1.35, 1.8, 8);
  const u = Math.min(1, T.t), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const p = T.curve.getPointAt(e); camera.position.copy(p);
  const ahead = T.curve.getPointAt(Math.min(1, e + 0.06)).setY(EYE - 0.05);
  const s = tour[T.i]; const target = tourAim(s);
  const w = THREE.MathUtils.smoothstep(e, 0.55, 1.0);
  const lookAt = ahead.lerp(target, w);
  if (camera.position.distanceTo(lookAt) > 0.01) camera.quaternion.slerp(lookQuat(camera.position, lookAt), 1 - Math.exp(-dt * 3.2));
  if (u >= 1) arrive();
}

// ---------------- minimap ----------------
const mm = $('#mini'), mctx = mm.getContext('2d');
const MM = { x0: -6, z0: -1.4, s: 7.2 };
const mmBase = document.createElement('canvas'); mmBase.width = mm.width; mmBase.height = mm.height;
function drawMiniBase() {
  const g = mmBase.getContext('2d'); g.clearRect(0, 0, mm.width, mm.height);
  const P = (x, z) => [(x - MM.x0) * MM.s, (z - MM.z0) * MM.s];
  for (const [x1, z1, x2, z2, m] of floors) { const [a, b] = P(x1, z1), [c, d] = P(x2, z2); g.fillStyle = m === 'deck' ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.22)'; g.fillRect(a, b, c - a, d - b); }
  g.fillStyle = 'rgba(255,255,255,.85)';
  for (const [x1, z1, x2, z2] of wallColliders) { const [a, b] = P(x1, z1), [c, d] = P(x2, z2); g.fillRect(a, b, Math.max(1, c - a), Math.max(1, d - b)); }
}
mm.addEventListener('click', e => {
  const r = mm.getBoundingClientRect(); const x = (e.clientX - r.left) * (mm.width / r.width) / MM.s + MM.x0, z = (e.clientY - r.top) * (mm.height / r.height) / MM.s + MM.z0;
  if (roomAt(x, z) && S.mode === 'walk') { const [fx, fz] = freeSpot(x, z); fadeMove(() => { player.set(fx, 0, fz); vel.set(0, 0, 0); }); }
});
function drawMini() {
  mctx.clearRect(0, 0, mm.width, mm.height); mctx.drawImage(mmBase, 0, 0);
  const x = (camera.position.x - MM.x0) * MM.s, z = (camera.position.z - MM.z0) * MM.s;
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); const a = Math.atan2(fwd.x, fwd.z);
  mctx.save(); mctx.translate(x, z); mctx.rotate(-a + Math.PI);
  const grd = mctx.createRadialGradient(0, 0, 0, 0, 0, 34); grd.addColorStop(0, 'rgba(255,214,150,.55)'); grd.addColorStop(1, 'rgba(255,214,150,0)');
  mctx.fillStyle = grd; mctx.beginPath(); mctx.moveTo(0, 0); mctx.arc(0, 0, 34, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); mctx.fill();
  mctx.fillStyle = '#fff'; mctx.beginPath(); mctx.arc(0, 0, 4, 0, 7); mctx.fill();
  mctx.restore();
}


// ---------------- film ----------------
const FILM = [
  { t: 0, h: 'סלון', p: '51.8 מ״ר של חלל ציבורי פתוח, חלונות מרצפה לתקרה' },
  { t: 5.4, h: 'מטבח', p: 'אי מרכזי באגוז כהה ותאורה עקיפה' },
  { t: 10.8, h: 'סוויטת הורים', p: 'חיפוי עץ מחורץ ונוף לילי מהקומה ה־22' },
  { t: 16.2, h: 'מרפסת גג', p: '83 מ״ר, חלקה מקורה, מבט אל קו הרקיע של תל אביב' },
];
{
  const f = $('#film'), v = f.querySelector('video'), ft = f.querySelector('.ft'), bar = f.querySelector('.fbar i');
  let cur = -1;
  const SRC = { n: ['assets/film/ph3_noir.mp4', 'assets/film/poster.jpg'], j: ['assets/film/ph3_lux.mp4', 'assets/film/poster_lux.jpg'] };
  const mute = f.querySelector('.fmute');
  const setMute = m => { v.muted = m; mute.textContent = m ? 'הפעלת צליל' : 'השתקה'; mute.setAttribute('aria-pressed', String(m)); };
  const open = (which = 'j') => {
    const [src, poster] = SRC[which] || SRC.j;
    if (!v.src.endsWith(src)) { v.poster = poster; v.src = src; }
    f.classList.toggle('portrait', which === 'j');
    setMute(which !== 'j');
    f.classList.add('show'); requestAnimationFrame(() => f.classList.add('on'));
    v.currentTime = 0; cur = -1; const p = v.play(); p && p.catch && p.catch(() => { setMute(true); v.play().catch(() => {}); });
    if (document.pointerLockElement) document.exitPointerLock();
  };
  const close = () => { f.classList.remove('on'); setTimeout(() => { f.classList.remove('show'); v.pause(); }, 450); };
  $('#filmbtn').addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(b.dataset.f); });
  mute.addEventListener('click', () => { setMute(!v.muted); if (v.paused) v.play().catch(() => {}); });
  f.querySelector('.fx').addEventListener('click', close);
  f.querySelector('.fsnd').addEventListener('click', () => { v.currentTime = 0; v.play().catch(() => {}); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && f.classList.contains('show')) close(); });
  v.addEventListener('timeupdate', () => {
    bar.style.width = (v.currentTime / (v.duration || 1) * 100) + '%';
    if (f.classList.contains('portrait')) return;
    let k = 0; FILM.forEach((c, i) => { if (v.currentTime >= c.t) k = i; });
    if (k !== cur) { cur = k; ft.classList.add('swap'); setTimeout(() => { ft.querySelector('h2').textContent = FILM[k].h; ft.querySelector('p').textContent = FILM[k].p; ft.classList.remove('swap'); }, 350); }
  });
  v.addEventListener('ended', () => { ft.querySelector('h2').textContent = 'PH3 · כפר אז״ר'; ft.querySelector('p').textContent = '6 חדרים · 197.5 מ״ר · מרפסת 83 מ״ר'; });
  window.__film = { open, close };
}

// ---------------- UI wiring ----------------
$('#modes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ({ orbit: toOrbit, plan: toPlan, walk: () => enterWalk(), tour: startTour, towers: toTowers, pano: () => { if (S.mode === 'tour' || S.mode === 'walk') toOrbit(); window.__pano.show(); } })[b.dataset.m](); });
$('#styles').addEventListener('click', e => { const b = e.target.closest('.card'); if (b && +b.dataset.i !== S.style) setStyle(+b.dataset.i); });
$('#tslider').addEventListener('input', e => { S.hour = +e.target.value; S.timelapse = false; $('#tplay').classList.remove('on'); applyTime(); });
$('#tpre').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; animateHour(presetHour(b.dataset.p)); });
$('#tplay').addEventListener('click', () => { S.timelapse = !S.timelapse; $('#tplay').classList.toggle('on', S.timelapse); $('#tplay').setAttribute('aria-pressed', S.timelapse); });
$('#season').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s === S.season) return;
  const p = activePreset(); S.season = b.dataset.s;   // "sunset" stays sunset when the season changes, at its own hour
  document.querySelectorAll('#season button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); applyTime(); if (p) animateHour(presetHour(p)); });
$('#moodbtn').addEventListener('click', () => $('#mood').classList.add('show'));
$('#mood .x').addEventListener('click', () => $('#mood').classList.remove('show'));
$('#mood').addEventListener('click', e => { if (e.target.id === 'mood') $('#mood').classList.remove('show'); });
$('#furn').addEventListener('click', () => { S.furniture = !S.furniture; groups.furn.visible = S.furniture; reshadow(); $('#furn').classList.toggle('on', S.furniture); $('#furn').setAttribute('aria-pressed', S.furniture); });
const LAYOUT_NOTE = { a: 'סלון מול המרפסת, פינת אוכל בכנף המערבית מול החלונות הפינתיים.', b: 'הסלון מסתובב אל הנוף המערבי, שולחן אוכל ארוך לאורך החלונות, פינת קריאה ובר בכנף הפינתית, חדר עבודה וחדר אירוח.' };
function setLayout(l) {
  if (!furnSets[l] || furn === furnSets[l]) return;
  const apply = () => {
    furn = furnSets[l]; furnGroups.a.visible = l === 'a'; furnGroups.b.visible = l === 'b';
    colliders = [...shell.colliders, ...furn.colliders]; buildGrid(); applyViews();
    for (const [k, g] of Object.entries(furn.variants)) g.visible = k === STYLES[S.style].lamp;
    for (const set of Object.values(furnSets)) if (set !== furn) for (const g of Object.values(set.variants)) g.visible = false;
    placeLights(); reshadow(); loadLight(l);
    if (S.mode === 'walk') { const [fx, fz] = freeSpot(player.x, player.z); player.set(fx, 0, fz); }
  };
  S.layout = l;   // the room views depend on it
  isInside() ? fadeMove(apply) : apply();
  document.querySelectorAll('#layout button').forEach(b => { b.classList.toggle('on', b.dataset.l === l); b.setAttribute('aria-pressed', b.dataset.l === l); });
  $('#layoutnote').textContent = LAYOUT_NOTE[l]; renameRooms();
}
$('#layout').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setLayout(b.dataset.l); });
$('#tnext').addEventListener('click', () => tourStep(1)); $('#tprev').addEventListener('click', () => tourStep(-1));
$('#tpause').addEventListener('click', () => setPaused(!T.paused));
$('#texit').addEventListener('click', () => toOrbit());
$('#panel-toggle').addEventListener('click', () => document.body.classList.toggle('panel-closed'));
$('#pclose').addEventListener('click', () => document.body.classList.add('panel-closed'));
let hourAnim = null;
function animateHour(h) { hourAnim = { from: S.hour, to: h, t: 0 }; S.timelapse = false; $('#tplay').classList.remove('on'); }

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); labelRenderer.setSize(innerWidth, innerHeight);
  if (S.mode === 'plan' && !S.flying) { const [p, t] = planPose(camera.fov); camera.position.copy(p); controls.target.copy(t); controls.update(); }
  if (S.mode === 'towers' && !S.flying) { camera.position.copy(towersPose()); controls.target.copy(TOWERS_TGT); controls.update(); }
});

// ---------------- loop ----------------
const clock = new THREE.Clock(); let elapsed = 0; let lastRoom = null;
// keep it smooth on slower machines: when a view stays under ~32 fps, first lower the resolution, then drop the contact shadows
const perf = { lv: 0, n: 0, slow: 0, off: qs.has('shot') || REC };
function watchSpeed(raw) {
  if (perf.off || raw > 0.4 || document.hidden) return;
  perf.n++; if (raw > 0.031) perf.slow++;
  if (perf.n < 80) return; const bad = perf.slow > 52; perf.n = perf.slow = 0; if (!bad) return;
  if (perf.lv < DPR.length - 1) { perf.lv++; renderer.setPixelRatio(DPR[perf.lv]); composer.setPixelRatio(DPR[perf.lv]); }
  else if (gtao && gtao.enabled) gtao.enabled = false; else perf.off = true;
}
function frame() {
  if (document.body.classList.contains('pano')) { clock.getDelta(); setTimeout(() => requestAnimationFrame(frame), 120); return; }   // the 360° view is on top: rest
  const raw = clock.getDelta(), dt = Math.min(0.05, raw); elapsed += dt; watchSpeed(raw);
  if (S.flying) {
    const F = S.flying; F.t += dt / F.dur; const e = ease(Math.min(1, F.t));
    if (F.mid) { const u = 1 - e; camera.position.copy(F.p0).multiplyScalar(u * u).addScaledVector(F.mid, 2 * u * e).addScaledVector(F.p1, e * e); }
    else camera.position.lerpVectors(F.p0, F.p1, e);
    const q1 = lookQuat(F.p1, F.t1);
    camera.quaternion.slerpQuaternions(F.q0, q1, e);
    controls.target.lerpVectors(F.c0, F.t1, e);
    if (F.t >= 1) { S.flying = null; if (S.mode === 'orbit' || S.mode === 'plan' || S.mode === 'towers') { controls.target.copy(F.t1); stopInertia(); controls.update(); } F.done && F.done(); }
  } else if (S.flat) flatten(dt);
  else if (S.mode === 'walk') updateWalk(dt);
  else if (S.mode === 'tour') updateTour(dt);
  else if (!REC) controls.update();

  if (hourAnim) { hourAnim.t += dt / 2.2; const e = ease(Math.min(1, hourAnim.t)); S.hour = hourAnim.from + (hourAnim.to - hourAnim.from) * e; applyTime(); if (hourAnim.t >= 1) hourAnim = null; }
  if (S.timelapse) { S.hour += dt * 0.9; if (S.hour > 23) S.hour = 5; applyTime(); }

  // doors
  const inside = S.mode === 'walk' || S.mode === 'tour';
  { const nr = inside ? 0.1 : S.mode === 'plan' && camera.fov < 49 ? camera.near : 1; if (camera.near !== nr) { camera.near = nr; camera.updateProjectionMatrix(); } }
  updateMirrors(inside);
  { const rr = inside && roomAt(camera.position.x, camera.position.z), ar = rr ? rr.rects.reduce((s, q) => s + (q[2] - q[0]) * (q[3] - q[1]), 0) : 99, ft = inside ? lensFor(ar) : 50;
    if (!REC && S.mode !== 'plan' && Math.abs(camera.fov - ft) > 0.05) { camera.fov += (ft - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); } }
  if (S.mode === 'plan' && !S.flying && performance.now() - lblT > 250) { lblT = performance.now(); declutterLabels(); }
  if (floorPick.visible) { const k = 0.5 + 0.5 * Math.sin(performance.now() / 520); floorPick.userData.band.material.opacity = (floorPick.userData.hover ? 0.72 : 0.42) + 0.18 * k; }
  { const show = (inside && camera.position.y < H - 0.05) || S.mode === 'towers'; if (groups.ceiling.visible !== show) { groups.ceiling.visible = show; groups.roof.visible = show; reshadow(); } if (cityOn && inside && !S.flying && camera.position.y < H - 0.05) showCity(false); }
  for (const d of shell.doors) {
    // a door stays shut while you are in the room it closes, and opens as you walk up to it
    if (inside) { const here = roomAt(camera.position.x, camera.position.z), rad = here && here === d.priv ? 0.4 : 2.1; d.target = d.type !== 'entry' && Math.hypot(camera.position.x - d.center[0], camera.position.z - d.center[1]) < rad ? 1 : 0; }
    if (Math.abs(d.target - d.open) < 0.002) { if (d.open === d.target) continue; d.open = d.target; } else d.open += (d.target - d.open) * (1 - Math.exp(-dt * 3.5));
    reshadow();
    if (d.pivot) d.pivot.rotation.y = d.base + d.dir * d.open * Math.PI * 0.5 * 0.94;
    if (d.panel) d.panel.position.x = THREE.MathUtils.lerp(d.closedX, d.openX, d.open);
  }
  // HUD room chip
  if (inside) {
    const r = roomAt(camera.position.x, camera.position.z);
    if (r !== lastRoom) { lastRoom = r; const c = $('#roomchip'); if (r) { c.innerHTML = `<b>${nameOf(r)}</b>${r.area ? `<span>${r.area} מ״ר</span>` : ''}${r.dims && r.id !== 'dining' ? `<small>${bidi(r.dims)}</small>` : ''}`; c.classList.add('show'); } else c.classList.remove('show'); }
    drawMini();
  }
  env.update(dt, elapsed); adapt(dt, inside);
  shiftLens(inside); camera.updateMatrixWorld();
  composer.render(dt);
  labelRenderer.render(scene, camera);
  camera.quaternion.copy(_trueQ);
  requestAnimationFrame(frame);
}

// ---------------- boot ----------------
(async () => {
  renderStyleCards();
  if (!WIDE.matches) document.body.classList.add('panel-closed');
  try {
    const first = STYLES[startStyle];
    const need = [...new Set(Object.values(first.m).filter(d => d.tex).map(d => d.tex[0]))];
    await preload(need, () => { loaded++; bar.style.width = (loaded / need.length * 100) + '%'; loadTxt.textContent = `טוען חומרים ${loaded}/${need.length}`; });
    await setStyle(startStyle, false);
  } catch (err) { console.error(err); loadTxt.textContent = 'שגיאה בטעינת החומרים'; }
  await loadLight(S.layout);
  drawMiniBase();
  applyViews();
  placeLights();
  if (qs.get('layout') === 'b') setLayout('b');
  applyTime();
  // compile every material in parallel while the loading screen is up, so nothing freezes on the first frames
  if (renderer.compileAsync) { loadTxt.textContent = 'מכין תאורה וחומרים'; renderer.setRenderTarget(composer.renderTarget1); const warm = renderer.compileAsync(scene, camera).catch(() => {}); renderer.setRenderTarget(null); await Promise.race([warm, new Promise(f => setTimeout(f, 15000))]); }
  // cinematic intro: from the aerial view over Ramat Gan into the flat
  camera.position.set(-160, 120, 170); camera.lookAt(8, -20, 6);
  setMode('orbit');
  document.body.classList.add('ready');
  const startMode = qs.get('mode') || window.__start;   // from the 360° screen people ask for the flat, so it opens on the flat
  if (startMode === 'walk') { camera.position.set(10, EYE, 5.8); enterWalk(); }
  else if (startMode === 'plan') toPlan();
  else if (startMode === 'tour') startTour();
  else if (startMode === 'towers') toTowers();
  else if (startMode === 'orbit') flyTo(...orbitPose(), 4.5);
  else toTowers(4.2);   // open on both towers, whole; click floor 22 to go in
  frame();
  // the section view uses its own version of every material: prepare it quietly while the towers are on screen
  if (renderer.compileAsync && !REC) setTimeout(() => { if (S.mode === 'orbit') return; const g = [groups.shell, groups.furn]; setCut(true, mats, g, gtao); renderer.setRenderTarget(composer.renderTarget1); renderer.compileAsync(scene, camera).catch(() => {}); renderer.setRenderTarget(null); setCut(false, mats, g, gtao); reshadow(); }, 6500);
  preload(allTex).catch(() => {});
  if (REC) document.body.classList.add('rec');
  window.__app = { mats, groups, furnGroups, furnSets, dayU, LMC: { spots, LM, VOL, FILE_W, FILE_H, inside: Array.from({ length: VOL.w * VOL.d }, (_, k) => { const x = VOL.x0 + (k % VOL.w) * VOL.s, z = VOL.z0 + (k / VOL.w | 0) * VOL.s; return [[0, 0], [0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]].some(([a, b]) => { const r = roomAt(x + a, z + b); return r && r.id !== 'core'; }) ? 1 : 0; }) }, scene, renderer, dayAt, pls, perf, recPose: (p, q, fov) => { S.flying = null; controls.enabled = false; camera.position.set(...p); camera.quaternion.set(...q); if (fov) { camera.fov = fov; camera.updateProjectionMatrix(); } }, labels, S, setStyle, setMode, toPlan, toOrbit, enterWalk, startTour, camera, player, look, applyTime, env, mirrors, controls, flyTo, T, tourStep, rooms, nameOf, toTowers, setLayout, freeSpot, roomViews, shell, colliders: () => colliders };
})();
