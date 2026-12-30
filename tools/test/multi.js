// usage: node multi.js prefix  -> takes several views
const { chromium } = require('playwright');
const views = JSON.parse(process.argv[3]);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1 });
  const logs = [];
  p.on('console', m => { if (m.type() === 'error') logs.push(m.text()); });
  p.on('pageerror', e => logs.push('PAGEERROR ' + e.message));
  await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', async r => { const u = new URL(r.request().url()); await r.fulfill({ path: __dirname + '/npm/node_modules/three' + u.pathname.replace('/npm/three@0.170.0',''), contentType: 'application/javascript' }); });
  await p.route('https://fonts.**', r => r.abort());
  await p.goto('http://localhost:8080/?shot&' + (process.argv[4]||''));
  await p.waitForTimeout(14000);
  for (const [name, js, w] of views) { await p.evaluate(js); await p.waitForTimeout(w || 3500); await p.screenshot({ path: __dirname + '/' + process.argv[2] + name + '.png' }); }
  console.log(logs.slice(0, 10).join('\n'));
  await b.close();
})();
