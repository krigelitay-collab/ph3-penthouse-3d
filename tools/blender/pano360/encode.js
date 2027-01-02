// usage: node enc.js <in.png> <out-prefix>   → <prefix>_<own width>.webp, _4096, _2048
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const [,, src, out] = process.argv, Q = { 8192: +(process.env.Q8 || .9), 4096: .86, 2048: .8 };
(async () => {
  const srv = http.createServer((q, r) => { if (q.url === '/i') { r.setHeader('content-type', 'image/png'); fs.createReadStream(src).pipe(r); } else { r.setHeader('content-type', 'text/html'); r.end('<title>x</title>'); } }).listen(0, '127.0.0.1'); await new Promise(f => srv.on('listening', f));
  const b = await chromium.launch(), p = await b.newPage(); await p.goto(`http://127.0.0.1:${srv.address().port}/`); fs.mkdirSync(path.dirname(out), { recursive: true });
  const W0 = await p.evaluate(async () => { window.im ??= await createImageBitmap(await (await fetch('/i')).blob()); return im.width; });
  for (const w of [W0, 4096, 2048]) {
    const s = await p.evaluate(async ([w, q]) => { window.im ??= await createImageBitmap(await (await fetch('/i')).blob()); const c = new OffscreenCanvas(w, w / 2), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, w / 2); const a = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: q })).arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); }, [w, Q[w] || Q[8192]]);
    const buf = Buffer.from(s, 'base64'); fs.writeFileSync(`${out}_${w}.webp`, buf); console.log(path.basename(out), w, (buf.length / 1e6).toFixed(2) + ' MB');
  }
  await b.close(); srv.close();
})();
