const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage(); const logs = []; p.on('pageerror', e => logs.push(e.message));
  await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', async r => { const u = new URL(r.request().url()); await r.fulfill({ path: __dirname + '/npm/node_modules/three' + u.pathname.replace('/npm/three@0.170.0',''), contentType: 'application/javascript' }); });
  await p.route('https://fonts.**', r => r.abort());
  await p.goto('http://localhost:8080/?shot');
  await p.waitForTimeout(16000);
  await p.evaluate(() => __app.toTowers()); await p.waitForTimeout(5000);
  await p.screenshot({ path: __dirname + '/m_towers.png' });
  await p.click('#panel-toggle').catch(()=>{}); await p.waitForTimeout(1200);
  await p.evaluate(() => document.querySelector('#layout').scrollIntoView()); await p.waitForTimeout(600);
  await p.screenshot({ path: __dirname + '/m_panel.png' });
  console.log(logs.join('\n'));
  await b.close();
})();
