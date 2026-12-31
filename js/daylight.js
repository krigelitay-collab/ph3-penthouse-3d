import * as THREE from 'three';
import { walls, openings, rooms, roomAt, terraceRoof } from './plan.js';
import { LM, VOL, FILE_W, FILE_H } from './lightmap.js';

// Lamps: one plain loop instead of a copy of the shading code per lamp (programs compile several times faster), and
// a lamp that is off or out of its 6.5 m reach is skipped for that pixel.
{ const C = THREE.ShaderChunk, src = C.lights_fragment_begin, p = src.indexOf('PointLight pointLight;'), a = src.indexOf('#pragma unroll_loop_start', p), end = '#pragma unroll_loop_end', b = src.indexOf(end, a);
  if (p > 0 && a > p && b > a) C.lights_fragment_begin = src.slice(0, a) + `for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
    pointLight = pointLights[ i ]; getPointLightInfo( pointLight, geometryPosition, directLight );
    if ( directLight.visible ) RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  }` + src.slice(b + end.length); }

// Daylight inside the flat, computed once from the real windows: for every 10 cm of floor, how much sky it sees
// through the glazing (with the walls in the way) plus light bounced on inside the room. Materials multiply their
// ambient light by this map, so rooms are bright at the glass and fall off towards the corridor, as in a photograph.
const X0 = -6.2, Z0 = -1.4, S = 0.1, W = 292, D = 168, N = W * D;
export const dayU = { cutCol: { value: new THREE.Color('#4a4038') }, dayMap: { value: null }, dayK: { value: 0 }, lmMap: { value: null }, lmK: { value: 0 }, outK: { value: 1 }, skyE: { value: new THREE.Color(2, 2, 2) }, sunW: { value: new THREE.Color(0, 0, 0) }, sunE: { value: new THREE.Color(0, 0, 0) }, lampC: { value: new THREE.Color(0, 0, 0) }, dayRect: { value: new THREE.Vector4(X0, Z0, 1 / (W * S), 1 / (D * S)) } };
let level = null;
export const dayAt = (x, z) => { if (!level) return 1; const i = Math.round((x - X0) / S), j = Math.round((z - Z0) / S); return i < 0 || j < 0 || i >= W || j >= D ? 1 : level[j * W + i]; };

