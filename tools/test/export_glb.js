const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage(); const logs = []; p.on('pageerror', e => logs.push(e.message)); p.on('console', m => { if (m.type() !== 'log') logs.push(m.text()); });
  await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', async r => { const u = new URL(r.request().url()); await r.fulfill({ path: __dirname + '/npm/node_modules/three' + u.pathname.replace('/npm/three@0.170.0',''), contentType: 'application/javascript' }); });
  await p.goto('http://localhost:8080/?shot');
  await p.waitForTimeout(15000);
  const out = await p.evaluate(async (hour) => {
    const A = __app; A.S.hour = hour; A.applyTime(); A.toOrbit();
    await new Promise(r => setTimeout(r, 2500));
    const effVis = o => { let q = o; while (q) { if (!q.visible) return false; q = q.parent; } return true; };
    const before = new Set(); A.scene.traverse(o => { if (o.isMesh && effVis(o)) before.add(o); });
    A.enterWalk(4.5, 6.0); await new Promise(r => setTimeout(r, 3500));
    A.scene.traverse(o => { if (o.isMesh && !before.has(o)) { let v = true, q = o; while (q) { if (!q.visible) v = false; q = q.parent; } if (v) o.name = 'CEIL_' + (o.name || 'x'); } });
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
    const THREE = await import('three');
    const scene = A.camera.parent || null;
    // find the scene root
    const root = A.scene;
    const lights = []; let sun = null;
    root.traverse(o => { if (o.isPointLight && o.visible && o.intensity > 0) lights.push([o.position.x, o.position.y, o.position.z, o.intensity, o.distance, '#' + o.color.getHexString()]);
      if (o.isDirectionalLight && o.castShadow) sun = [o.position.x - o.target.position.x, o.position.y - o.target.position.y, o.position.z - o.target.position.z, o.intensity, '#' + o.color.getHexString()]; });
    // export the scene without backdrop/sky/labels/lights
    const keep = [];
    const exp = new THREE.Group();
    const parts = {};
    for (const ch of [...root.children]) {
      if (ch.isLight || ch.isCamera || ch.isCSS2DObject) continue;
      let bad = false; if (ch.material && (ch.material.isShaderMaterial)) bad = true;
      if (bad) continue;
      keep.push(ch);
    }
    root.traverse(o => { if (o.isMesh || o.isInstancedMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { if (!m.name) { const k = (o.name || '').split(':').pop(); m.name = k || 'mat'; } } } });
    // hide shader-material meshes (backdrop, sky) and invisible groups
    const hidden = [];
    root.traverse(o => { if ((o.material && o.material.isShaderMaterial) || o.isCSS2DObject || o.isLight) { if (o.visible) { o.visible = false; hidden.push(o); } } });
    // tag groups for blender collections
    const tag = (o, t) => o.traverse(x => { x.userData.part = t; });
    const ex = new GLTFExporter();
    const glb = await new Promise((res, rej) => ex.parse(keep, res, rej, { binary: true, onlyVisible: true, maxTextureSize: 2048 }));
    for (const o of hidden) o.visible = true;
    const bytes = new Uint8Array(glb); let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
    return { b64: btoa(s), lights, sun, n: keep.map(k => k.name || k.type) };
  }, 17.5);
  fs.writeFileSync(__dirname + '/blend/ph3.glb', Buffer.from(out.b64, 'base64'));
  fs.writeFileSync(__dirname + '/blend/scene.json', JSON.stringify({ lights: out.lights, sun: out.sun }, null, 1));
  console.log('glb', (out.b64.length * 0.75 / 1e6).toFixed(1), 'MB', 'lights', out.lights.length, 'sun', out.sun, out.n.join(','));
  console.log(logs.slice(0, 6).join('\n'));
  await b.close();
})();
