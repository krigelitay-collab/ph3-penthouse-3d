import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { buildTower, towerNightMats, reflU } from './tower.js';
import { buildSite } from './site.js';

// ----- Geography: Kfar Azar, Ramat Gan (≈32.064N 34.840E), 22nd floor (≈72 m above street) -----
// Plan north arrow points to the upper-right of the sheet: plan "up" (-z) is rotated 45° from north.
const N = new THREE.Vector2(Math.SQRT1_2, -Math.SQRT1_2), E = new THREE.Vector2(Math.SQRT1_2, Math.SQRT1_2);
export const CENTER = new THREE.Vector2(10, 6);
export function geo(dE, dN) { return new THREE.Vector2(CENTER.x + dE * E.x + dN * N.x, CENTER.y + dE * E.y + dN * N.y); }
export const GROUND = -(21 * 3.27 + 0.45);
export const TWIN = { x1: 29.6, z1: -17.4, x2: 57.9, z2: -1.15 };   // diagonal to B1, as in the sales model's key plan   // 21 typical floors below the 22nd
const LAT = 32.064 * Math.PI / 180;

function seeded(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

export function buildEnvironment(scene, sun) {
  const root = new THREE.Group(); root.name = 'env'; scene.add(root);
  const night = [];  // materials whose emissive follows the night factor

  // --- sky ---
  const sky = new Sky(); sky.scale.setScalar(45000); root.add(sky);
  const su = sky.material.uniforms; su.turbidity.value = 6; su.rayleigh.value = 1.6; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.85;
  // the analytic sky is far brighter than the photo below it: pull it down so blue survives the tone mapping
  sky.material.fragmentShader = sky.material.fragmentShader.replace('gl_FragColor = vec4( retColor, 1.0 );', 'float lumS = dot( retColor, vec3( 0.3, 0.5, 0.2 ) ); lumS = lumS / ( 1.0 + uGold * 1.1 * lumS ); float tow = pow( max( 0.0, dot( normalize( direction.xz ), normalize( vSunDirection.xz ) ) ), 2.0 ), lowS = 1.0 - smoothstep( 0.0, 0.3, direction.y ); vec3 goldS = lumS * mix( vec3( 0.60, 0.86, 1.28 ), vec3( 1.34, 0.93, 0.60 ), clamp( lowS * ( 0.62 + 0.38 * tow ) + 0.22 * tow, 0.0, 1.0 ) ); retColor = mix( retColor, goldS, uGold ); vec3 tw = mix( mix( vec3( 0.40, 0.27, 0.25 ), vec3( 0.85, 0.40, 0.16 ), pow( max( 0.0, dot( normalize( direction.xz ), normalize( vSunDirection.xz ) ) ), 3.0 ) ), vec3( 0.075, 0.125, 0.27 ), smoothstep( -0.02, 0.42, direction.y ) ); gl_FragColor = vec4( pow( retColor, vec3( 1.25 ) ) * 0.62 * ( 1.0 - 0.6 * uTwi ) + uTwi * tw * 0.62 + uDusk * mix( vec3( 0.066, 0.085, 0.165 ), vec3( 0.006, 0.013, 0.045 ), smoothstep( -0.03, 0.55, direction.y ) ), 1.0 ); gl_FragColor.rgb *= mix( vec3( 1.0 ), vec3( 0.55, 0.76, 1.0 ), smoothstep( 0.0, 0.3, direction.y ) * ( 1.0 - uGold ) * ( 1.0 - uTwi ) * ( 1.0 - uDusk ) ); if ( direction.y > 0.015 ) { vec2 cp = direction.xz / ( direction.y + 0.09 ) * 0.75; float c1 = skyFbm( cp * vec2( 0.55, 1.35 ) + 3.7 ), c2 = skyFbm( cp * 2.1 + c1 * 1.6 ); float cl = smoothstep( 0.5, 0.86, c1 * 0.72 + c2 * 0.36 ) * smoothstep( 0.02, 0.2, direction.y ); vec3 cc = mix( vec3( 0.62, 0.66, 0.70 ), vec3( 1.05, 0.56, 0.34 ) * ( 0.55 + 0.5 * tow ), max( uGold, uTwi ) ) * ( 1.0 - uDusk * 0.93 ) * ( 1.0 - 0.45 * uTwi ); gl_FragColor.rgb = mix( gl_FragColor.rgb, cc, cl * 0.5 ); } gl_FragColor.rgb *= uK;').replace('uniform float mieDirectionalG;', 'uniform float mieDirectionalG; uniform float uDusk; uniform float uTwi; uniform float uGold; uniform float uK; float skyH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); } float skyN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( skyH( i ), skyH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( skyH( i + vec2( 0.0, 1.0 ) ), skyH( i + 1.0 ), f.x ), f.y ); } float skyFbm( vec2 p ) { float v = 0.0, a = 0.5; for ( int i = 0; i < 5; i ++ ) { v += a * skyN( p ); p = p * 2.03 + 17.1; a *= 0.5; } return v; }');
  su.uDusk = { value: 0 }; su.uTwi = { value: 0 }; su.uGold = { value: 0 }; su.uK = { value: 1 };   // deep-blue city night instead of a black sky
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
    tint: { value: new THREE.Color(1, 1, 1) }, haze: { value: new THREE.Color('#c9d3dc') }, hazeK: { value: 0.16 }, night: { value: 0 }, low: { value: 0 }, lum: { value: 1 },
  };
  const backdrop = new THREE.Mesh(new THREE.SphereGeometry(16000, 48, 24), new THREE.ShaderMaterial({
    uniforms: bdU, side: THREE.BackSide, transparent: true, depthWrite: false, toneMapped: false, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map, lights; uniform float top, bot, hazeK, night, low, lum; uniform vec2 N2, E2; uniform vec3 tint, haze; varying vec3 vW;
      void main(){
        vec3 d = normalize(vW - cameraPosition);
        float el = asin(clamp(d.y, -1.0, 1.0));
        if (el > top || el < bot) discard;
        float az = atan(dot(d.xz, E2), dot(d.xz, N2));
        vec2 uv = vec2(fract(az / 6.2831853 - 0.75), (el - bot) / (top - bot));
        vec4 c = texture2D(map, uv);
        // the photo's bright sky clings to the roof lines and sides: trim a pixel of it and take the edge colour from just inside the building
        vec2 px = vec2(1.0 / 4000.0, 1.0 / 584.0);
        float aL = texture2D(map, uv - vec2(px.x * 2.5, 0.0)).a, aR = texture2D(map, uv + vec2(px.x * 2.5, 0.0)).a, aU = texture2D(map, uv + vec2(0.0, px.y * 2.5)).a, near = min(c.a, min(aU, min(aL, aR)));
        float cut = smoothstep(0.55, 1.0, min(c.a, texture2D(map, uv + vec2(0.0, px.y)).a)); if (cut < 0.02) discard;
        if (near < 0.98) { vec2 inw = vec2(aR - aL, aU - 1.0); inw /= max(length(inw), 0.001); c.rgb = mix(texture2D(map, uv + inw * px * 7.0).rgb, c.rgb, smoothstep(0.3, 0.98, near)); }
        float k = hazeK * (1.0 - smoothstep(0.0, 0.16, abs(el)));
        vec3 col = mix(c.rgb * tint, haze, k) * lum;
        col = mix(col, haze * 0.8 * lum, low * smoothstep(0.1, 0.3, -el) * 0.85);   // from outside, the 3D neighbourhood takes over below the horizon
        // night: the same buildings under city glow (cool moonlight, warm light rising from the streets), with their own windows lit
        float lp = dot(c.rgb, vec3(0.3, 0.55, 0.15)), up = smoothstep(-0.55, 0.02, el);
        vec3 dark = pow(lp, 1.35) * mix(vec3(0.105, 0.085, 0.075), vec3(0.06, 0.075, 0.125), up) + vec3(0.075, 0.042, 0.022) * (1.0 - smoothstep(0.0, 0.13, abs(el))) * 0.34; dark *= mix(1.0, 0.62, smoothstep(0.0, 0.04, el));
        vec3 w = texture2D(lights, uv).rgb; w *= w * smoothstep(0.7, 0.98, c.a);
        // the far towers stand above the horizon line, where everything opaque is a building: light homes on them floor by floor
        { vec2 q = vec2(az / 0.0046, el / 0.0031), id = floor(q), f = fract(q); float r = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453), r2 = fract(r * 57.31), tower = fract(sin(floor(az / 0.05) * 91.7) * 4375.85);
          float lit = step(r, 0.12 + 0.22 * tower) * step(0.16, f.x) * step(f.x, 0.84) * step(0.3, f.y) * step(f.y, 0.82);
          w += lit * mix(vec3(1.0, 0.66, 0.34), vec3(0.95, 0.9, 0.82), step(0.72, r2)) * (0.25 + 0.5 * r2) * smoothstep(0.004, 0.012, el) * smoothstep(0.7, 1.0, near); }
        // the photo's bright façades are broad patches: break them into rows of small windows, each with its own lamp
        { vec2 q = vec2(az / 0.0034, el / 0.0026), id = floor(q), f = fract(q); float r = fract(sin(dot(id, vec2(41.3, 289.1))) * 43758.5453);
          float low2 = 1.0 - smoothstep(0.002, 0.01, el); w *= mix(1.0, step(0.34, r) * (0.8 + 1.5 * fract(r * 31.7)) * smoothstep(0.0, 0.22, f.x) * smoothstep(1.0, 0.74, f.x) * smoothstep(0.0, 0.28, f.y) * smoothstep(1.0, 0.7, f.y), low2 * (1.0 - 0.6 * smoothstep(0.25, 0.6, -el))); w = mix(w, w * vec3(1.12, 0.88, 0.62), step(0.6, fract(r * 13.1)) * low2); }
        float on = max(night, 0.7 * (1.0 - smoothstep(0.12, 0.6, lum)));
        col = mix(col, mix(dark, haze * 0.6, low * smoothstep(0.1, 0.3, -el) * 0.85), night) + w * on * (1.0 - low * smoothstep(0.1, 0.3, -el)) * 1.5;
        gl_FragColor = vec4(col, cut);
        #include <colorspace_fragment>
      }`,
  }));
  backdrop.renderOrder = -10; backdrop.frustumCulled = false; backdrop.name = 'backdrop'; root.add(backdrop);
  backdrop.onBeforeRender = (r, s, cam) => backdrop.position.copy(cam.position);

  // CAZAR B1 (ours, shaft below the flat) and B2 (twin), after the sales model
  night.push(...towerNightMats());
  const towers = new THREE.Group(); towers.name = 'towers'; root.add(towers);
  {
    // B1 front (+z, terrace side): balcony column on the left, charcoal stripe left of centre, glazed grid, corner balconies right
    const own = buildTower({ x1: -5.7, z1: -1.1, x2: 22.6, z2: 15.15, y0: GROUND, floors: 21, stripe: [['pz', -3.2], ['nz', 2.5], ['px', -4.2]], stacks: [['pz', -10.4, 6.6], ['pz', 12.0, 3.6], ['nx', 4.4, 6.2], ['px', 5.2, 4.2], ['nz', -10.8, 5.2]], crown: false });
    towers.add(own);
    // B2: mirror image of B1, to its right (+x) and set back (-z), as in the sales model
    const T2 = TWIN;
    const twin = buildTower({ x1: T2.x1, z1: T2.z1, x2: T2.x2, z2: T2.z2, y0: GROUND, floors: 21, stripe: [['pz', 3.2], ['nz', -2.5], ['nx', -4.2]], stacks: [['pz', 10.4, 6.6], ['pz', -12.0, 3.6], ['px', 4.4, 6.2], ['nx', 5.2, 4.2], ['nz', 10.8, 5.2]], crown: true, mirror: true });
    twin.name = 'twinTower'; towers.add(twin);
  }
  const site = buildSite(root, { GROUND, B1: { x1: -5.7, z1: -1.1, x2: 22.6, z2: 15.15 }, B2: TWIN, night });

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
    su.rayleigh.value = 1.2 + golden * 1.8; su.turbidity.value = 5 + golden * 2.5;
    starMat.opacity = 0;   // no visible stars over a lit metro area
    const lit = Math.max(nf, 0.42 * (1 - THREE.MathUtils.smoothstep(elD, 1.5, 9))); for (const m of night) m.emissiveIntensity = lit * (m.userData.nightK ?? 1.3);   // windows start to light up before sunset
    // the photo was taken in full daylight: dim and cool it along with the real sun, so city and sky darken together
    const day = THREE.MathUtils.smoothstep(elD, -8, 16), twi = THREE.MathUtils.smoothstep(elD, -10, -2) * (1 - THREE.MathUtils.smoothstep(elD, 1, 9));
    state.day = day; state.twi = twi;
    bdU.night.value = nf; su.uDusk.value = nf; su.uTwi.value = twi; su.uGold.value = THREE.MathUtils.smoothstep(elD, -1, 6) * (1 - THREE.MathUtils.smoothstep(elD, 14, 30)); bdU.lum.value = 0.1 + 0.9 * Math.pow(day, 0.9);
    bdU.tint.value.setRGB(1, 1 - golden * 0.14, 1 - golden * 0.28).lerp(new THREE.Color(0.82, 0.84, 1.08), twi * 0.65);
    bdU.haze.value.set('#c9d3dc').lerp(new THREE.Color('#dcb489'), THREE.MathUtils.smoothstep(golden, 0.05, 0.8)).lerp(new THREE.Color('#8f8396'), twi * 0.7).lerp(new THREE.Color('#141a28'), nf);
    // what the towers' glass mirrors at this hour
    const lum = 0.05 + 0.95 * day; reflU.rTop.value.set('#6f9ac8').lerp(new THREE.Color('#6a78a8'), golden).multiplyScalar(0.72 * lum).lerp(new THREE.Color('#0b1226'), nf); reflU.rHor.value.set('#d5e2ec').lerp(new THREE.Color('#f0b48c'), golden * 0.85).multiplyScalar(0.9 * lum).lerp(new THREE.Color('#1c2036'), nf);
    reflU.rCity.value.set('#6c757b').lerp(new THREE.Color('#6d5a58'), golden).multiplyScalar(0.62 * lum).lerp(new THREE.Color('#0d1019'), nf); reflU.rSun.value.set('#ffd9a8').multiplyScalar(elD > -1 ? 1.6 + golden * 2.2 : 0); reflU.rSunDir.value.copy(sunDir);
    site.haze.value.copy(bdU.haze.value).multiplyScalar(0.82 * (nf > 0.5 ? 1 : 0.35 + 0.65 * day));
    return state;
  }
  // height of the sun in degrees, and the hour at which it passes a given height (morning or evening)
  function sunEl(hour, season) { const decl = 23.44 * Math.PI / 180 * Math.sin(2 * Math.PI * (284 + (season === 'summer' ? 172 : 355)) / 365), ha = (hour - (season === 'summer' ? 0.72 : -0.28) - 12) * 15 * Math.PI / 180; return Math.asin(Math.sin(LAT) * Math.sin(decl) + Math.cos(LAT) * Math.cos(decl) * Math.cos(ha)) * 180 / Math.PI; }
  function hourAt(el, evening, season) { let a = evening ? 12.5 : 3, b = evening ? 21 : 12; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if ((sunEl(m, season) > el) === evening) a = m; else b = m; } return Math.round(a * 20) / 20; }
  function update(dt, t) {
    // plane: descending from north-west towards the airport in the south-east, loop 90 s
    const k = (t / 90) % 1; const p0 = geo(-3000, 5200), p1 = geo(5200, -6800);
    plane.position.set(p0.x + (p1.x - p0.x) * k, 520 - k * 420, p0.y + (p1.y - p0.y) * k);
    plane.lookAt(p1.x, 100, p1.y);
    root.traverse(o => { if (o.userData.blink) o.visible = (Math.floor(t * 1.1 + o.id) % 2) === 0 && state.night > 0.3; });
  }
  // the photo is shown as taken, so the sky above it must not follow the eye's adaptation to a room either
  const skyLevel = exposure => { su.uK.value = THREE.MathUtils.lerp(0.86, 0.5, state.night) / Math.max(0.2, exposure); };
  return { root, skyLevel, setTime, hourAt, update, state, sunDir, backdrop, twin: TWIN, towers, plane, low: bdU.low, site: site.site, city: site.city, streets: site.streets };
}
