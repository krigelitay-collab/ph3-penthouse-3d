const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 560 } });
  const logs = []; p.on('pageerror', e => logs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error') logs.push(m.text()); });
  await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', async r => { const u = new URL(r.request().url()); await r.fulfill({ path: __dirname + '/npm/node_modules/three' + u.pathname.replace('/npm/three@0.170.0',''), contentType: 'application/javascript' }); });
  await p.route('https://fonts.**', r => r.abort());
  await p.goto('http://localhost:8080/?low');
  await p.waitForTimeout(16000);
  await p.evaluate(() => {
    const A = window.__app; window.__rec = [];
    const H = 2.95;
    const tick = () => { const c = A.camera.position; window.__rec.push([+c.x.toFixed(3), +c.y.toFixed(3), +c.z.toFixed(3), A.S.mode, performance.now()|0]); requestAnimationFrame(tick); };
    tick();
  });
  const step = async (name, js, ms) => { await p.evaluate(js); await p.waitForTimeout(ms); const r = await p.evaluate(() => { const r = window.__rec; window.__rec = []; return r; }); return [name, r]; };
  const res = [];
  res.push(await step('orbit->walk dining', '__app.enterWalk(2.4,2.9)', 4000));
  res.push(await step('walk->orbit', '__app.toOrbit()', 4000));
  res.push(await step('orbit->tour', '__app.startTour()', 9000));
  res.push(await step('tour next', '__app.tourStep(1)', 9000));
  res.push(await step('tour next2', '__app.tourStep(1)', 9000));
  res.push(await step('tour->towers', '__app.toTowers()', 5000));
  res.push(await step('towers->walk master', '__app.enterWalk(20.45,1.0)', 4500));
  res.push(await step('layout b in walk', '__app.setLayout("b")', 1500));
  for (const [name, r] of res) {
    let maxStep = 0, at = -1;
    for (let i = 1; i < r.length; i++) { const d = Math.hypot(r[i][0]-r[i-1][0], r[i][1]-r[i-1][1], r[i][2]-r[i-1][2]); const dt = (r[i][4]-r[i-1][4])/1000 || 0.016; const v = d/dt; if (d > maxStep) { maxStep = d; at = i; } }
    const last = r[r.length-1] || [];
    console.log(name.padEnd(22), 'frames', String(r.length).padStart(4), 'max step', maxStep.toFixed(2), 'm', at>0? `@(${r[at-1].slice(0,3)})->(${r[at].slice(0,3)})`:'', 'end', last.slice(0,4).join(','));
  }
  console.log(logs.slice(0,8).join('\n'));
  await b.close();
})();