export function bakeDaylight() {
  const solid = new Uint8Array(N), room = new Uint8Array(N), door = new Uint8Array(N), id = new Map(rooms.map((r, i) => [r.id, i + 1]));
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const r = roomAt(X0 + i * S, Z0 + j * S); room[j * W + i] = r ? id.get(r.id) : 0; }
  const fill = (a, x1, z1, x2, z2, v) => { for (let j = Math.max(0, Math.ceil((z1 - Z0) / S - 0.01)); j <= Math.min(D - 1, Math.floor((z2 - Z0) / S + 0.01)); j++) for (let i = Math.max(0, Math.ceil((x1 - X0) / S - 0.01)); i <= Math.min(W - 1, Math.floor((x2 - X0) / S + 0.01)); i++) a[j * W + i] = v; };
  const src = [];   // window samples: x, z, inward normal, strength
  const strip = (hor, c, a, b, h, n, k = 1) => { const m = Math.max(2, Math.round((b - a) / 0.22)); for (let q = 0; q < m; q++) { const u = a + (q + 0.5) * (b - a) / m; src.push(hor ? [u, c, 0, n, (b - a) / m * h * k] : [c, u, n, 0, (b - a) / m * h * k]); } };
  walls.forEach(([x1, z1, x2, z2, t, kind], wi) => {
    if (kind === 'low') return;
    const hor = Math.abs(z1 - z2) < 1e-6, c = hor ? z1 : x1, h = Math.max(t, 0.12) / 2;
    if (hor) fill(solid, Math.min(x1, x2), c - h, Math.max(x1, x2), c + h, 1); else fill(solid, c - h, Math.min(z1, z2), c + h, Math.max(z1, z2), 1);
    for (const [w, f, to, type, sill, head] of openings) {
      if (w !== wi) continue;
      if (type === 'win' || type === 'slide') {
        for (const s of [-1, 1]) { const px = hor ? (f + to) / 2 : c + s * (h + 0.3), pz = hor ? c + s * (h + 0.3) : (f + to) / 2, r = roomAt(px, pz); if (!r || r.id === 'terrace' || r.id === 'laundry') continue;
          strip(hor, c + s * (h + 0.02), f, to, head - sill, s, type === 'slide' ? 0.42 : wi === 28 ? 0.5 : 1); }     // the loggia roof shades the sliding door
      } else if (hor) fill(door, f, c - h, to, c + h, 1); else fill(door, c - h, f, c + h, to, 1);
    }
  });
  // the covered loggia is lit from its open west side
  strip(false, terraceRoof[0], terraceRoof[1], terraceRoof[3], 2.9, 1, 1.5);
  const E = new Float32Array(N), DX = new Float32Array(N), DZ = new Float32Array(N), inside = new Uint8Array(N), T = id.get('terrace'), LA = id.get('laundry');
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, x = X0 + i * S, z = Z0 + j * S, rm = room[k]; if (!rm || solid[k]) continue;
    const covered = x > terraceRoof[0] && x < terraceRoof[2] && z > terraceRoof[1] && z < terraceRoof[3];
    if ((rm === T && !covered) || rm === LA) continue;
    inside[k] = 1; if ((i | j) & 1) continue;      // every second cell is traced, the rest is interpolated
    let e = 0, ex = 0, ez = 0;
    for (const [sx, sz, nx, nz, a] of src) {
      const dx = x - sx, dz = z - sz, front = dx * nx + dz * nz; if (front <= 0.01) continue;
      const d2 = dx * dx + dz * dz; if (d2 > 90) continue; const d = Math.sqrt(d2), w = a * (front / d) / (Math.PI * (d2 + 0.55)); if (w < 0.0008) continue;
      const n = Math.ceil(d / S); let hit = false; for (let q = 1; q < n; q++) { const ci = Math.round((sx + dx * q / n - X0) / S), cj = Math.round((sz + dz * q / n - Z0) / S); if (solid[cj * W + ci]) { hit = true; break; } }
      if (hit) continue; e += w; ex -= dx / d * w; ez -= dz / d * w;
    }
    E[k] = e; if (e > 0) { DX[k] = ex / e; DZ[k] = ez / e; }
  }
  const near = (k, offs) => { let n = 0, e = 0, a = 0, b = 0; for (const o of offs) { const q = k + o; if (!inside[q] || room[q] !== room[k]) continue; e += E[q]; a += DX[q]; b += DZ[q]; n++; } if (n) { E[k] = e / n; DX[k] = a / n; DZ[k] = b / n; } };
  for (let j = 1; j < D - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (inside[k] && (i & 1) && (j & 1)) near(k, [-W - 1, -W + 1, W - 1, W + 1]); }
  for (let j = 1; j < D - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (inside[k] && ((i ^ j) & 1)) near(k, i & 1 ? [-1, 1] : [-W, W]); }
  // bounced light: spread the direct part inside each space, a little of it leaking through the doors
  let B = Float32Array.from(E), C = new Float32Array(N);
  const open = k => inside[k] || door[k], cells = []; for (let j = 1; j < D - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (open(k)) cells.push(k); }
  const nb = new Int32Array(cells.length * 4); cells.forEach((k, c) => { [k - 1, k + 1, k - W, k + W].forEach((q, o) => { nb[c * 4 + o] = open(q) ? q : k; }); });
  for (let it = 0; it < 260; it++) { for (let c = 0; c < cells.length; c++) { const k = cells[c], o = c * 4; C[k] = (B[nb[o]] + B[nb[o + 1]] + B[nb[o + 2]] + B[nb[o + 3]]) * (door[k] ? 0.232 : 0.2498); } [B, C] = [C, B]; }
  level = new Float32Array(N).fill(1);
  const shape = v => 1.5 * v / (v + 0.3);
  for (let k = 0; k < N; k++) if (inside[k]) level[k] = 0.2 + 0.36 * shape(E[k]) + 0.46 * shape(B[k]);
  // walls and gaps take the value of the nearest room cell, so the filter never bleeds dark into a corner
  const done = Uint8Array.from(inside); for (let it = 0; it < 4; it++) { const add = []; for (let j = 1; j < D - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (done[k] || !(solid[k] || door[k])) continue; let s = 0, n = 0, a = 0, b = 0; for (const q of [k - 1, k + 1, k - W, k + W]) if (done[q]) { s += level[q]; a += DX[q]; b += DZ[q]; n++; } if (n) add.push([k, s / n, a / n, b / n]); } for (const [k, v, a, b] of add) { level[k] = v; DX[k] = a; DZ[k] = b; done[k] = 1; } }
  const out = new Uint16Array(N * 4), hf = THREE.DataUtils.toHalfFloat;
  for (let k = 0; k < N; k++) { out[k * 4] = hf(level[k]); out[k * 4 + 1] = hf(DX[k]); out[k * 4 + 2] = hf(DZ[k]); out[k * 4 + 3] = hf(1); }
  const t = new THREE.DataTexture(out, W, D, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; dayU.dayMap.value = t;
}

