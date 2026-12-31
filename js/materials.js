import * as THREE from 'three';

const KEYS = ['floorMain', 'floorBed', 'floorWet', 'wall', 'accentWall', 'wetWall', 'ceiling', 'facade', 'wood', 'wood2', 'cabinet', 'counter', 'stone',
  'fabric', 'fabric2', 'cushion', 'bedding', 'leather', 'metal', 'frame', 'rug', 'deck', 'outdoor', 'ceramic', 'lampShade'];

export function createMaterials(renderer) {
  const S = (o) => new THREE.MeshStandardMaterial(o);
  const m = {};
  for (const k of KEYS) m[k] = S({ color: '#cccccc', roughness: 0.8 });
  Object.assign(m, {
    glass: new THREE.MeshPhysicalMaterial({ color: '#cfe0e6', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }),
    glassRail: new THREE.MeshPhysicalMaterial({ color: '#a9c2c6', roughness: 0.05, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }),
    glassShower: new THREE.MeshPhysicalMaterial({ color: '#8fa6a6', roughness: 0.05, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }),
    mirror: S({ color: '#c9d0d3', roughness: 0.02, metalness: 1, envMapIntensity: 1.4 }),
    skirting: S({ color: '#e6e1d8', roughness: 0.6 }),
    doorFrame: S({ color: '#e9e4dc', roughness: 0.6 }),
    door: S({ color: '#e9e4dc', roughness: 0.6 }),
    entryDoor: S({ color: '#3b332c', roughness: 0.5 }),
    steelDoor: S({ color: '#8f9192', roughness: 0.45, metalness: 0.7 }),
    slab: S({ color: '#bdb8b0', roughness: 0.9 }),
    poche: S({ color: '#5b5651', roughness: 0.95 }),
    neighbour: S({ color: '#c3bdb3', roughness: 0.92 }),   // rest of the floor: building core + neighbouring flats (closed mass)
    lobbyFloor: S({ color: '#cfc8bd', roughness: 0.35 }),
    roof: S({ color: '#d6d1c8', roughness: 0.9 }),
    soil: S({ color: '#3b2f25', roughness: 1 }),
    leaf: S({ color: '#4f6b37', roughness: 0.8, flatShading: true }),
    olive: S({ color: '#8b9a74', roughness: 0.9, flatShading: true }),
    trunk: S({ color: '#5d4a3a', roughness: 1 }),
    ceramicWhite: S({ color: '#f4f3f0', roughness: 0.15 }),
    water: new THREE.MeshPhysicalMaterial({ color: '#bfe3ea', roughness: 0.02, transparent: true, opacity: 0.55 }),
    emit: S({ color: '#fff3df', emissive: '#ffdcae', emissiveIntensity: 2 }),
    led: S({ color: '#fff0d8', emissive: '#ffcf94', emissiveIntensity: 0 }),   // cove and toe-kick strips, evening only
    mirrorDark: S({ color: '#0c0d0e', roughness: 0.08, metalness: 0.4 }),
    steel: S({ color: '#c3c6c8', roughness: 0.32, metalness: 0.85 }),
    sheer: S({ color: '#f1eadf', roughness: 1, side: THREE.DoubleSide }),
    duvet: S({ color: '#eee8de', roughness: 0.95 }),
    fallback: S({ color: '#ff00ff' }),
  });
  for (let i = 1; i <= 4; i++) m['art' + i] = S({ color: '#ffffff', roughness: 0.85 });
  // alpha-tested foliage cards (UVs kept 0..1 by the batcher)
  m.leafCard = S({ map: leafTex('broad'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.62, color: '#ffffff' });
  m.oliveCard = S({ map: leafTex('olive'), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8, color: '#ffffff' });
  m.leafCard.shadowSide = m.oliveCard.shadowSide = THREE.DoubleSide;
  m.lampShade.side = THREE.DoubleSide;
  return m;
}

// Alpha-tested foliage: a canvas stores transparent texels as black, so mip-maps pull a dark/pale rim around
// every leaf. Copy the pixels into a data texture whose transparent texels carry the average leaf colour.
export function foliageTexture(c) {
  const w = c.width, h = c.height, src = c.getContext('2d').getImageData(0, 0, w, h).data, out = new Uint8Array(w * h * 4);
  let R = 0, G = 0, B = 0, n = 0; for (let i = 0; i < src.length; i += 4) if (src[i + 3] > 200) { R += src[i]; G += src[i + 1]; B += src[i + 2]; n++; }
  R = R / n * 0.82; G = G / n * 0.82; B = B / n * 0.82;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = ((h - 1 - y) * w + x) * 4, a = src[i + 3], k = a / 255; out[o] = src[i] * k + R * (1 - k); out[o + 1] = src[i + 1] * k + G * (1 - k); out[o + 2] = src[i + 2] * k + B * (1 - k); out[o + 3] = a; }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

function leafTex(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  let sd = kind === 'olive' ? 17 : 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const leaf = (x, y, len, wid, ang, col, rib) => {
    g.save(); g.translate(x, y); g.rotate(ang);
    const gr = g.createLinearGradient(0, -wid, 0, wid); gr.addColorStop(0, col[0]); gr.addColorStop(0.5, col[1]); gr.addColorStop(1, col[2]);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.3, -wid, len * 0.75, -wid * 0.9, len, 0); g.bezierCurveTo(len * 0.75, wid * 0.9, len * 0.3, wid, 0, 0); g.fill();
    if (rib) { g.strokeStyle = 'rgba(190,212,150,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(2, 0); g.lineTo(len * 0.95, 0); g.stroke();
      g.strokeStyle = 'rgba(220,235,190,.18)'; g.lineWidth = 1; for (let t = 0.15; t < 0.9; t += 0.12) { g.beginPath(); g.moveTo(len * t, 0); g.lineTo(len * (t + 0.08), -wid * 0.7); g.moveTo(len * t, 0); g.lineTo(len * (t + 0.08), wid * 0.7); g.stroke(); } }
    g.restore();
  };
  if (kind === 'broad') {
    // one large fiddle-leaf style leaf, stem at the bottom centre
    leaf(128, 250, 240, 92, -Math.PI / 2, ['#2f4a22', '#4d7036', '#365a28'], true);
  } else {
    // olive spray: a twig with many narrow silver-green leaves
    g.strokeStyle = '#5b4a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 250); g.quadraticCurveTo(120, 140, 136, 20); g.stroke();
    for (let i = 0; i < 26; i++) {
      const t = i / 26, y = 245 - t * 225, x = 128 + Math.sin(t * 3) * 6;
      const side = i % 2 ? 1 : -1, a = -Math.PI / 2 + side * (0.55 + r() * 0.5);
      const shade = r(); const c1 = shade > 0.5 ? ['#6f7d5c', '#93a07c', '#7d8a68'] : ['#55623f', '#76845e', '#65714f'];
      leaf(x, y, 58 + r() * 26, 8 + r() * 3, a, c1, false);
    }
  }
  return foliageTexture(c);
}

