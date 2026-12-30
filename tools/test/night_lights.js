const { chromium } = require('playwright'); const fs = require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();
await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',async r=>{const u=new URL(r.request().url());await r.fulfill({path:__dirname+'/npm/node_modules/three'+u.pathname.replace('/npm/three@0.170.0',''),contentType:'application/javascript'})});
await p.goto('http://localhost:8080/?shot');await p.waitForTimeout(14000);
const r=await p.evaluate(async()=>{const A=__app;A.S.hour=21.5;A.applyTime();A.enterWalk(4.5,6);await new Promise(r=>setTimeout(r,2500));const L=[];A.scene.traverse(o=>{if(o.isPointLight&&o.visible&&o.intensity>0)L.push([o.position.x,o.position.y,o.position.z,o.intensity,o.distance,'#'+o.color.getHexString()])});return L});
const j=JSON.parse(fs.readFileSync(__dirname+'/blend/scene.json'));j.nightLights=r;fs.writeFileSync(__dirname+'/blend/scene.json',JSON.stringify(j,null,1));console.log('lights',r.length);await b.close();})();