// reading the baked light: the map for walls, floors and ceilings, the probes (six directions, six heights) for the rest
const BAKED = `
  varying vec2 vLm; uniform sampler2D lmMap; uniform float lmK, outK; uniform vec3 skyE, sunW, sunE, lampC;
  bool bakedArea( vec3 p ) { return p.y > -0.4 && p.y < 3.05 && p.x > -5.6 && p.x < 22.3 && p.z > -0.62 && p.z < 14.95 && ( p.z > 6.85 || p.x > -0.12 ); }
  vec4 baked( vec2 uv ) { vec3 a = texture2D( lmMap, uv ).rgb; float l = texture2D( lmMap, uv + vec2( 0.5, 0.0 ) ).r; a *= a; a *= a; l *= l; return vec4( a * vec3( 1.4, 0.7, 0.7 ), l * l * 3.0 ); }
  vec4 probeAt( float f, float y, vec2 g ) { return baked( vec2( ( f * ${VOL.w}.0 + g.x + 0.5 ) / ${FILE_W}.0, 1.0 - ( ${LM}.0 + y * ${VOL.d}.0 + g.y + 0.5 ) / ${FILE_H}.0 ) ); }
  vec4 probes( vec3 p, vec3 n ) {
    vec2 g = clamp( vec2( p.x - ${VOL.x0.toFixed(4)}, p.z - ${VOL.z0.toFixed(4)} ) * ${(1 / VOL.s).toFixed(4)}, vec2( 0.0 ), vec2( ${VOL.w - 1}.0, ${VOL.d - 1}.0 ) );
    float y = p.y < ${VOL.ys[1]} ? ( p.y - ${VOL.ys[0]} ) / ${(VOL.ys[1] - VOL.ys[0]).toFixed(3)} : p.y < ${VOL.ys[2]} ? 1.0 + ( p.y - ${VOL.ys[1]} ) / ${(VOL.ys[2] - VOL.ys[1]).toFixed(3)} : p.y < ${VOL.ys[3]} ? 2.0 + ( p.y - ${VOL.ys[2]} ) / ${(VOL.ys[3] - VOL.ys[2]).toFixed(3)} : p.y < ${VOL.ys[4]} ? 3.0 + ( p.y - ${VOL.ys[3]} ) / ${(VOL.ys[4] - VOL.ys[3]).toFixed(3)} : 4.0 + ( p.y - ${VOL.ys[4]} ) / ${(VOL.ys[5] - VOL.ys[4]).toFixed(3)};
    y = clamp( y, 0.0, 5.0 ); float y0 = min( floor( y ), 4.0 ), fy = y - y0; vec3 w = n * n; vec3 f = vec3( n.x > 0.0 ? 0.0 : 1.0, n.y > 0.0 ? 2.0 : 3.0, n.z > 0.0 ? 4.0 : 5.0 );
    return mix( w.x * probeAt( f.x, y0, g ) + w.y * probeAt( f.y, y0, g ) + w.z * probeAt( f.z, y0, g ), w.x * probeAt( f.x, y0 + 1.0, g ) + w.y * probeAt( f.y, y0 + 1.0, g ) + w.z * probeAt( f.z, y0 + 1.0, g ), fy );
  }
`;
// shader patch shared by every material of the flat
function patch(sh) {
  Object.assign(sh.uniforms, dayU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDayP; attribute vec2 lmUv; varying vec2 vLm;').replace('#include <project_vertex>', `#include <project_vertex>
    vLm = lmUv;
    vec4 dayP = vec4( transformed, 1.0 );
    #ifdef USE_INSTANCING
      dayP = instanceMatrix * dayP;
    #endif
    vDayP = ( modelMatrix * dayP ).xyz;`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDayP; uniform sampler2D dayMap; uniform float dayK; uniform vec4 dayRect;' + BAKED).replace('#include <lights_fragment_end>', `
    #if defined( RE_IndirectDiffuse )
    if ( lmK > 0.0 ) {
      vec3 bN = inverseTransformDirection( normal, viewMatrix ), gN = inverseTransformDirection( geometryNormal, viewMatrix );
      if ( bakedArea( vDayP ) ) {
        vec4 L = vLm.x > 0.0 ? baked( vLm ) * ( 1.0 + 0.6 * ( dot( bN, gN ) - 1.0 ) ) : probes( vDayP + gN * 0.1, bN );
        float lev = 1.32 * L.x / ( L.x + 0.075 );
        vec3 tone = mix( vec3( 1.06, 0.985, 0.89 ), vec3( 0.97, 1.0, 1.05 ), smoothstep( 0.02, 0.3, L.x ) );      // sky light at the glass, light off oak and plaster deeper in
        vec3 lamps = lampC * L.w;
        vec3 E = skyE * lev * tone + sunW * L.y + sunE * L.z + lamps;
        irradiance = mix( irradiance, E, lmK ); iblIrradiance *= 1.0 - lmK;
        // the reflection map is one bright room for the whole flat: where hardly any sky comes in, polished stone would mirror windows that are not there
        radiance *= mix( 1.0, clamp( dot( E, vec3( 0.16 ) ), 0.03, 1.2 ) * mix( 0.18, 1.0, max( metalnessFactor, smoothstep( 0.01, 0.12, L.x ) ) ), lmK );
      } else { irradiance *= outK; iblIrradiance *= outK; radiance *= outK; }      // roofs and towers outside, seen through a window
    } else if ( dayK > 0.001 ) {
      vec3 dayN = inverseTransformDirection( geometryNormal, viewMatrix );
      vec4 dl = texture2D( dayMap, ( vDayP.xz + dayN.xz * 0.16 - dayRect.xy ) * dayRect.zw );
      float dk = dayK * step( -0.4, vDayP.y ) * step( vDayP.y, 3.05 );
      float face = 1.0 + 0.5 * dot( dayN.xz, dl.gb );                                        // surfaces turned to the window are brighter than those turned away
      float lev = dl.r * face * ( dayN.y < -0.5 ? 0.92 : 1.0 );
      vec3 tone = mix( vec3( 1.05, 0.985, 0.9 ), vec3( 0.975, 1.0, 1.04 ), smoothstep( 0.45, 1.5, dl.r ) );   // sky light at the glass, light off oak and plaster deeper in
      vec3 mul = mix( vec3( 1.0 ), lev * tone, dk );
      irradiance *= mul; iblIrradiance *= mul; radiance *= mix( 1.0, 0.25 + 0.75 * lev, dk );
    }
    #endif
    #include <lights_fragment_end>`)
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
    #ifdef CUT
      if ( cutAway( vDayP ) ) discard;
    #endif`).replace('#include <opaque_fragment>', `
    #ifdef CUT
      if ( ! gl_FrontFacing ) outgoingLight = cutCol;
    #endif
    #include <opaque_fragment>`).replace('varying vec3 vDayP;', 'varying vec3 vDayP;' + CUT_FN);
}
// Bird's-eye section: everything of the flat above 1.45 m is sliced off, and the inside of a sliced wall shows as a flat dark face,
// like a card model. The terrace keeps its umbrella and trees.
const CUT_FN = `
    #ifdef CUT
      uniform vec3 cutCol;
      bool cutAway( vec3 p ) { return p.y > 1.45 && p.y < 3.7 && p.x > -0.4 && ( p.z < 8.5 || p.x > 6.1 ); }
    #endif
    `;
const cutPatch = sh => { Object.assign(sh.uniforms, dayU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDayP;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 dayP = vec4( transformed, 1.0 );\n #ifdef USE_INSTANCING\n dayP = instanceMatrix * dayP;\n #endif\n vDayP = ( modelMatrix * dayP ).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vDayP;' + CUT_FN + 'void main() {\n if ( cutAway( vDayP ) ) discard;'); };
const cutDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), cutNormal = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending });
for (const m of [cutDepth, cutNormal]) { m.defines = { CUT: '' }; m.onBeforeCompile = cutPatch; }
let cutOn = false;
export function setCut(on, mats, groups, gtao) {
  if (on === cutOn) return; cutOn = on;
  for (const m of Object.values(mats)) { if (!m.isMeshStandardMaterial) continue; m.userData.side ??= m.side;
    if (on) m.defines.CUT = ''; else delete m.defines.CUT;
    if (!m.transparent && !m.alphaTest) { m.side = on ? THREE.DoubleSide : m.userData.side; m.shadowSide = on && m.userData.side === THREE.FrontSide ? THREE.BackSide : null; }
    m.needsUpdate = true; }
  for (const g of groups) g.traverse(o => { if (o.isMesh && !o.material.alphaTest && !o.material.transparent) o.customDepthMaterial = on ? cutDepth : undefined; });
  if (gtao) { gtao.userNormal ??= gtao.normalMaterial; gtao.normalMaterial = on ? cutNormal : gtao.userNormal; }
}
// panes: lamps must not show up as hard white dots in them
function patchGlass(sh) { patch(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular *= 0.04; reflectedLight.directDiffuse *= 0.05; reflectedLight.indirectDiffuse *= 0.3;'); }
const GLASS = new Set(['glass', 'glassRail', 'glassShower']);
export function lightWithDay(mats) { for (const k of GLASS) if (mats[k]) { mats[k].onBeforeCompile = patchGlass; mats[k].customProgramCacheKey = () => 'pane'; mats[k].needsUpdate = true; }
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial && m.onBeforeCompile !== patch && m.onBeforeCompile !== patchGlass) { m.onBeforeCompile = patch; m.needsUpdate = true; } }