// ---- texture loading (fetch -> ImageBitmap, works inside the sandboxed artifact frame) ----
const cache = new Map();
let maxAniso = 8;
export function setAniso(a) { maxAniso = a; }
async function bitmap(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const b = await r.blob();
  return createImageBitmap(b, { colorSpaceConversion: 'none' });
}
// textiles: average colour of the photo, so a style's colour is the colour on screen and the photo only adds the weave
const SOFT = new Set(['linen', 'boucle', 'velvet', 'plaster', 'limewash', 'zellige']);
function average(img) { try { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data, k = new THREE.Color(0, 0, 0), t = new THREE.Color(); for (let i = 0; i < d.length; i += 4) k.add(t.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace)); return k.multiplyScalar(4 / d.length); } catch { return null; } }
export function loadTex(name, onProgress) {
  if (cache.has(name)) return cache.get(name);
  const p = (async () => {
    // the plank textures end in a few black rows, which showed up as a black line across the floor at every tile
    const trim = async bm => bm && /_floor$|_deck$/.test(name) ? createImageBitmap(bm, 0, 0, bm.width, bm.height - 8) : bm;
    const [a, n] = await Promise.all([bitmap(`assets/tex/${name}.jpg`).then(trim), bitmap(`assets/tex/${name}_n.jpg`).then(trim).catch(() => null)]);
    const mk = (img, srgb) => { if (!img) return null; const t = new THREE.Texture(img); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso; t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
    onProgress && onProgress(name);
    return { map: mk(a, true), normal: mk(n, false), avg: SOFT.has(name) ? average(a) : null };
  })();
  cache.set(name, p);
  return p;
}
export async function preload(names, onProgress) { await Promise.all(names.map(n => loadTex(n, onProgress))); }

const variants = new Map();
function sized(tex, size) {
  if (!tex) return null;
  const key = tex.uuid + ':' + size;
  if (variants.has(key)) return variants.get(key);
  const t = tex.clone(); t.repeat.set(1 / size, 1 / size); t.needsUpdate = true; variants.set(key, t); return t;
}

function artTexture(palette, seed) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
  let s = seed * 999 + 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = palette[0]; g.fillRect(0, 0, 512, 512);
  // quiet abstract composition in the style palette: arches, discs and brush fields
  for (let i = 0; i < 5; i++) {
    g.fillStyle = palette[1 + (i + seed) % (palette.length - 1)];
    g.globalAlpha = 0.55 + r() * 0.4;
    const k = (i + seed) % 3;
    if (k === 0) { g.beginPath(); g.arc(80 + r() * 350, 120 + r() * 300, 40 + r() * 120, 0, Math.PI * 2); g.fill(); }
    else if (k === 1) { const x = 60 + r() * 300, w = 80 + r() * 150; g.beginPath(); g.moveTo(x, 512); g.lineTo(x, 300 - r() * 120); g.arc(x + w / 2, 300 - r() * 10, w / 2, Math.PI, 0); g.lineTo(x + w, 512); g.fill(); }
    else { g.fillRect(r() * 300, r() * 400, 120 + r() * 200, 20 + r() * 60); }
  }
  g.globalAlpha = 0.07; for (let i = 0; i < 4000; i++) { g.fillStyle = r() > .5 ? '#000' : '#fff'; g.fillRect(r() * 512, r() * 512, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// Apply a style: swaps maps/colours on the shared materials (no geometry rebuild).
export async function applyStyle(mats, style) {
  const defs = style.m;
  await preload([...new Set(Object.values(defs).filter(d => d.tex).map(d => d.tex[0]))]);
  for (const [k, d] of Object.entries(defs)) {
    const mat = mats[k]; if (!mat) continue;
    mat.color.set(d.color || '#ffffff'); if (d.tex && SOFT.has(d.tex[0])) { const a = (await loadTex(d.tex[0])).avg; if (a) { mat.color.r = Math.min(3, mat.color.r / a.r); mat.color.g = Math.min(3, mat.color.g / a.g); mat.color.b = Math.min(3, mat.color.b / a.b); } }
    if (d.lift) mat.color.multiplyScalar(d.lift);
    mat.roughness = d.rough ?? 0.8; mat.metalness = d.metal ?? 0;
    if (d.tex) {
      const t = await loadTex(d.tex[0]);
      mat.map = sized(t.map, d.tex[1]); mat.normalMap = sized(t.normal, d.tex[1]);
      const ns = k.startsWith('fabric') || k === 'cushion' || k === 'rug' || k === 'bedding' ? 0.8 : 0.45;
      mat.normalScale.set(ns, ns);
    } else { mat.map = null; mat.normalMap = null; }
    if (d.emissive) { mat.emissive.set(d.emissive); mat.userData.night = 2.4; }
    mat.needsUpdate = true;
  }
  // derived finishes
  const copy = (dst, src, tint) => { const a = mats[src], b = mats[dst]; b.map = a.map; b.normalMap = a.normalMap; b.color.copy(a.color); if (tint) b.color.multiplyScalar(tint); b.roughness = a.roughness; b.metalness = a.metalness; b.needsUpdate = true; };
  copy('door', style.id === 'med' ? 'wall' : 'cabinet', style.id === 'med' ? 0.97 : 1);
  copy('doorFrame', style.id === 'med' ? 'wall' : 'cabinet', 0.95);
  copy('skirting', 'wall', style.id === 'noir' ? 0.7 : 0.92);
  copy('entryDoor', 'wood2', 0.7);
  copy('roof', 'facade', 0.95);
  copy('duvet', 'bedding', 1); mats.duvet.color.lerp(new THREE.Color(style.id === 'noir' ? '#8c8378' : '#ffffff'), 0.45);
  mats.sheer.color.set(style.id === 'noir' ? '#7d7266' : '#f1eadf');
  mats.ceramic.needsUpdate = true;
  for (let i = 1; i <= 4; i++) { const old = mats['art' + i].map; mats['art' + i].map = artTexture(style.palette, i + style.id.length * 3); mats['art' + i].needsUpdate = true; old && old.dispose(); }
}

// f: 0 day .. 1 night; day: extra glow for lamps that are on by day (indoor views)
export function setNight(mats, f, day = 0) {
  mats.lampShade.emissiveIntensity = 0.04 + day * 0.06 * (1 - f) + f * 2.2;
  mats.emit.emissiveIntensity = 0.2 + day * 0.5 * (1 - f) + f * 3.2; mats.led.emissiveIntensity = f * 2.6;
  // at night the panes would mirror the bright studio environment as a grey film: let the city through
  mats.glass.envMapIntensity = 1.6 - 1.45 * f; mats.glass.opacity = 0.16 - 0.09 * f; mats.glassRail.envMapIntensity = 1 - 0.85 * f; mats.glassRail.opacity = 0.13 - 0.05 * f;
}
