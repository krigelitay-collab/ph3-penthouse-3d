// Draws the hand-braided wool rug (jute.jpg + jute_n.jpg) and calms the orange of the deck boards (teak_deck.jpg).
// node tools/make_rug_deck.mjs [rug|deck]   (deck: run once on the original photo, it is not repeatable)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'tex'), what = process.argv[2] || 'rug';
const { chromium } = await import('playwright'), br = await chromium.launch(), pg = await br.newPage();
const save = (name, url) => fs.writeFileSync(path.join(dir, name), Buffer.from(url.split(',')[1], 'base64'));
if (what === 'rug') {
  const [a, b] = await pg.evaluate(() => {
    const N = 512, ROWS = 32, COLS = 20, rh = N / ROWS, cw = N / COLS; let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const h = new Float32Array(N * N), col = new Float32Array(N * N * 3), tint = Array.from({ length: ROWS * COLS }, () => [r(), r()]);
    const fib = Array.from({ length: N * N }, () => r());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      // slanted stitches, leaning the other way on every second row: a flat braid
      const row = Math.floor(y / rh), v = (y / rh - row) * 2 - 1, dir = row % 2 ? 1 : -1, u0 = x / cw + dir * v * 0.34 + (row % 2) * 0.5, c = Math.floor(u0), u = (u0 - c) * 2 - 1;
      const id = ((c % COLS) + COLS) % COLS + row * COLS, dome = Math.max(0, 1 - Math.pow(Math.abs(u), 2.6)) * Math.max(0, 1 - Math.pow(Math.abs(v), 2.6)), k = y * N + x;
      const strand = 0.5 + 0.5 * Math.sin((u * 1.4 + dir * v * 1.6) * 7 + tint[id][1] * 6), f = fib[k] * 0.5 + fib[y * N + (x + 1) % N] * 0.3 + fib[((y + 1) % N) * N + x] * 0.2;
      h[k] = Math.sqrt(dome) * 0.86 + strand * 0.07 + f * 0.09;
      const L = (0.5 + 0.5 * Math.pow(Math.min(1, h[k]), 0.8)) * (0.9 + 0.13 * tint[id][0]) * (0.94 + 0.12 * f), w = tint[id][1];
      col[k * 3] = 232 * L; col[k * 3 + 1] = (217 - 5 * w) * L; col[k * 3 + 2] = (192 - 14 * w) * L;
    }
    const out = (fill) => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { fill(i, d.data); d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); return c.toDataURL('image/jpeg', 0.88); };
    const at = (x, y) => h[((y + N) % N) * N + (x + N) % N];
    return [out((i, d) => { for (let q = 0; q < 3; q++) d[i * 4 + q] = col[i * 3 + q]; }), out((i, d) => { const x = i % N, y = i / N | 0, dx = (at(x - 1, y) - at(x + 1, y)) * 2.2, dy = (at(x, y + 1) - at(x, y - 1)) * 2.2, l = Math.hypot(dx, dy, 1); d[i * 4] = (dx / l * 0.5 + 0.5) * 255; d[i * 4 + 1] = (dy / l * 0.5 + 0.5) * 255; d[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; })];
  });
  save('jute.jpg', a); save('jute_n.jpg', b);
} else {
  const src = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dir, 'teak_deck.jpg')).toString('base64');
  save('teak_deck.jpg', await pg.evaluate(async src => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.filter = 'saturate(0.62) hue-rotate(-6deg) brightness(0.97)'; g.drawImage(im, 0, 0); return c.toDataURL('image/jpeg', 0.84); }, src));
}
await br.close();
